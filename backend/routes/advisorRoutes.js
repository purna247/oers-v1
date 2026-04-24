const express = require('express');
const multer = require('multer');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');
const advisorController = require('../controllers/advisorController');
const checkFileSignature = require('../middleware/checkFileSignature');

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const extOk = /\.(xlsx|csv)$/i.test(file.originalname);
    if (extOk) return cb(null, true);
    cb(new Error('Only .xlsx and .csv files are accepted'));
  },
});

const auth = [authMiddleware, roleMiddleware('advisor')];

router.post('/upload-attendance/preview', ...auth, upload.single('file'), checkFileSignature, advisorController.previewAttendance);
router.post('/upload-attendance/confirm', ...auth, upload.single('file'), checkFileSignature, advisorController.confirmAttendance);
router.get('/students', ...auth, advisorController.listStudents);
router.get('/events', ...auth, advisorController.listEvents);

module.exports = router;
