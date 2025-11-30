import React, { useEffect, useState } from "react";
import axios from "axios";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
} from "recharts";

export default function AdminDashboard() {
  const [records, setRecords] = useState([]);
  const [classes, setClasses] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [range, setRange] = useState("daily");
  const [selectedClass, setSelectedClass] = useState("All");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [addingTeacher, setAddingTeacher] = useState(false);
  const [teacherForm, setTeacherForm] = useState({
    name: "",
    email: "",
    password: "",
    className: "",
  });

  // Formatters
  const toDateKey = (dateString) =>
    new Date(dateString).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

  const formatDisplayDate = (dateString) =>
    new Date(dateString).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      timeZone: "Asia/Kolkata",
    });

  // Fetch Attendance
  useEffect(() => {
    const fetchAttendance = async () => {
      setLoading(true);
      try {
        const res = await axios.get(
          `http://localhost:7000/api/admin/attendance?range=${range}`,
          { withCredentials: true }
        );
        const data = res.data.records || [];
        const uniqueClasses = [...new Set(data.map((r) => r.student?.className).filter(Boolean))];
        setClasses(uniqueClasses);
        setRecords(data);
      } catch (err) {
        console.error("Admin Attendance Fetch Error:", err);
        setError(err.response?.data?.message || "Failed to fetch attendance.");
      } finally {
        setLoading(false);
      }
    };
    fetchAttendance();
  }, [range]);

  // Fetch Teachers
  const fetchTeachers = async () => {
    try {
      const res = await axios.get("http://localhost:7000/api/admin/teachers", {
        withCredentials: true,
      });
      setTeachers(res.data.teachers || []);
    } catch (err) {
      console.error("Admin Teachers Fetch Error:", err);
    }
  };

  useEffect(() => {
    fetchTeachers();
  }, []);



  const getGroupedRecords = (records) => {
  const grouped = {};
  for (const rec of records) {
    const studentId = rec.student?._id || rec.student;
    const dateKey = toDateKey(rec.date);
    const subjectKey = rec.subject || "General";
    const key = `${studentId}-${dateKey}-${subjectKey}`; //  include subject in key

    if (!grouped[key] || new Date(rec.date) > new Date(grouped[key].date)) {
      grouped[key] = rec;
    }
  }
  return Object.values(grouped).sort((a, b) => new Date(b.date) - new Date(a.date));
};


  let filteredRecords = getGroupedRecords(records);
  if (selectedClass !== "All") {
    filteredRecords = filteredRecords.filter((r) => r.student?.className === selectedClass);
  }

  const presentCount = filteredRecords.filter((r) => r.present).length;
  const absentCount = filteredRecords.filter((r) => !r.present).length;

 
  const handleAddTeacher = async (e) => {
  e.preventDefault();
  const { name, email, password, className, subject, period } = teacherForm;

  if (!name || !email || !password || !className || !subject || !period) {
    return alert("Please fill all teacher fields!");
  }

  setAddingTeacher(true);
  try {
    await axios.post(
      "http://localhost:7000/api/admin/add-teacher",
      { name, email, password, className, subject, period },
      { withCredentials: true }
    );

    alert("Teacher added successfully!");
    setTeacherForm({
      name: "",
      email: "",
      password: "",
      className: "",
      subject: "",
      period: "",
    });

    await fetchTeachers(); //  reload teachers after adding
  } catch (err) {
    console.error("Add Teacher Error:", err);
    alert(err.response?.data?.message || "Failed to add teacher!");
  } finally {
    setAddingTeacher(false);
  }
};


  // Delete Teacher
  const handleDeleteTeacher = async (id) => {
    if (!window.confirm("Are you sure to delete this teacher?")) return;
    try {
      await axios.delete(`http://localhost:7000/api/admin/teacher/${id}`, {
        withCredentials: true,
      });
      alert("Teacher deleted!");
      fetchTeachers();
    } catch (err) {
      console.error("Delete Teacher Error:", err);
      alert("Error deleting teacher!");
    }
  };

  // Analytics (Teacher-wise Attendance %)
  const teacherStats = [];
  const teacherGroups = {};

  filteredRecords.forEach((r) => {
    const tName = r.markedBy?.name || "Unknown";
    if (!teacherGroups[tName]) teacherGroups[tName] = { total: 0, present: 0 };
    teacherGroups[tName].total += 1;
    if (r.present) teacherGroups[tName].present += 1;
  });

  for (const [tName, data] of Object.entries(teacherGroups)) {
    const percentage = ((data.present / data.total) * 100).toFixed(1);
    teacherStats.push({ teacher: tName, attendance: Number(percentage) });
  }

  const topPerformer = teacherStats.sort((a, b) => b.attendance - a.attendance)[0];

  // ---------- UI ----------
  return (
    <div className="min-h-screen bg-gradient from-indigo-50 to-blue-100 py-10 px-4">
      <div className="max-w-7xl mx-auto bg-white p-6 md:p-10 shadow-2xl rounded-2xl border border-indigo-100">
        <h1 className="text-3xl md:text-4xl font-bold text-indigo-700 text-center mb-8">
          Admin Dashboard (Principal)
        </h1>

        {/* Add New Teacher Form */}
        <form
          onSubmit={handleAddTeacher}
          className="bg-indigo-50 border border-indigo-200 rounded-lg p-4 mb-6 shadow-sm"
        >
          <h2 className="text-lg font-bold text-indigo-700 mb-3">Add New Teacher</h2>
          <div className="grid sm:grid-cols-2 md:grid-cols-4 gap-3">
            <input
              type="text"
              placeholder="Teacher Name"
              value={teacherForm.name}
              onChange={(e) => setTeacherForm({ ...teacherForm, name: e.target.value })}
              className="border p-2 rounded"
            />
            <input
              type="email"
              placeholder="Email"
              value={teacherForm.email}
              onChange={(e) => setTeacherForm({ ...teacherForm, email: e.target.value })}
              className="border p-2 rounded"
            />
            <input
              type="password"
              placeholder="Password"
              value={teacherForm.password}
              onChange={(e) => setTeacherForm({ ...teacherForm, password: e.target.value })}
              className="border p-2 rounded"
            />
            <input
              type="text"
              placeholder="Class Name"
              value={teacherForm.className}
              onChange={(e) => setTeacherForm({ ...teacherForm, className: e.target.value })}
              className="border p-2 rounded"
            />
      <input
  type="text"
  placeholder="Subject"
  value={teacherForm.subject}
  onChange={(e) => setTeacherForm({ ...teacherForm, subject: e.target.value })}
  className="border p-2 rounded"
/>

<input
  type="text"
  placeholder="Period"
  value={teacherForm.period}
  onChange={(e) => setTeacherForm({ ...teacherForm, period: e.target.value })}
  className="border p-2 rounded"
/>


          </div>
          <button
            type="submit"
            disabled={addingTeacher}
            className="mt-3 bg-indigo-600 text-white px-5 py-2 rounded hover:bg-indigo-700"
          >
            {addingTeacher ? "Adding..." : "Add Teacher"}
          </button>
        </form>

        {/* Filters */}
        <div className="flex flex-wrap justify-center gap-3 mb-6">
          {["daily", "weekly", "monthly"].map((r) => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className={`px-4 py-2 rounded-md text-sm font-semibold transition-all ${
                range === r
                  ? "bg-indigo-600 text-white shadow-md"
                  : "bg-white text-indigo-600 border border-indigo-600 hover:bg-indigo-50"
              }`}
            >
              {r.charAt(0).toUpperCase() + r.slice(1)}
            </button>
          ))}

          <select
            value={selectedClass}
            onChange={(e) => setSelectedClass(e.target.value)}
            className="px-4 py-2 border border-indigo-600 rounded-md bg-white text-indigo-700 font-semibold shadow-sm"
          >
            <option value="All">All Classes</option>
            {classes.map((cls) => (
              <option key={cls} value={cls}>
                {cls}
              </option>
            ))}
          </select>
        </div>

       

       {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8 text-center">
          <SummaryCard label="Total Records" value={filteredRecords.length} color="indigo" />
          <SummaryCard label="Present" value={presentCount} color="green" />
          <SummaryCard label="Absent" value={absentCount} color="red" />
        </div>

        <AttendanceTable loading={loading} error={error} records={filteredRecords} formatDisplayDate={formatDisplayDate} />

        {/* Charts Section */}
        <div className="mt-12 bg-indigo-50 border border-indigo-200 p-6 rounded-xl shadow">
          <h2 className="text-xl font-bold text-indigo-700 mb-4 text-center">
            📈 Teacher-wise Attendance Performance
          </h2>
          {teacherStats.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={teacherStats}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="teacher" />
                <YAxis domain={[0, 100]} />
                <Tooltip />
                <Legend />
                <Bar dataKey="attendance" fill="#6366F1" name="Attendance %" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-center text-gray-500 py-4">No data available for chart.</p>
          )}

          {/* Top Performer */}
          {topPerformer && (
            <div className="text-center mt-6">
              <p className="text-lg font-semibold text-green-700">
                 Top Performer: {topPerformer.teacher} ({topPerformer.attendance}% Attendance)
              </p>
            </div>
          )}
        </div>

        <TeachersOverview teachers={teachers} onDelete={handleDeleteTeacher} />
      </div>
    </div>
  );
}

