import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import cookieParser from "cookie-parser";
import nodemailer from "nodemailer";
import dotenv from "dotenv";
dotenv.config();

// ----------------- Models -----------------
import Teacher from "./my-react-app/models/Teacher.js";
import Student from "./my-react-app/models/Student.js";
import Attendance from "./my-react-app/models/Attendance.js";
import Admin from "./my-react-app/models/Admin.js";
import Parent from "./my-react-app/models/Parent.js";

console.log(process.env.MONGO_URI)

const app = express();

// ----------------- Middleware -----------------
app.use(cors({ origin: "http://localhost:5173", credentials: true }));
app.use(express.json());
app.use(cookieParser());

// ----------------- DB Connection -----------------
mongoose.connect(process.env.MONGO_URI,{}).then(()=>{console.log("moongo db connect")}).catch((err)=>{console.error(err)})


// ----------------- Email Transport (Future Alerts) -----------------
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});


// export default studentJwt;
// ------------------  VERIFY ADMIN TOKEN ------------------
const adminJwt = (req, res, next) => {
  const token = req.cookies.adminToken;
  if (!token) return res.status(401).json({ message: "Unauthorized" });

  try {
    const decoded = jwt.verify(token, process.env.ADMIN_SECRET);
    req.adminId = decoded.id;
    next();
  } catch (err) {
    return res.status(403).json({ message: "Invalid or expired token" });
  }
};






const studentJwt = (req, res, next) => {
  try {
    let token;

    //  1. Pehle Authorization header me dekho
    if (req.headers.authorization && req.headers.authorization.startsWith("Bearer ")) {
      token = req.headers.authorization.split(" ")[1];
    }

    // 2. Agar header me nahi mila, to cookie me dekho
    else if (req.cookies && req.cookies.studentToken) {
      token = req.cookies.studentToken;
    }

    //  3. Agar dono me nahi mila → Unauthorized
    if (!token) {
      return res.status(401).json({ message: "Unauthorized — Token missing" });
    }

    //  4. Token verify karo
    const decoded = jwt.verify(token, process.env.STUDENT_SECRET);

    //  5. Token sahi hai → req.student me ID store karo
    req.student = decoded.id;

    next();
  } catch (err) {
    console.error("Student JWT Error:", err.message);
    return res.status(401).json({ message: "Invalid or expired token" });
  }
};

export default studentJwt;


// ---------------- Middleware ----------------
const parentJwt = (req, res, next) => {
  try {
    const token =
      req.cookies.parentToken ||
      req.header("Authorization")?.replace("Bearer ", "");
    if (!token) return res.status(401).json({ message: "Unauthorized" });

    const decoded = jwt.verify(token, process.env.PARENT_SECRET);
    req.parent = decoded.id;
    next();
  } catch (err) {
    res.status(401).json({ message: "Invalid or expired token" });
  }
};

// =====================================================
//  TEACHER AUTH
// =====================================================

 app.post("/api/teacher/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password)
      return res.status(400).json({ message: "All fields are required" });

    const existingTeacher = await Teacher.findOne({ email });
    if (existingTeacher)
      return res.status(400).json({ message: "Teacher already exists" });

    //  Don’t hash manually — model pre-save hook does it automatically
    const newTeacher = await Teacher.create({ name, email, password });

    res.status(201).json({
      message: "Teacher registered successfully",
      teacher: {
        id: newTeacher._id,
        name: newTeacher.name,
        email: newTeacher.email,
      },
    });
  } catch (err) {
    console.error("Teacher Register Error:", err);
    res.status(500).json({ message: "Server error during registration" });
  }
});

app.post("/api/teacher/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password)
      return res.status(400).json({ message: "Email and password required" });

    const teacher = await Teacher.findOne({ email });
    if (!teacher)
      return res.status(400).json({ message: "Invalid email or password" });

    const isMatch = await bcrypt.compare(password, teacher.password);
    if (!isMatch)
      return res.status(400).json({ message: "Invalid email or password" });

    const token = jwt.sign({ id: teacher._id }, process.env.TEACHER_SECRET, {
      expiresIn: "1d",
    });

    res.cookie("teacherToken", token, {
      httpOnly: true,
      sameSite: "lax",
    });

    res.status(200).json({
      message: "Login successful",
      teacher: {
        _id: teacher._id,
        name: teacher.name,
        email: teacher.email,
        className: teacher.className,
      },
    });
  } catch (err) {
    console.error("Teacher Login Error:", err);
    res.status(500).json({ message: "Server error during login" });
  }
});

