const { Pool } = require('pg');
const bcrypt = require('bcryptjs');

// Ensure environment variables are loaded
if (!process.env.DATABASE_URL) {
    console.error('❌ DATABASE_URL not set in environment variables');
    process.exit(1);
}

console.log('📝 Connecting to database...');
console.log('🔌 Connection string:', process.env.DATABASE_URL.split('@')[1]); // Log only the host part for security

// Create connection pool - manages multiple database connections
// A pool reuses connections instead of creating new ones each time
const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: true, // Simplified SSL for NeonDB
    max: 10,              // Reduced max connections
    idleTimeoutMillis: 30000,  // Close idle connections after 30 seconds
    connectionTimeoutMillis: 10000, // Increased timeout to 10 seconds for cloud database
});

// Test database connection
async function testConnection() {
    try {
        const client = await pool.connect();
        console.log('✅ Database connected successfully');
        client.release(); // Release connection back to pool
        return true;
    } catch (error) {
        console.error('❌ Database connection failed:', error.message || error);
        console.error('Full error:', error);
        return false;
    }
}

// Helper function to run queries (automatically handles connection)
async function query(text, params) {
    const start = Date.now();
    const client = await pool.connect();
    try {
        const result = await client.query(text, params);
        const duration = Date.now() - start;
        console.log('Executed query:', { text, duration, rows: result.rowCount });
        return result;
    } finally {
        client.release(); // ALWAYS release connection back to pool
    }
}

