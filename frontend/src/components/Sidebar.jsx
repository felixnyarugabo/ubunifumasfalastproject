
import { useEffect, useState } from "react";
import { NavLink } from "react-router";
import {
  ClipboardList,
  FileSpreadsheet,
  LayoutDashboard,
  Users,
  GraduationCap,
  School,
  ClipboardCheck,
  Wallet,
  FileText,
  UserRound,
  CalendarDays,
  Settings as SettingsIcon,
  BookOpen,
  UserCheck,
  MessageCircle,
  MessageSquare,
  Mail,
  Globe,
  ShieldCheck
} from "lucide-react";

import { apiRequest } from "../context/SchoolContext";

const menuItems = [
  { name: "Dashboard", path: "/admin", icon: LayoutDashboard },
  { name: "Applications", path: "/admin/applications", icon: UserCheck },
  { name: "Students", path: "/admin/students", icon: Users },
  { name: "Teachers", path: "/admin/teachers", icon: GraduationCap },
  { name: "Classes", path: "/admin/classes", icon: School },
  { name: "Subjects", path: "/admin/subjects", icon: BookOpen },
  { name: "Courses", path: "/admin/courses", icon: BookOpen },
  { name: "Attendance", path: "/admin/attendance", icon: ClipboardCheck },
  { name: "Fees", path: "/admin/fees", icon: Wallet },
  { name: "Results", path: "/admin/results", icon: FileText },
  { name: "Parents", path: "/admin/parents", icon: UserRound },
  { name: "Timetable", path: "/admin/timetable", icon: CalendarDays },
  { name: "Private Messages", path: "/admin/messages", icon: MessageSquare },
  { name: "Visitor Messages", path: "/admin/visitor-messages", icon: Mail },
  { name: "Homepage Management", path: "/admin/homepage-management", icon: Globe },
  { name: "Community", path: "/admin/community", icon: MessageCircle },
  { name: "Settings", path: "/admin/settings", icon: SettingsIcon },
  { name: "My Account", path: "/admin/account", icon: UserRound },
  { name: "Exams", path: "/admin/exams", icon: ClipboardList },
  { name: "Report Cards", path: "/admin/report-cards", icon: FileSpreadsheet }
];

function Sidebar() {
  const [isMainAdmin, setIsMainAdmin] = useState(false);

  useEffect(() => {
    let active = true;

    const loadProfile = async () => {
      try {
        const data = await apiRequest("/auth/profile");
        const profile = data.user;

        if (!active || !profile) return;

        const storedUser = JSON.parse(
          localStorage.getItem("schoolUser") || "null"
        );

        const updatedUser = {
          ...storedUser,
          id: profile.id,
          fullName: profile.full_name,
          email: profile.email,
          role: profile.role,
          isMainAdmin:
            profile.isMainAdmin === true ||
            Number(profile.is_main_admin) === 1
        };

        localStorage.setItem("schoolUser", JSON.stringify(updatedUser));
        setIsMainAdmin(updatedUser.isMainAdmin);
      } catch (error) {
        console.error("Could not load administrator profile:", error);
      }
    };

    loadProfile();

    return () => {
      active = false;
    };
  }, []);

  const visibleItems = isMainAdmin
    ? [
        ...menuItems,
        {
          name: "Manage Officials",
          path: "/admin/officials",
          icon: ShieldCheck
        }
      ]
    : menuItems;

  return (
    <aside className="sidebar">
      <h2 className="sidebar-logo">MASFA SCHOOL</h2>

      <nav>
        {visibleItems.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === "/admin"}
              className="sidebar-link"
              title={item.name}
            >
              <Icon size={21} />
              <span>{item.name}</span>
            </NavLink>
          );
        })}
      </nav>
    </aside>
  );
}

export default Sidebar;
