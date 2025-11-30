import React, { useEffect, useState } from "react";
import axios from "axios";
import {
  CheckCircleIcon,
  XCircleIcon,
  TrashIcon,
  UserPlusIcon,
} from "@heroicons/react/24/solid";
import { useNavigate } from "react-router-dom";

export default function TeacherDashboard() {
  const [teacher, setTeacher] = useState(null);
  const [students, setStudents] = useState([]);
  const [attendanceMarked, setAttendanceMarked] = useState(false);
  const [monthlyReport, setMonthlyReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [marking, setMarking] = useState(false);
  const [toast, setToast] = useState({ type: "", msg: "" });
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    rollNo: "",
    className: "",
  });
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [className, setClassName] = useState("");
  const [subject, setSubject] = useState("");
  const [period, setPeriod] = useState("");




  const navigate = useNavigate();

  // Convert date to "YYYY-MM-DD" IST
  const getLocalDateKey = (date) =>
    new Date(date).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

  const showToast = (type, msg) => {
    setToast({ type, msg });
    setTimeout(() => setToast({ type: "", msg: "" }), 3000);
  };

  // ---------- Fetch Teacher ----------
  useEffect(() => {
    const fetchTeacher = async () => {
      try {
        const res = await axios.get("http://localhost:7000/api/teacher/me", {
          withCredentials: true,
        });
        setTeacher(res.data.teacher);
        localStorage.setItem("teacher", JSON.stringify(res.data.teacher));
        if (res.data.teacher?.className) setClassName(res.data.teacher.className);
      } catch (err) {
        console.error("Auth error:", err);
        navigate("/teacher");
      }
    };
    fetchTeacher();
  }, [navigate]);

  // ---------- Fetch Dashboard ----------
  useEffect(() => {
    if (teacher?._id) fetchDashboard(teacher._id);
  }, [teacher, selectedDate]);

  const fetchDashboard = async (teacherId) => {
    setLoading(true);
    try {
      const date = getLocalDateKey(selectedDate);
      const res = await axios.get("http://localhost:7000/api/teacher/dashboard", {
        params: { teacherId, date },
        withCredentials: true,
      });

      const studentsWithStatus = (res.data.students || []).map((s) => ({
        ...s,
        status: s.status || "",
      }));
      setStudents(studentsWithStatus);

      // Check if all students have attendance
      const markedCount = studentsWithStatus.filter(
        (s) => s.status === "present" || s.status === "absent"
      ).length;
      setAttendanceMarked(markedCount === studentsWithStatus.length);

      setClassName(res.data.students?.[0]?.className || teacher?.className || "");
    } catch (err) {
      console.error("Dashboard fetch error:", err);
      showToast("error", "Dashboard load failed");
    } finally {
      setLoading(false);
    }
  };

  // ---------- Add Student ----------
  const handleAddStudent = async (e) => {
    e.preventDefault();
    if (!teacher?._id) return showToast("error", "Teacher not loaded");

    const { name, email, password, rollNo, className: c } = form;
    if (!name || !email || !password || !rollNo || !c)
      return showToast("error", "All fields required");

    setAdding(true);
    try {
      const res = await axios.post(
        "http://localhost:7000/api/student/register",
        { name, email, password, rollNo, className: c, teacherId: teacher._id },
        { withCredentials: true }
      );
      const newStudent =
        res.data.student || { _id: Date.now().toString(), name, email, rollNo, className: c };
      setStudents((prev) => [...prev, newStudent]);
      showToast("success", "Student added successfully");
      setForm({ name: "", email: "", password: "", rollNo: "", className: "" });
    } catch (err) {
      console.error("Add student error:", err);
      showToast("error", err?.response?.data?.message || "Add student failed");
    } finally {
      setAdding(false);
    }
  };

  // ---------- Delete Student ----------
  const handleDeleteStudent = async (id) => {
    if (!window.confirm("Are you sure to delete this student?")) return;
    try {
      await axios.delete(`http://localhost:7000/api/student/${id}`, { withCredentials: true });
      setStudents((prev) => prev.filter((s) => s._id !== id));
      showToast("success", "Student deleted");
    } catch (err) {
      console.error("Delete error:", err);
      showToast("error", "Error deleting student");
    }
  };

 // ---------- Mark Attendance ----------
