// Import required packages
const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');

// Load environment variables from .env file FIRST (before importing other modules)
dotenv.config();

const { testConnection, initDatabase } = require('./src/database/db');
const authRoutes = require('./src/routes/authRoutes');
const adminRoutes = require('./src/routes/adminRoutes');
const teacherRoutes = require('./src/routes/teacherRoutes');
const studentRoutes = require('./src/routes/studentRoutes');

// Create Express application
const app = express();

// --- MIDDLEWARE ---
// Middleware functions run before reaching routes
app.use(cors()); // Allows frontend to call our API from different port
app.use(express.json()); // Automatically parses JSON request bodies
app.use(express.static('public')); // Serve static files from public folder

// --- ROUTES ---
// Routes define API endpoints
app.use('/api/auth', authRoutes);      // Authentication routes (login, register)
app.use('/api/admin', adminRoutes);    // Admin-only routes
app.use('/api/teacher', teacherRoutes); // Teacher-only routes
app.use('/api/student', studentRoutes); // Student-only routes

// --- HEALTH CHECK ENDPOINT ---
// Used to verify if server and database are working
app.get('/health', async (req, res) => {
    try {
        const dbHealthy = await testConnection();
        res.json({
            status: 'OK',
            database: dbHealthy ? 'connected' : 'disconnected',
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        res.status(500).json({ status: 'ERROR', error: error.message });
    }
});

// --- ROOT ENDPOINT ---
app.get('/', (req, res) => {
    res.sendFile(__dirname + '/public/index.html');
});

// --- ERROR HANDLING MIDDLEWARE ---
app.use((err, req, res, next) => {
    console.error('❌ Error:', err);
    res.status(err.status || 500).json({
        error: err.message || 'Internal server error'
    });
});

// --- START SERVER FUNCTION ---
const PORT = process.env.PORT || 5000;

async function startServer() {
    try {
        // Test if database connection works
        const isConnected = await testConnection();
        if (!isConnected) {
            throw new Error('Could not connect to database');
        }
        
        // Create tables and seed admin user
        await initDatabase();
        
        // Start listening for requests
        const server = app.listen(PORT, () => {
            console.log('\n');
            console.log('╔════════════════════════════════════════════════════════════╗');
            console.log('║                                                            ║');
            console.log('║          ✅ ATTENDANCE TRACKER SERVER STARTED              ║');
            console.log('║                                                            ║');
            console.log('╠════════════════════════════════════════════════════════════╣');
            console.log('║                                                            ║');
            console.log(`║  🌐 Server URL: http://localhost:${PORT}${''.padEnd(14 - PORT.toString().length)}║`);
            console.log('║                                                            ║');
            console.log('╠════════════════════════════════════════════════════════════╣');
            console.log('║  📝 TEST CREDENTIALS:                                      ║');
            console.log('║                                                            ║');
            console.log('║  👨‍💼 Admin:                                               ║');
            console.log('║     Email: admin@school.com                                ║');
            console.log('║     Password: admin123                                     ║');
            console.log('║                                                            ║');
            console.log('║  👨‍🏫 Teacher Account (Create via Admin panel)            ║');
            console.log('║  👨‍🎓 Student Account (Create via Admin panel)             ║');
            console.log('║                                                            ║');
            console.log('╠════════════════════════════════════════════════════════════╣');
            console.log('║  🔗 USEFUL LINKS:                                          ║');
            console.log('║                                                            ║');
            console.log(`║  • Login/Home:  http://localhost:${PORT}${''.padEnd(14 - PORT.toString().length)}║`);
            console.log(`║  • Dashboard:   http://localhost:${PORT}/dashboard.html${''.padEnd(12 - PORT.toString().length)}║`);
            console.log(`║  • Health:      http://localhost:${PORT}/health${''.padEnd(17 - PORT.toString().length)}║`);
            console.log('║                                                            ║');
            console.log('╠════════════════════════════════════════════════════════════╣');
            console.log('║  📚 API ENDPOINTS:                                         ║');
            console.log('║                                                            ║');
            console.log('║  Authentication:                                           ║');
            console.log('║    POST   /api/auth/login                                  ║');
            console.log('║    POST   /api/auth/register                               ║');
            console.log('║                                                            ║');
            console.log('║  Admin:                                                    ║');
            console.log('║    GET    /api/admin/dashboard                             ║');
            console.log('║    GET    /api/admin/users                                 ║');
            console.log('║    GET    /api/admin/courses                               ║');
            console.log('║    POST   /api/admin/courses                               ║');
            console.log('║    GET    /api/admin/classes                               ║');
            console.log('║    POST   /api/admin/classes                               ║');
            console.log('║    GET    /api/admin/teachers                              ║');
            console.log('║    GET    /api/admin/students                              ║');
            console.log('║                                                            ║');
            console.log('║  Teacher:                                                  ║');
            console.log('║    GET    /api/teacher/dashboard                           ║');
            console.log('║    GET    /api/teacher/classes                             ║');
            console.log('║    POST   /api/teacher/mark-attendance                     ║');
            console.log('║                                                            ║');
            console.log('║  Student:                                                  ║');
            console.log('║    GET    /api/student/dashboard                           ║');
            console.log('║    GET    /api/student/classes                             ║');
            console.log('║    GET    /api/student/attendance                          ║');
            console.log('║                                                            ║');
            console.log('╠════════════════════════════════════════════════════════════╣');
            console.log(`║  Environment: ${(process.env.NODE_ENV || 'development').padEnd(44)}║`);
            console.log(`║  Database: ${('NeonDB (PostgreSQL)'.padEnd(48))}║`);
            console.log('║                                                            ║');
            console.log('╚════════════════════════════════════════════════════════════╝');
            console.log('\n');
        });
        
        // Handle server errors
        server.on('error', (error) => {
            console.error('❌ Server error:', error);
            process.exit(1);
        });
        
    } catch (error) {
        console.error('❌ Failed to start server:', error.message);
        process.exit(1); // Exit with error code
    }
}

// Handle uncaught errors
process.on('unhandledRejection', (reason, promise) => {
    console.error('❌ Unhandled Rejection at:', promise, 'reason:', reason);
});

process.on('uncaughtException', (error) => {
    console.error('❌ Uncaught Exception:', error);
    process.exit(1);
});

// Run the server
startServer();