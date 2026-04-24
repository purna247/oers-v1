const db = require('../config/db');

async function findByRegNo(reg_no) {
  const r = await db.query(
    `SELECT student_id, reg_no, name, email, program_code, semester,
            status, password_hash, cgpa
     FROM students WHERE reg_no = $1`,
    [reg_no]
  );
  return r.rows[0] || null;
}

async function findById(student_id) {
  const r = await db.query(
    `SELECT student_id, reg_no, name, email, program_code, semester,
            status, password_hash, cgpa
     FROM students WHERE student_id = $1`,
    [student_id]
  );
  return r.rows[0] || null;
}

async function listAll() {
  const r = await db.query(
    `SELECT s.student_id, s.reg_no, s.name, s.email, s.program_code, p.branch_name, 
            s.semester, s.status, s.cgpa
     FROM students s
     JOIN programs p ON s.program_code = p.program_code
     ORDER BY s.student_id DESC`
  );
  return r.rows;
}

// Upsert a student — never overwrites password_hash if already changed
async function upsert({ reg_no, name, email, program_code, semester, status, password_hash, cgpa = 0.00 }) {
  const r = await db.query(
    `INSERT INTO students (reg_no, name, email, program_code, semester, status, password_hash, cgpa)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     ON CONFLICT (reg_no) DO UPDATE
       SET name         = EXCLUDED.name,
           email        = EXCLUDED.email,
           program_code = EXCLUDED.program_code,
           semester     = EXCLUDED.semester,
           status       = EXCLUDED.status,
           cgpa         = EXCLUDED.cgpa,
           updated_at   = CURRENT_TIMESTAMP
     RETURNING *`,
    [reg_no, name, email || null, program_code, semester, status, password_hash, cgpa]
  );
  return r.rows[0];
}

async function updateManual(student_id, { name, email, program_code, semester, status, cgpa }) {
  const r = await db.query(
    `UPDATE students 
     SET name=$1, email=$2, program_code=$3, semester=$4, status=$5, cgpa=$6, updated_at=CURRENT_TIMESTAMP
     WHERE student_id=$7 RETURNING student_id, reg_no, name, email`,
    [name, email || null, program_code, semester, status, cgpa, student_id]
  );
  return r.rows[0];
}

async function attemptDelete(student_id) {
  try {
    await db.query(`DELETE FROM students WHERE student_id = $1`, [student_id]);
    return { success: true };
  } catch (err) {
    if (err.code === '23503') { // Foreign key violation
      return { success: false, error: 'constraint' };
    }
    throw err;
  }
}

async function toggleStatus(student_id, status) {
  const r = await db.query(
    `UPDATE students SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE student_id = $2 RETURNING *`,
    [status, student_id]
  );
  return r.rows[0];
}

module.exports = { findByRegNo, findById, listAll, upsert, updateManual, attemptDelete, toggleStatus };
