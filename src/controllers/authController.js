const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool } = require('../database/db');

/**
 * Login handler - authenticates users and returns JWT token
 * Works with both email (admin/teacher) and student_id (students)
 */
async function login(req, res) {
    try {
        const { emailOrStudentId, password } = req.body;
        
        // Validate input
        if (!emailOrStudentId || !password) {
            return res.status(400).json({ 
                error: 'Email/Student ID and password are required' 
            });
        }
        
        // Query to find user by email OR student_id
        // LEFT JOIN includes users even if they have no student/teacher record
        const result = await pool.query(`
            SELECT u.*, 
                   s.student_id as student_login_id,
                   t.department
            FROM users u
            LEFT JOIN students s ON u.id = s.user_id
            LEFT JOIN teachers t ON u.id = t.user_id
            WHERE u.email = $1 OR s.student_id = $1
        `, [emailOrStudentId]);
        
        const user = result.rows[0];
        
        if (!user) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }
        
        // Compare provided password with stored hash
        // bcrypt.compare() handles the hashing complexity
        const validPassword = await bcrypt.compare(password, user.password_hash);
        if (!validPassword) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }
        
        // Create JWT token payload (data stored in token)
        const tokenPayload = {
            userId: user.id,
            role: user.role,
            fullName: user.full_name,
            email: user.email
        };
        
        // Generate token - expires in 24 hours
        const token = jwt.sign(
            tokenPayload,
            process.env.JWT_SECRET,
            { expiresIn: '24h' }
        );
        
        // Remove password hash before sending response
        const { password_hash, ...userWithoutPassword } = user;
        
        res.json({
            success: true,
            token,
            user: userWithoutPassword
        });
        
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Server error during login' });
    }
}

/**
 * Register new user - ADMIN ONLY
 * Creates user in users table AND specific role table
 */
async function registerUser(req, res) {
    const client = await pool.connect();
    
    try {
        const { email, password, role, full_name, student_id, department } = req.body;
        
        // Validate required fields
        if (!email || !password || !role || !full_name) {
            return res.status(400).json({ error: 'Missing required fields' });
        }
        
        if (role === 'student' && !student_id) {
            return res.status(400).json({ error: 'Student ID required for student role' });
        }
        
        // Hash password before storing
        const hashedPassword = await bcrypt.hash(password, 10);
        
        await client.query('BEGIN'); // Start transaction
        
        // Insert into users table
        const userResult = await client.query(`
            INSERT INTO users (email, password_hash, role, full_name)
            VALUES ($1, $2, $3, $4)
            RETURNING id
        `, [email, hashedPassword, role, full_name]);
        
        const userId = userResult.rows[0].id;
        
        // Insert into role-specific table
        if (role === 'student') {
            await client.query(`
                INSERT INTO students (user_id, student_id)
                VALUES ($1, $2)
            `, [userId, student_id]);
        } else if (role === 'teacher') {
            await client.query(`
                INSERT INTO teachers (user_id, department)
                VALUES ($1, $2)
            `, [userId, department || null]);
        }
        
        await client.query('COMMIT'); // Commit transaction
        
        res.status(201).json({ 
            success: true, 
            message: 'User registered successfully',
            userId: userId
        });
        
    } catch (error) {
        await client.query('ROLLBACK'); // Rollback on error
        
        console.error('Registration error:', error);
        
        // Handle duplicate email/student_id error
        if (error.code === '23505') { // PostgreSQL unique violation code
            return res.status(409).json({ error: 'Email or Student ID already exists' });
        }
        
        res.status(500).json({ error: error.message || 'Failed to register user' });
    } finally {
        client.release(); // Release connection
    }
}

module.exports = { login, registerUser };