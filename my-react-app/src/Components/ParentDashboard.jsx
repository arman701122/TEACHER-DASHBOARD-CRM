import React, { useEffect, useState } from "react";
import axios from "axios";
const api_url=import.meta.env.VITE_API_URL
export default function ParentDashboard() {
  const [parent, setParent] = useState(null);
  const [attendance, setAttendance] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // ---------- Helpers ----------
  const toDateKey = (dateString) =>
    new Date(dateString).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }); // YYYY-MM-DD

  const formatDisplayDate = (dateString) =>
    new Date(dateString).toLocaleDateString("en-GB", {
      timeZone: "Asia/Kolkata",
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

  // ------------------- Fetch Parent + Attendance -------------------
  useEffect(() => {
    const fetchParentDashboard = async () => {
      try {
        setLoading(true);
        setError("");

        const token = localStorage.getItem("parentToken");
        const linkedParentId = localStorage.getItem("linkedParentId");
        let res;

        if (token) {
          res = await axios.get(`${api_url}/parent/dashboard`, {
            headers: { Authorization: `Bearer ${token}` },
            withCredentials: true,
          });
        } else if (linkedParentId) {
          res = await axios.get(`${api_url}/api/parent/${linkedParentId}`, {
            withCredentials: true,
          });
        } else {
          throw new Error("Unauthorized access — please login again.");
        }

        const parentData = res.data?.parent;
        if (!parentData) throw new Error("Parent data not found.");

        setParent(parentData);

        // Fetch attendance for each child (with teacher details)
        const attendanceData = {};
        const promises = (parentData.children || []).map(async (child) => {
          try {
            const attRes = await axios.get(
              `${api_url}/attendance/student/${child._id}`,
              { withCredentials: true }
            );
            // raw list
            attendanceData[child._id] = attRes.data.attendance || [];
          } catch (err) {
            console.error(`Error fetching attendance for ${child.name}:`, err);
            attendanceData[child._id] = [];
          }
        });

        await Promise.all(promises);
        setAttendance(attendanceData);
      } catch (err) {
        console.error("Parent Dashboard Error:", err);
        setError(
          err.response?.data?.message || err.message || "Unable to load parent dashboard."
        );
      } finally {
        setLoading(false);
        localStorage.removeItem("linkedParentId");
      }
    };

    fetchParentDashboard();
  }, []);

  // ------------------- Loading & Error UI -------------------
  if (loading)
    return (
      <div className="flex justify-center items-center min-h-screen bg-gradient from-indigo-50 to-blue-100 text-gray-700 text-lg font-semibold">
        Loading Parent Dashboard...
      </div>
    );

  if (error)
    return (
      <div className="flex justify-center items-center min-h-screen bg-gradient from-red-50 to-pink-100 text-red-700 font-semibold text-lg">
        {error}
      </div>
    );


  const getGroupedRecords = (records = []) => {
  const grouped = {}; // { 'YYYY-MM-DD': [records] }

  for (const rec of records) {
    const key = toDateKey(rec.date);
    if (!grouped[key]) grouped[key] = [];
    grouped[key].push(rec);
  }

  // Sort each day's records by period
  Object.keys(grouped).forEach((key) => {
    grouped[key].sort((a, b) => (a.period || 0) - (b.period || 0));
  });

  // Return grouped array sorted by date (latest first)
  const sortedKeys = Object.keys(grouped).sort((a, b) => new Date(b) - new Date(a));

  return sortedKeys.map((date) => ({
    date,
    records: grouped[date],
  }));
};

  // ------------------- Main Dashboard UI -------------------
  return (
    <div className="min-h-screen bg-gradient from-indigo-50 to-blue-100 py-10 px-4">
      <div className="max-w-6xl mx-auto bg-white p-6 md:p-10 shadow-2xl rounded-2xl border border-indigo-100">
        <div className="flex flex-col md:flex-row justify-center items-center mb-8">
          <h1 className="text-3xl md:text-4xl font-bold text-indigo-700">Parent Dashboard</h1>
        </div>

        <h2 className="text-lg md:text-xl font-semibold text-gray-700 mb-6 text-center">
          Welcome, <span className="text-indigo-600">{parent?.name || "Parent"}</span>
        </h2>

        {(!parent?.children || parent.children.length === 0) ? (
          <p className="text-gray-500 text-center italic">No children linked to this parent.</p>
        ) : (
          parent.children.map((child) => {
            const rawRecords = attendance[child._id] || [];
            const groupedRecords = getGroupedRecords(rawRecords);

            const totalDays = groupedRecords.length;
            const presentCount = groupedRecords.filter((r) => r.present).length;
            const absentCount = totalDays - presentCount;

            return (
              <div key={child._id} className="bg-gray-50 p-5 rounded-xl mb-8 border border-gray-200 shadow-sm hover:shadow-md transition-all">
                <div className="flex flex-col md:flex-row md:justify-between md:items-center mb-3">
                  <p className="text-lg font-bold text-gray-800">
                    {child.name} <span className="text-sm text-gray-500">(Class: {child.className})</span>
                  </p>
                  <p className="text-sm text-gray-600 mt-2 md:mt-0">
                    Roll No: <span className="font-semibold">{child.rollNo}</span>
                  </p>
                </div>

                <div className="bg-indigo-50 p-4 rounded-lg mb-4 text-sm text-gray-700 border border-indigo-100">
                  {totalDays > 0 ? (
                    <p>
                      Total Days: <span className="font-semibold">{totalDays}</span> | Present:{" "}
                      <span className="text-green-600 font-semibold">{presentCount}</span> | Absent:{" "}
                      <span className="text-red-600 font-semibold">{absentCount}</span>
                    </p>
                  ) : (
                    <p>No attendance records yet.</p>
                  )}
                </div>

                <div className="overflow-x-auto mt-3">
                  {groupedRecords.length > 0 ? (
                    <table className="min-w-full text-sm border border-gray-300 rounded-lg overflow-hidden">
<thead className="bg-indigo-100 text-gray-700">
  <tr>
    <th className="p-3 border border-gray-300">Date</th>
    <th className="p-3 border border-gray-300">Status</th>
    <th className="p-3 border border-gray-300">Period</th>
    <th className="p-3 border border-gray-300"> Subject</th>
  </tr>
</thead>
<tbody>
  {groupedRecords.map((group) =>
    group.records.map((rec, idx) => (
      <tr
        key={rec._id}
        className="text-center even:bg-gray-50 hover:bg-indigo-50 transition"
      >
        {idx === 0 && (
          <td
            rowSpan={group.records.length}
            className="border border-gray-300 p-2 align-top font-medium"
          >
            {formatDisplayDate(group.date)}
          </td>
        )}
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
        <td className="border border-gray-300 p-2">{rec.period || "—"}</td>
        <td className="border border-gray-300 p-2 text-gray-800 font-medium">
       {rec.subject || "—"}
       </td>

      </tr>
    ))
  )}
</tbody>
                 </table>
                  ) : (
                    <p className="text-gray-500 text-sm italic mt-3 text-center">No attendance records yet.</p>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
