const db = require('../config/db');

/**
 * Insert all THEORY subjects for a student's program+semester
 * as a snapshot. Must be called inside a transaction.
 * @param {object} client - pg transaction client
 */
async function insertSnapshot(registration_id, program_code, semester, client) {
  const q = client || require('../config/db');
  await q.query(
    `INSERT INTO registration_subjects (registration_id, subject_id)
     SELECT $1, subject_id FROM subjects
     WHERE program_code = $2 AND semester = $3 AND type = 'THEORY'
     ON CONFLICT (registration_id, subject_id) DO NOTHING`,
    [registration_id, program_code, semester]
  );
}

async function listByRegistration(registration_id) {
  const r = await require('../config/db').query(
    `SELECT rs.subject_id, s.subject_code, s.subject_name, s.type, s.credits
     FROM registration_subjects rs
     JOIN subjects s ON rs.subject_id = s.subject_id
     WHERE rs.registration_id = $1
     ORDER BY s.subject_name`,
    [registration_id]
  );
  return r.rows;
}

module.exports = { insertSnapshot, listByRegistration };
