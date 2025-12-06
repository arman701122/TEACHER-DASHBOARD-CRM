import React, { useState } from "react";
const api_url=import.meta.env.VITE_API_URL
export default function Home() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-gradient from-indigo-50 via-blue-50 to-blue-100 font-sans">
      {/* Navbar */}
      <nav className="bg-indigo-700 text-white px-6 py-4 flex justify-between items-center shadow-md sticky top-0 z-50">
        <h1 className="text-2xl md:text-3xl font-extrabold tracking-wide">
          Smart Attendance
        </h1>

        {/* Desktop Links */}
        <div className="hidden md:flex space-x-6 text-sm font-medium">
          <a
            href="/teacher"
            className="hover:text-gray-200 transition-colors flex items-center gap-2"
          >
             Teacher Login
          </a>
          <a
            href="/student-login"
            className="hover:text-gray-200 transition-colors flex items-center gap-2"
          >
            Student Login
          </a>
          <a
            href="/admin-login"
            className="hover:text-gray-200 transition-colors flex items-center gap-2"
          >
            Admin Login
          </a>
          <a
            href="/parent"
            className="hover:text-gray-200 transition-colors flex items-center gap-2"
          >
            Parent Login
          </a>
        </div>

        {/* Mobile Menu Button */}
        <button
          className="md:hidden focus:outline-none transition-transform duration-300"
          onClick={() => setMenuOpen(!menuOpen)}
        >
          <svg
            className="w-7 h-7"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            xmlns="http://www.w3.org/2000/svg"
          >
            {menuOpen ? (
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M6 18L18 6M6 6l12 12"
              />
            ) : (
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M4 6h16M4 12h16M4 18h16"
              />
            )}
          </svg>
        </button>
      </nav>

      {/* Mobile Menu */}
      {menuOpen && (
        <div className="bg-indigo-600 text-white md:hidden flex flex-col px-6 py-4 space-y-3 shadow-md animate-slide-down">
          <a
            href="/teacher"
            className="hover:text-gray-200 border-b border-indigo-500 pb-1"
          >
          Teacher Login
          </a>
          <a
            href="/student-login"
            className="hover:text-gray-200 border-b border-indigo-500 pb-1"
          >
             Student Login
          </a>
          <a
            href="/admin-login"
            className="hover:text-gray-200 border-b border-indigo-500 pb-1"
          >
             Admin Login
          </a>
          <a
            href="/parent"
            className="hover:text-gray-200 border-b border-indigo-500 pb-1"
          >
             Parent Login
          </a>
        </div>
      )}

      {/* Hero Section */}
      <main className="flex-1 flex flex-col items-center justify-center text-center px-6 py-20">
        <h2 className="text-4xl md:text-6xl font-extrabold text-gray-800 leading-tight mb-4">
          Smart Attendance Management
        </h2>
        <p className="text-gray-600 text-lg md:text-xl max-w-2xl mb-10">
          A complete MERN-based system to manage classes, attendance tracking, and reports — all in one platform.
        </p>

        {/* Buttons Section */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mt-6 w-full max-w-4xl">
          <a
            href="/teacher"
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-4 rounded-2xl shadow-lg transition-all duration-200 font-semibold flex items-center justify-center gap-2 transform hover:-translate-y-1"
          >
             Teacher Login
          </a>
          <a
            href="/student-login"
            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-4 rounded-2xl shadow-lg transition-all duration-200 font-semibold flex items-center justify-center gap-2 transform hover:-translate-y-1"
          >
             Student Login
          </a>
          <a
            href="/admin-login"
            className="bg-purple-600 hover:bg-purple-700 text-white px-6 py-4 rounded-2xl shadow-lg transition-all duration-200 font-semibold flex items-center justify-center gap-2 transform hover:-translate-y-1"
          >
             Admin Login
          </a>
          <a
            href="/parent"
            className="bg-green-600 hover:bg-green-700 text-white px-6 py-4 rounded-2xl shadow-lg transition-all duration-200 font-semibold flex items-center justify-center gap-2 transform hover:-translate-y-1"
          >
             Parent Login
          </a>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-gray-900 text-gray-300 text-center py-5 text-sm mt-auto">
        © {new Date().getFullYear()} Smart Attendance System | All Rights Reserved
      </footer>
    </div>
  );
}
