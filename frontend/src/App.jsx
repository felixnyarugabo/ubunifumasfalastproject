
import "./App.css";

import { Routes, Route, Navigate } from "react-router";

import AccountSettings from "./pages/AccountSettings";
import ManageOfficials from "./pages/ManageOfficials";
import Community from "./pages/Community";
import Messaging from "./pages/Messaging";

import Register from "./pages/Register";
import Home from "./pages/Home";
import Exams from "./pages/Exams";
import Layout from "./components/Layout";
import Subjects from "./pages/Subjects";
import Dashboard from "./pages/Dashboard";
import Students from "./pages/Students";
import Teachers from "./pages/Teachers";
import Classes from "./pages/Classes";
import Attendance from "./pages/Attendance";
import Fees from "./pages/Fees";
import Results from "./pages/Results";
import Parents from "./pages/Parents";
import Timetable from "./pages/Timetable";
import Settings from "./pages/Settings";
import Login from "./pages/Login";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import ReportCards from "./pages/ReportCards";
import Applications from "./pages/Applications";
import AdminCourses from "./pages/AdminCourses";
import StudentDashboard from "./pages/StudentDashboard";
import StudentCourse from "./pages/StudentCourse";
import TeacherDashboard from "./pages/TeacherDashboard";

import VisitorMessages from "./pages/VisitorMessages";
import HomepageManagement from "./pages/HomepageManagement";

function ProtectedRoute({ children, allowedRoles = [] }) {
  const token = localStorage.getItem("schoolToken");

  const user = JSON.parse(
    localStorage.getItem("schoolUser") || "null"
  );

  if (!token || !user) {
    return <Navigate to="/login" replace />;
  }

  if (!allowedRoles.includes(user.role)) {
    if (user.role === "admin") return <Navigate to="/admin" replace />;
    if (user.role === "student") return <Navigate to="/student" replace />;
    if (user.role === "teacher") return <Navigate to="/teacher" replace />;

    return <Navigate to="/login" replace />;
  }

  return children;
}

function App() {
  return (
    <Routes>
      {/* PUBLIC ROUTES */}
      <Route path="/" element={<Home />} />
      <Route path="/register" element={<Register />} />
      <Route path="/login" element={<Login />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />

      {/* ADMIN ROUTES */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRoles={["admin"]}>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Dashboard />} />

        <Route path="students" element={<Students />} />
        <Route path="teachers" element={<Teachers />} />
        <Route path="classes" element={<Classes />} />
        <Route path="subjects" element={<Subjects />} />
        <Route path="courses" element={<AdminCourses />} />
        <Route path="attendance" element={<Attendance />} />
        <Route path="fees" element={<Fees />} />
        <Route path="results" element={<Results />} />
        <Route path="parents" element={<Parents />} />
        <Route path="timetable" element={<Timetable />} />
        <Route path="exams" element={<Exams />} />
        <Route path="settings" element={<Settings />} />
        <Route path="report-cards" element={<ReportCards />} />
        <Route path="applications" element={<Applications />} />

        <Route path="visitor-messages" element={<VisitorMessages />} />
        <Route path="homepage-management" element={<HomepageManagement />} />

        {/* PRIVATE MESSAGES */}
        <Route path="messages" element={<Messaging />} />

        {/* COMMUNITY */}
        <Route path="community" element={<Community />} />

        {/* OFFICIAL ACCOUNTS */}
        <Route path="account" element={<AccountSettings />} />
        <Route path="officials" element={<ManageOfficials />} />
      </Route>

      {/* STUDENT DASHBOARD */}
      <Route
        path="/student"
        element={
          <ProtectedRoute allowedRoles={["student"]}>
            <StudentDashboard />
          </ProtectedRoute>
        }
      />

      {/* STUDENT COURSE */}
      <Route
        path="/student/course/:courseId"
        element={
          <ProtectedRoute allowedRoles={["student"]}>
            <StudentCourse />
          </ProtectedRoute>
        }
      />

      {/* STUDENT PRIVATE MESSAGES */}
      <Route
        path="/student/messages"
        element={
          <ProtectedRoute allowedRoles={["student"]}>
            <Messaging />
          </ProtectedRoute>
        }
      />

      {/* STUDENT COMMUNITY */}
      <Route
        path="/student/community"
        element={
          <ProtectedRoute allowedRoles={["student"]}>
            <Community />
          </ProtectedRoute>
        }
      />

      {/* STUDENT SETTINGS */}
      <Route
        path="/student/settings"
        element={
          <ProtectedRoute allowedRoles={["student"]}>
            <AccountSettings />
          </ProtectedRoute>
        }
      />

      {/* TEACHER DASHBOARD */}
      <Route
        path="/teacher"
        element={
          <ProtectedRoute allowedRoles={["teacher"]}>
            <TeacherDashboard />
          </ProtectedRoute>
        }
      />

      {/* TEACHER PRIVATE MESSAGES */}
      <Route
        path="/teacher/messages"
        element={
          <ProtectedRoute allowedRoles={["teacher"]}>
            <Messaging />
          </ProtectedRoute>
        }
      />

      {/* TEACHER COMMUNITY */}
      <Route
        path="/teacher/community"
        element={
          <ProtectedRoute allowedRoles={["teacher"]}>
            <Community />
          </ProtectedRoute>
        }
      />

      {/* TEACHER SETTINGS */}
      <Route
        path="/teacher/settings"
        element={
          <ProtectedRoute allowedRoles={["teacher"]}>
            <AccountSettings />
          </ProtectedRoute>
        }
      />

      {/* UNKNOWN ROUTES */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
