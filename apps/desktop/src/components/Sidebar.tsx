import { NavLink } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

const links = [
  { to: "/", label: "Dashboard", mark: "01" },
  { to: "/notebook", label: "Notebook", mark: "02" },
  { to: "/lessons", label: "Lessons", mark: "03" },
  { to: "/studio", label: "Content Studio", mark: "04" },
  { to: "/resources", label: "Student Resources", mark: "05" },
  { to: "/dashboard", label: "Student Dashboard", mark: "06" },
  { to: "/parent", label: "Parent Portal", mark: "07" },
  { to: "/student-portal", label: "Student Portal", mark: "08" },
  { to: "/specialist", label: "Subject Specialist", mark: "09" },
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
