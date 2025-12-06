

// import React, { useState } from "react";
// import { useNavigate, Link } from "react-router-dom";

// export default function TeacherLogin() {
//   const [email, setEmail] = useState("");
//   const [password, setPassword] = useState("");
//   const [loading, setLoading] = useState(false);
//   const navigate = useNavigate();

//   const handleLogin = async (e) => {
//     e.preventDefault();

//     if (!email || !password) {
//       alert("Please fill in both fields");
//       return;
//     }

//     setLoading(true);
//     try {
//       const res = await fetch("http://localhost:7000/api/teacher/login", {
//         method: "POST",
//         headers: { "Content-Type": "application/json" },
//         credentials: "include",
//         body: JSON.stringify({ email, password }),
//       });

//       const data = await res.json();

//       if (res.ok) {
//         alert(" Login successful!");
//         navigate("/teacher-dashboard"); //  Fixed typo
//       } else {
//         alert(data.message || "Invalid credentials");
//       }
//     } catch (err) {
//       console.error(" Login Error:", err);
//       alert("Server error! Please try again later.");
//     } finally {
//       setLoading(false);
//     }
//   };

//   return (
//     <div className="min-h-screen flex items-center justify-center bg-gradient from-purple-100 to-indigo-200 px-4">
//       <div className="bg-white shadow-2xl rounded-2xl p-8 w-full max-w-md">
//         <h2 className="text-3xl font-bold mb-6 text-center text-indigo-700">
//           Teacher Login
//         </h2>

//         <form onSubmit={handleLogin} className="flex flex-col space-y-4">
//           <input
//             type="email"
//             placeholder="Email address"
//             value={email}
//             onChange={(e) => setEmail(e.target.value)}
//             className="border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
//             required
//           />
//           <input
//             type="password"
//             placeholder="Password"
//             value={password}
//             onChange={(e) => setPassword(e.target.value)}
//             className="border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
//             required
//           />

//           <button
//             type="submit"
//             disabled={loading}
//             className={`py-2 rounded-lg text-white font-semibold transition-colors ${
//               loading
//                 ? "bg-indigo-400 cursor-not-allowed"
//                 : "bg-indigo-600 hover:bg-indigo-700"
//             }`}
//           >
//             {loading ? "Logging in..." : "Login"}
//           </button>
//         </form>

//         <p className="text-gray-600 text-sm text-center mt-4">
//           Don’t have an account?{" "}
//           <Link
//             to="/teacher-register"
//             className="text-indigo-600 hover:underline cursor-pointer"
//           >
//             Register here
//           </Link>
//         </p>
//       </div>
//     </div>
//   );
// }





import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
const api_url=import.meta.env.VITE_API_URL
export default function TeacherLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();

    if (!email || !password) {
      alert("⚠️ Please fill in both fields!");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${api_url}/teacher/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include", // keep cookies like JWT
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (res.ok) {
        alert("✅ Login successful!");
        localStorage.setItem("teacherInfo", JSON.stringify(data.teacher)); // store teacher info
        navigate("/teacher-dashboard"); // redirect to dashboard
      } else {
        alert(data.message || "❌ Invalid email or password");
      }
    } catch (err) {
      console.error("Login Error:", err);
      alert("⚠️ Server not responding! Please try again later.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to- from-purple-100 to-indigo-200 px-4">
      <div className="bg-white shadow-2xl rounded-2xl p-8 w-full max-w-md">
        <h2 className="text-3xl font-bold mb-6 text-center text-indigo-700">
          Teacher Login
        </h2>

        <form onSubmit={handleLogin} className="flex flex-col space-y-4">
          <input
            type="email"
            placeholder="Email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            required
          />

          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            required
          />

          <button
            type="submit"
            disabled={loading}
            className={`py-2 rounded-lg text-white font-semibold transition-colors ${
              loading
                ? "bg-indigo-400 cursor-not-allowed"
                : "bg-indigo-600 hover:bg-indigo-700"
            }`}
          >
            {loading ? "Logging in..." : "Login"}
          </button>
        </form>
      </div>
    </div>
  );
}
