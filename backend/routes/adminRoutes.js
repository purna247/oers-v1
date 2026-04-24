const express = require('express');
const multer = require('multer');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');
const adminController = require('../controllers/adminController');
const checkFileSignature = require('../middleware/checkFileSignature');

const router = express.Router();

// Memory storage — files processed in-memory, never touch disk permanently
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    const allowed = ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                     'application/vnd.ms-excel', 'text/csv', 'application/csv'];
    const extOk = /\.(xlsx|csv)$/i.test(file.originalname);
    if (extOk) return cb(null, true);
    cb(new Error('Only .xlsx and .csv files are accepted'));
  },
});

const auth = [authMiddleware, roleMiddleware('admin')];

// Programs
router.post('/programs', ...auth, adminController.createProgram);
router.get('/programs', ...auth, adminController.listPrograms);

// Uploads
router.post('/upload-students', ...auth, upload.single('file'), checkFileSignature, adminController.uploadStudents);
router.post('/upload-subjects', ...auth, upload.single('file'), checkFileSignature, adminController.uploadSubjects);
router.post('/upload-advisors', ...auth, upload.single('file'), checkFileSignature, adminController.uploadAdvisors);

// Advisors
router.get('/advisors', ...auth, adminController.listAdvisors);
router.delete('/advisors/:id', ...auth, adminController.deleteAdvisor);
router.put('/advisors/:id/reactivate', ...auth, adminController.reactivateAdvisor);

// Students
router.get('/students', ...auth, adminController.listStudents);
router.post('/students', ...auth, adminController.createStudent);
router.put('/students/:id', ...auth, adminController.updateStudent);
router.delete('/students/:id', ...auth, adminController.deleteStudent);
router.put('/students/:id/status', ...auth, adminController.toggleStudentStatus);

// Create additional admin
router.post('/create-admin', ...auth, adminController.createAdmin);

// Exam Events
router.post('/events/bulk', ...auth, adminController.bulkCreateEvents);
router.get('/events', ...auth, adminController.listEvents);
router.get('/subjects', ...auth, adminController.listSubjectsForEvent);
router.delete('/events/:id', ...auth, adminController.deleteEvent);

// Registrations
router.get('/registrations', ...auth, adminController.listRegistrations);
router.post('/registrations/:id/confirm-payment', ...auth, adminController.confirmPaymentManual);
router.post('/registrations/manual', ...auth, adminController.graceRegistration);

// Schedule
router.post('/schedule', ...auth, adminController.createScheduleEntry);
router.post('/schedule/clone', ...auth, adminController.cloneSchedule);
router.put('/schedule/:id', ...auth, adminController.updateScheduleEntry);
router.get('/schedule', ...auth, adminController.listSchedule);

// Admit card generation (pre-flight)
router.post('/generate-admit', ...auth, adminController.generateAdmitCards);

// Reports
router.get('/reports', ...auth, adminController.getReport);

// Dashboard
router.get('/dashboard-summary', ...auth, adminController.dashboardSummary);

module.exports = router;
