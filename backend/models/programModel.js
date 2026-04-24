const db = require('../config/db');

async function findByCode(program_code) {
  const r = await db.query('SELECT * FROM programs WHERE program_code = $1', [program_code]);
  return r.rows[0] || null;
}

async function listAll() {
  const r = await db.query('SELECT * FROM programs ORDER BY degree_type, branch_name');
  return r.rows;
}

async function create({ program_code, degree_type, branch_name }) {
  const r = await db.query(
    `INSERT INTO programs (program_code, degree_type, branch_name)
     VALUES ($1, $2, $3) ON CONFLICT (program_code) DO NOTHING RETURNING *`,
    [program_code, degree_type, branch_name]
  );
  return r.rows[0] || null;
}

module.exports = { findByCode, listAll, create };
