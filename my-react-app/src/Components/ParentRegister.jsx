

import React, { useState, useEffect } from "react";
import axios from "axios";
import { useNavigate, Link } from "react-router-dom";
const api_url=import.meta.env.VITE_API_URL
export default function ParentRegister() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    children: [],
  });
  const [students, setStudents] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  //  Fetch all students for child assignment
  useEffect(() => {
    const fetchStudents = async () => {
      try {
        const res = await axios.get(`${api_url}/students`);
        setStudents(res.data.students || []);
      } catch (err) {
        console.error("Error fetching students:", err);
        alert("Failed to load students. Please check backend connection.");
      } finally {
        setLoading(false);
      }
    };
    fetchStudents();
  }, []);

  //  Handle input changes
  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  //  Select multiple children
  const handleSelectChild = (e) => {
    const selectedIds = Array.from(e.target.selectedOptions).map(
      (opt) => opt.value
    );
    setForm({ ...form, children: selectedIds });
  };

  //  Register Parent
  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${api_url}/parent/register`, form);
      alert("Parent registered successfully!");
      navigate("/parent");
    } catch (err) {
      console.error("Registration error:", err);
      alert(err.response?.data?.message || "Error registering parent");
    }
  };

  //  Filter students by name or class
  const filteredStudents = students.filter(
    (student) =>
      student.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.className.toLowerCase().includes(searchTerm.toLowerCase())
  );

  //  Group students by class
  const groupedStudents = filteredStudents.reduce((groups, student) => {
    const cls = student.className || "Unassigned";
    if (!groups[cls]) groups[cls] = [];
    groups[cls].push(student);
    return groups;
  }, {});

  //  Sort classes alphabetically
  const sortedClasses = Object.keys(groupedStudents).sort((a, b) =>
    a.localeCompare(b, undefined, { numeric: true })
  );

  if (loading)
    return (
      <div className="flex justify-center items-center min-h-screen bg-gradient from-indigo-50 to-blue-100">
        <p className="text-lg font-semibold text-indigo-700 animate-pulse">
          Loading students...
        </p>
      </div>
    );

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient from-indigo-50 to-blue-100 px-4">
      <div className="bg-white shadow-2xl rounded-2xl p-8 w-full max-w-md border border-gray-200">
        <h2 className="text-3xl font-bold mb-6 text-center text-indigo-700">
          Parent Registration
        </h2>

        <form className="flex flex-col space-y-4" onSubmit={handleSubmit}>
          {/* Parent Info */}
          <input
            type="text"
            name="name"
            placeholder="Parent Name"
            value={form.name}
            onChange={handleChange}
            className="border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-indigo-500"
            required
          />
          <input
            type="email"
            name="email"
            placeholder="Parent Email"
            value={form.email}
            onChange={handleChange}
            className="border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-indigo-500"
            required
          />
          <input
            type="password"
            name="password"
            placeholder="Password"
            value={form.password}
            onChange={handleChange}
            className="border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-indigo-500"
            required
          />

          {/* Child Selection */}
          <label className="font-semibold text-gray-700 mt-2">
            Assign Children:
          </label>

          <input
            type="text"
            placeholder="Search by name or class..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 mb-2"
          />

          <select
            multiple
            value={form.children}
            onChange={handleSelectChild}
            className="border border-gray-300 rounded-lg px-3 py-2 h-48 overflow-auto focus:ring-2 focus:ring-indigo-500"
          >
            {sortedClasses.length > 0 ? (
              sortedClasses.map((className, index) => (
                <optgroup
                  key={className}
                  label={`${index + 1}. ${className.toUpperCase()}`}
                  className="font-semibold text-gray-700 bg-gray-50"
                >
                  {groupedStudents[className].map((student) => (
                    <option key={student._id} value={student._id}>
                      {student.name} (Roll: {student.rollNo})
                    </option>
                  ))}
                </optgroup>
              ))
            ) : (
              <option disabled>No students found</option>
            )}
          </select>

          <button
            type="submit"
            className="bg-indigo-600 text-white py-2 rounded-lg hover:bg-indigo-700 transition-colors font-semibold mt-2"
          >
            Register Parent
          </button>
        </form>

        <p className="text-gray-600 text-sm text-center mt-4">
          Already have an account?{" "}
          <Link
            to="/parent"
            className="text-indigo-600 hover:underline font-medium"
          >
            Login here
          </Link>
        </p>
      </div>
    </div>
  );
}
