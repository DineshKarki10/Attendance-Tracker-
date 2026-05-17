const { pool } = require('../database/db');

/**
 * Get teacher dashboard data
 */
async function getTeacherDashboard(req, res) {
    try {
        const userId = req.user.userId;
        
        // Get teacher info
        const teacherResult = await pool.query(`
            SELECT t.id, u.full_name, t.department
            FROM teachers t
            JOIN users u ON t.user_id = u.id
            WHERE u.id = $1
        `, [userId]);
        
        if (teacherResult.rows.length === 0) {
            return res.status(404).json({ error: 'Teacher record not found' });
        }
        
        const teacher = teacherResult.rows[0];
        
        // Get classes taught by this teacher
        const classesResult = await pool.query(`
            SELECT c.id, c.class_name, c.schedule_day, c.schedule_time, c.schedule_start_date,
                   c.schedule_end_date, c.duration_months, c.room_number,
                   co.course_name, co.course_code
            FROM classes c
            JOIN courses co ON c.course_id = co.id
            WHERE c.teacher_id = $1
            ORDER BY c.schedule_day, c.schedule_time
        `, [teacher.id]);
        
        // Get today's attendance count
        const attendanceResult = await pool.query(`
            SELECT COUNT(*) as count
            FROM attendance
            WHERE date = CURRENT_DATE
            AND class_id IN (SELECT id FROM classes WHERE teacher_id = $1)
        `, [teacher.id]);

        const studentsResult = await pool.query(`
            SELECT COUNT(DISTINCT ce.student_id) as count
            FROM class_enrollment ce
            JOIN classes c ON ce.class_id = c.id
            WHERE c.teacher_id = $1
        `, [teacher.id]);

        const attendanceStatsResult = await pool.query(`
            SELECT 
                COUNT(*) as total,
                SUM(CASE WHEN status = 'present' THEN 1 ELSE 0 END) as present,
                SUM(CASE WHEN status = 'absent' THEN 1 ELSE 0 END) as absent,
                SUM(CASE WHEN status = 'late' THEN 1 ELSE 0 END) as late
            FROM attendance
            WHERE class_id IN (SELECT id FROM classes WHERE teacher_id = $1)
        `, [teacher.id]);

        const stats = attendanceStatsResult.rows[0];
        const totalAttendance = parseInt(stats.total) || 0;
        const presentCount = parseInt(stats.present) || 0;
        const attendancePercentage = totalAttendance > 0 ? Math.round((presentCount / totalAttendance) * 100) : 0;
        
        res.json({
            teacher: {
                id: teacher.id,
                name: teacher.full_name,
                department: teacher.department
            },
            classes: classesResult.rows,
            todayAttendanceCount: parseInt(attendanceResult.rows[0].count),
            totalClasses: classesResult.rows.length,
            totalStudents: parseInt(studentsResult.rows[0].count) || 0,
            attendanceSummary: {
                totalRecords: totalAttendance,
                present: presentCount,
                absent: parseInt(stats.absent) || 0,
                late: parseInt(stats.late) || 0,
                percentage: attendancePercentage
            }
        });
    } catch (error) {
        console.error('Error fetching teacher dashboard:', error);
        res.status(500).json({ error: 'Failed to fetch dashboard data' });
    }
}

/**
 * Get classes for a teacher
 */
async function getTeacherClasses(req, res) {
    try {
        const userId = req.user.userId;
        
        const result = await pool.query(`
            SELECT t.id as teacher_id, c.id, c.class_name, c.schedule_day,
                   c.schedule_time, c.room_number, co.course_name, co.course_code,
                   COUNT(ce.id) as student_count
            FROM classes c
            JOIN courses co ON c.course_id = co.id
            JOIN teachers t ON c.teacher_id = t.id
            LEFT JOIN class_enrollment ce ON ce.class_id = c.id
            WHERE t.user_id = $1
            GROUP BY t.id, c.id, co.course_name, co.course_code
            ORDER BY c.schedule_day, c.schedule_time
        `, [userId]);
        
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching teacher classes:', error);
        res.status(500).json({ error: 'Failed to fetch classes' });
    }
}

/**
 * Get attendance report for teacher's classes
 */
