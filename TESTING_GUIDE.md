# Attendance Tracker - Complete Testing Guide

## ✅ Server Status
Your Attendance Tracker application is now **fully functional** and running on **http://localhost:5000**

---

## 🚀 Quick Start

### Access the Application
- **Main URL**: http://localhost:5000
- **Dashboard**: http://localhost:5000/dashboard.html
- **Health Check**: http://localhost:5000/health

---

## 👥 User Roles & Functionality

### Initial Setup
The system starts with **only the Admin account**. The admin must create all users (teachers and students) before they can use the system.

### 1. **ADMIN** - Full System Control

#### Admin Credentials
```
Email: admin@school.com
Password: admin123
```

#### Admin Capabilities:
- ✅ **Dashboard**: View system statistics (total users, students, teachers, courses, classes)
- ✅ **Create Users**: Create teachers, students, and other admins
- ✅ **Course Management**: Create and manage courses
- ✅ **Class Management**: Create and manage classes with duration-based scheduling
- ✅ **Student Assignment**: Assign/enroll students in classes and courses
- ✅ **Teacher Assignment**: Assign teachers to courses and classes
- ✅ **Attendance Management**: View attendance history for any student or class
- ✅ **Attendance Reports**: Generate attendance reports by course, class, student, or date range

#### Admin API Endpoints:
```
GET    /api/admin/dashboard           - Get dashboard stats
GET    /api/admin/users               - List all users
GET    /api/admin/courses             - List all courses
POST   /api/admin/courses             - Create new course
GET    /api/admin/classes             - List all classes
POST   /api/admin/classes             - Create new class (with duration)
GET    /api/admin/classes/:classId/attendance - Get attendance history for a class
GET    /api/admin/students/:studentId/attendance - Get attendance history for a student
GET    /api/admin/attendance-report   - Get attendance report by course/class/student/date
GET    /api/admin/classes/:classId/schedule - Get expected class dates for assigned duration
GET    /api/admin/teachers            - List all teachers
GET    /api/admin/students            - List all students
POST   /api/admin/enroll-student      - Assign student to class
```

#### How to Test Admin Functions:
1. Login with admin credentials (admin@school.com / admin123)
2. Navigate to "Users" section and create:
   - **New Teacher**: Enter name, email, department, password
   - **New Student**: Enter name, student ID, email, password
3. Navigate to "Courses" section and add new courses
4. Navigate to "Classes" section and create classes with:
   - Course selection
   - Teacher assignment
   - Schedule day and time
   - Duration (1 month, 2 months, etc.)
   - Start date (system auto-calculates end date based on duration)
5. Enroll students in classes by selecting class and student
6. View attendance history and generate reports

---

### 2. **TEACHER** - Attendance & Class Management

#### How to Create Teacher Account:
1. Login as admin (admin@school.com / admin123)
2. Go to Users section → Create New User
3. Select role: "Teacher"
4. Enter name, email, department, and password
5. Teacher account is created and ready to use

#### Teacher Capabilities:
- ✅ **Dashboard**: View assigned classes and overall attendance summary
- ✅ **Class List**: View all assigned classes with schedule and duration info
- ✅ **Mark Attendance**: Record attendance for students with timestamps
- ✅ **Late Detection**: Automatic late marking for arrivals >15 minutes after schedule
- ✅ **Time Tracking**: System stores actual arrival time with each attendance record
- ✅ **View Students**: See all enrolled students in each class
- ✅ **Attendance History**: View past attendance records with timestamps and status
- ✅ **Attendance Analytics**: Access overall attendance statistics and breakdown

#### Teacher API Endpoints:
```
GET    /api/teacher/dashboard                 - Get dashboard overview
GET    /api/teacher/classes                   - List assigned classes
POST   /api/teacher/mark-attendance           - Record attendance with time and status
GET    /api/teacher/attendance-report         - Get attendance report across assigned classes
GET    /api/teacher/class/:classId/students   - Get students in a class
GET    /api/teacher/class/:classId/attendance - Get attendance history for a class
```

#### How to Test Teacher Functions:
1. Create a teacher account via admin panel
2. Logout and login as the teacher
3. View Dashboard - See assigned classes and overall attendance stats
4. Click on "Classes" to view all assigned classes with duration info
5. Click on a class to see enrolled students
6. Click "Mark Attendance" to:
   - Select each student
   - Record status (present/absent/late)
   - System automatically captures arrival time
   - Submit to save attendance
7. View attendance history showing all records with timestamps

---

### 3. **STUDENT** - View Classes & Attendance

#### How to Create Student Account:
1. Login as admin (admin@school.com / admin123)
2. Go to Users section → Create New User
3. Select role: "Student"
4. Enter name, student ID, email, and password
5. Student account is created and ready

#### Student Capabilities:
- ✅ **Dashboard**: View enrolled classes and overall attendance summary
- ✅ **Class List**: View all enrolled classes with teacher and schedule info
- ✅ **Attendance Records**: View personal attendance history with timestamps
- ✅ **Status Tracking**: Track present/absent/late records with times
- ✅ **Attendance Statistics**: Check attendance percentage and breakdown per class
- ✅ **Course-Specific View**: See attendance records for each enrolled course only

