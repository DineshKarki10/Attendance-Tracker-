const express = require('express');
const { authenticateToken, authorizeRole } = require('../middleware/auth');
const {
    getStudentDashboard,
    getStudentClasses,
    getStudentAttendance,
    getAttendanceStats
} = require('../controllers/studentController');

const router = express.Router();

// Apply authentication and student role to all routes
router.use(authenticateToken);
router.use(authorizeRole('student'));

/**
 * @route GET /api/student/dashboard
 * @description Get student dashboard with attendance summary
 * @access Student only
 */
router.get('/dashboard', getStudentDashboard);

/**
 * @route GET /api/student/classes
 * @description Get all enrolled classes
 * @access Student only
 */
router.get('/classes', getStudentClasses);

/**
 * @route GET /api/student/attendance
 * @description Get student's attendance records
 * @access Student only
 * @query limit - number of records (default: 50)
 * @query classId - filter by specific class (optional)
 */
router.get('/attendance', getStudentAttendance);

/**
 * @route GET /api/student/attendance-stats/:classId
 * @description Get attendance statistics for a specific class
 * @access Student only
 */
router.get('/attendance-stats/:classId', getAttendanceStats);

module.exports = router;