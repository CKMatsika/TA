import { NavLink } from "react-router-dom";

const links = [
  { to: "/", label: "Dashboard", mark: "01" },
  { to: "/notebook", label: "Notebook", mark: "02" },
  { to: "/lessons", label: "Lessons", mark: "03" },
  { to: "/studio", label: "Content Studio", mark: "04" },
  { to: "/resources", label: "Student Resources", mark: "05" },
];

export default function Sidebar() {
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
      <div className="sidebar-footer">Signed in as Ms. C. Matsika</div>
    </aside>
  );
}
