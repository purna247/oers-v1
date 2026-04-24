const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');
const studentController = require('../controllers/studentController');

const router = express.Router();

const auth = [authMiddleware, roleMiddleware('student')];

router.get('/profile', ...auth, studentController.getProfile);
router.get('/events', ...auth, studentController.listEvents);
router.post('/register', ...auth, studentController.registerForExam);
router.get('/registrations', ...auth, studentController.listRegistrations);
router.get('/schedule', ...auth, studentController.getSchedule);
router.get('/admit-card', ...auth, studentController.downloadAdmitCard);

module.exports = router;
