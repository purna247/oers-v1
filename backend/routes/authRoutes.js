const express = require('express');
const rateLimit = require('express-rate-limit');
const authMiddleware = require('../middleware/authMiddleware');
const authController = require('../controllers/authController');

const router = express.Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10000,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, res) => {
    return res.status(429).json({
      message: 'Too many login attempts. Try again in 15 minutes.',
    });
  },
});

const conditionalLimiter = (req, res, next) => {
  if (process.env.RATE_LIMIT_DISABLED === 'true') {
    return next();
  }
  return loginLimiter(req, res, next);
};

router.post('/login', conditionalLimiter, authController.login);
router.post('/logout', authMiddleware, authController.logout);

module.exports = router;
