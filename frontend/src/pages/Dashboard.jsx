
import { useEffect, useState } from "react";
import { useNavigate } from "react-router";

import {
  Users,
  GraduationCap,
  School,
  Wallet,
  UserPlus,
  ClipboardCheck,
  BookOpen
} from "lucide-react";

function Dashboard() {
  const navigate = useNavigate();

  const [students, setStudents] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [classes, setClasses] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [fees, setFees] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch dashboard information
  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        setError("");

        const token = localStorage.getItem("schoolToken");

        const headers = token
          ? { Authorization: `Bearer ${token}` }
          : {};

        const endpoints = [
          { url: "students", setter: setStudents },
          { url: "teachers", setter: setTeachers },
          { url: "classes", setter: setClasses },
          { url: "attendance", setter: setAttendance },
          { url: "fees", setter: setFees }
        ];

        const responses = await Promise.all(
          endpoints.map((endpoint) =>
            fetch(`http://localhost:5000/api/${endpoint.url}`, {
              headers
            })
          )
        );

        const results = await Promise.all(
          responses.map(async (response) => {
            const data = await response.json();

            if (!response.ok || !data.success) {
              throw new Error(
                data.message || "Could not load dashboard data"
              );
            }

            return data;
          })
        );

        endpoints.forEach((endpoint, index) => {
          const key = endpoint.url;
          endpoint.setter(results[index][key] || []);
        });

      } catch (err) {
        setError(
          err.message || "Unable to load dashboard information."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  // Calculate total fees collected
  const totalPaid = fees.reduce(
    (total, fee) => total + Number(fee.amount_paid || 0),
    0
  );

  // Calculate attendance rate
  const presentCount = attendance.filter(
    (record) =>
      record.status?.toLowerCase() === "present"
  ).length;

  const attendancePercentage =
    attendance.length > 0
      ? Math.round(
          (presentCount / attendance.length) * 100
        )
      : 0;

  // Dashboard summary cards
  const cards = [
    {
      title: "Total Students",
      value: students.length,
      icon: Users,
      color: "#087a50",
      path: "/admin/students"
    },
    {
      title: "Total Teachers",
      value: teachers.length,
      icon: GraduationCap,
      color: "#2563eb",
      path: "/admin/teachers"
    },
    {
      title: "Total Classes",
      value: classes.length,
      icon: School,
      color: "#9333ea",
      path: "/admin/classes"
    },
    {
      title: "Attendance Rate",
      value: `${attendancePercentage}%`,
      icon: ClipboardCheck,
      color: "#d97706",
      path: "/admin/attendance"
    },
    {
      title: "Fees Collected",
      value: `KES ${totalPaid.toLocaleString()}`,
      icon: Wallet,
      color: "#0891b2",
      path: "/admin/fees"
    }
  ];

  // Quick navigation actions
  const quickActions = [
    {
      title: "Register Student",
      icon: UserPlus,
      path: "/admin/students"
    },
    {
      title: "Manage Teachers",
      icon: GraduationCap,
      path: "/admin/teachers"
    },
    {
      title: "Manage Fees",
      icon: Wallet,
      path: "/admin/fees"
    },
    {
      title: "View Results",
      icon: BookOpen,
      path: "/admin/results"
    }
  ];

  // Get the five most recently registered students
  const recentStudents = [...students]
    .sort(
      (a, b) => Number(b.id) - Number(a.id)
    )
    .slice(0, 5);

  return (
    <div className="dashboard-page">

      {/* Dashboard heading */}
      <div className="page-header">
        <div>
          <h1>Dashboard</h1>
          <p>
            Welcome to MASFA School Management System.
          </p>
        </div>
      </div>

      {/* Error message */}
      {error && (
        <div
          style={{
            background: "#fee2e2",
            color: "#b91c1c",
            padding: "12px",
            borderRadius: "8px",
            marginBottom: "20px"
          }}
        >
          {error}
        </div>
      )}

      {/* Summary cards */}
      <div className="dashboard-cards">
        {cards.map((card) => {
          const Icon = card.icon;

          return (
            <div
              className="dashboard-card"
              key={card.title}
              onClick={() => navigate(card.path)}
              onKeyDown={(event) => {
                if (
                  event.key === "Enter" ||
                  event.key === " "
                ) {
                  event.preventDefault();
                  navigate(card.path);
                }
              }}
              role="button"
              tabIndex={0}
              style={{ cursor: "pointer" }}
            >
              <div
                className="dashboard-icon"
                style={{
                  backgroundColor: card.color
                }}
              >
                <Icon size={24} color="white" />
              </div>

              <div>
                <p>{card.title}</p>
                <h2>
                  {loading ? "..." : card.value}
                </h2>
              </div>
            </div>
          );
        })}
      </div>

      {/* Quick actions */}
      <section className="dashboard-section">
        <h2>Quick Actions</h2>

        <div className="quick-actions">
          {quickActions.map((action) => {
            const Icon = action.icon;

            return (
              <button
                key={action.title}
                type="button"
                onClick={() => navigate(action.path)}
              >
                <Icon size={20} />
                {action.title}
              </button>
            );
          })}
        </div>
      </section>

      {/* Recently registered students */}
      <section className="dashboard-section">
        <h2>Recently Registered Students</h2>

        <div className="students-table-container">
          <table className="students-table">
            <thead>
              <tr>
                <th>Student Name</th>
                <th>Class</th>
                <th>Gender</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="3">
                    Loading students...
                  </td>
                </tr>
              ) : recentStudents.length > 0 ? (
                recentStudents.map((student) => (
                  <tr key={student.id}>
                    <td>
                      {student.first_name || student.firstName}{" "}
                      {student.last_name || student.lastName}
                    </td>

                    <td>
                      {student.class_name ||
                        student.className ||
                        "Not assigned"}
                    </td>

                    <td>
                      {student.gender || "Not specified"}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="3">
                    No students registered yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

    </div>
  );
}

export default Dashboard;
