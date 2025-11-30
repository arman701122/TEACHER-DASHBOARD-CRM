
import React, { useEffect, useState } from "react";
import axios from "axios";
import Calendar from "react-calendar";
import "react-calendar/dist/Calendar.css";

export default function StudentDashboard() {
  const [student, setStudent] = useState(null);
  const [attendance, setAttendance] = useState([]);
  const [todayAttendance, setTodayAttendance] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // ---------- Helpers ----------
  const toIndiaDateKey = (dateInput) => {
    const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
    return new Date(d).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  };

  const formatDisplayDate = (dateString) =>
    new Date(dateString).toLocaleDateString("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

  // ---------- Fetch Student Dashboard Data ----------
  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        setLoading(true);
        const res = await axios.get("http://localhost:7000/api/student/dashboard", {
          withCredentials: true,
        });

        if (!res.data?.student) throw new Error("Student not found");

        setStudent(res.data.student);
        setAttendance(res.data.allAttendance || []);
        setTodayAttendance(res.data.todayAttendance || null);
      } catch (err) {
        console.error("Student Dashboard Error:", err);
        setError(err.response?.data?.message || err.message || "Unable to load dashboard.");
      } finally {
        setLoading(false);
      }
    };

    fetchDashboard();
  }, []);

  // ---------- ONLINE/OFFLINE STATUS ----------
  useEffect(() => {
    const updateStatus = async (status) => {
      try {
        await axios.post(
          "http://localhost:7000/api/student/status",
          { status },
          { withCredentials: true }
        );
      } catch (err) {
        console.error("Status update error:", err);
      }
    };

    updateStatus("online");
    const handleUnload = () => updateStatus("offline");
    window.addEventListener("beforeunload", handleUnload);

    return () => {
      updateStatus("offline");
      window.removeEventListener("beforeunload", handleUnload);
    };
  }, []);

  // ---------- Group Attendance ----------
  const getGroupedRecords = (records = []) => {
    const grouped = {};

    for (const rec of records) {
      const key = toIndiaDateKey(rec.date);
      if (!grouped[key]) grouped[key] = [];
      grouped[key].push(rec);
    }

    // Sort har date ke andar records by period
    Object.keys(grouped).forEach((key) => {
      grouped[key].sort((a, b) => (a.period || 0) - (b.period || 0));
    });

    // Sort dates descending
    const sortedKeys = Object.keys(grouped).sort((a, b) => new Date(b) - new Date(a));

    return sortedKeys.map((date) => ({
      date,
      records: grouped[date],
    }));
  };

  const groupedRecords = getGroupedRecords(attendance);

  // ---------- Summary Calculation ----------
  const totalDays = groupedRecords.length;
  const presentDays = groupedRecords.filter((day) =>
    day.records.some((rec) => rec.present)
  ).length;
  const absentDays = totalDays - presentDays;
  const attendancePercentage = totalDays
    ? Math.round((presentDays / totalDays) * 100)
    : 0;

  // ---------- Calendar ----------
  const tileClassName = ({ date, view }) => {
    if (view !== "month") return "";

    const indiaKey = date.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
    const record = groupedRecords.find(
      (r) =>
        new Date(r.date).toLocaleDateString("en-CA", {
          timeZone: "Asia/Kolkata",
        }) === indiaKey
    );

    const todayKey = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

    let classes =
      "rounded-full w-8 h-8 flex items-center justify-center transition-all duration-200 ease-in-out ";

    if (record) {
      const anyAbsent = record.records.some((r) => !r.present);
      classes += anyAbsent
        ? "bg-red-400/70 text-red-900 font-semibold hover:scale-105 "
        : "bg-green-400/70 text-green-900 font-semibold hover:scale-105 ";
    } else {
      classes += "bg-gray-100 text-gray-400 ";
    }

    if (indiaKey === todayKey) {
      classes += "border-2 border-indigo-500 shadow-md ";
    }

    return classes.trim();
  };

  if (loading)
    return <div className="text-center py-20 text-indigo-700 font-semibold">Loading...</div>;

  if (error)
    return (
      <div className="text-center py-20 text-red-600 font-semibold">
        {error}
      </div>
    );

  return (
    <div className="min-h-screen bg-gradient from-indigo-100 via-white to-pink-100 py-10 px-4">
      <div className="max-w-5xl mx-auto backdrop-blur-xl bg-white/60 p-8 rounded-3xl shadow-2xl border border-white/40">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-center mb-8">
          <h1 className="text-4xl font-extrabold text-indigo-700 drop-shadow-md mb-4 sm:mb-0">
            🎓 Student Dashboard
          </h1>
          
          <button
            onClick={() =>
              (window.location.href = "http://localhost:7000/api/student/auth/google")
            }
            className="bg-gradient-to from-red-500 to-pink-500 text-white px-5 py-2.5 rounded-xl hover:shadow-lg hover:scale-105 transition-all duration-300"
          >
            Sign in with Google
          </button>
        </div>

        {/* Info Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-5 mb-8">
          <InfoCard label="Name" value={student?.name} />
          <InfoCard label="Class" value={student?.className} />
          <InfoCard label="Roll No" value={student?.rollNo} />
         <InfoCard label="Teacher(s)" value={student?.teacher?.name || "—"} />

          {/* <InfoCard label="Teacher(s)" value={student?.teachers?.map(t => t.name).join(", ") || "—"} /> */}
        </div>


        {/* Today’s Attendance Summary */}
        <div className="bg-gradient from-indigo-100 via-white to-blue-50 p-5 rounded-2xl text-center mb-10 shadow-md border border-indigo-100">
          <h3 className="text-xl font-semibold text-indigo-800 mb-2">
            Today’s Attendance:{" "}
            {todayAttendance ? (
              <span
                className={`font-bold ${
                  todayAttendance.present ? "text-green-600" : "text-red-600"
                }`}
              >
                {todayAttendance.present ? "Present" : "Absent"}
              </span>
            ) : (
              <span className="text-gray-600">Not marked yet</span>
            )}
          </h3>
          <p className="text-gray-700 text-sm">
            Attendance:{" "}
            <span className="font-semibold text-indigo-700">{attendancePercentage}%</span> | Total:{" "}
            <span className="text-gray-700">{totalDays}</span> | Present:{" "}
            <span className="text-green-600">{presentDays}</span> | Absent:{" "}
            <span className="text-red-600">{absentDays}</span>
          </p>
        </div>

        {/* Calendar */}
        <div className="bg-white/70 p-6 rounded-2xl shadow-lg border border-indigo-100 mb-10">
          <h2 className="text-lg font-semibold text-center text-indigo-700 mb-4">
            Monthly Attendance Calendar
          </h2>
          <div className="flex justify-center">
            <Calendar
              tileClassName={tileClassName}
              className="mx-auto bg-transparent border-none text-center calendar-custom"
            />
          </div>
          <div className="flex justify-center gap-4 mt-4 text-sm text-gray-600">
            <Legend color="bg-green-400" text="Present" />
            <Legend color="bg-red-400" text="Absent" />
            <Legend color="bg-gray-200" text="Not Marked" />
          </div>
        </div>

        {/* Attendance Table */}
        <div className="overflow-x-auto bg-white/60 rounded-2xl shadow-lg border border-gray-200">
          {groupedRecords.length > 0 ? (
            <table className="min-w-full border-collapse text-sm">
              <thead className="bg-indigo-100 text-gray-700">
                <tr>
                  <th className="p-3 border border-gray-300">Date</th>
                  <th className="p-3 border border-gray-300">Subject</th>
                  <th className="p-3 border border-gray-300">Period</th>
                  <th className="p-3 border border-gray-300">Teacher</th>
                  <th className="p-3 border border-gray-300">Status</th>
                </tr>
              </thead>
              <tbody>
                {groupedRecords.map((group) =>
                  group.records.map((rec, idx) => (
                    <tr
                      key={rec._id}
                      className="text-center even:bg-gray-50 hover:bg-indigo-50 transition"
                    >
                      {idx === 0 ? (
                        <td
                          className="border border-gray-300 p-2 align-top font-medium"
                          rowSpan={group.records.length}
                        >
                          {formatDisplayDate(group.date)}
                        </td>
                      ) : null}

                      <td className="border border-gray-300 p-2 text-gray-700">
                        {rec.subject || "—"}
                      </td>
                      <td className="border border-gray-300 p-2 text-gray-700">
                        {rec.period || "—"}
                      </td>
                      <td className="border border-gray-300 p-2 text-gray-700">
                        {rec.markedBy?.name || "—"}
                      </td>
                      <td className="border border-gray-300 p-2 font-semibold">
                        <span
                          className={`px-3 py-1 rounded-full text-xs ${
                            rec.present
                              ? "bg-green-100 text-green-700"
                              : "bg-red-100 text-red-600"
                          }`}
                        >
                          {rec.present ? "Present" : "Absent"}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          ) : (
            <p className="text-gray-500 text-sm italic text-center py-6">
              No attendance records yet.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

// ---------- Reusable Components ----------
const InfoCard = ({ label, value }) => (
  <div className="bg-white/60 backdrop-blur-lg p-4 rounded-2xl text-center shadow-md border border-indigo-100 hover:scale-105 transition-all duration-300">
    <p className="font-semibold text-indigo-700">{label}</p>
    <p className="text-gray-800 mt-1">{value || "—"}</p>
  </div>
);

const Legend = ({ color, text }) => (
  <span className="flex items-center gap-2">
    <span className={`w-3 h-3 ${color} rounded-full border`} /> {text}
  </span>
);
