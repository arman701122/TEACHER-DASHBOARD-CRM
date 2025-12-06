import React, { useEffect, useState } from "react";
import axios from "axios";
const api_url=import.meta.env.VITE_API_URL
export default function TeacherMonthlyView() {
  const [teacher, setTeacher] = useState(null);
  const [report, setReport] = useState([]);
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [year, setYear] = useState(new Date().getFullYear());

  useEffect(() => {
    const fetchReport = async () => {
      try {
        const teacherData = JSON.parse(localStorage.getItem("teacher"));
        setTeacher(teacherData);
        const res = await axios.get(`${api_url}/teacher/monthly-report`, {
          params: { teacherId: teacherData._id, month, year },
          withCredentials: true,
        });
        setReport(res.data.report || []);
      } catch (err) {
        console.error(err);
      }
    };
    fetchReport();
  }, [month, year]);

  return (
    <div className="max-w-5xl mx-auto p-6 bg-gray-50 min-h-screen">
      <h1 className="text-2xl font-bold text-indigo-700 mb-4">Monthly Attendance Report</h1>

      <table className="w-full text-sm bg-white shadow rounded-lg overflow-hidden">
        <thead className="bg-indigo-600 text-white">
          <tr>
            <th className="p-3 text-left">Student</th>
            <th className="p-3 text-left">Roll No</th>
            <th className="p-3 text-left">Present Days</th>
            <th className="p-3 text-left">Absent Days</th>
          </tr>
        </thead>
        <tbody>
          {report.map((r, i) => (
            <tr key={i} className="border-b hover:bg-indigo-50">
              <td className="p-3">{r.name}</td>
              <td className="p-3">{r.rollNo}</td>
              <td className="p-3 text-green-600">{r.present}</td>
              <td className="p-3 text-red-600">{r.absent}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