// ---------- Mark Attendance ----------
const handleMarkAttendance = async () => {
  // Step 0: Format date as YYYY-MM-DD IST
  const attendanceDate = getLocalDateKey(selectedDate);

  // Step 1: Determine classId or className
  const classId = teacher?.classId || students?.[0]?.classId || null;
  const classNameToSend = className || teacher?.className || students?.[0]?.className || null;

  if (!attendanceDate || (!classId && !classNameToSend)) {
    showToast("error", "Please select date and class");
    return;
  }

  // Step 2: Prepare records in backend expected format
  const records = students
    .filter((s) => s.status === "present" || s.status === "absent")
    .map((s) => ({
      student: s._id,                // ✅ backend expects "student"
      present: s.status === "present"
    }));

  if (!records.length) {
    showToast("error", "Please mark attendance for at least one student");
    return;
  }

  // Step 3: Validate Subject & Period
  if (!subject || !period) {
    showToast("error", "Please enter Subject and Period");
    return;
  }

  // Step 4: Prepare payload safely
  const payload = {
    date: attendanceDate,
    teacherId: teacher?._id,
    subject: subject.trim(),
    period: period.trim(),
    records,
    ...(classId ? { classId } : { className: classNameToSend })
  };

  console.log("Attendance payload:", payload); // Debug log

  setMarking(true);

  try {
    const res = await axios.post(
      "http://localhost:7000/api/attendance/mark",
      payload,
      { withCredentials: true }
    );

    showToast("success", "Attendance saved successfully!");
    await fetchDashboard(teacher._id);

    const d = new Date();
    await loadCalendar(d.getMonth() + 1, d.getFullYear());

    setAttendanceMarked(true);
  } catch (err) {
    console.error(" Mark attendance error:", err);

    const msg = err?.response?.data?.message;
    if (msg === "Attendance already marked for this class today") {
      showToast("error", "Attendance already marked for this class today");
      setAttendanceMarked(true);
    } else {
      showToast("error", msg || "Attendance save failed");
    }
  } finally {
    setMarking(false);
  }
};

  // ---------- Load Calendar ----------
 const loadCalendar = async (month, year) => {
  if (!teacher?._id) return;

  const classId = teacher?.classId || students?.[0]?.classId;
  const classNameToSend = classId ? undefined : className || teacher?.className;
  if (!classId && !classNameToSend)
    return showToast("error", "Class not assigned for this teacher");

  try {
    const params = { teacherId: teacher._id, month, year }; // <- fix here
    if (classId) params.classId = classId;
    else params.className = classNameToSend;

    const res = await axios.get(
      "http://localhost:7000/api/attendance/monthly-calendar",
      { params, withCredentials: true }
    );
    setMonthlyReport({ ...res.data, month, year });
  } catch (err) {
    console.error("Calendar fetch error:", err);
    showToast("error", "Failed to load calendar");
  }
};

  // Load calendar initially
  useEffect(() => {
    if (teacher?._id && (className || teacher?.classId)) {
      const d = new Date();
      loadCalendar(d.getMonth() + 1, d.getFullYear());
    }
  }, [teacher, className, students]);

  // ---------- Logout ----------
  const handleLogout = async () => {
    try {
      await axios.post("http://localhost:7000/api/teacher/logout", {}, { withCredentials: true });
      localStorage.removeItem("teacher");
      navigate("/teacher");
    } catch (err) {
      console.error("Logout error:", err);
    }
  };

  // ---------- UI ----------
  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6 bg-gray-50 min-h-screen">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-indigo-700">
          Welcome, {teacher?.name || "Teacher"}
        </h1>
        <button
          onClick={handleLogout}
          className="bg-red-500 text-white px-4 py-2 rounded hover:bg-red-600"
        >
          Logout
        </button>
      </div>

      <p className="text-gray-500 text-sm mt-1">
        Class: {teacher?.className || className || "Not Assigned"}
      </p>

      {/* Toast */}
      {toast.msg && (
        <div
          className={`fixed top-4 right-4 flex items-center gap-2 p-3 rounded-md shadow-lg text-white z-50 ${
            toast.type === "success" ? "bg-green-600" : "bg-red-600"
          }`}
        >
          {toast.type === "success" ? (
            <CheckCircleIcon className="w-6 h-6" />
          ) : (
            <XCircleIcon className="w-6 h-6" />
          )}
          <p>{toast.msg}</p>
        </div>
      )}

      {/* Add Student Form */}
      <form onSubmit={handleAddStudent} className="bg-white rounded-lg shadow p-4 mb-6">
        <h2 className="text-lg font-semibold mb-3 text-indigo-700 flex items-center gap-2">
          <UserPlusIcon className="w-5 h-5" /> Add New Student
        </h2>
        <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-3">
          {["name", "email", "password", "rollNo", "className"].map((f) => (
            <input
              key={f}
              type={f === "password" ? "password" : "text"}
              placeholder={f.charAt(0).toUpperCase() + f.slice(1)}
              value={form[f]}
              onChange={(e) => setForm({ ...form, [f]: e.target.value })}
              className="border px-3 py-2 rounded"
            />
          ))}
        </div>
        <button
          type="submit"
          disabled={adding}
          className="mt-3 bg-indigo-600 text-white px-5 py-2 rounded hover:bg-indigo-700"
        >
          {adding ? "Adding..." : "Add Student"}
        </button>
      </form>

      {/* Attendance Table */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <input
          type="date"
          value={getLocalDateKey(selectedDate)}
          onChange={(e) => setSelectedDate(new Date(e.target.value))}
          className="border px-3 py-2 rounded w-full sm:w-auto"
        />
        <input
          placeholder="Class"
          value={className}
          onChange={(e) => setClassName(e.target.value)}
          className="border px-3 py-2 rounded w-full sm:w-auto"
        />
      </div>

      <div className="overflow-x-auto bg-white rounded-lg shadow">
        <table className="w-full text-sm">
          <thead className="bg-indigo-600 text-white">
            <tr>
              <th className="p-3">#</th>
              <th className="p-3 text-left">Name</th>
              <th className="p-3 text-left">Roll No</th>
              <th className="p-3 text-left">Class</th>
              <th className="p-3 text-center">Present</th>
              <th className="p-3 text-center">Absent</th>
              <th className="p-3 text-center">Action</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={7} className="p-6 text-center">Loading...</td>
              </tr>
            ) : students.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-6 text-center text-gray-500">
                  No students found.
                </td>
              </tr>
            ) : (
              students.map((s, i) => (
                <tr key={s._id || i} className="border-b hover:bg-indigo-50">
                  <td className="p-3 text-center">{i + 1}</td>
                  <td className="p-3">{s.name}</td>
                  <td className="p-3">{s.rollNo}</td>
                  <td className="p-3">{s.className}</td>
                  <td className="text-center">
                    <input
                      type="radio"
                      name={`att-${s._id}`}
                      checked={s.status === "present"}
                      onChange={() => {
                        const updated = [...students];
                        updated[i].status = "present";
                        setStudents(updated);
                      }}
                    />
                  </td>
                  <td className="text-center">
                    <input
                      type="radio"
                      name={`att-${s._id}`}
                      checked={s.status === "absent"}
                      onChange={() => {
                        const updated = [...students];
                        updated[i].status = "absent";
                        setStudents(updated);
                      }}
                    />
                  </td>
                  <td className="text-center">
                    <button
                      onClick={() => handleDeleteStudent(s._id)}
                      className="text-red-600 hover:text-red-800"
                    >
                      <TrashIcon className="w-5 h-5 inline" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

     <div className="flex flex-col sm:flex-row gap-3 mb-6">
  <input
    type="date"
    value={getLocalDateKey(selectedDate)}
    onChange={(e) => setSelectedDate(new Date(e.target.value))}
    className="border px-3 py-2 rounded w-full sm:w-auto"
  />

  <input
    placeholder="Class"
    value={className}
    onChange={(e) => setClassName(e.target.value)}
    className="border px-3 py-2 rounded w-full sm:w-auto"
  />

  <input
    placeholder="Subject"
    value={subject}
    onChange={(e) => setSubject(e.target.value)}
    className="border px-3 py-2 rounded w-full sm:w-auto"
  />

  <input
    placeholder="Period"
    value={period}
    onChange={(e) => setPeriod(e.target.value)}
    className="border px-3 py-2 rounded w-full sm:w-auto"
  />
</div>

{/* SAVE Attendance BUTTON */}

<button
  onClick={handleMarkAttendance}
  disabled={marking || attendanceMarked}
  className={`mt-4 w-full sm:w-auto px-5 py-2 rounded-md transition ${
    attendanceMarked
      ? "bg-gray-400 text-white cursor-not-allowed"
      : "bg-indigo-600 text-white hover:bg-indigo-700"
  }`}
>
  {marking
    ? "Saving..."
    : attendanceMarked
    ? "Attendance Already Marked"
    : "Save Attendance"}
</button>



      {/* Monthly Calendar */}
      <div className="mt-10 bg-white shadow p-6 rounded-md">
        <h2 className="text-xl font-semibold mb-4 text-gray-800 border-b pb-2">
          Monthly Attendance Calendar
        </h2>

        <input
          type="month"
          onChange={(e) => {
            const [yearStr, monthStr] = e.target.value.split("-");
            loadCalendar(Number(monthStr), Number(yearStr));
          }}
          className="border px-3 py-2 rounded mb-6"
        />

        {monthlyReport?.report?.length > 0 ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {monthlyReport.report.map((student, i) => {
              const { month, year } = monthlyReport;
              const daysInMonth = new Date(year, month, 0).getDate();
              const firstDay = new Date(year, month - 1, 1).getDay();
              const todayKey = getLocalDateKey(new Date());

              const days = [];
              let presentCount = 0;
              let totalCount = 0;

              // Fill empty cells
              for (let k = 0; k < firstDay; k++) days.push(null);

              for (let d = 1; d <= daysInMonth; d++) {
                const dateKey = `${year}-${String(month).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
                const status = student.attendance?.[dateKey] || "";
                const isFuture = new Date(dateKey) > new Date(todayKey);

                if (status === "P" || status === "A") totalCount++;
                if (status === "P") presentCount++;

                days.push({ day: d, status, isFuture });
              }

              const attendancePercentage =
                totalCount > 0 ? Math.round((presentCount / totalCount) * 100) : 0;

              return (
                <div key={i} className="border rounded-xl shadow-sm p-4 bg-white">
                  <div className="flex justify-between items-center mb-3">
                    <div>
                      <h3 className="font-bold text-lg text-indigo-700">{student.name}</h3>
                      <p className="text-sm text-blue-500">Roll No: {student.rollNo}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-gray-600">
                        Attendance:{" "}
                        <span
                          className={`font-bold ${
                            attendancePercentage >= 75 ? "text-green-600" : "text-red-600"
                          }`}
                        >
                          {attendancePercentage}%
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-7 gap-2 text-center text-xs font-semibold text-gray-600 mb-2">
                    {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                      <div key={d}>{d}</div>
                    ))}
                  </div>

                  <div className="grid grid-cols-7 gap-2 text-xs">
                    {days.map((item, j) =>
                      item === null ? (
                        <div key={j}></div>
                      ) : (
                        <div
                          key={j}
                          className={`flex flex-col items-center justify-center h-10 w-10 rounded-md font-semibold transition text-[10px] ${
                            item.isFuture
                              ? "bg-gray-50 text-gray-300 border border-gray-200"
                              : item.status === "P"
                              ? "bg-green-100 text-green-700 border border-green-400"
                              : item.status === "A"
                              ? "bg-red-100 text-red-700 border border-red-400"
                              : "bg-blue-50 text-gray-500 border border-blue-200"
                          }`}
                        >
                          <span>{item.day}</span>
                          <span>{item.status || ""}</span>
                        </div>
                      )
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-gray-500 text-center mt-10">
            Select a month to view attendance calendar.
          </p>
        )}
      </div>
    </div>
  );
}

