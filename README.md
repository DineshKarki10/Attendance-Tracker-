# Attendance Tracker

A complete attendance management system built with Node.js, Express, and PostgreSQL (NeonDB).

## Features

- Role-based authentication (Admin, Teacher, Student)
- Course and class management
- Attendance tracking
- User management
- Modern web interface

## Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Database Setup:**
   - Create a new database in [NeonDB](https://neon.tech)
   - Copy the connection string
   - Update `.env` file with your DATABASE_URL

3. **Environment Variables:**
   - `DATABASE_URL`: Your NeonDB connection string
   - `JWT_SECRET`: A secure random string for JWT tokens
   - `PORT`: Server port (default 5000)

4. **Run the application:**
   ```bash
   npm start
   ```

5. **Access the application:**
   - Open http://localhost:5000 in your browser
   - Default admin login: admin@school.com / admin123

## API Endpoints

### Authentication
- `POST /api/auth/login` - User login
- `POST /api/auth/register` - Register new user (Admin only)

### Admin Routes
- `GET /api/admin/dashboard` - Admin dashboard
- `GET /api/admin/users` - List all users
- `GET /api/admin/courses` - List all courses
- `POST /api/admin/courses` - Create new course

## Database Schema

The application automatically creates the following tables:
- `users` - User accounts
- `students` - Student-specific data
- `teachers` - Teacher-specific data
- `courses` - Course information
- `classes` - Class instances
- `class_enrollment` - Student-class relationships
- `attendance` - Attendance records

## Troubleshooting

If the application fails to start:
1. Check your NeonDB connection string
2. Ensure the database is active (not paused)
3. Verify network connectivity to NeonDB
4. Check the console for specific error messages

## Development

For development mode with auto-restart:
```bash
npm run dev
```