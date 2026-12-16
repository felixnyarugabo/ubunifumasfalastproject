
import {
  createContext,
  useState,
  useEffect,
  useCallback
} from "react";

import { useLocation } from "react-router";

export const SchoolContext = createContext();

const API_URL = "http://localhost:5000/api";

export async function apiRequest(endpoint, options = {}) {
  const token = localStorage.getItem("schoolToken");

  const headers = {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers
  };

  if (!(options.body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
  }

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers
  });

  const data = await response.json();

  if (!response.ok || data.success === false) {
    throw new Error(data.message || "Request failed.");
  }

  return data;
}

export function SchoolProvider({ children }) {
  const location = useLocation();

  const [students, setStudents] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [classes, setClasses] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [fees, setFees] = useState([]);

  const [results, setResults] = useState([]);
  const [parents, setParents] = useState([]);
  const [lessons, setLessons] = useState([]);

  const [settings, setSettings] = useState({
    schoolName: "",
    registrationNumber: "",
    phone: "",
    email: "",
    address: "",
    academicYear: "2026",
    currentTerm: "Term 1"
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const refreshData = useCallback(async () => {
    const user = JSON.parse(
      localStorage.getItem("schoolUser") || "{}"
    );

    // Shared school management data is for administrators.
    if (user.role !== "admin") {
      return;
    }

    setLoading(true);
    setError("");

    try {
      const [
        studentData,
        teacherData,
        classData,
        attendanceData,
        feeData
      ] = await Promise.all([
        apiRequest("/students"),
        apiRequest("/teachers"),
        apiRequest("/classes"),
        apiRequest("/attendance"),
        apiRequest("/fees")
      ]);

      setStudents(studentData.students || []);
      setTeachers(teacherData.teachers || []);
      setClasses(classData.classes || []);
      setAttendance(attendanceData.attendance || []);
      setFees(feeData.fees || []);

    } catch (err) {
      setError(err.message);
      console.error("School data loading error:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  const isAdminArea = location.pathname.startsWith("/admin");

  useEffect(() => {
    if (
      isAdminArea &&
      localStorage.getItem("schoolToken")
    ) {
      refreshData();
    }
  }, [isAdminArea, refreshData]);

  return (
    <SchoolContext.Provider
      value={{
        students,
        setStudents,
        teachers,
        setTeachers,
        classes,
        setClasses,
        attendance,
        setAttendance,
        fees,
        setFees,
        results,
        setResults,
        parents,
        setParents,
        lessons,
        setLessons,
        settings,
        setSettings,
        loading,
        error,
        refreshData,
        apiRequest
      }}
    >
      {children}
    </SchoolContext.Provider>
  );
}
