const db = require('../config/db');

async function findByProgramSemester(program_code, semester) {
  const r = await db.query(
    `SELECT subject_id, subject_code, short_code, subject_name, type, credits
     FROM subjects
     WHERE program_code = $1 AND semester = $2
     ORDER BY type, subject_name`,
    [program_code, semester]
  );
  return r.rows;
}

async function findTheoryByProgramSemester(program_code, semester) {
  const r = await db.query(
    `SELECT subject_id, subject_code, short_code, subject_name, credits
     FROM subjects
     WHERE program_code = $1 AND semester = $2 AND type = 'THEORY'`,
    [program_code, semester]
  );
  return r.rows;
}

async function findById(subject_id) {
  const r = await db.query('SELECT * FROM subjects WHERE subject_id = $1', [subject_id]);
  return r.rows[0] || null;
}

// Upsert subject — skip HONS/MINOR placeholders and elective pairs (handled by caller)
async function upsert({ subject_code, short_code, subject_name, program_code, semester, type, credits }) {
  const r = await db.query(
    `INSERT INTO subjects (subject_code, short_code, subject_name, program_code, semester, type, credits)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     ON CONFLICT (subject_code, program_code, semester) DO UPDATE
       SET short_code   = EXCLUDED.short_code,
           subject_name = EXCLUDED.subject_name,
           type         = EXCLUDED.type,
           credits      = EXCLUDED.credits
     RETURNING *`,
    [subject_code, short_code || null, subject_name, program_code, semester, type, credits]
  );
  return r.rows[0];
}

module.exports = { findByProgramSemester, findTheoryByProgramSemester, findById, upsert };