//  GET /api/teacher/dashboard
app.get("/api/teacher/dashboard", async (req, res) => {
  try {
    const { teacherId } = req.query;
    let { date } = req.query;

    // ✅ India timezone date (always correct)
    const todayIST = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
    if (!date) date = todayIST;

    const teacher = await Teacher.findById(teacherId);
    if (!teacher) return res.status(404).json({ message: "Teacher not found" });

    const students = await Student.find({ teacher: teacherId }).select("-password");

    const attendance = await Attendance.find({ date, teacher: teacherId })
      .populate("student", "name rollNo className")
      .populate("markedBy", "name")
      .lean();

    res.json({
      teacher,
      students,
      attendance: attendance.map((a) => ({
        ...a,
        date: new Date(a.date).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }),
      })),
      date,
    });
  } catch (err) {
    console.error("Teacher Dashboard Error:", err);
    res.status(500).json({ message: "Error loading dashboard" });
  }
});


app.get("/api/attendance/monthly-calendar", async (req, res) => {
  try {
    const { teacherId, classId, className, month, year } = req.query;

    if (!teacherId || !(classId || className) || !month || !year) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    const m = Number(month);
    const y = Number(year);
    if (isNaN(m) || isNaN(y) || m < 1 || m > 12) {
      return res.status(400).json({ message: "Invalid month or year" });
    }

    // All days in month (IST)
    const daysInMonth = new Date(y, m, 0).getDate();
    const allDates = [];
    for (let d = 1; d <= daysInMonth; d++) {
      const utc = new Date(Date.UTC(y, m - 1, d));
      const ist = new Date(utc.getTime() + 5.5 * 60 * 60 * 1000);
      allDates.push(ist.toISOString().split("T")[0]);
    }

    // Students under teacher (classId OR className)
    const students = await Student.find({
      teacher: teacherId,
      $or: [
        classId ? { classId } : null,
        className ? { className } : null
      ].filter(Boolean)
    });

    const report = [];

    for (const student of students) {
      const records = await Attendance.find({
        student: student._id,
        date: { $in: allDates },
      });

      const attendanceMap = {};
      allDates.forEach(d => (attendanceMap[d] = ""));

      records.forEach(rec => {
        const dateKey =
          typeof rec.date === "string"
            ? rec.date
            : new Date(rec.date).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
        attendanceMap[dateKey] = rec.present ? "P" : "A";
      });

      report.push({
        name: student.name,
        rollNo: student.rollNo,
        attendance: attendanceMap,
      });
    }

    res.json({ allDates, report, month: m, year: y });
  } catch (err) {
    console.error("Calendar fetch error:", err);
    res.status(500).json({ message: "Error generating calendar report", error: err.message });
  }
});



// // LOGOUT
 app.post("/api/teacher/logout", (req, res) => {
   res.clearCookie("teacherToken");
   res.json({ message: "Logged out" });
 });

// VERIFY AUTH (teacher/me)
 app.get("/api/teacher/me", async (req, res) => {
   try {
     const token = req.cookies.teacherToken;
     if (!token) return res.status(401).json({ message: "Unauthorized" });
     const decoded = jwt.verify(token, process.env.TEACHER_SECRET);
    const teacher = await Teacher.findById(decoded.id).select("-password");
   res.json({ teacher });
   } catch {
     res.status(500).json({ message: "Auth failed" });
   }
 });


