const express = require('express');
const { authenticateToken, authorizeRole } = require('../middleware/auth');
const { pool } = require('../database/db');

const router = express.Router();

// Apply authentication AND admin role to ALL routes in this file
router.use(authenticateToken);
router.use(authorizeRole('admin'));

/**
 * @route GET /api/admin/dashboard
 * @description Admin dashboard endpoint
 * @access Admin only
 */
router.get('/dashboard', async (req, res) => {
    try {
        const usersCount = await pool.query('SELECT COUNT(*) as count FROM users');
        const studentsCount = await pool.query('SELECT COUNT(*) as count FROM students');
        const teachersCount = await pool.query('SELECT COUNT(*) as count FROM teachers');
        const coursesCount = await pool.query('SELECT COUNT(*) as count FROM courses');
        const classesCount = await pool.query('SELECT COUNT(*) as count FROM classes');
        
        res.json({
            message: 'Welcome Admin!',
            user: req.user,
            stats: {
                totalUsers: parseInt(usersCount.rows[0].count),
                totalStudents: parseInt(studentsCount.rows[0].count),
                totalTeachers: parseInt(teachersCount.rows[0].count),
                totalCourses: parseInt(coursesCount.rows[0].count),
                totalClasses: parseInt(classesCount.rows[0].count)
            }
        });
    } catch (error) {
        console.error('Error fetching dashboard:', error);
        res.status(500).json({ error: 'Failed to fetch dashboard' });
    }
});

/**
 * @route GET /api/admin/users
 * @description Get all users
 * @access Admin only
 */
router.get('/users', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT u.id, u.email, u.role, u.full_name, u.created_at,
                   s.student_id, t.department
            FROM users u
            LEFT JOIN students s ON u.id = s.user_id
            LEFT JOIN teachers t ON u.id = t.user_id
            ORDER BY u.created_at DESC
        `);
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching users:', error);
        res.status(500).json({ error: 'Failed to fetch users' });
    }
});

/**
 * @route GET /api/admin/courses
 * @description Get all courses
 * @access Admin only
 */
router.get('/courses', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT c.*, u.full_name as admin_name
            FROM courses c
            JOIN users u ON c.admin_id = u.id
            ORDER BY c.created_at DESC
        `);
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching courses:', error);
        res.status(500).json({ error: 'Failed to fetch courses' });
    }
});

/**
 * @route POST /api/admin/courses
 * @description Create new course
 * @access Admin only
 */
router.post('/courses', async (req, res) => {
    try {
        const { course_name, course_code, description, duration_minutes } = req.body;
        
        if (!course_name || !course_code) {
            return res.status(400).json({ error: 'Course name and code are required' });
        }
        
        const result = await pool.query(`
            INSERT INTO courses (course_name, course_code, description, duration_minutes, admin_id)
            VALUES ($1, $2, $3, $4, $5)
            RETURNING *
        `, [course_name, course_code, description, duration_minutes || null, req.user.userId]);
        
        res.status(201).json(result.rows[0]);
    } catch (error) {
        console.error('Error creating course:', error);
        if (error.code === '23505') {
            res.status(409).json({ error: 'Course code already exists' });
        } else {
            res.status(500).json({ error: 'Failed to create course' });
        }
    }
});

/**
 * @route GET /api/admin/classes
 * @description Get all classes
 * @access Admin only
 */
