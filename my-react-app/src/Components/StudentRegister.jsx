
import React, { useState, useEffect } from "react";
import axios from "axios";
import { useNavigate, Link } from "react-router-dom";
const api_url=import.meta.env.VITE_API_URL
export default function StudentRegister() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    rollNo: "",
    className: "",
    teacherId: "",
  });
  const [teachers, setTeachers] = useState([]);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    // 🔹 Fetch teacher list (for dropdown)
    const fetchTeachers = async () => {
      try {
        const res = await axios.get(`${api_url}/teachers`);
        setTeachers(res.data.teachers || []);
      } catch (err) {
        console.error("Error fetching teachers:", err);
      }
    };
    fetchTeachers();
  }, []);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await axios.post(`${api_url}/student/register`, form);
      navigate("/student-login");
    } catch (err) {
      setError(err.response?.data?.message || "Registration failed");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient from-indigo-100 via-purple-100 to-pink-100">
      <div className="bg-white p-8 rounded-2xl shadow-lg w-full max-w-lg">
        <h2 className="text-2xl font-bold text-center text-indigo-600 mb-6">
          Student Registration
        </h2>
        {error && (
          <p className="text-red-500 text-center text-sm mb-3">{error}</p>
        )}
        <form onSubmit={handleRegister} className="space-y-4">
          <input
            type="text"
            name="name"
            placeholder="Full Name"
            className="w-full border p-3 rounded-lg focus:ring-2 focus:ring-indigo-400"
            onChange={handleChange}
            required
          />
          <input
            type="email"
            name="email"
            placeholder="Email"
            className="w-full border p-3 rounded-lg focus:ring-2 focus:ring-indigo-400"
            onChange={handleChange}
            required
          />
          <input
            type="password"
            name="password"
            placeholder="Password"
            className="w-full border p-3 rounded-lg focus:ring-2 focus:ring-indigo-400"
            onChange={handleChange}
            required
          />
          <input
            type="text"
            name="rollNo"
            placeholder="Roll Number"
            className="w-full border p-3 rounded-lg focus:ring-2 focus:ring-indigo-400"
            onChange={handleChange}
            required
          />
          <input
            type="text"
            name="className"
            placeholder="Class Name"
            className="w-full border p-3 rounded-lg focus:ring-2 focus:ring-indigo-400"
            onChange={handleChange}
            required
          />
          <select
            name="teacherId"
            className="w-full border p-3 rounded-lg focus:ring-2 focus:ring-indigo-400"
            onChange={handleChange}
            required
          >
            <option value="">Select Teacher</option>
            {teachers.map((t) => (
              <option key={t._id} value={t._id}>
                {t.name}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="w-full bg-indigo-600 text-white py-2 rounded-lg hover:bg-indigo-700 transition-all"
          >
            Register
          </button>
        </form>
        <p className="text-sm text-center mt-4">
          Already registered?{" "}
          <Link to="/student-login" className="text-indigo-600 hover:underline">
            Login here
          </Link>
        </p>
      </div>
    </div>
  );
}
