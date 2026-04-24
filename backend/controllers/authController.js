const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const db = require('../config/db');

async function login(req, res) {
  const { identifier, password } = req.body;

  console.log('[AUTH] Login attempt. Identifier:', identifier);

  if (!identifier || !password) {
    return res.status(400).json({ message: 'Identifier and password are required' });
  }

  let userRecord;
  let user_id;
  let role;
  let must_change_password;
  let password_hash;
  let is_active;

  try {
    if (identifier.includes('@')) {
      console.log('[AUTH] Identifier type: email — checking users table');

      const userResult = await db.query(
        `SELECT user_id, role, password_hash, is_active
         FROM users
         WHERE email = $1 AND is_active = TRUE`,
        [identifier]
      );

      if (userResult.rows.length === 0) {
        console.log('[AUTH] Login failed — user not found or inactive');
        return res.status(401).json({ message: 'Invalid credentials' });
      }

      userRecord = userResult.rows[0];
    } else {
      console.log('[AUTH] Identifier type: reg_no — checking students table');

      const studentResult = await db.query(
        `SELECT student_id, password_hash
         FROM students
         WHERE reg_no = $1`,
        [identifier]
      );

      if (studentResult.rows.length === 0) {
        console.log('[AUTH] Login failed — user not found or inactive');
        return res.status(401).json({ message: 'Invalid credentials' });
      }

      userRecord = studentResult.rows[0];
      userRecord.role = 'student';
      userRecord.user_id = userRecord.student_id;
      userRecord.is_active = true;
    }

    user_id = userRecord.user_id;
    role = userRecord.role;
    password_hash = userRecord.password_hash;
    is_active = userRecord.is_active;

    console.log('[AUTH] User found. Role:', role, '| is_active:', is_active);

    const isMatch = await bcrypt.compare(password, password_hash);
    console.log('[AUTH] Password match:', isMatch);

    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const token = jwt.sign(
      { user_id, role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '8h' }
    );

    console.log('[AUTH] JWT issued for user_id:', user_id, 'role:', role);

    return res.status(200).json({
      message: 'Login successful',
      token,
      user_id,
      role,
      user: {
        user_id,
        role,
      },
    });
  } catch (error) {
    return res.status(500).json({ message: 'Internal server error' });
  }
}

function logout(req, res) {
  // JWT is stateless — client must delete token from storage.
  return res.status(200).json({ message: 'Logged out successfully' });
}

module.exports = {
  login,
  logout,
};
