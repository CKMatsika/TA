import { useState, useEffect } from "react";

const API = "http://localhost:4000/api/v1/adaptive-learning";
const token = () => localStorage.getItem("token") ?? "";
function headers() { return { Authorization: `Bearer ${token()}`, "Content-Type": "application/json" }; }

export default function MentorSessions() {
  const [sessions, setSessions] = useState<any[]>([]);
  const [tab, setTab] = useState("list");
  const [newSession, setNewSession] = useState({ topic: "", mentorId: "mentor-default", sessionType: "one_on_one" });
  const [rating, setRating] = useState<Record<string, number>>({});

  useEffect(() => { fetchSessions(); }, []);

  async function fetchSessions() {
    const r = await fetch(`${API}/mentor-sessions`, { headers: headers() });
    if (r.ok) setSessions((await r.json()).items ?? []);
  }

  async function createSession() {
    const r = await fetch(`${API}/mentor-sessions`, { method: "POST", headers: headers(), body: JSON.stringify(newSession) });
    if (r.ok) { setNewSession({ topic: "", mentorId: "mentor-default", sessionType: "one_on_one" }); fetchSessions(); }
  }

  async function completeSession(id: string) {
    const r = await fetch(`${API}/mentor-sessions/${id}/complete`, { method: "POST", headers: headers() });
    if (r.ok) { fetchSessions(); }
  }

  async function rateSession(id: string, score: number) {
    const r = await fetch(`${API}/mentor-sessions/${id}/rate`, { method: "POST", headers: headers(), body: JSON.stringify({ score }) });
    if (r.ok) { setRating({ ...rating, [id]: score }); fetchSessions(); }
  }

  return (
    <div>
      <div className="page-header">
        <h1>Mentor Sessions</h1>
        <p className="page-subtitle">One-on-one mentoring and guidance</p>
      </div>

      <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
        <button onClick={() => setTab("list")} style={{ padding: "6px 16px", borderRadius: 6, border: "1px solid var(--chalk-300)", background: tab === "list" ? "var(--ink-900)" : "transparent", color: tab === "list" ? "var(--chalk-100)" : "var(--ink-900)", fontWeight: 600, fontSize: 12, cursor: "pointer" }}>Sessions</button>
        <button onClick={() => setTab("create")} style={{ padding: "6px 16px", borderRadius: 6, border: "1px solid var(--chalk-300)", background: tab === "create" ? "var(--ink-900)" : "transparent", color: tab === "create" ? "var(--chalk-100)" : "var(--ink-900)", fontWeight: 600, fontSize: 12, cursor: "pointer" }}>New Session</button>
      </div>

      {tab === "create" && (
        <div className="panel">
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <input value={newSession.topic} onChange={(e) => setNewSession({ ...newSession, topic: e.target.value })} placeholder="Session topic" style={{ padding: "8px 12px", borderRadius: 6, border: "1px solid var(--chalk-300)", fontSize: 13 }} />
            <input value={newSession.mentorId} onChange={(e) => setNewSession({ ...newSession, mentorId: e.target.value })} placeholder="Mentor ID" style={{ padding: "8px 12px", borderRadius: 6, border: "1px solid var(--chalk-300)", fontSize: 13 }} />
            <select value={newSession.sessionType} onChange={(e) => setNewSession({ ...newSession, sessionType: e.target.value })} style={{ padding: "8px 12px", borderRadius: 6, border: "1px solid var(--chalk-300)", fontSize: 13 }}>
              <option value="one_on_one">One on One</option>
              <option value="group">Group</option>
              <option value="emergency">Emergency</option>
            </select>
            <button onClick={createSession} style={{ alignSelf: "flex-start", padding: "8px 24px", borderRadius: 6, border: "none", background: "var(--ink-900)", color: "var(--chalk-100)", fontWeight: 600, fontSize: 13, cursor: "pointer" }}>Create Session</button>
          </div>
        </div>
      )}

      {tab === "list" && (
        <div style={{ display: "grid", gap: 12 }}>
          {sessions.map((s) => (
            <div key={s.id} className="card">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <div>
                  <span style={{ fontWeight: 600, fontSize: 14 }}>{s.topic}</span>
                  <span style={{ marginLeft: 8, fontSize: 11, color: "#5b6b64", textTransform: "capitalize" }}>({s.sessionType?.replace(/_/g, " ")})</span>
                  <p style={{ fontSize: 12, color: "#5b6b64", marginTop: 2 }}>Mentor: {s.mentorId}</p>
                </div>
                <span style={{ fontSize: 11, padding: "3px 8px", borderRadius: 4, background: s.completed ? "#f0fdf4" : (s.startedAt ? "var(--chalk-100)" : "#fef2f2"), color: s.completed ? "#16a34a" : (s.startedAt ? "#5b6b64" : "#ef4444"), fontWeight: 600 }}>
                  {s.completed ? "Completed" : (s.startedAt ? "In Progress" : "Pending")}
                </span>
              </div>
              <div style={{ display: "flex", gap: 8, marginTop: 10, alignItems: "center" }}>
                {!s.completed && s.startedAt && (
                  <button onClick={() => completeSession(s.id)} style={{ padding: "4px 12px", borderRadius: 4, border: "none", background: "#16a34a", color: "#fff", fontSize: 11, cursor: "pointer" }}>Complete</button>
                )}
                {s.completed && !rating[s.id] && (
                  <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
                    <span style={{ fontSize: 11, color: "#5b6b64" }}>Rate:</span>
                    {[1, 2, 3, 4, 5].map((v) => (
                      <button key={v} onClick={() => rateSession(s.id, v)} style={{ padding: "2px 8px", borderRadius: 4, border: "1px solid var(--chalk-300)", background: "transparent", fontSize: 11, cursor: "pointer" }}>{v}</button>
                    ))}
                  </div>
                )}
                {rating[s.id] && <span style={{ fontSize: 11, color: "var(--amber-600)" }}>Rated: {rating[s.id]}/5</span>}
                <span style={{ fontSize: 11, color: "#5b6b64", marginLeft: "auto" }}>{new Date(s.createdAt).toLocaleDateString()}</span>
              </div>
            </div>
          ))}
          {sessions.length === 0 && <p style={{ color: "#5b6b64", textAlign: "center", padding: 20 }}>No mentor sessions yet</p>}
        </div>
      )}
    </div>
  );
}
