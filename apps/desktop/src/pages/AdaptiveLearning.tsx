import { useState, useEffect } from "react";
import { useAuth } from "../contexts/AuthContext";
import { api } from "../api";

const API = "http://localhost:4000/api/v1/adaptive-learning";
const token = () => localStorage.getItem("token") ?? "";

function headers() {
  return { Authorization: `Bearer ${token()}`, "Content-Type": "application/json" };
}

export default function AdaptiveLearning() {
  const { user } = useAuth();
  const [dashboard, setDashboard] = useState<any>(null);
  const [goals, setGoals] = useState<any[]>([]);
  const [schedules, setSchedules] = useState<any[]>([]);
  const [challenges, setChallenges] = useState<any[]>([]);
  const [quests, setQuests] = useState<any[]>([]);
  const [engagement, setEngagement] = useState<any>(null);
  const [recommendations, setRecommendations] = useState<any>(null);
  const [xpLevels, setXpLevels] = useState<any[]>([]);
  const [newGoal, setNewGoal] = useState({ goalType: "daily_lesson", target: 5 });
  const [newSchedule, setNewSchedule] = useState({ dayOfWeek: 0, startTime: "09:00", durationMinutes: 30, subjectId: "general" });
  const [editingSchedule, setEditingSchedule] = useState<any>(null);
  const [newChallenge, setNewChallenge] = useState({ name: "", description: "", criteriaType: "quiz_score", criteriaValue: "80", xpReward: 100, scope: "national", endDate: "" });
  const [leaderboard, setLeaderboard] = useState<any[] | null>(null);
  const [leaderboardChallenge, setLeaderboardChallenge] = useState<string | null>(null);
  const [newQuest, setNewQuest] = useState({ title: "", description: "", xpReward: 50, requirements: {} });
  const [tab, setTab] = useState("overview");

  useEffect(() => {
    fetch(`${API}/dashboard`, { headers: headers() })
      .then((r) => r.json()).then(setDashboard).catch(() => {});
    fetch(`${API}/goals`, { headers: headers() })
      .then((r) => r.json()).then((d) => setGoals(d.items ?? [])).catch(() => {});
    fetch(`${API}/schedules`, { headers: headers() })
      .then((r) => r.json()).then(setSchedules).catch(() => {});
    fetch(`${API}/challenges`, { headers: headers() })
      .then((r) => r.json()).then((d) => setChallenges(d.items ?? [])).catch(() => {});
    fetch(`${API}/quests`, { headers: headers() })
      .then((r) => r.json()).then((d) => setQuests(d.items ?? [])).catch(() => {});
    fetch(`${API}/engagement`, { headers: headers() })
      .then((r) => r.json()).then(setEngagement).catch(() => {});
    fetch(`${API}/recommendations/enhanced`, { headers: headers() })
      .then((r) => r.json()).then(setRecommendations).catch(() => {});
    fetch(`${API}/xp-levels`, { headers: headers() })
      .then((r) => r.json()).then(setXpLevels).catch(() => {});
  }, []);

  async function createGoal() {
    const res = await fetch(`${API}/goals`, { method: "POST", headers: headers(), body: JSON.stringify(newGoal) });
    if (res.ok) { const g = await res.json(); setGoals([g, ...goals]); setNewGoal({ goalType: "daily_lesson", target: 5 }); }
  }

  async function trackProgress(goalId: string, current: number) {
    const res = await fetch(`${API}/goals/${goalId}/progress`, { method: "POST", headers: headers(), body: JSON.stringify({ current }) });
    if (res.ok) { const updated = await res.json(); setGoals(goals.map((g) => g.id === goalId ? updated : g)); }
  }

  async function recalculateEngagement() {
    const res = await fetch(`${API}/engagement/calculate`, { method: "POST", headers: headers() });
    if (res.ok) setEngagement(await res.json());
  }

  async function createSchedule() {
    const res = await fetch(`${API}/schedules`, { method: "POST", headers: headers(), body: JSON.stringify(newSchedule) });
    if (res.ok) { const s = await res.json(); setSchedules([s, ...schedules]); setNewSchedule({ dayOfWeek: 0, startTime: "09:00", durationMinutes: 30, subjectId: "general" }); }
  }

  async function updateSchedule(schedule: any) {
    const res = await fetch(`${API}/schedules/${schedule.id}`, { method: "PUT", headers: headers(), body: JSON.stringify(schedule) });
    if (res.ok) { setSchedules(schedules.map((s) => s.id === schedule.id ? schedule : s)); setEditingSchedule(null); }
  }

  async function deleteSchedule(id: string) {
    const res = await fetch(`${API}/schedules/${id}`, { method: "DELETE", headers: headers() });
    if (res.ok) setSchedules(schedules.filter((s) => s.id !== id));
  }

  async function createChallenge() {
    const body = { ...newChallenge, endDate: newChallenge.endDate ? new Date(newChallenge.endDate).toISOString() : undefined };
    const res = await fetch(`${API}/challenges`, { method: "POST", headers: headers(), body: JSON.stringify(body) });
    if (res.ok) { const c = await res.json(); setChallenges([c, ...challenges]); setNewChallenge({ name: "", description: "", criteriaType: "quiz_score", criteriaValue: "80", xpReward: 100, scope: "national", endDate: "" }); }
  }

  async function joinChallenge(id: string) {
    await fetch(`${API}/challenges/${id}/join`, { method: "POST", headers: headers() });
  }

  async function showLeaderboard(id: string) {
    const res = await fetch(`${API}/challenges/${id}/leaderboard`, { headers: headers() });
    if (res.ok) { const d = await res.json(); setLeaderboard(d.items ?? d); setLeaderboardChallenge(id); }
  }

  async function createQuest() {
    const res = await fetch(`${API}/quests`, { method: "POST", headers: headers(), body: JSON.stringify(newQuest) });
    if (res.ok) { const q = await res.json(); setQuests([q, ...quests]); setNewQuest({ title: "", description: "", xpReward: 50, requirements: {} }); }
  }

  async function questProgress(questProgressId: string, progress: number) {
    const res = await fetch(`${API}/quests/${questProgressId}/progress`, { method: "POST", headers: headers(), body: JSON.stringify({ progress }) });
    if (res.ok) window.location.reload();
  }

  const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  return (
    <div>
      <div className="page-header">
        <h1>Adaptive Learning</h1>
        <p className="page-subtitle">Personalized learning journey</p>
      </div>

      <div style={{ display: "flex", gap: 8, marginBottom: 20, flexWrap: "wrap" }}>
        {["overview", "goals", "schedules", "challenges", "quests", "engagement", "recommendations"].map((t) => (
          <button key={t} onClick={() => setTab(t)}
            style={{ padding: "6px 16px", borderRadius: 6, border: "1px solid var(--chalk-300)", background: tab === t ? "var(--ink-900)" : "transparent", color: tab === t ? "var(--chalk-100)" : "var(--ink-900)", fontWeight: 600, fontSize: 12, cursor: "pointer", textTransform: "capitalize" }}>
            {t}
          </button>
        ))}
      </div>

      {tab === "overview" && (
        <div>
          <div className="card-grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", marginBottom: 24 }}>
            <div className="card" style={{ textAlign: "center" }}>
              <div style={{ fontSize: 28, fontWeight: 700, color: "var(--amber-600)" }}>{goals.filter((g) => g.achieved).length}/{goals.length}</div>
              <p>Goals Met</p>
            </div>
            <div className="card" style={{ textAlign: "center" }}>
              <div style={{ fontSize: 28, fontWeight: 700, color: "#3b82f6" }}>{schedules.length}</div>
              <p>Study Slots</p>
            </div>
            <div className="card" style={{ textAlign: "center" }}>
              <div style={{ fontSize: 28, fontWeight: 700, color: "#10b981" }}>{challenges.length}</div>
              <p>Challenges</p>
            </div>
            <div className="card" style={{ textAlign: "center" }}>
              <div style={{ fontSize: 28, fontWeight: 700, color: "#8b5cf6" }}>{quests.length}</div>
              <p>Quests</p>
            </div>
            {engagement && (
              <div className="card" style={{ textAlign: "center" }}>
                <div style={{ fontSize: 28, fontWeight: 700, color: engagement.engagementScore >= 0.5 ? "#10b981" : "#ef4444" }}>{(engagement.engagementScore * 100).toFixed(0)}%</div>
                <p>Engagement</p>
              </div>
            )}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
            {xpLevels.length > 0 && (
              <div className="panel">
                <h3 style={{ fontSize: 14, marginBottom: 12 }}>XP Levels</h3>
                {xpLevels.map((l) => (
                  <div key={l.level} style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", borderBottom: "1px solid var(--chalk-200)", fontSize: 13 }}>
                    <span><strong>{l.title}</strong> (Level {l.level})</span>
                    <span style={{ color: "#5b6b64" }}>{l.minXP} - {l.maxXP} XP</span>
                  </div>
                ))}
              </div>
            )}
            {recommendations && (
              <div className="panel">
                <h3 style={{ fontSize: 14, marginBottom: 12 }}>AI Recommendations</h3>
                <div style={{ fontSize: 13, lineHeight: 1.8 }}>
                  <p><strong>Difficulty:</strong> {recommendations.recommendedDifficulty}</p>
                  <p><strong>Pace:</strong> {recommendations.recommendedPace}</p>
                  <p><strong>Style:</strong> {recommendations.recommendedExplanationStyle}</p>
                  {recommendations.recommendationReasoning && (
                    <>
                      <p style={{ marginTop: 8, color: "#5b6b64", fontSize: 12 }}>{recommendations.recommendationReasoning.difficulty}</p>
                      <p style={{ color: "#5b6b64", fontSize: 12 }}>{recommendations.recommendationReasoning.pace}</p>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === "goals" && (
        <div className="panel">
          <div style={{ display: "flex", gap: 8, marginBottom: 16, flexWrap: "wrap" }}>
            <select value={newGoal.goalType} onChange={(e) => setNewGoal({ ...newGoal, goalType: e.target.value })} style={{ padding: "6px 10px", borderRadius: 6, border: "1px solid var(--chalk-300)", fontSize: 13 }}>
              <option value="daily_lesson">Daily Lessons</option>
              <option value="quiz_score">Quiz Score</option>
              <option value="streak">Streak</option>
              <option value="revision">Revision</option>
            </select>
            <input type="number" value={newGoal.target} onChange={(e) => setNewGoal({ ...newGoal, target: Number(e.target.value) })} style={{ padding: "6px 10px", borderRadius: 6, border: "1px solid var(--chalk-300)", fontSize: 13, width: 80 }} />
            <button onClick={createGoal} style={{ padding: "6px 16px", borderRadius: 6, border: "none", background: "var(--ink-900)", color: "var(--chalk-100)", fontWeight: 600, fontSize: 12, cursor: "pointer" }}>Add Goal</button>
          </div>
          {goals.map((g) => (
            <div key={g.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0", borderBottom: "1px solid var(--chalk-200)" }}>
              <div>
                <span style={{ fontWeight: 600, fontSize: 14 }}>{g.goalType.replace(/_/g, " ")}</span>
                <span style={{ marginLeft: 12, fontSize: 13, color: "#5b6b64" }}>{g.current}/{g.target}</span>
              </div>
              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <div style={{ width: 100, height: 6, background: "var(--chalk-200)", borderRadius: 3 }}>
                  <div style={{ width: `${Math.min(100, (g.current / g.target) * 100)}%`, height: 6, background: g.achieved ? "#10b981" : "var(--amber-500)", borderRadius: 3 }} />
                </div>
                {g.achieved && <span style={{ fontSize: 11, color: "#10b981", fontWeight: 600 }}>ACHIEVED</span>}
                {!g.achieved && (
                  <button onClick={() => trackProgress(g.id, g.current + 1)} style={{ padding: "4px 10px", borderRadius: 4, border: "1px solid var(--chalk-300)", background: "transparent", fontSize: 11, cursor: "pointer" }}>+1</button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "schedules" && (
        <div>
          <div className="panel" style={{ marginBottom: 16 }}>
            <h3 style={{ fontSize: 14, marginBottom: 12 }}>Create Schedule</h3>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
              <select value={newSchedule.dayOfWeek} onChange={(e) => setNewSchedule({ ...newSchedule, dayOfWeek: Number(e.target.value) })} style={{ padding: "6px 10px", borderRadius: 6, border: "1px solid var(--chalk-300)", fontSize: 13 }}>
                {dayNames.map((d, i) => <option key={i} value={i}>{d}</option>)}
              </select>
              <input type="time" value={newSchedule.startTime} onChange={(e) => setNewSchedule({ ...newSchedule, startTime: e.target.value })} style={{ padding: "6px 10px", borderRadius: 6, border: "1px solid var(--chalk-300)", fontSize: 13 }} />
              <input type="number" value={newSchedule.durationMinutes} onChange={(e) => setNewSchedule({ ...newSchedule, durationMinutes: Number(e.target.value) })} style={{ padding: "6px 10px", borderRadius: 6, border: "1px solid var(--chalk-300)", fontSize: 13, width: 70 }} placeholder="min" />
              <input value={newSchedule.subjectId} onChange={(e) => setNewSchedule({ ...newSchedule, subjectId: e.target.value })} style={{ padding: "6px 10px", borderRadius: 6, border: "1px solid var(--chalk-300)", fontSize: 13, width: 100 }} placeholder="Subject" />
              <button onClick={createSchedule} style={{ padding: "6px 16px", borderRadius: 6, border: "none", background: "var(--ink-900)", color: "var(--chalk-100)", fontWeight: 600, fontSize: 12, cursor: "pointer" }}>Add</button>
            </div>
          </div>
          <div className="panel">
            {schedules.map((s) => (
              editingSchedule?.id === s.id ? (
                <div key={s.id} style={{ display: "flex", gap: 8, padding: "8px 0", borderBottom: "1px solid var(--chalk-200)", flexWrap: "wrap", alignItems: "center" }}>
                  <select value={editingSchedule.dayOfWeek} onChange={(e) => setEditingSchedule({ ...editingSchedule, dayOfWeek: Number(e.target.value) })} style={{ padding: "4px 8px", borderRadius: 4, border: "1px solid var(--chalk-300)", fontSize: 12 }}>
                    {dayNames.map((d, i) => <option key={i} value={i}>{d}</option>)}
                  </select>
                  <input type="time" value={editingSchedule.startTime} onChange={(e) => setEditingSchedule({ ...editingSchedule, startTime: e.target.value })} style={{ padding: "4px 8px", borderRadius: 4, border: "1px solid var(--chalk-300)", fontSize: 12 }} />
                  <input type="number" value={editingSchedule.durationMinutes} onChange={(e) => setEditingSchedule({ ...editingSchedule, durationMinutes: Number(e.target.value) })} style={{ padding: "4px 8px", borderRadius: 4, border: "1px solid var(--chalk-300)", fontSize: 12, width: 60 }} />
                  <button onClick={() => updateSchedule(editingSchedule)} style={{ padding: "4px 10px", borderRadius: 4, border: "none", background: "var(--ink-900)", color: "var(--chalk-100)", fontSize: 11, cursor: "pointer" }}>Save</button>
                  <button onClick={() => setEditingSchedule(null)} style={{ padding: "4px 10px", borderRadius: 4, border: "1px solid var(--chalk-300)", background: "transparent", fontSize: 11, cursor: "pointer" }}>Cancel</button>
                </div>
              ) : (
                <div key={s.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 0", borderBottom: "1px solid var(--chalk-200)", fontSize: 13 }}>
                  <span><strong>{dayNames[s.dayOfWeek]}</strong> {s.startTime} ({s.durationMinutes}min) — {s.subjectId ?? "General"}</span>
                  <div style={{ display: "flex", gap: 6 }}>
                    <button onClick={() => setEditingSchedule(s)} style={{ padding: "3px 8px", borderRadius: 4, border: "1px solid var(--chalk-300)", background: "transparent", fontSize: 10, cursor: "pointer" }}>Edit</button>
                    <button onClick={() => deleteSchedule(s.id)} style={{ padding: "3px 8px", borderRadius: 4, border: "1px solid #ef4444", color: "#ef4444", background: "transparent", fontSize: 10, cursor: "pointer" }}>Del</button>
                  </div>
                </div>
              )
            ))}
            {schedules.length === 0 && <p style={{ color: "#5b6b64", textAlign: "center", padding: 20 }}>No study schedules yet</p>}
          </div>
        </div>
      )}

      {tab === "challenges" && (
        <div>
          <div className="panel" style={{ marginBottom: 16 }}>
            <h3 style={{ fontSize: 14, marginBottom: 12 }}>Create Challenge</h3>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
              <input value={newChallenge.name} onChange={(e) => setNewChallenge({ ...newChallenge, name: e.target.value })} placeholder="Name" style={{ padding: "6px 10px", borderRadius: 6, border: "1px solid var(--chalk-300)", fontSize: 13 }} />
              <input value={newChallenge.description} onChange={(e) => setNewChallenge({ ...newChallenge, description: e.target.value })} placeholder="Description" style={{ padding: "6px 10px", borderRadius: 6, border: "1px solid var(--chalk-300)", fontSize: 13 }} />
              <select value={newChallenge.criteriaType} onChange={(e) => setNewChallenge({ ...newChallenge, criteriaType: e.target.value })} style={{ padding: "6px 10px", borderRadius: 6, border: "1px solid var(--chalk-300)", fontSize: 13 }}>
                <option value="quiz_score">Quiz Score</option>
                <option value="streak">Streak</option>
                <option value="xp_earned">XP Earned</option>
                <option value="lessons_completed">Lessons Completed</option>
              </select>
              <input value={newChallenge.criteriaValue} onChange={(e) => setNewChallenge({ ...newChallenge, criteriaValue: e.target.value })} style={{ padding: "6px 10px", borderRadius: 6, border: "1px solid var(--chalk-300)", fontSize: 13, width: 60 }} placeholder="Val" />
              <input type="number" value={newChallenge.xpReward} onChange={(e) => setNewChallenge({ ...newChallenge, xpReward: Number(e.target.value) })} style={{ padding: "6px 10px", borderRadius: 6, border: "1px solid var(--chalk-300)", fontSize: 13, width: 60 }} placeholder="XP" />
              <select value={newChallenge.scope} onChange={(e) => setNewChallenge({ ...newChallenge, scope: e.target.value })} style={{ padding: "6px 10px", borderRadius: 6, border: "1px solid var(--chalk-300)", fontSize: 13 }}>
                <option value="national">National</option>
                <option value="school">School</option>
                <option value="class">Class</option>
                <option value="self">Self</option>
              </select>
              <input type="date" value={newChallenge.endDate} onChange={(e) => setNewChallenge({ ...newChallenge, endDate: e.target.value })} style={{ padding: "6px 10px", borderRadius: 6, border: "1px solid var(--chalk-300)", fontSize: 13 }} />
              <button onClick={createChallenge} style={{ padding: "6px 16px", borderRadius: 6, border: "none", background: "var(--ink-900)", color: "var(--chalk-100)", fontWeight: 600, fontSize: 12, cursor: "pointer" }}>Create</button>
            </div>
          </div>

          {leaderboard && leaderboardChallenge && (
            <div className="panel" style={{ marginBottom: 16 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                <h3 style={{ fontSize: 14 }}>Leaderboard</h3>
                <button onClick={() => { setLeaderboard(null); setLeaderboardChallenge(null); }} style={{ padding: "4px 10px", borderRadius: 4, border: "1px solid var(--chalk-300)", background: "transparent", fontSize: 11, cursor: "pointer" }}>Close</button>
              </div>
              {leaderboard.length > 0 ? (
                <table style={{ width: "100%", fontSize: 13 }}>
                  <thead><tr style={{ borderBottom: "1px solid var(--chalk-200)" }}><th style={{ textAlign: "left", padding: 6 }}>#</th><th style={{ textAlign: "left", padding: 6 }}>User</th><th style={{ textAlign: "right", padding: 6 }}>Progress</th></tr></thead>
                  <tbody>
                    {leaderboard.map((entry: any, i: number) => (
                      <tr key={entry.userId ?? i} style={{ borderBottom: "1px solid var(--chalk-100)" }}>
                        <td style={{ padding: 6, fontWeight: 600 }}>{i + 1}</td>
                        <td style={{ padding: 6 }}>{entry.name ?? entry.userId?.substring(0, 8)}</td>
                        <td style={{ padding: 6, textAlign: "right" }}>{entry.progress ?? entry.score ?? 0}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : <p style={{ color: "#5b6b64", textAlign: "center", padding: 12 }}>No participants yet</p>}
            </div>
          )}

          <div style={{ display: "grid", gap: 12 }}>
            {challenges.map((c) => (
              <div key={c.id} className="card" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <span style={{ fontWeight: 600, fontSize: 14 }}>{c.name}</span>
                  <span style={{ marginLeft: 8, fontSize: 11, color: "#5b6b64", textTransform: "capitalize" }}>({c.scope ?? "national"})</span>
                  <p style={{ fontSize: 12, color: "#5b6b64", marginTop: 4 }}>{c.criteriaType.replace(/_/g, " ")}: {c.criteriaValue} | {c.xpReward} XP</p>
                </div>
                <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                  <button onClick={() => joinChallenge(c.id)} style={{ padding: "4px 10px", borderRadius: 4, border: "1px solid var(--chalk-300)", background: "transparent", fontSize: 11, cursor: "pointer" }}>Join</button>
                  <button onClick={() => showLeaderboard(c.id)} style={{ padding: "4px 10px", borderRadius: 4, border: "1px solid var(--chalk-300)", background: "transparent", fontSize: 11, cursor: "pointer" }}>Board</button>
                  <span style={{ fontSize: 11, color: new Date(c.endDate) < new Date() ? "#ef4444" : "#10b981" }}>
                    {new Date(c.endDate).toLocaleDateString()}
                  </span>
                </div>
              </div>
            ))}
            {challenges.length === 0 && <p style={{ color: "#5b6b64", textAlign: "center", padding: 20 }}>No challenges available</p>}
          </div>
        </div>
      )}

      {tab === "quests" && (
        <div>
          <div className="panel" style={{ marginBottom: 16 }}>
            <h3 style={{ fontSize: 14, marginBottom: 12 }}>Create Quest</h3>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
              <input value={newQuest.title} onChange={(e) => setNewQuest({ ...newQuest, title: e.target.value })} placeholder="Title" style={{ padding: "6px 10px", borderRadius: 6, border: "1px solid var(--chalk-300)", fontSize: 13 }} />
              <input value={newQuest.description} onChange={(e) => setNewQuest({ ...newQuest, description: e.target.value })} placeholder="Description" style={{ padding: "6px 10px", borderRadius: 6, border: "1px solid var(--chalk-300)", fontSize: 13, flex: 1 }} />
              <input type="number" value={newQuest.xpReward} onChange={(e) => setNewQuest({ ...newQuest, xpReward: Number(e.target.value) })} style={{ padding: "6px 10px", borderRadius: 6, border: "1px solid var(--chalk-300)", fontSize: 13, width: 60 }} placeholder="XP" />
              <button onClick={createQuest} style={{ padding: "6px 16px", borderRadius: 6, border: "none", background: "var(--ink-900)", color: "var(--chalk-100)", fontWeight: 600, fontSize: 12, cursor: "pointer" }}>Create</button>
            </div>
          </div>
          <div style={{ display: "grid", gap: 12 }}>
            {quests.map((q) => (
              <div key={q.id} className="card">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontWeight: 600, fontSize: 14 }}>{q.title}</span>
                  <span style={{ fontSize: 11, color: "#5b6b64" }}>{q.xpReward} XP</span>
                </div>
                {q.questProgressId ? (
                  <div style={{ marginTop: 8 }}>
                    <div style={{ width: "100%", height: 6, background: "var(--chalk-200)", borderRadius: 3 }}>
                      <div style={{ width: `${q.progress * 100}%`, height: 6, background: q.completed ? "#10b981" : "var(--amber-500)", borderRadius: 3 }} />
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", marginTop: 4 }}>
                      <span style={{ fontSize: 11, color: "#5b6b64" }}>{(q.progress * 100).toFixed(0)}%</span>
                      {!q.completed && <button onClick={() => questProgress(q.questProgressId, Math.min(1, (q.progress || 0) + 0.25))} style={{ padding: "2px 8px", borderRadius: 4, border: "1px solid var(--chalk-300)", background: "transparent", fontSize: 10, cursor: "pointer" }}>+25%</button>}
                    </div>
                  </div>
                ) : (
                  <button onClick={async () => { await fetch(`${API}/quests/${q.id}/start`, { method: "POST", headers: headers() }); window.location.reload(); }} style={{ marginTop: 8, padding: "4px 12px", borderRadius: 4, border: "1px solid var(--chalk-300)", background: "transparent", fontSize: 11, cursor: "pointer" }}>Start Quest</button>
                )}
              </div>
            ))}
            {quests.length === 0 && <p style={{ color: "#5b6b64", textAlign: "center", padding: 20 }}>No quests available</p>}
          </div>
        </div>
      )}

      {tab === "engagement" && (
        <div className="panel">
          {engagement ? (
            <>
              <div className="card-grid" style={{ gridTemplateColumns: "repeat(3, 1fr)", marginBottom: 16 }}>
                <div style={{ textAlign: "center" }}>
                  <div style={{ fontSize: 32, fontWeight: 700, color: engagement.engagementScore >= 0.5 ? "#10b981" : "#ef4444" }}>{(engagement.engagementScore * 100).toFixed(0)}%</div>
                  <p style={{ fontSize: 12 }}>Engagement</p>
                </div>
                <div style={{ textAlign: "center" }}>
                  <div style={{ fontSize: 32, fontWeight: 700, color: engagement.confidenceScore >= 0.5 ? "#10b981" : "#ef4444" }}>{(engagement.confidenceScore * 100).toFixed(0)}%</div>
                  <p style={{ fontSize: 12 }}>Confidence</p>
                </div>
                <div style={{ textAlign: "center" }}>
                  <div style={{ fontSize: 32, fontWeight: 700, color: engagement.readinessScore >= 0.5 ? "#10b981" : "#ef4444" }}>{(engagement.readinessScore * 100).toFixed(0)}%</div>
                  <p style={{ fontSize: 12 }}>Readiness</p>
                </div>
              </div>
              <p style={{ fontSize: 13, color: "#5b6b64" }}>Motivation: <strong>{engagement.motivationIndicator}</strong></p>
              <button onClick={recalculateEngagement} style={{ marginTop: 12, padding: "8px 20px", borderRadius: 6, border: "none", background: "var(--ink-900)", color: "var(--chalk-100)", fontWeight: 600, fontSize: 12, cursor: "pointer" }}>Recalculate</button>
            </>
          ) : (
            <p style={{ color: "#5b6b64", textAlign: "center", padding: 20 }}>No engagement data. Click recalculate.</p>
          )}
        </div>
      )}

      {tab === "recommendations" && recommendations && (
        <div className="panel">
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
            <div>
              <h3 style={{ fontSize: 14, marginBottom: 12 }}>Learning Profile</h3>
              <table style={{ width: "100%", fontSize: 13 }}>
                <tbody>
                  <tr><td style={{ padding: "4px 8px", color: "#5b6b64" }}>Difficulty</td><td style={{ fontWeight: 600 }}>{recommendations.recommendedDifficulty}</td></tr>
                  <tr><td style={{ padding: "4px 8px", color: "#5b6b64" }}>Pace</td><td style={{ fontWeight: 600 }}>{recommendations.recommendedPace}</td></tr>
                  <tr><td style={{ padding: "4px 8px", color: "#5b6b64" }}>Style</td><td style={{ fontWeight: 600 }}>{recommendations.recommendedExplanationStyle}</td></tr>
                  <tr><td style={{ padding: "4px 8px", color: "#5b6b64" }}>Streak</td><td style={{ fontWeight: 600 }}>{recommendations.streakDays} days</td></tr>
                  <tr><td style={{ padding: "4px 8px", color: "#5b6b64" }}>Goal Rate</td><td style={{ fontWeight: 600 }}>{recommendations.goalCompletionRate}%</td></tr>
                  <tr><td style={{ padding: "4px 8px", color: "#5b6b64" }}>Exam Avg</td><td style={{ fontWeight: 600 }}>{recommendations.averageExamScore}%</td></tr>
                  <tr><td style={{ padding: "4px 8px", color: "#5b6b64" }}>SR Due</td><td style={{ fontWeight: 600 }}>{recommendations.spacedRepetitionDue} cards</td></tr>
                </tbody>
              </table>
            </div>
            <div>
              <h3 style={{ fontSize: 14, marginBottom: 12 }}>Reasoning</h3>
              {recommendations.recommendationReasoning && (
                <div style={{ fontSize: 13, lineHeight: 1.8 }}>
                  <p style={{ color: "#5b6b64" }}>🎯 {recommendations.recommendationReasoning.difficulty}</p>
                  <p style={{ color: "#5b6b64", marginTop: 8 }}>⚡ {recommendations.recommendationReasoning.pace}</p>
                </div>
              )}
            </div>
          </div>
          {recommendations.weakTopics?.length > 0 && (
            <div style={{ marginTop: 16 }}>
              <h3 style={{ fontSize: 14, marginBottom: 8 }}>Weak Topics</h3>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {recommendations.weakTopics.map((t: string) => (
                  <span key={t} style={{ padding: "3px 10px", borderRadius: 12, background: "#fef2f2", color: "#ef4444", fontSize: 12 }}>{t}</span>
                ))}
              </div>
            </div>
          )}
          {recommendations.strongTopics?.length > 0 && (
            <div style={{ marginTop: 12 }}>
              <h3 style={{ fontSize: 14, marginBottom: 8 }}>Strong Topics</h3>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {recommendations.strongTopics.map((t: string) => (
                  <span key={t} style={{ padding: "3px 10px", borderRadius: 12, background: "#f0fdf4", color: "#16a34a", fontSize: 12 }}>{t}</span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
