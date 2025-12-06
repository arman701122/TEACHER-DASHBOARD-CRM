
// import React, { useState } from "react";
// import axios from "axios";
// import { useNavigate, Link } from "react-router-dom";

// export default function ParentLogin() {
//   const [email, setEmail] = useState("");
//   const [password, setPassword] = useState("");
//   const [loading, setLoading] = useState(false);
//   const navigate = useNavigate();

//   const handleSubmit = async (e) => {
//     e.preventDefault();
//     setLoading(true);

//     try {
//       const res = await axios.post("http://localhost:7000/api/parent/login", {
//         email,
//         password,
//       });

//       localStorage.setItem("parentToken", res.data.token);
//       localStorage.setItem("parentData", JSON.stringify(res.data.parent));

//       alert("Login successful!");
//       navigate("/parent-dashboard");
//     } catch (err) {
//       console.error("Login error:", err);
//       alert(err.response?.data?.message || "Login failed");
//     } finally {
//       setLoading(false);
//     }
//   };

//   return (
//     <div className="min-h-screen flex items-center justify-center bg-gradient from-indigo-50 to-blue-100 px-4">
//       <div className="bg-white shadow-2xl rounded-2xl p-8 w-full max-w-md border border-gray-200 transform transition-all hover:shadow-indigo-200">
//         <h2 className="text-3xl font-bold mb-6 text-center text-indigo-700">
//           Parent Login
//         </h2>

//         <form onSubmit={handleSubmit} className="flex flex-col space-y-4">
//           <input
//             type="email"
//             placeholder="Enter your email"
//             value={email}
//             onChange={(e) => setEmail(e.target.value)}
//             className="border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition"
//             required
//           />
//           <input
//             type="password"
//             placeholder="Enter your password"
//             value={password}
//             onChange={(e) => setPassword(e.target.value)}
//             className="border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition"
//             required
//           />

//           <button
//             type="submit"
//             disabled={loading}
//             className={`py-2 rounded-lg font-semibold text-white transition-all ${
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
//             to="/parent-register"
//             className="text-indigo-600 hover:underline font-medium"
//           >
//             Register here
//           </Link>
//         </p>
//       </div>
//     </div>
//   );
// }


import React, { useState } from "react";
import axios from "axios";
import { useNavigate, Link } from "react-router-dom";
const api_url=import.meta.env.VITE_API_URL
export default function ParentLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  //  Handle Login
  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await axios.post(`${api_url}/parent/login`, {
        email,
        password,
      });

      //  Save token & parent data
      localStorage.setItem("parentToken", res.data.token);
      localStorage.setItem("parentData", JSON.stringify(res.data.parent));

      alert("Login successful!");
      navigate("/parent-dashboard");
    } catch (err) {
      console.error("Login error:", err);
      alert(err.response?.data?.message || "Invalid credentials");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient from-indigo-50 to-blue-100 px-4">
      <div className="bg-white shadow-2xl rounded-2xl p-8 w-full max-w-md border border-gray-200 transition-all hover:shadow-indigo-200">
        <h2 className="text-3xl font-bold mb-6 text-center text-indigo-700">
          Parent Login
        </h2>

        <form onSubmit={handleSubmit} className="flex flex-col space-y-4">
          <input
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition"
            required
          />

          <input
            type="password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition"
            required
          />

          <button
            type="submit"
            disabled={loading}
            className={`py-2 rounded-lg font-semibold text-white transition-all ${
              loading
                ? "bg-indigo-400 cursor-not-allowed"
                : "bg-indigo-600 hover:bg-indigo-700"
            }`}
          >
            {loading ? "Logging in..." : "Login"}
          </button>
        </form>

        <p className="text-gray-600 text-sm text-center mt-4">
          Don’t have an account?{" "}
          <Link
            to="/parent-register"
            className="text-indigo-600 hover:underline font-medium"
          >
            Register here
          </Link>
        </p>
      </div>
    </div>
  );
}