#### Student API Endpoints:
```
GET    /api/student/dashboard              - Get dashboard overview
GET    /api/student/classes                - List enrolled classes
GET    /api/student/attendance             - Get attendance records
GET    /api/student/attendance-stats/:classId - Get stats for specific class
```

#### How to Test Student Functions:
1. Create a student account via admin panel
2. Enroll the student in a class via admin panel
3. Logout and login as the student
4. View Dashboard - See enrolled classes and attendance summary
5. Click on "Classes" to view all enrolled courses
6. Click on "Attendance" to view complete history with timestamps
7. Check attendance statistics showing present/absent/late breakdown

---

## 📊 Initial Workflow

### Complete Setup from Scratch:
```
Step 1: Start with admin only
Step 2: Admin creates Teachers (via Users section)
Step 3: Admin creates Students (via Users section)
Step 4: Admin creates Courses (via Courses section)
Step 5: Admin creates Classes with:
        - Duration (e.g., 1 month, 3 months)
        - Schedule dates
        - Teacher assignment
Step 6: Admin enrolls Students in Classes
Step 7: Teachers login and mark attendance for their classes
Step 8: Students login and view their attendance history
```

### Example Admin Setup Flow:
```
1. Login: admin@school.com / admin123
2. Create Teacher #1 "John Smith" (john@school.com)
3. Create Student #1 "Alice" - ID: S001 (alice@school.com)
4. Create Student #2 "Bob" - ID: S002 (bob@school.com)
5. Create Course "Mathematics 101" (MATH101)
6. Create Class "MATH101-Monday":
   - Course: Mathematics 101
   - Teacher: John Smith
   - Day: Monday
   - Time: 09:00
   - Duration: 1 month
   - Start Date: Today
7. Enroll Student S001 (Alice) in MATH101-Monday
8. Enroll Student S002 (Bob) in MATH101-Monday
9. Logout
10. Login as John Smith (john@school.com)
11. View Dashboard → See MATH101-Monday class
12. Click on MATH101-Monday → See Alice and Bob
13. Click "Mark Attendance" → Mark them present/absent/late
14. Logout
15. Login as Alice (S001 / alice@school.com)
16. View Dashboard → See attendance summary
17. Click Attendance → See all marked records with timestamps
```

---

## 📊 Sample Data Status

**No sample data is pre-loaded. The system starts with only the admin user.**

To populate data:
1. Start the server
2. Login as admin
3. Create users (teachers, students)
4. Create courses
5. Create classes with duration and schedules
6. Enroll students in classes

---

## 🧪 Testing Scenarios

### Scenario 1: Complete Admin Setup with Two Teachers and Class
```
1. Login: admin@school.com / admin123
2. Users → Create Teacher: John Smith (john@school.com, password: john123)
3. Users → Create Teacher: Sarah Lee (sarah@school.com, password: sarah123)
4. Users → Create Student: Alice (alice@school.com, ID: S001, password: alice123)
5. Users → Create Student: Bob (bob@school.com, ID: S002, password: bob123)
6. Courses → Create Course: "Biology 101" (BIO101)
7. Classes → Create Class:
   - Name: BIO101-Morning
   - Course: Biology 101
   - Teacher: John Smith
   - Day: Monday
   - Time: 08:00
   - Duration: 2 months
   - Start Date: Today
8. Enroll Alice in BIO101-Morning
9. Enroll Bob in BIO101-Morning
```

### Scenario 2: Teacher Marks Attendance
```
1. Logout from admin
2. Login as John Smith (john@school.com / john123)
3. Dashboard → See BIO101-Morning class
4. Click BIO101-Morning → See Alice and Bob
5. Mark Attendance:
   - Alice: Present (arrives on time)
   - Bob: Late (arrives 20 minutes late)
6. System automatically marks:
   - Alice as "present" (within 15 min)
   - Bob as "late" (>15 min after 08:00)
7. Attendance records created with timestamps
```

### Scenario 3: Student Views Attendance
```
1. Logout from teacher
2. Login as Alice (S001 / alice@school.com / alice123)
3. Dashboard → See BIO101-Morning and attendance summary
4. Click Attendance → See marked record with timestamp
5. Check statistics showing present count
```

### Scenario 4: Generate Attendance Reports
```
1. Login as admin
2. Go to Attendance Report
3. Filter by:
   - Course: Biology 101
   - Date range: Last 7 days
   - Or specific student: Alice
4. View all attendance records with status and time
5. Can also view by specific class via:
   - Classes → Select class → View Attendance
```

---


## 🔐 Authentication Details

### Login Process:
1. Navigate to http://localhost:5000
2. Login with email (or student ID for students)
3. JWT token generated for 24 hours
4. Token stored in browser localStorage
5. Automatic redirect to dashboard

### Security Features:
- ✅ Password hashing with bcryptjs
- ✅ JWT-based authentication
- ✅ Role-based access control (RBAC)
- ✅ Secure token storage in browser
- ✅ 24-hour token expiration