async function getTeacherAttendanceReport(req, res) {
    try {
        const userId = req.user.userId;
        const { classId, fromDate, toDate } = req.query;

        const teacherResult = await pool.query(`
            SELECT id FROM teachers WHERE user_id = $1
        `, [userId]);
        if (teacherResult.rows.length === 0) {
            return res.status(404).json({ error: 'Teacher record not found' });
        }

        const teacherId = teacherResult.rows[0].id;
        const params = [teacherId];
        let query = `
            SELECT a.id, a.date, a.time, a.status,
                   c.id as class_id, c.class_name, co.course_name,
                   s.student_id, u.full_name as student_name
            FROM attendance a
            JOIN classes c ON a.class_id = c.id
            JOIN courses co ON c.course_id = co.id
            JOIN students s ON a.student_id = s.id
            JOIN users u ON s.user_id = u.id
            WHERE c.teacher_id = $1
        `;

        if (classId) {
            params.push(classId);
            query += ` AND c.id = $${params.length}`;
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
        console.error('Error fetching teacher attendance report:', error);
        res.status(500).json({ error: 'Failed to fetch attendance report' });
    }
}

/**
 * Mark attendance for a class
 */
async function markAttendance(req, res) {
    const client = await pool.connect();
    
    try {
        const { classId, attendance, date } = req.body;
        const userId = req.user.userId;
        
        if (!classId || !attendance || !Array.isArray(attendance)) {
            return res.status(400).json({ error: 'Class ID and attendance array required' });
        }

        const classResult = await pool.query(`
            SELECT c.schedule_time
            FROM classes c
            JOIN teachers t ON c.teacher_id = t.id
            WHERE c.id = $1 AND t.user_id = $2
        `, [classId, userId]);

        if (classResult.rows.length === 0) {
            return res.status(403).json({ error: 'Not authorized to mark attendance for this class' });
        }

        const scheduleTime = classResult.rows[0].schedule_time;
        const attendanceDate = date ? new Date(date) : new Date();
        const attendanceDateValue = attendanceDate.toISOString().split('T')[0];

        const enrolledStudentsResult = await pool.query(`
            SELECT student_id FROM class_enrollment WHERE class_id = $1
        `, [classId]);
        const enrolledStudentIds = new Set(enrolledStudentsResult.rows.map(r => r.student_id));

        await client.query('BEGIN');
        
        for (const record of attendance) {
            const { studentId, status, arrivalTime } = record;
            if (!studentId) {
                await client.query('ROLLBACK');
                return res.status(400).json({ error: 'Each attendance record must include a studentId' });
            }

            if (!enrolledStudentIds.has(studentId)) {
                await client.query('ROLLBACK');
                return res.status(400).json({ error: `Student ${studentId} is not enrolled in this class` });
            }

            let finalStatus = status || 'present';
            let timeValue = arrivalTime || new Date().toTimeString().split(' ')[0];

            if (!['present', 'absent', 'late'].includes(finalStatus)) {
                await client.query('ROLLBACK');
                return res.status(400).json({ error: 'Invalid attendance status' });
            }

            if (finalStatus !== 'absent' && scheduleTime) {
                const [scheduledHours, scheduledMinutes] = scheduleTime.split(':').map(Number);
                const scheduleInMinutes = scheduledHours * 60 + scheduledMinutes;
                const [arrivalHours, arrivalMinutes] = timeValue.split(':').map(Number);
                const arrivalInMinutes = arrivalHours * 60 + arrivalMinutes;
                const lateThreshold = scheduleInMinutes + 15;

                if (arrivalInMinutes > lateThreshold) {
                    finalStatus = 'late';
                } else {
                    finalStatus = 'present';
                }
            }

            await client.query(`
                INSERT INTO attendance (class_id, student_id, date, time, status, marked_by)
                VALUES ($1, $2, $3, $4, $5, $6)
                ON CONFLICT (class_id, student_id, date)
                DO UPDATE SET status = EXCLUDED.status, time = EXCLUDED.time, marked_by = EXCLUDED.marked_by
            `, [classId, studentId, attendanceDateValue, timeValue, finalStatus, userId]);
        }
        
        await client.query('COMMIT');
        res.json({ success: true, message: 'Attendance marked successfully' });
        
    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Error marking attendance:', error);
        res.status(500).json({ error: 'Failed to mark attendance' });
    } finally {
        client.release();
    }
}

/**
 * Get students in a class
 */
async function getClassStudents(req, res) {
    try {
        const classId = req.params.classId;
        
        const result = await pool.query(`
            SELECT s.id, s.student_id, u.full_name, u.email
            FROM students s
            JOIN users u ON s.user_id = u.id
            JOIN class_enrollment ce ON s.id = ce.student_id
            WHERE ce.class_id = $1
            ORDER BY u.full_name
        `, [classId]);
        
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching class students:', error);
        res.status(500).json({ error: 'Failed to fetch students' });
    }
}

/**
 * Get attendance history for a class
 */
async function getClassAttendance(req, res) {
    try {
        const classId = req.params.classId;
        const limit = req.query.limit || 30;
        
        const result = await pool.query(`
            SELECT a.id, a.date, a.status, s.student_id, u.full_name, a.time
            FROM attendance a
            JOIN students s ON a.student_id = s.id
            JOIN users u ON s.user_id = u.id
            WHERE a.class_id = $1
            ORDER BY a.date DESC, a.time DESC
            LIMIT $2
        `, [classId, limit]);
        
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching attendance:', error);
        res.status(500).json({ error: 'Failed to fetch attendance' });
    }
}

module.exports = {
    getTeacherDashboard,
    getTeacherClasses,
    getTeacherAttendanceReport,
    markAttendance,
    getClassStudents,
    getClassAttendance
};