app.get("/api/teacher/attendance", async (req, res) => {
  try {
    const { teacherId } = req.query;
    if (!teacherId) return res.status(400).json({ message: "Teacher ID required" });

    const records = await Attendance.find({ markedBy: teacherId })
      .populate("student", "name rollNo className")
      .populate("markedBy", "name email")
      .sort({ date: -1 });

    res.json({ attendance: records });
  } catch (err) {
    console.error("Teacher Attendance Error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// =====================================================
//  STUDENT AUTH
// =====================================================

app.post("/api/student/register", async (req, res) => {
  try {
    const { name, email, password, rollNo, className, teacherId } = req.body;
    if (!name || !email || !password || !rollNo || !className || !teacherId)
      return res.status(400).json({ message: "All fields required" });

    const existing = await Student.findOne({ email });
    if (existing) return res.status(400).json({ message: "Student exists" });

    const hashed = await bcrypt.hash(password, 10);
    const student = await Student.create({
      name,
      email,
      password: hashed,
      rollNo,
      className,
      teacher: teacherId,
    });
    res.status(201).json({ message: "Registered successfully", student });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

app.post("/api/student/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    const student = await Student.findOne({ email });
    if (!student) return res.status(400).json({ message: "Invalid credentials" });

    const isMatch = await bcrypt.compare(password, student.password);
    if (!isMatch) return res.status(400).json({ message: "Invalid credentials" });

    const token = jwt.sign({ id: student._id }, process.env.STUDENT_SECRET, {
      expiresIn: "1d",
    });
    res.cookie("studentToken", token, { httpOnly: true, sameSite: "lax" });
    res.json({ message: "Login successful", student });
  } catch {
    res.status(500).json({ message: "Server error" });
  }
});



app.get("/api/attendance/student/:studentId", async (req, res) => {
  try {
    const records = await Attendance.find({ student: req.params.studentId })
      .populate("student", "name rollNo className")
      .populate("markedBy", "name email")
      .sort({ date: -1 });

    res.status(200).json({ attendance: records });
  } catch (error) {
    console.error("Attendance fetch error:", error);
    res.status(500).json({ message: "Failed to fetch attendance" });
  }
});


//  DELETE STUDENT API
app.delete("/api/student/:id", async (req, res) => {
  try {
    const { id } = req.params;

    // check student exists or not
    const student = await Student.findById(id);
    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    // delete student
    await Student.findByIdAndDelete(id);

    // optionally delete attendance records too (if needed)
    await Attendance.deleteMany({ student: id });

    res.json({ message: "Student deleted successfully" });
  } catch (err) {
    console.error("Delete Student Error:", err);
    res.status(500).json({ message: "Server error while deleting student" });
  }
});


app.post("/api/attendance/mark", async (req, res) => {
  try {
    const { date, classId, className, records, teacherId, subject, period } = req.body;

    //  Step 1: Validation
    if (!date || !records?.length || !teacherId || !subject || !period) {
      return res.status(400).json({ message: "Missing required fields" });
    }
    if (!classId && !className) {
      return res.status(400).json({ message: "Class ID or Name required" });
    }

    const formattedDate = new Date(date).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

    //  Step 2: Prepare query
    const query = { date: formattedDate, subject, period };
    if (classId && mongoose.isValidObjectId(classId)) query.classId = classId;
    else query.className = className;

    //  Step 3: Fetch existing attendance (if any)
    const existingRecords = await Attendance.find(query);

    //  Step 4: Prepare new data
    const validRecords = records
      .filter(r => r.student && r.present !== undefined)
      .map(r => ({
        student: new mongoose.Types.ObjectId(r.student),
        present: r.present,
        classId: classId && mongoose.isValidObjectId(classId) ? new mongoose.Types.ObjectId(classId) : undefined,
        className: className || undefined,
        teacher: new mongoose.Types.ObjectId(teacherId),
        markedBy: new mongoose.Types.ObjectId(teacherId),
        date: formattedDate,
        subject,
        period,
      }));

    if (!validRecords.length) {
      return res.status(400).json({ message: "No valid students to mark" });
    }

    //  Step 5: Merge Logic
    if (existingRecords.length > 0) {
      const existingMap = new Map(existingRecords.map(r => [r.student.toString(), r]));
      const updatedList = [];

      for (const record of validRecords) {
        if (existingMap.has(record.student.toString())) {
          // Update the existing record's presence
          await Attendance.updateOne(
            { _id: existingMap.get(record.student.toString())._id },
            { $set: { present: record.present } }
          );
        } else {
          // Insert new student attendance
          updatedList.push(record);
        }
      }

      if (updatedList.length > 0) {
        await Attendance.insertMany(updatedList);
      }

      return res.json({
        success: true,
        message: "Attendance updated successfully",
        updated: validRecords.length,
      });
    }

    //  Step 6: If no record exists, insert fresh
    await Attendance.insertMany(validRecords);

    res.json({
      success: true,
      message: "Attendance marked successfully",
      totalRecords: validRecords.length,
    });

  } catch (err) {
    console.error("Attendance Error:", err.message);
    res.status(500).json({ message: "Server error" });
  }
});



//  STUDENT DASHBOARD ROUTE
app.get("/api/student/dashboard", studentJwt, async (req, res) => {
  try {
    const student = await Student.findById(req.student)
      .select("-password")
      .populate("teacher", "name email");

    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    //  Today date in IST
    const todayIST = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

    //  All attendance records
    const allAttendance = await Attendance.find({ student: req.student })
      .populate("markedBy", "name email")
      .lean();

    //  Today's attendance
    const todayAttendance = allAttendance.find((a) => {
      const recordDate = new Date(a.date)
        .toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
      return recordDate === todayIST;
    });

    res.json({
      success: true,
      student,
      todayAttendance: todayAttendance || null,
      allAttendance: allAttendance.map((a) => ({
        ...a,
        date: new Date(a.date).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }),
      })),
    });
  } catch (err) {
    console.error("Student Dashboard Error:", err);
    res.status(500).json({ message: "Server error loading student dashboard" });
  }
});

//  STUDENT STATUS UPDATE ROUTE
app.post("/api/student/status", studentJwt, async (req, res) => {
  try {
    const studentId = req.student; // token se mila id
    const { status } = req.body;


    if (!status) {
      return res.status(400).json({ message: "Status field is required" });
    }

    await Student.findByIdAndUpdate(studentId, { status });
    res.json({ success: true, message: "Student status updated successfully" });
  } catch (err) {
    console.error("Student Status Update Error:", err);
    res.status(500).json({ message: "Failed to update student status" });
  }
});


app.post("/api/student/logout", (req, res) => {
  res.clearCookie("studentToken");
  res.json({ message: "Logged out" });
});

// =====================================================
// ATTENDANCE MANAGEMENT
// =====================================================


//  Add this route in server.js
app.get("/api/attendance/report", async (req, res) => {
  try {
    const { teacherId, range } = req.query;
    if (!teacherId) return res.status(400).json({ message: "Teacher ID required" });

    let startDate = new Date();
    let endDate = new Date();

    if (range === "weekly") {
      startDate.setDate(startDate.getDate() - 7);
    } else if (range === "monthly") {
      startDate.setMonth(startDate.getMonth() - 1);
    }

    const records = await Attendance.find({
      teacher: teacherId,
      date: { $gte: startDate, $lte: endDate },
    })
      .populate("student", "name rollNo className")
      .populate("teacher", "name");

    res.json({ records });
  } catch (err) {
    console.error("Report fetch error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// =====================================================
//  PARENT AUTH
// =====================================================



app.get("/api/parent/check-login", async (req, res) => {
  try {
    const token =
      req.cookies.parentToken ||
      req.header("Authorization")?.replace("Bearer ", "");

    if (!token)
      return res.status(401).json({ loggedIn: false, message: "Parent not logged in" });

    //  Verify token
    const decoded = jwt.verify(token, process.env.PARENT_SECRET);

    //  Find parent
    const parent = await Parent.findById(decoded.id);
    if (!parent)
      return res.status(404).json({ loggedIn: false, message: "Parent not found" });

    //  Return success
    res.status(200).json({
      loggedIn: true,
      parent: {
        id: parent._id,
        name: parent.name,
        email: parent.email,
      },
    });
  } catch (err) {
    console.error("Parent check-login error:", err);
    res.status(401).json({ loggedIn: false, message: "Invalid or expired token" });
  }
});

app.post("/api/parent/register", async (req, res) => {
  try {
    const { name, email, password, children } = req.body;

    const existing = await Parent.findOne({ email });
    if (existing)
      return res.status(400).json({ message: "Parent already exists" });

    const hashed = await bcrypt.hash(password, 10);
    const parent = await Parent.create({
      name,
      email,
      password: hashed,
      children,
    });

    res.status(201).json({ message: "Parent registered successfully", parent });
  } catch (err) {
    console.error("Parent Register Error:", err);
    res.status(500).json({ message: "Server error during registration" });
  }
});

//  Parent Login
app.post("/api/parent/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    const parent = await Parent.findOne({ email }).populate("children");
    if (!parent)
      return res.status(400).json({ message: "Invalid credentials" });

    const isMatch = await bcrypt.compare(password, parent.password);
    if (!isMatch)
      return res.status(400).json({ message: "Invalid credentials" });

    const token = jwt.sign({ id: parent._id }, process.env.PARENT_SECRET, {
      expiresIn: "1d",
    });

    res.status(200).json({
      message: "Login successful",
      token,
      parent,
    });
  } catch (err) {
    console.error("Parent login error:", err);
    res.status(500).json({ message: "Server error" });
  }
});
app.get("/api/parent/children-attendance", parentJwt, async (req, res) => {
  try {
    const parent = await Parent.findById(req.parent).populate({
      path: "children",
      populate: { path: "teacher", select: "name email" },
    });

    if (!parent) return res.status(404).json({ message: "Parent not found" });

    const childrenIds = parent.children.map((c) => c._id);

    const attendance = await Attendance.find({
      student: { $in: childrenIds },
    })
      .populate("student", "name rollNo className")
      .populate("markedBy", "name email")
      .sort({ date: -1 });

    res.json({
      success: true,
      parent: {
        id: parent._id,
        name: parent.name,
        email: parent.email,
      },
      children: parent.children,
      attendance,
    });
  } catch (err) {
    console.error("Parent children attendance error:", err);
    res.status(500).json({ message: "Server error loading children attendance" });
  }
});

// Parent Dashboard (protected)
app.get("/api/parent/dashboard", async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader) return res.status(401).json({ message: "Unauthorized" });

    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, process.env.PARENT_SECRET);

    const parent = await Parent.findById(decoded.id)
      .populate({
        path: "children",
        select: "name rollNo className teacher",
        populate: { path: "teacher", select: "name email" },
      })
      .lean();

    if (!parent) return res.status(404).json({ message: "Parent not found" });

    const attendanceData = {};
    for (const child of parent.children || []) {
      const records = await Attendance.find({ student: child._id })
        .populate("markedBy", "name email")
        .sort({ date: -1 })
        .lean();

      attendanceData[child._id] = records.map((r) => ({
        ...r,
        date: new Date(r.date).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }),
      }));
    }

    res.json({
      message: "Parent dashboard data fetched successfully",
      parent,
      attendance: attendanceData,
    });
  } catch (err) {
    console.error("Parent Dashboard Error:", err);
    res.status(500).json({ message: "Server error" });
  }
});


