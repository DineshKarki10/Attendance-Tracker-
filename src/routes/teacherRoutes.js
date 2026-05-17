const express = require('express');
const { authenticateToken, authorizeRole } = require('../middleware/auth');
const {
    getTeacherDashboard,
    getTeacherClasses,
    getTeacherAttendanceReport,
    markAttendance,
    getClassStudents,
    getClassAttendance
} = require('../controllers/teacherController');

const router = express.Router();

// Apply authentication and teacher role to all routes
router.use(authenticateToken);
router.use(authorizeRole('teacher'));

/**
 * @route GET /api/teacher/dashboard
 * @description Get teacher dashboard with stats
 * @access Teacher only
 */
router.get('/dashboard', getTeacherDashboard);

/**
 * @route GET /api/teacher/classes
 * @description Get all classes taught by teacher
 * @access Teacher only
 */
router.get('/classes', getTeacherClasses);

/**
 * @route POST /api/teacher/mark-attendance
 * @description Mark attendance for students in a class
 * @access Teacher only
 * @body { classId, attendance: [{ studentId, status, arrivalTime }], date }
 */
router.post('/mark-attendance', markAttendance);

/**
 * @route GET /api/teacher/attendance-report
 * @description Get attendance report for teacher's assigned classes
 * @access Teacher only
 */
router.get('/attendance-report', getTeacherAttendanceReport);

/**
 * @route GET /api/teacher/class/:classId/students
 * @description Get all students in a class
 * @access Teacher only
 */
router.get('/class/:classId/students', getClassStudents);

/**
 * @route GET /api/teacher/class/:classId/attendance
 * @description Get attendance history for a class
 * @access Teacher only
 */
router.get('/class/:classId/attendance', getClassAttendance);

module.exports = router;