// Initialize database tables
async function initDatabase() {
    const client = await pool.connect();
    try {
        await client.query('BEGIN'); // Start transaction (all or nothing)
        
        // --- CREATE TABLES ---
        
        // 1. USERS table - stores login credentials for everyone
        await client.query(`
            CREATE TABLE IF NOT EXISTS users (
                id SERIAL PRIMARY KEY,
                email VARCHAR(255) UNIQUE NOT NULL,
                password_hash TEXT NOT NULL,
                role VARCHAR(20) CHECK (role IN ('admin', 'teacher', 'student')) NOT NULL,
                full_name VARCHAR(255) NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);
        console.log('✅ Users table created');
        
        // 2. STUDENTS table - student-specific info
        // student_id is what students use to login (like roll number)
        await client.query(`
            CREATE TABLE IF NOT EXISTS students (
                id SERIAL PRIMARY KEY,
                user_id INTEGER UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                student_id VARCHAR(50) UNIQUE NOT NULL,
                class_id INTEGER,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);
        console.log('✅ Students table created');
        
        // 3. TEACHERS table - teacher-specific info
        await client.query(`
            CREATE TABLE IF NOT EXISTS teachers (
                id SERIAL PRIMARY KEY,
                user_id INTEGER UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                department VARCHAR(100),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);
        console.log('✅ Teachers table created');
        
        // 4. COURSES table - courses created by admin
        await client.query(`
            CREATE TABLE IF NOT EXISTS courses (
                id SERIAL PRIMARY KEY,
                course_name VARCHAR(255) NOT NULL,
                course_code VARCHAR(50) UNIQUE NOT NULL,
                description TEXT,
                duration_minutes INTEGER,
                admin_id INTEGER NOT NULL REFERENCES users(id),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);
        await client.query(`
            ALTER TABLE courses
            ADD COLUMN IF NOT EXISTS duration_minutes INTEGER;
        `);
        console.log('✅ Courses table created');
        
        // 5. CLASSES table - specific instances of courses
        // Example: "CS101 - Monday 9AM" is a class of "Programming 101" course
        await client.query(`
            CREATE TABLE IF NOT EXISTS classes (
                id SERIAL PRIMARY KEY,
                class_name VARCHAR(255) NOT NULL,
                course_id INTEGER NOT NULL REFERENCES courses(id),
                teacher_id INTEGER NOT NULL REFERENCES teachers(id),
                schedule_day VARCHAR(20),
                schedule_time TIME,
                schedule_start_date DATE,
                schedule_end_date DATE,
                duration_months INTEGER,
                room_number VARCHAR(50),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);
        console.log('✅ Classes table created');
        
        await client.query(`
            ALTER TABLE classes
            ADD COLUMN IF NOT EXISTS schedule_start_date DATE,
            ADD COLUMN IF NOT EXISTS schedule_end_date DATE,
            ADD COLUMN IF NOT EXISTS duration_months INTEGER;
        `);
        
        // 6. CLASS_ENROLLMENT - which students are in which class (many-to-many)
        await client.query(`
            CREATE TABLE IF NOT EXISTS class_enrollment (
                id SERIAL PRIMARY KEY,
                class_id INTEGER NOT NULL REFERENCES classes(id),
                student_id INTEGER NOT NULL REFERENCES students(id),
                enrolled_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                UNIQUE(class_id, student_id)  -- Prevents duplicate enrollment
            )
        `);
        console.log('✅ Class enrollment table created');
        
        // 7. ATTENDANCE table - daily attendance records
        // UNIQUE constraint prevents marking same student twice for same class on same day
        await client.query(`
            CREATE TABLE IF NOT EXISTS attendance (
                id SERIAL PRIMARY KEY,
                class_id INTEGER NOT NULL REFERENCES classes(id),
                student_id INTEGER NOT NULL REFERENCES students(id),
                date DATE NOT NULL,
                time TIME NOT NULL,
                status VARCHAR(10) CHECK (status IN ('present', 'absent', 'late')) NOT NULL,
                marked_by INTEGER NOT NULL REFERENCES users(id),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                UNIQUE(class_id, student_id, date)
            )
        `);
        console.log('✅ Attendance table created');
        
        // --- CREATE INDEXES ---
        // Indexes speed up queries on frequently searched columns
        await client.query(`
            CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
            CREATE INDEX IF NOT EXISTS idx_attendance_date ON attendance(date);
            CREATE INDEX IF NOT EXISTS idx_attendance_class ON attendance(class_id);
            CREATE INDEX IF NOT EXISTS idx_students_student_id ON students(student_id);
        `);
        console.log('✅ Indexes created');
        
        await client.query('COMMIT'); // Save all changes
        console.log('✅ Database tables created successfully');
        
        // Create default admin user
        await createAdminUser(client);
        
        // Seed sample data
        await seedSampleData();
        
    } catch (error) {
        await client.query('ROLLBACK'); // Undo all changes if error occurred
        console.error('❌ Database initialization failed:', error);
        throw error;
    } finally {
        client.release(); // Always release connection
    }
}

// Create admin user if it doesn't exist
async function createAdminUser(client) {
    // Check if any admin exists
    const adminCheck = await client.query(
        'SELECT id FROM users WHERE role = $1 LIMIT 1',
        ['admin']
    );
    
    if (adminCheck.rows.length === 0) {
        // Hash password - NEVER store plain text passwords!
        // 10 is the number of salt rounds (higher = more secure but slower)
        const hashedPassword = await bcrypt.hash('admin123', 10);
        
        await client.query(
            `INSERT INTO users (email, password_hash, role, full_name)
             VALUES ($1, $2, $3, $4)`,
            ['admin@school.com', hashedPassword, 'admin', 'System Administrator']
        );
        console.log('✅ Admin user created. Email: admin@school.com, Password: admin123');
    } else {
        console.log('ℹ️ Admin user already exists');
    }
}

// Seed sample data for testing
async function seedSampleData() {
    try {
        console.log('ℹ️ Sample data seeding disabled - only admin user available');
        return;
    } catch (error) {
        console.error('⚠️ Error seeding sample data:', error.message);
        // Don't throw error - seeding is optional
    }
}

// Export functions for other files to use
module.exports = {
    pool,
    query,
    testConnection,
    initDatabase
};