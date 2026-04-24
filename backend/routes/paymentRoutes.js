const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');
const paymentController = require('../controllers/paymentController');

const router = express.Router();

// Student must be authenticated to use payment endpoints
const auth = [authMiddleware, roleMiddleware('student')];

router.post('/create-order', ...auth, paymentController.createOrder);
router.post('/verify', ...auth, paymentController.verifyPayment);
router.get('/status/:registration_id', ...auth, paymentController.paymentStatus);

module.exports = router;
