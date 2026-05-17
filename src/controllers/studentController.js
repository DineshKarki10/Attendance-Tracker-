const { pool } = require('../database/db');

/**
 * Get student dashboard data
 */
async function getStudentDashboard(req, res) {
    try {
        const userId = req.user.userId;
        
        // Get student info
        const studentResult = await pool.query(`
            SELECT s.id, s.student_id, u.full_name, u.email
            FROM students s
            JOIN users u ON s.user_id = u.id
            WHERE u.id = $1
        `, [userId]);
        
        if (studentResult.rows.length === 0) {
            return res.status(404).json({ error: 'Student record not found' });
        }
        
        const student = studentResult.rows[0];
        
        // Get enrolled classes
        const classesResult = await pool.query(`
            SELECT c.id, c.class_name, c.schedule_day, c.schedule_time, c.room_number,
                   co.course_name, co.course_code, u.full_name as teacher_name
            FROM classes c
            JOIN courses co ON c.course_id = co.id
            JOIN teachers t ON c.teacher_id = t.id
            JOIN users u ON t.user_id = u.id
            JOIN class_enrollment ce ON c.id = ce.class_id
            WHERE ce.student_id = $1
            ORDER BY c.schedule_day, c.schedule_time
        `, [student.id]);
        
        // Get attendance summary
        const attendanceSummary = await pool.query(`
            SELECT 
                COUNT(*) as total_classes,
                SUM(CASE WHEN status = 'present' THEN 1 ELSE 0 END) as present,
                SUM(CASE WHEN status = 'absent' THEN 1 ELSE 0 END) as absent,
                SUM(CASE WHEN status = 'late' THEN 1 ELSE 0 END) as late
            FROM attendance
            WHERE student_id = $1
        `, [student.id]);
        
        const summary = attendanceSummary.rows[0];
        const attendancePercentage = summary.total_classes > 0 
            ? Math.round((parseInt(summary.present) / parseInt(summary.total_classes)) * 100) 
            : 0;
        
        res.json({
            student: {
                id: student.id,
                studentId: student.student_id,
                name: student.full_name,
                email: student.email
            },
            enrolledClasses: classesResult.rows,
            attendanceSummary: {
                totalClasses: parseInt(summary.total_classes),
                present: parseInt(summary.present) || 0,
                absent: parseInt(summary.absent) || 0,
                late: parseInt(summary.late) || 0,
                percentage: attendancePercentage
            }
        });
    } catch (error) {
        console.error('Error fetching student dashboard:', error);
        res.status(500).json({ error: 'Failed to fetch dashboard data' });
    }
}

/**
 * Get student's enrolled classes
 */
async function getStudentClasses(req, res) {
    try {
        const userId = req.user.userId;
        
        const result = await pool.query(`
            SELECT c.id, c.class_name, c.schedule_day, c.schedule_time, c.room_number,
                   co.course_name, co.course_code, u.full_name as teacher_name,
                   t.department
            FROM classes c
            JOIN courses co ON c.course_id = co.id
            JOIN teachers t ON c.teacher_id = t.id
            JOIN users u ON t.user_id = u.id
            JOIN class_enrollment ce ON c.id = ce.class_id
            JOIN students s ON ce.student_id = s.id
            WHERE s.user_id = $1
            ORDER BY c.schedule_day, c.schedule_time
        `, [userId]);
        
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching student classes:', error);
        res.status(500).json({ error: 'Failed to fetch classes' });
    }
}

/**
 * Get student's attendance records
 */
async function getStudentAttendance(req, res) {
    try {
        const userId = req.user.userId;
        const limit = req.query.limit || 50;
        const classId = req.query.classId; // Optional filter by class
        
        let query = `
            SELECT a.id, a.date, a.status, a.time, c.class_name, 
                   co.course_name, u.full_name as teacher_name
            FROM attendance a
            JOIN students s ON a.student_id = s.id
            JOIN classes c ON a.class_id = c.id
            JOIN courses co ON c.course_id = co.id
            JOIN teachers t ON c.teacher_id = t.id
            JOIN users u ON t.user_id = u.id
            WHERE s.user_id = $1
        `;
        
        const params = [userId];
        
        if (classId) {
            query += ` AND c.id = $${params.length + 1}`;
            params.push(classId);
        }
        
        query += ` ORDER BY a.date DESC, a.time DESC LIMIT $${params.length + 1}`;
        params.push(limit);
        
        const result = await pool.query(query, params);
        
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching student attendance:', error);
        res.status(500).json({ error: 'Failed to fetch attendance records' });
    }
}

/**
 * Get attendance statistics for a student
 */
async function getAttendanceStats(req, res) {
    try {
        const userId = req.user.userId;
        const classId = req.params.classId;
        
        const result = await pool.query(`
            SELECT 
                COUNT(*) as total_classes,
                SUM(CASE WHEN status = 'present' THEN 1 ELSE 0 END) as present,
                SUM(CASE WHEN status = 'absent' THEN 1 ELSE 0 END) as absent,
                SUM(CASE WHEN status = 'late' THEN 1 ELSE 0 END) as late
            FROM attendance a
            JOIN students s ON a.student_id = s.id
            WHERE s.user_id = $1 AND a.class_id = $2
        `, [userId, classId]);
        
        const stats = result.rows[0];
        const total = parseInt(stats.total_classes) || 0;
        const percentage = total > 0 
            ? Math.round((parseInt(stats.present) / total) * 100) 
            : 0;
        
        res.json({
            total: total,
            present: parseInt(stats.present) || 0,
            absent: parseInt(stats.absent) || 0,
            late: parseInt(stats.late) || 0,
            attendancePercentage: percentage
        });
    } catch (error) {
        console.error('Error fetching attendance stats:', error);
        res.status(500).json({ error: 'Failed to fetch statistics' });
    }
}

module.exports = {
    getStudentDashboard,
    getStudentClasses,
    getStudentAttendance,
    getAttendanceStats
};