// Components
const SummaryCard = ({ label, value, color }) => (
  <div className={`bg-${color}-50 p-4 rounded-lg border border-${color}-100 shadow`}>
    <h3 className="font-semibold text-gray-500">{label}</h3>
    <p className={`text-2xl font-bold text-${color}-700`}>{value}</p>
  </div>
);
const AttendanceTable = ({ loading, error, records, formatDisplayDate }) => {
  if (loading)
    return <p className="text-gray-500 text-center py-6 animate-pulse">Loading data...</p>;
  if (error)
    return <p className="text-red-600 text-center py-6 bg-red-50 border border-red-200 rounded-lg mx-4">{error}</p>;
  if (records.length === 0)
    return <p className="text-gray-500 text-center py-6">No attendance records found.</p>;

  //  Sort by date, then period
  const sortedRecords = [...records].sort((a, b) => {
    const dateA = new Date(a.date);
    const dateB = new Date(b.date);
    if (dateA.getTime() === dateB.getTime()) {
      return (a.period || 0) - (b.period || 0);
    }
    return dateB - dateA;
  });

  //  Group by Date + Student
  const groupedByDateStudent = {};
  for (const rec of sortedRecords) {
    const dateKey = formatDisplayDate(rec.date);
    const studentKey = rec.student?.name || "Unknown";
    const groupKey = `${dateKey}-${studentKey}`;

    if (!groupedByDateStudent[groupKey]) {
      groupedByDateStudent[groupKey] = {
        date: dateKey,
        student: rec.student?.name,
        className: rec.student?.className,
        teacher: rec.markedBy?.name,
        records: [],
      };
    }

    groupedByDateStudent[groupKey].records.push({
      subject: rec.subject,
      period: rec.period,
      present: rec.present,
    });
  }

  return (
    <div className="overflow-x-auto mt-4 px-2 sm:px-6 lg:px-8">
      <div className="shadow-lg rounded-xl border border-gray-200 overflow-hidden">
        <table className="min-w-full text-sm text-gray-700">
          <thead className="bg-indigo-100 text-gray-700">
            <tr>
              <th className="p-3 border text-left">Date</th>
              <th className="p-3 border text-left">Student</th>
              <th className="p-3 border text-left">Class</th>
              <th className="p-3 border text-left">Attendance Details</th>
              <th className="p-3 border text-left hidden sm:table-cell">Teacher</th>
            </tr>
          </thead>

          <tbody>
            {Object.values(groupedByDateStudent).map((group, i) => (
              <tr
                key={i}
                className="border-b bg-white hover:bg-indigo-50 transition-all duration-200"
              >
                <td className="p-3 align-top font-semibold text-gray-900 whitespace-nowrap">
                  {group.date}
                </td>
                <td className="p-3 align-top font-medium">{group.student}</td>
                <td className="p-3 align-top">{group.className}</td>

                <td className="p-3 align-top text-left">
                  <div className="space-y-1">
                    {group.records.map((rec, j) => (
                      <div
                        key={j}
                        className="flex flex-col sm:flex-row sm:justify-between border-b last:border-none py-1"
                      >
                        <span
                          className={`font-medium ${
                            rec.present ? "text-green-600" : "text-red-600"
                          }`}
                        >
                          {rec.present ? "Present" : "Absent"}
                        </span>
                        <span className="text-gray-700 sm:ml-2">Period {rec.period}</span>
                        <span className="text-gray-800 font-medium sm:ml-2">{rec.subject}</span>
                      </div>
                    ))}
                  </div>
                </td>

                <td className="p-3 align-top hidden sm:table-cell">{group.teacher}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};



const TeachersOverview = ({ teachers, onDelete }) => (
  <div className="mt-10 bg-indigo-50 rounded-xl p-6 shadow border border-indigo-100">
    <h2 className="text-xl font-bold text-indigo-700 mb-4 text-center">Teachers Overview</h2>
    {teachers.length === 0 ? (
      <p className="text-gray-500 text-center py-4">No teachers found.</p>
    ) : (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {teachers.map((t) => (
          <div
            key={t._id}
            className="bg-white rounded-lg p-4 border shadow-sm hover:shadow-md transition"
          >
            <p className="font-bold text-indigo-700">{t.name}</p>
            <p className="text-sm text-gray-600 mb-2">{t.email}</p>
            <p className="text-gray-700">
              <strong>Class:</strong> {t.className || "N/A"}
            </p>
            <p className="text-gray-700">
              <strong>Subject:</strong> {t.subject || "N/A"}
            </p>

        

            <p className="text-gray-700 mb-2">
              <strong>Period:</strong> {t.period || "N/A"}
            </p>
            <p className="text-gray-700 mb-2">
              <strong>Total Students:</strong> {t.totalStudents || t.students?.length || 0}
            </p>

            <button
              onClick={() => onDelete(t._id)}
              className="mt-2 bg-red-500 text-white px-3 py-1 rounded text-sm hover:bg-red-600"
            >
              Delete
            </button>
          </div>
        ))}
      </div>
    )}
  </div>
);
