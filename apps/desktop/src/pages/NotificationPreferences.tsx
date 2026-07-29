import { useState, useEffect } from "react";

const BASE = import.meta.env.VITE_API_URL ?? "http://localhost:4000";
const API = `${BASE}/api/v1/learning-intelligence`;
const token = () => localStorage.getItem("token") ?? "";
function headers() { return { Authorization: `Bearer ${token()}`, "Content-Type": "application/json" }; }

const CATEGORY_LABELS: Record<string, string> = {
  parent_weekly: "Parent Weekly Summary",
  parent_weak_topic: "Parent Weak Topic Alert",
  parent_intervention: "Parent Intervention Update",
  parent_inactivity: "Parent Inactivity Alert",
  student_revision: "Student Revision Reminder",
  student_priority: "Student Priority Alert",
  student_achievement: "Student Achievement",
  student_recommendation: "Student Recommendation",
  admin_job_failure: "Admin Job Failure",
  admin_privacy: "Admin Privacy Notice",
};

export default function NotificationPreferences() {
  const [preferences, setPreferences] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setLoading(true);
    fetch(`${API}/notification-preferences`, { headers: headers() })
      .then(r => r.json())
      .then(d => setPreferences(d.items ?? d ?? []))
      .catch(() => setError("Failed to load notification preferences"))
      .finally(() => setLoading(false));
  }, []);

  async function togglePreference(category: string, channel: string, isEnabled: boolean) {
    try {
      const r = await fetch(`${API}/notification-preferences/${category}/${channel}`, {
        method: "PUT", headers: headers(),
        body: JSON.stringify({ isEnabled }),
      });
      if (r.ok) {
        setPreferences(preferences.map(p =>
          p.category === category && p.channel === channel ? { ...p, isEnabled } : p
        ));
      }
    } catch { setError("Failed to update preference"); }
  }

  if (loading) return <div className="panel" style={{ textAlign: "center", padding: 48 }}><p style={{ color: "#5b6b64" }}>Loading preferences...</p></div>;

  return (
    <div>
      <div className="page-header">
        <h1>Notification Preferences</h1>
        <p className="page-subtitle">Manage your notification channels and preferences</p>
      </div>

      {error && <div className="error-banner">{error}</div>}

      <div className="panel">
        <table style={{ width: "100%", fontSize: 13, borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ borderBottom: "1px solid var(--chalk-200)" }}>
              <th style={{ textAlign: "left", padding: "10px 8px" }}>Category</th>
              <th style={{ textAlign: "left", padding: "10px 8px" }}>Channel</th>
              <th style={{ textAlign: "center", padding: "10px 8px", width: 80 }}>Enabled</th>
              <th style={{ textAlign: "left", padding: "10px 8px" }}>Quiet Hours</th>
            </tr>
          </thead>
          <tbody>
            {preferences.length === 0 && (
              <tr><td colSpan={4} style={{ textAlign: "center", padding: 24, color: "#5b6b64" }}>No preferences found</td></tr>
            )}
            {preferences.map((p: any, i: number) => (
              <tr key={i} style={{ borderBottom: "1px solid var(--chalk-100)" }}>
                <td style={{ padding: "10px 8px", fontWeight: 600 }}>{CATEGORY_LABELS[p.category] ?? p.category.replace(/_/g, " ")}</td>
                <td style={{ padding: "10px 8px", textTransform: "capitalize" }}>{p.channel?.replace(/_/g, " ") ?? "in_app"}</td>
                <td style={{ padding: "10px 8px", textAlign: "center" }}>
                  <button onClick={() => togglePreference(p.category, p.channel ?? "in_app", !p.isEnabled)}
                    style={{ padding: "4px 12px", borderRadius: 4, border: "none", background: p.isEnabled ? "#10b981" : "#e5e7eb", color: p.isEnabled ? "#fff" : "#6b7280", fontWeight: 600, fontSize: 11, cursor: "pointer" }}>
                    {p.isEnabled ? "ON" : "OFF"}
                  </button>
                </td>
                <td style={{ padding: "10px 8px", fontSize: 12, color: "#5b6b64" }}>
                  {p.quietHoursStart && p.quietHoursEnd ? `${p.quietHoursStart} - ${p.quietHoursEnd}` : "-"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="panel" style={{ marginTop: 20 }}>
        <h3>Default Categories</h3>
        <p className="panel-hint">The following notification categories are available in the system</p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 8 }}>
          {Object.entries(CATEGORY_LABELS).filter(([key]) => !preferences.some(p => p.category === key)).map(([key, label]) => (
            <div key={key} style={{ padding: "8px 12px", background: "var(--chalk-100)", borderRadius: 6, fontSize: 12 }}>
              <strong>{label}</strong>
              <p style={{ color: "#5b6b64", fontSize: 11, marginTop: 2 }}>{key}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
