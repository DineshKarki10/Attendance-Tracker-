const express = require('express');
const { login, registerUser } = require('../controllers/authController');
const { authenticateToken, authorizeRole } = require('../middleware/auth');

const router = express.Router();

/**
 * @route POST /api/auth/login
 * @description Authenticates user and returns JWT token
 * @access Public
 * @body { emailOrStudentId, password }
 */
router.post('/login', login);

/**
 * @route POST /api/auth/register
 * @description Registers new user (admin only)
 * @access Private (Admin only)
 * @body { email, password, role, full_name, student_id, department }
 */
router.post('/register', authenticateToken, authorizeRole('admin'), registerUser);

module.exports = router;