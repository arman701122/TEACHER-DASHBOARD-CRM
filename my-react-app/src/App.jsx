
import React from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Home from "./Components/Home";
import TeacherLogin from "./Components/TeacherLogin";
import StudentLogin from "./Components/StudentLogin";
import AdminLogin from "./Components/AdminLogin";
import ParentLogin from "./Components/ParentLogin";
import TeacherDasboard from "./Components/TeacherDasboard";
import TeacherRegister from "./Components/TeacherRegister";
import StudentRegister from "./Components/StudentRegister";
import StudentDashboard from "./Components/StudentDashboard";
import AdminRegister from "./Components/AdminRegister";
import AdminDashboard from "./Components/AdminDashboard";
import ParentRegister from "./Components/ParentRegister";
import ParentDashboard from "./Components/ParentDashboard";
import TeacherMonthlyView from "./Components/TeacherMonthlyView";




function App() {
  return (
    
      <Routes>
        <Route path="/" element={<Home />} />

      <Route path="/teacher" element={<TeacherLogin />} />
       <Route path="/teacher-register" element={<TeacherRegister/>}></Route>
       <Route path="/teacher-dashboard" element={<TeacherDasboard/>}></Route>

       <Route path="/student-login" element={<StudentLogin />} />
       <Route path="/student-register" element={<StudentRegister/>}></Route>
       <Route path="/student-dashboard" element={<StudentDashboard/>}></Route>

        <Route path="/admin-login" element={<AdminLogin />} />
       <Route path="/admin-register" element={<AdminRegister/>}></Route>
       <Route path="/admin-dashboard" element={<AdminDashboard/>}></Route>
       
       
       <Route path="/parent" element={<ParentLogin />} />
       <Route path="/parent-register" element={<ParentRegister/>}></Route>
       <Route path="/parent-dashboard" element={<ParentDashboard/>}></Route>

       <Route path="/monthly-view" element={<TeacherMonthlyView/>}></Route>
      
      </Routes>
       
  );
}

export default App;