//  Fetch all students (for parent registration dropdown)
app.get("/api/students", async (req, res) => {
  try {
    const students = await Student.find().populate("teacher", "name");
    res.json({ students });
  } catch (err) {
    res.status(500).json({ message: "Error fetching students" });
  }
});


// =====================================================
//  ADMIN PANEL
// =====================================================

app.post("/api/admin/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password)
      return res.status(400).json({ message: "All fields are required" });

    const existing = await Admin.findOne({ email });
    if (existing)
      return res.status(400).json({ message: "Admin already exists" });

    const hashed = await bcrypt.hash(password, 10);
    const admin = await Admin.create({ name, email, password: hashed });

    res.status(201).json({ message: "Admin registered successfully", admin });
  } catch (err) {
    console.error("Admin Register Error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// ---------------- ADMIN LOGIN ----------------
app.post("/api/admin/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    const admin = await Admin.findOne({ email });
    if (!admin) return res.status(400).json({ message: "Invalid credentials" });

    const match = await bcrypt.compare(password, admin.password);
    if (!match) return res.status(400).json({ message: "Invalid credentials" });

    const token = jwt.sign({ id: admin._id }, process.env.ADMIN_SECRET, {
      expiresIn: "1d",
    });

    res.cookie("adminToken", token, {
      httpOnly: true,
      sameSite: "strict",
      secure: false,
    });

    res.json({ message: "Login successful", token, admin });
  } catch (err) {
    console.error("Admin Login Error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// ---------------- ADMIN LOGOUT ----------------
app.post("/api/admin/logout", (req, res) => {
  res.clearCookie("adminToken");
  res.json({ message: "Logged out successfully" });
});



app.get("/api/admin/attendance", adminJwt, async (req, res) => {
  try {
    const records = await Attendance.find()
      .populate("student", "name rollNo className")
      .populate("markedBy", "name email")
      .select("date present subject period markedBy student"); // ✅ make sure subject & period are included

    res.status(200).json({ records });
  } catch (error) {
    console.error("Admin Attendance Fetch Error:", error);
    res.status(500).json({ message: "Failed to fetch attendance" });
  }
});



// ---------------- ADMIN DASHBOARD (All-in-One) ----------------
app.get("/api/admin/dashboard", adminJwt, async (req, res) => {
  try {
    const teachers = await Teacher.find().select("-password");
    const students = await Student.find();
    const attendance = await Attendance.find()
      .populate("student", "name rollNo className")
      .populate("markedBy", "name email")
      .sort({ date: -1 })
      .lean();

    const totalTeachers = teachers.length;
    const totalStudents = students.length;
    const totalAttendance = attendance.length;
    const totalPresent = attendance.filter((a) => a.present).length;
    const totalAbsent = attendance.filter((a) => !a.present).length;

    const teacherSummaries = teachers.map((teacher) => {
      const teacherStudents = students.filter(
        (s) => s.teacher?.toString() === teacher._id.toString()
      );
      const teacherAttendance = attendance.filter(
        (a) => a.markedBy?._id?.toString() === teacher._id.toString()
      );

      const presentCount = teacherAttendance.filter((a) => a.present).length;
      const absentCount = teacherAttendance.filter((a) => !a.present).length;

      const latestDate =
        teacherAttendance.length > 0
          ? teacherAttendance.sort((a, b) => new Date(b.date) - new Date(a.date))[0].date
          : null;

      const formattedDate = latestDate
        ? new Date(latestDate).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" })
        : "No records yet";

      return {
        id: teacher._id,
        name: teacher.name,
        email: teacher.email,
        subject: teacher.subject || "N/A",
        classAssigned: teacher.classAssigned || "N/A",
        totalStudents: teacherStudents.length,
        totalAttendance: teacherAttendance.length,
        presentCount,
        absentCount,
        lastMarkedDate: formattedDate,
      };
    });

    res.json({
      overview: {
        totalTeachers,
        totalStudents,
        totalAttendance,
        totalPresent,
        totalAbsent,
      },
      teachers: teacherSummaries,
      recentAttendance: attendance.slice(0, 20).map((a) => ({
        ...a,
        date: new Date(a.date).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }),
      })),
    });
  } catch (err) {
    console.error("Admin Dashboard Error:", err);
    res.status(500).json({ message: "Server error loading dashboard" });
  }
});


// ---------------- ADMIN: TEACHER DETAILS WITH STUDENT + ATTENDANCE ----------------
app.get("/api/admin/teachers", adminJwt, async (req, res) => {
  try {
    //  Fetch all teachers
    const teachers = await Teacher.find()
     .select("name email className subject period students")

      .populate("students", "name rollNo className")
      .lean();

    const teacherData = [];

    for (const teacher of teachers) {
      // ✅ Agar students array empty hai, toh DB se className ke base par bhi check kar le
      let students = teacher.students;
      if (!students?.length) {
        students = await Student.find({ className: teacher.className })
          .select("name rollNo className")
          .lean();
      }

      // Attendance summary
      const attendanceDates = await Attendance.distinct("date", {
        markedBy: teacher._id,
      });

      for (const s of students) {
        const totalPresent = await Attendance.countDocuments({
          student: s._id,
          present: true,
        });
        const totalAbsent = await Attendance.countDocuments({
          student: s._id,
          present: false,
        });

        s.totalPresent = totalPresent;
        s.totalAbsent = totalAbsent;
      }

      //  Push properly formatted data
      teacherData.push({
        ...teacher,
        totalStudents: students.length,
        attendanceMarkedDays: attendanceDates.length,
        students,
      });
    }

    res.json({
      message: "All teachers with details fetched successfully",
      teachers: teacherData,
    });
  } catch (err) {
    console.error("Admin Teachers Fetch Error:", err);
    res.status(500).json({ message: "Server error fetching teacher data" });
  }
});


app.post("/api/admin/add-teacher", async (req, res) => {
  try {
    const { name, email, password, className, subject, period } = req.body;
    if (!name || !email || !password || !className)
      return res.status(400).json({ message: "Missing required fields" });

    const existing = await Teacher.findOne({ email });
    if (existing)
      return res.status(400).json({ message: "Email already exists" });

    const newTeacher = new Teacher({
      name,
      email,
      password,
      className,
      subject,
      period,
    });

    await newTeacher.save();
    res.json({ message: "Teacher added successfully", teacher: newTeacher });
  } catch (err) {
    console.error("Add Teacher Error:", err);
    res.status(500).json({ message: "Server error" });
  }
});


app.delete("/api/admin/teacher/:id", adminJwt, async (req, res) => {
  try {
    const { id } = req.params;

    // 🔹 1. Check if teacher exists
    const teacher = await Teacher.findById(id);
    if (!teacher) {
      return res.status(404).json({ message: "Teacher not found" });
    }

    // 🔹 2. Unassign teacher from students
    await Student.updateMany({ teacher: id }, { $unset: { teacher: "" } });

    // 🔹 3. Delete teacher's attendance records
    await Attendance.deleteMany({ markedBy: id });

    // 🔹 4. Finally delete the teacher
    await Teacher.findByIdAndDelete(id);

    res.json({ message: " Teacher and all related data deleted successfully" });
  } catch (err) {
    console.error("Admin Delete Teacher Error:", err);
    res.status(500).json({ message: " Server error while deleting teacher" });
  }
});

// =============================
// ADMIN ATTENDANCE REPORT
// =============================


import fs from "fs";
import path from "path";
import PDFDocument from "pdfkit";
app.get("/api/admin/attendance-report", adminJwt, async (req, res) => {
  try {
    const { className, subject, period, date } = req.query;

    const filter = {};
    if (className) filter.className = className;
    if (subject) filter.subject = subject;
    if (period) filter.period = period;
    if (date) filter.date = date;

    const attendance = await Attendance.find(filter)
      .populate("student", "name rollNo className")
      .populate("markedBy", "name email")
      .sort({ date: -1 });

    if (!attendance.length) {
      return res.status(404).json({ message: "No attendance records found" });
    }

    // Group by student
    const groupedByStudent = {};
    for (const rec of attendance) {
      const studentName = rec.student?.name || "Unknown";
      if (!groupedByStudent[studentName]) groupedByStudent[studentName] = [];
      groupedByStudent[studentName].push(rec);
    }

    //  PDF Output Folder
    const outputDir = path.join(process.cwd(), "attendanceReports");
    if (!fs.existsSync(outputDir)) fs.mkdirSync(outputDir);

    //  Generate separate PDF for each student
    for (const [studentName, records] of Object.entries(groupedByStudent)) {
      const doc = new PDFDocument();
      const filePath = path.join(outputDir, `${studentName}_Attendance_Report.pdf`);
      const stream = fs.createWriteStream(filePath);
      doc.pipe(stream);

      //  Header
      doc.fontSize(16).text(`Ø=ÜË Attendance Report - ${studentName}`, { align: "center" });
      doc.fontSize(10).text(`Generated on: ${new Date().toLocaleDateString("en-GB")}`, { align: "center" });
      doc.moveDown(1);

      //  Table Header
      doc.fontSize(10).text("# Roll No Class Subject Period Teacher Date Status");
      doc.moveDown(0.5);

      //  Add each record
      records.forEach((rec, index) => {
        const line = `${index + 1} ${rec.student?.rollNo || "-"} ${rec.student?.className || "-"} ${rec.subject || "N/A"} ${rec.period || "N/A"} ${rec.markedBy?.name || "N/A"} ${new Date(rec.date).toLocaleDateString("en-GB")} ${rec.present ? "Present" : "Absent"}`;
        doc.text(line);
      });

      doc.end();
    }

    res.json({
      success: true,
      message: "Attendance reports generated successfully for each student.",
    });
  } catch (err) {
    console.error("Admin Attendance Fetch Error:", err);
    res.status(500).json({ message: "Server error while generating attendance report" });
  }
});



// =====================================================
//  START SERVER
// =====================================================
app.listen(7000, () => console.log(" Server running on port 7000"));

