const db = require('../config/db');

async function findByEmail(email) {
  const r = await db.query(
    `SELECT user_id, name, email, role, program_code, semester,
            password_hash, is_active
     FROM users WHERE email = $1 AND is_active = TRUE`,
    [email]
  );
  return r.rows[0] || null;
}

async function findById(user_id) {
  const r = await db.query(
    `SELECT user_id, name, email, role, program_code, semester,
            password_hash, is_active
     FROM users WHERE user_id = $1`,
    [user_id]
  );
  return r.rows[0] || null;
}

async function createUser({ name, email, password_hash, role, program_code = null, semester = null }) {
  const r = await db.query(
    `INSERT INTO users (name, email, password_hash, role, program_code, semester)
     VALUES ($1, $2, $3, $4, $5, $6)
     ON CONFLICT (email) DO NOTHING RETURNING *`,
    [name, email, password_hash, role, program_code, semester]
  );
  return r.rows[0] || null;
}



async function listAdvisors() {
  const r = await db.query(
    `SELECT user_id, name, email, program_code, semester, is_active, created_at
     FROM users WHERE role = 'advisor' ORDER BY name`
  );
  return r.rows;
}

async function softDeleteAdvisor(user_id) {
  await db.query(
    `UPDATE users SET is_active = FALSE, updated_at = CURRENT_TIMESTAMP WHERE user_id = $1`,
    [user_id]
  );
}

async function reactivateAdvisor(user_id) {
  await db.query(
    `UPDATE users SET is_active = TRUE, updated_at = CURRENT_TIMESTAMP WHERE user_id = $1`,
    [user_id]
  );
}

// Upsert for advisor bulk import
async function upsertAdvisor({ name, email, password_hash, program_code, semester }) {
  const r = await db.query(
    `INSERT INTO users (name, email, password_hash, role, program_code, semester, is_active)
     VALUES ($1, $2, $3, 'advisor', $4, $5, TRUE)
     ON CONFLICT (email) DO UPDATE
       SET name = EXCLUDED.name,
           program_code = EXCLUDED.program_code,
           semester = EXCLUDED.semester,
           updated_at = CURRENT_TIMESTAMP
     RETURNING *`,
    [name, email, password_hash, program_code, semester]
  );
  return r.rows[0];
}

module.exports = {
  findByEmail, findById, createUser,
  listAdvisors, softDeleteAdvisor, reactivateAdvisor, upsertAdvisor,
};
