const db = require('../config/db');

async function create(fields) {
  const {
    program_code, semester, academic_year, event_type,
    registration_start, registration_end, late_fee_end,
    exam_start, exam_end, base_fee, late_fee,
    minimum_cgpa = 0.00, minimum_attendance = 75.00
  } = fields;
  const r = await db.query(
    `INSERT INTO exam_events
       (program_code, semester, academic_year, event_type,
        registration_start, registration_end, late_fee_end,
        exam_start, exam_end, base_fee, late_fee, minimum_cgpa, minimum_attendance)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
     ON CONFLICT (program_code, semester, event_type, academic_year) DO NOTHING
     RETURNING *`,
    [program_code, semester, academic_year, event_type,
     registration_start, registration_end, late_fee_end,
     exam_start, exam_end, base_fee, late_fee, minimum_cgpa, minimum_attendance]
  );
  return r.rows[0] || null; // null = conflict (already exists)
}

async function findById(event_id) {
  const r = await db.query('SELECT * FROM exam_events WHERE event_id = $1', [event_id]);
  return r.rows[0] || null;
}

async function listForStudent(program_code, semester) {
  const today = new Date().toISOString().slice(0, 10);
  const r = await db.query(
    `SELECT event_id, program_code, semester, academic_year, event_type,
            registration_start, registration_end, late_fee_end,
            exam_start, exam_end, base_fee, late_fee
     FROM exam_events
     WHERE program_code = $1 AND semester = $2
       AND is_cancelled = FALSE
       AND late_fee_end >= $3
     ORDER BY registration_start DESC`,
    [program_code, semester, today]
  );
  return r.rows;
}

async function listAll() {
  const r = await db.query(
    `SELECT e.*, p.degree_type, p.branch_name FROM exam_events e
     JOIN programs p ON e.program_code = p.program_code
     ORDER BY e.academic_year DESC, e.program_code, e.semester`
  );
  return r.rows;
}

async function cancel(event_id) {
  await db.query(
    `UPDATE exam_events SET is_cancelled = TRUE WHERE event_id = $1`, [event_id]
  );
}

async function hardDelete(event_id) {
  await db.query('DELETE FROM exam_events WHERE event_id = $1', [event_id]);
}

module.exports = { create, findById, listForStudent, listAll, cancel, hardDelete };
