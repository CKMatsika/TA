import { NavLink } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { useState, useEffect } from "react";

const API = "http://localhost:4000/api/v1/adaptive-learning";

const links = [
  { to: "/", label: "Dashboard", mark: "01" },
  { to: "/notebook", label: "Notebook", mark: "02" },
  { to: "/lessons", label: "Lessons", mark: "03" },
  { to: "/studio", label: "Content Studio", mark: "04" },
  { to: "/tutor", label: "AI Tutor", mark: "05" },
  { to: "/practice", label: "Practice", mark: "06" },
  { to: "/writing", label: "Writing Support", mark: "07" },
  { to: "/revision", label: "Revision Planner", mark: "08" },
  { to: "/homework", label: "Homework Help", mark: "09" },
  { to: "/resources", label: "Student Resources", mark: "10" },
  { to: "/dashboard", label: "Student Dashboard", mark: "11" },
  { to: "/parent", label: "Parent Portal", mark: "12" },
  { to: "/student-portal", label: "Student Portal", mark: "13" },
  { to: "/specialist", label: "Subject Specialist", mark: "14" },
  { to: "/admin/ai", label: "AI Control Centre", mark: "15" },
  { to: "/adaptive-learning", label: "Adaptive Learning", mark: "16" },
  { to: "/study-groups", label: "Study Groups", mark: "17" },
  { to: "/coach", label: "AI Coach", mark: "18" },
  { to: "/spaced-repetition", label: "Spaced Rep.", mark: "19" },
  { to: "/mock-exams", label: "Mock Exams", mark: "20" },
  { to: "/knowledge-map", label: "Knowledge Map", mark: "21" },
  { to: "/certificates", label: "Certificates", mark: "22" },
  { to: "/notifications", label: "Notifications", mark: "23" },
  { to: "/mentor-sessions", label: "Mentor Sessions", mark: "24" },
  { to: "/learning-insights", label: "Learning Insights", mark: "25" },
  { to: "/parent-intelligence", label: "Parent Intel", mark: "26" },
  { to: "/specialist-insights", label: "Specialist Insights", mark: "27" },
  { to: "/admin-outcomes", label: "Admin Outcomes", mark: "28" },
  { to: "/notification-preferences", label: "Notif. Prefs", mark: "29" },
  { to: "/enterprise-admin", label: "Enterprise Admin", mark: "30" },
  { to: "/tenant-admin", label: "Tenant Admin", mark: "31" },
  { to: "/translation-manager", label: "Translation Mgr", mark: "32" },
];

export default function Sidebar() {
  const { user, logout } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return;
    fetch(`${API}/notifications/unread-count`, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json()).then((d) => setUnreadCount(d.count ?? d.unread ?? 0)).catch(() => {});
    const interval = setInterval(() => {
      fetch(`${API}/notifications/unread-count`, { headers: { Authorization: `Bearer ${token}` } })
        .then((r) => r.json()).then((d) => setUnreadCount(d.count ?? d.unread ?? 0)).catch(() => {});
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <span className="sidebar-brand-mark">TA</span>
        <span className="sidebar-brand-name">Teacher Assistant</span>
      </div>
      <nav className="sidebar-nav">
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            className={({ isActive }) =>
              "sidebar-link" + (isActive ? " sidebar-link-active" : "")
            }
            end={link.to === "/"}
          >
            <span className="sidebar-link-mark">{link.mark}</span>
            {link.label}
            {link.to === "/notifications" && unreadCount > 0 && (
              <span style={{ marginLeft: "auto", background: "#ef4444", color: "#fff", borderRadius: 10, padding: "1px 7px", fontSize: 10, fontWeight: 700, lineHeight: "16px" }}>{unreadCount}</span>
            )}
          </NavLink>
        ))}
      </nav>
      <div className="sidebar-footer">
        <span>{user?.name ?? "Signed in"}</span>
        <button onClick={logout} style={{ marginLeft: 8, background: "none", border: "none", color: "var(--amber-600)", cursor: "pointer", fontSize: 12, fontWeight: 600 }}>Logout</button>
      </div>
    </aside>
  );
}