router.get('/classes', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT c.*, co.course_name, u.full_name as teacher_name
            FROM classes c
            JOIN courses co ON c.course_id = co.id
            JOIN teachers t ON c.teacher_id = t.id
            JOIN users u ON t.user_id = u.id
            ORDER BY c.schedule_day, c.schedule_time
        `);
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching classes:', error);
        res.status(500).json({ error: 'Failed to fetch classes' });
    }
});

/**
 * @route POST /api/admin/classes
 * @description Create new class
 * @access Admin only
 */
router.post('/classes', async (req, res) => {
    try {
        const { class_name, course_id, teacher_id, schedule_day, schedule_time, room_number, schedule_start_date, schedule_end_date, duration_months } = req.body;
        
        if (!class_name || !course_id || !teacher_id) {
            return res.status(400).json({ error: 'Class name, course, and teacher are required' });
        }

        let computedEndDate = schedule_end_date;
        if (!computedEndDate && schedule_start_date && duration_months) {
            const start = new Date(schedule_start_date);
            if (Number.isInteger(duration_months) && duration_months > 0) {
                const end = new Date(start);
                end.setMonth(end.getMonth() + duration_months);
                computedEndDate = end.toISOString().split('T')[0];
            }
        }
        
        const result = await pool.query(`
            INSERT INTO classes (class_name, course_id, teacher_id, schedule_day, schedule_time, schedule_start_date, schedule_end_date, duration_months, room_number)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
            RETURNING *
        `, [class_name, course_id, teacher_id, schedule_day, schedule_time, schedule_start_date || null, computedEndDate || null, duration_months || null, room_number]);
        
        res.status(201).json(result.rows[0]);
    } catch (error) {
        console.error('Error creating class:', error);
        res.status(500).json({ error: 'Failed to create class' });
    }
});

/**
 * @route GET /api/admin/classes/:classId/attendance
 * @description Get attendance history for a class
 * @access Admin only
 */
router.get('/classes/:classId/attendance', async (req, res) => {
    try {
        const classId = req.params.classId;
        const result = await pool.query(`
            SELECT a.id, a.date, a.status, a.time, s.student_id, u.full_name as student_name,
                   co.course_name, c.class_name, tuser.full_name as teacher_name
            FROM attendance a
            JOIN students s ON a.student_id = s.id
            JOIN users u ON s.user_id = u.id
            JOIN classes c ON a.class_id = c.id
            JOIN courses co ON c.course_id = co.id
            JOIN teachers t ON c.teacher_id = t.id
            JOIN users tuser ON t.user_id = tuser.id
            WHERE a.class_id = $1
            ORDER BY a.date DESC, a.time DESC
        `, [classId]);
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching class attendance:', error);
        res.status(500).json({ error: 'Failed to fetch attendance' });
    }
});

/**
 * @route GET /api/admin/students/:studentId/attendance
 * @description Get attendance history for a student by student identifier
 * @access Admin only
 */
router.get('/students/:studentId/attendance', async (req, res) => {
    try {
        const studentId = req.params.studentId;
        const result = await pool.query(`
            SELECT a.id, a.date, a.status, a.time, c.class_name, co.course_name, tuser.full_name as teacher_name
            FROM attendance a
            JOIN students s ON a.student_id = s.id
            JOIN users u ON s.user_id = u.id
            JOIN classes c ON a.class_id = c.id
            JOIN courses co ON c.course_id = co.id
            JOIN teachers t ON c.teacher_id = t.id
            JOIN users tuser ON t.user_id = tuser.id
            WHERE s.student_id = $1
            ORDER BY a.date DESC, a.time DESC
        `, [studentId]);
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching student attendance:', error);
        res.status(500).json({ error: 'Failed to fetch student attendance' });
    }
});

/**
 * @route GET /api/admin/attendance-report
 * @description Get attendance report filtered by course, class, student, or date range
 * @access Admin only
 */
router.get('/attendance-report', async (req, res) => {
    try {
        const { courseId, classId, studentId, fromDate, toDate } = req.query;
        const params = [];
        let query = `
            SELECT a.id, a.date, a.time, a.status,
                   c.id as class_id, c.class_name, co.course_name,
                   s.student_id, u.full_name as student_name,
                   tuser.full_name as teacher_name
            FROM attendance a
            JOIN classes c ON a.class_id = c.id
            JOIN courses co ON c.course_id = co.id
            JOIN students s ON a.student_id = s.id
            JOIN users u ON s.user_id = u.id
            JOIN teachers t ON c.teacher_id = t.id
            JOIN users tuser ON t.user_id = tuser.id
            WHERE 1 = 1
        `;

        if (courseId) {
            params.push(courseId);
            query += ` AND co.id = $${params.length}`;
        }
        if (classId) {
            params.push(classId);
            query += ` AND c.id = $${params.length}`;
        }
        if (studentId) {
            params.push(studentId);
            query += ` AND s.student_id = $${params.length}`;
        }
        if (fromDate) {
            params.push(fromDate);
            query += ` AND a.date >= $${params.length}`;
        }
        if (toDate) {
            params.push(toDate);
            query += ` AND a.date <= $${params.length}`;
        }

        query += ` ORDER BY a.date DESC, a.time DESC`;
        const result = await pool.query(query, params);
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching attendance report:', error);
        res.status(500).json({ error: 'Failed to fetch attendance report' });
    }
});

/**
 * @route GET /api/admin/classes/:classId/schedule
 * @description Get expected schedule dates for a class during its assigned duration
 * @access Admin only
 */
router.get('/classes/:classId/schedule', async (req, res) => {
    try {
        const classId = req.params.classId;
        const result = await pool.query(`
            SELECT schedule_day, schedule_start_date, schedule_end_date
            FROM classes
            WHERE id = $1
        `, [classId]);

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Class not found' });
        }

        const { schedule_day, schedule_start_date, schedule_end_date } = result.rows[0];
        if (!schedule_day || !schedule_start_date || !schedule_end_date) {
            return res.status(400).json({ error: 'Schedule start date, end date, and day are required to generate class schedule' });
        }

        const scheduleDates = [];
        const weekdayMap = {
            sunday: 0,
            monday: 1,
            tuesday: 2,
            wednesday: 3,
            thursday: 4,
            friday: 5,
            saturday: 6
        };
        const targetWeekday = weekdayMap[schedule_day.toLowerCase()];
        if (typeof targetWeekday !== 'number') {
            return res.status(400).json({ error: 'Invalid schedule day' });
        }

        let current = new Date(schedule_start_date);
        const end = new Date(schedule_end_date);
        while (current <= end) {
            if (current.getDay() === targetWeekday) {
                scheduleDates.push(current.toISOString().split('T')[0]);
                current.setDate(current.getDate() + 7);
            } else {
                current.setDate(current.getDate() + 1);
            }
        }

        res.json({ scheduleDates });
    } catch (error) {
        console.error('Error fetching class schedule:', error);
        res.status(500).json({ error: 'Failed to fetch class schedule' });
    }
});

/**
 * @route POST /api/admin/enroll-student
 * @description Enroll a student in a class
 * @access Admin only
 */
router.post('/enroll-student', async (req, res) => {
    try {
        const { class_id, student_id } = req.body;
        
        if (!class_id || !student_id) {
            return res.status(400).json({ error: 'Class ID and student ID are required' });
        }
        
        const result = await pool.query(`
            INSERT INTO class_enrollment (class_id, student_id)
            VALUES ($1, $2)
            ON CONFLICT (class_id, student_id) DO NOTHING
            RETURNING *
        `, [class_id, student_id]);
        
        if (result.rows.length === 0) {
            return res.status(409).json({ error: 'Student already enrolled in this class' });
        }
        
        res.status(201).json({ success: true, message: 'Student enrolled successfully' });
    } catch (error) {
        console.error('Error enrolling student:', error);
        res.status(500).json({ error: 'Failed to enroll student' });
    }
});

/**
 * @route GET /api/admin/teachers
 * @description Get all teachers
 * @access Admin only
 */
router.get('/teachers', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT t.id, u.id as user_id, u.email, u.full_name, t.department
            FROM teachers t
            JOIN users u ON t.user_id = u.id
            ORDER BY u.full_name
        `);
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching teachers:', error);
        res.status(500).json({ error: 'Failed to fetch teachers' });
    }
});

/**
 * @route GET /api/admin/students
 * @description Get all students
 * @access Admin only
 */
router.get('/students', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT s.id, u.id as user_id, u.email, s.student_id, u.full_name
            FROM students s
            JOIN users u ON s.user_id = u.id
            ORDER BY u.full_name
        `);
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching students:', error);
        res.status(500).json({ error: 'Failed to fetch students' });
    }
});

module.exports = router;