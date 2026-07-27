import { NavLink } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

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
];

export default function Sidebar() {
  const { user, logout } = useAuth();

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