---

## 📱 Frontend Interface

### Modern, Responsive Design Features:
- ✅ Bootstrap 5 framework
- ✅ Gradient design with smooth transitions
- ✅ Sidebar navigation with role-based menu items
- ✅ Modal forms for data entry
- ✅ Stats cards showing key metrics
- ✅ Dynamic field visibility based on user role
- ✅ Error handling with user-friendly messages
- ✅ Loading states and feedback

### Navigation:
- **Dashboard**: Main overview page
- **Courses**: Create and manage courses (Admin only)
- **Classes**: Manage class instances and enrollments
- **Attendance**: Mark or view attendance records
- **Users**: Manage user accounts (Admin only)
- **Logout**: Exit the application

---

## 🔄 API Testing with cURL

### Login Example:
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "emailOrStudentId": "admin@school.com",
    "password": "admin123"
  }'
```

### Get Admin Dashboard:
```bash
curl -X GET http://localhost:5000/api/admin/dashboard \
  -H "Authorization: Bearer <YOUR_JWT_TOKEN>"
```

### Get Teacher Classes:
```bash
curl -X GET http://localhost:5000/api/teacher/classes \
  -H "Authorization: Bearer <YOUR_JWT_TOKEN>"
```

### Get Student Dashboard:
```bash
curl -X GET http://localhost:5000/api/student/dashboard \
  -H "Authorization: Bearer <YOUR_JWT_TOKEN>"
```

### Mark Attendance (Teacher):
```bash
curl -X POST http://localhost:5000/api/teacher/mark-attendance \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <YOUR_JWT_TOKEN>" \
  -d '{
    "classId": 1,
    "attendance": [
      {"studentId": 1, "status": "present"},
      {"studentId": 2, "status": "absent"},
      {"studentId": 3, "status": "late"}
    ]
  }'
```

---

## 🐛 Troubleshooting

### Issue: Port 5000 Already in Use
**Solution**: Kill existing Node process
```powershell
Get-Process -Name node | Stop-Process -Force
npm start
```

### Issue: Database Connection Error
**Solution**: 
1. Verify NeonDB is active (not paused)
2. Check DATABASE_URL in .env file
3. Ensure internet connection is stable

### Issue: JWT Token Expired
**Solution**: 
1. Clear browser localStorage
2. Login again (new token will be generated)

### Issue: Attendance Not Marking
**Solution**:
1. Ensure student is enrolled in the class
2. Check teacher role and permissions
3. Verify classId and studentId are correct

---

## 📚 Database Schema

### Tables Created:
1. **users** - All user accounts (admin, teacher, student)
2. **students** - Student-specific information
3. **teachers** - Teacher-specific information
4. **courses** - Course definitions
5. **classes** - Class instances (course + teacher + schedule)
6. **class_enrollment** - Student-class relationships
7. **attendance** - Attendance records (date, time, status)

### Relationships:
- Students → Users (one-to-one)
- Teachers → Users (one-to-one)
- Courses → Users (many-to-one admin)
- Classes → Courses (many-to-one)
- Classes → Teachers (many-to-one)
- Class_Enrollment → Classes & Students (many-to-many)
- Attendance → Classes & Students (many-to-many)

---

## ✨ Features Summary

| Feature | Admin | Teacher | Student |
|---------|-------|---------|---------|
| View Dashboard | ✅ | ✅ | ✅ |
| Create/Manage Users | ✅ | ❌ | ❌ |
| Create Courses | ✅ | ❌ | ❌ |
| Create Classes | ✅ | ❌ | ❌ |
| Set Class Duration | ✅ | ❌ | ❌ |
| Enroll Students | ✅ | ❌ | ❌ |
| View Classes | ✅ | ✅ | ✅ |
| Mark Attendance | ❌ | ✅ | ❌ |
| View Attendance | ✅ | ✅ | ✅ |
| View Statistics | ✅ | ✅ | ✅ |
| Generate Reports | ✅ | ✅ | ❌ |
| Time Tracking | ✅ | ✅ | ✅ |
| Late Detection | ✅ | ✅ | ✅ |

---

## 🎯 Next Steps

1. **Start the server**: `npm run dev` (if not already running)
2. **Login to the application**: http://localhost:5000
3. **Test Admin setup**: Create courses, classes, and assign students
4. **Create Test Users**: Create teacher and student accounts
5. **Test Teacher functions**: Mark attendance for your test students
6. **Test Student functions**: View classes and attendance as a student
7. **Generate Reports**: View attendance history and statistics

---

## 📞 Support

For issues or questions:
1. Check the troubleshooting section above
2. Verify credentials and permissions
3. Check browser console for errors (F12)
4. Review server logs in terminal

---

## 🎉 You're All Set!

Your Attendance Tracker is fully operational with:
- ✅ Robust backend API
- ✅ Modern responsive frontend
- ✅ Complete role-based functionality
- ✅ NeonDB PostgreSQL integration
- ✅ Sample data for testing
- ✅ Comprehensive error handling

**Happy tracking!** 🎓