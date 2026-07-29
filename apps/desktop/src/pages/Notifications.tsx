import { useState, useEffect } from "react";

const API = "http://localhost:4000/api/v1/adaptive-learning";
const token = () => localStorage.getItem("token") ?? "";
function headers() { return { Authorization: `Bearer ${token()}`, "Content-Type": "application/json" }; }

export default function Notifications() {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    fetch(`${API}/notifications`, { headers: headers() })
      .then((r) => r.json()).then((d) => setNotifications(d.items ?? [])).catch(() => {});
    fetch(`${API}/notifications/unread-count`, { headers: headers() })
      .then((r) => r.json()).then((d) => setUnreadCount(d.count ?? d.unread ?? 0)).catch(() => {});
  }, []);

  async function markRead(id: string) {
    const r = await fetch(`${API}/notifications/${id}/read`, { method: "POST", headers: headers() });
    if (r.ok) { setNotifications(notifications.map((n) => n.id === id ? { ...n, read: true } : n)); setUnreadCount(Math.max(0, unreadCount - 1)); }
  }

  async function markAllRead() {
    await Promise.all(notifications.filter((n) => !n.read).map((n) => markRead(n.id)));
  }

  return (
    <div>
      <div className="page-header">
        <h1>Notifications {unreadCount > 0 && <span style={{ fontSize: 14, color: "#ef4444", marginLeft: 8 }}>({unreadCount} unread)</span>}</h1>
        <p className="page-subtitle">Stay updated on your learning journey</p>
      </div>

      {unreadCount > 0 && (
        <button onClick={markAllRead} style={{ marginBottom: 16, padding: "6px 16px", borderRadius: 6, border: "1px solid var(--chalk-300)", background: "transparent", fontSize: 12, cursor: "pointer" }}>
          Mark All Read
        </button>
      )}

      {notifications.map((n) => (
        <div key={n.id} className="card" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", opacity: n.read ? 0.6 : 1, borderLeft: n.read ? "none" : "3px solid var(--amber-500)" }}>
          <div>
            <span style={{ fontWeight: 600, fontSize: 14 }}>{n.title}</span>
            <p style={{ fontSize: 12, color: "#5b6b64", marginTop: 2 }}>{n.message}</p>
            <span style={{ fontSize: 11, color: "#5b6b64" }}>{new Date(n.createdAt).toLocaleString()}</span>
            {n.type && <span style={{ marginLeft: 8, fontSize: 10, padding: "2px 6px", borderRadius: 4, background: "var(--chalk-100)", textTransform: "capitalize" }}>{n.type.replace(/_/g, " ")}</span>}
          </div>
          {!n.read && (
            <button onClick={() => markRead(n.id)} style={{ padding: "4px 10px", borderRadius: 4, border: "1px solid var(--chalk-300)", background: "transparent", fontSize: 11, cursor: "pointer", whiteSpace: "nowrap" }}>Mark Read</button>
          )}
        </div>
      ))}
      {notifications.length === 0 && <p style={{ color: "#5b6b64", textAlign: "center", padding: 40 }}>No notifications yet</p>}
    </div>
  );
}
