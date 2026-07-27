import { useState, useEffect } from "react";

const API = "http://localhost:4000/api/v1";

export default function SubjectSpecialist() {
  const [authorities, setAuthorities] = useState<any[]>([]);
  const [frameworks, setFrameworks] = useState<any[]>([]);
  const [selectedAuth, setSelectedAuth] = useState("");
  const [selectedFramework, setSelectedFramework] = useState("");
  const [levels, setLevels] = useState<any[]>([]);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<"curriculum" | "competitions" | "leaderboard" | "achievements" | "copilot">("curriculum");
  const [copilotPrompt, setCopilotPrompt] = useState("");
  const [copilotResult, setCopilotResult] = useState("");
  const [copilotLoading, setCopilotLoading] = useState(false);
  const [lessonForm, setLessonForm] = useState({ subject: "", topic: "", level: "", duration: 45 });
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [competitions, setCompetitions] = useState<any[]>([]);
  const [achievements, setAchievements] = useState<any[]>([]);
  const [showCompModal, setShowCompModal] = useState(false);
  const [showAchModal, setShowAchModal] = useState(false);
  const [leaderboardFilter, setLeaderboardFilter] = useState("");

  // Competition form
  const [compForm, setCompForm] = useState({ name: "", description: "", subject: "", minLevel: "", maxLevel: "", startDate: "", endDate: "", status: "DRAFT" });
  // Achievement form
  const [achForm, setAchForm] = useState({ name: "", description: "", icon: "🏆", criteria: "", pointReward: 100 });

  const token = () => localStorage.getItem("accessToken");
  const authHeaders = (): Record<string, string> => ({ Authorization: `Bearer ${token()}`, "Content-Type": "application/json" });
  const fetchJson = async (url: string, body?: any, method = "GET") => {
    const opts: RequestInit = { headers: authHeaders(), method };
    if (body) opts.body = JSON.stringify(body);
    const res = await fetch(url, opts);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Request failed");
    return data;
  };

  useEffect(() => {
    fetchJson(`${API}/home-curriculum/authorities`).then(d => setAuthorities(d.data ?? d ?? [])).catch(() => {});
    fetchJson(`${API}/home-curriculum/frameworks`).then(d => setFrameworks(d.data ?? d ?? [])).catch(() => {});
  }, []);

  const loadLevels = (frameworkId: string) => {
    setSelectedFramework(frameworkId);
    fetchJson(`${API}/home-curriculum/frameworks/${frameworkId}/levels`).then(d => setLevels(d.data ?? d ?? [])).catch(() => {});
  };
  const loadSubjects = (frameworkId: string, levelId: string) => {
    fetchJson(`${API}/home-curriculum/subjects?frameworkId=${frameworkId}&levelId=${levelId}`).then(d => setSubjects(d.data ?? d ?? [])).catch(() => {});
  };
  const loadLeaderboard = () => {
    const url = `${API}/gamification/leaderboard?limit=20${leaderboardFilter ? `&competitionId=${leaderboardFilter}` : ""}`;
    fetchJson(url).then(d => {
      const list = d.data ?? d ?? [];
      setLeaderboard(Array.isArray(list) ? list : []);
    }).catch(() => setLeaderboard([]));
  };
  const loadCompetitions = () => {
    fetchJson(`${API}/competitions`).then(d => {
      const list = d.data ?? d ?? [];
      setCompetitions(Array.isArray(list) ? list : []);
    }).catch(() => setCompetitions([]));
  };
  const loadAchievements = () => {
    fetchJson(`${API}/gamification/achievements`).then(d => {
      const list = d.data ?? d ?? [];
      setAchievements(Array.isArray(list) ? list : []);
    }).catch(() => setAchievements([]));
  };

  useEffect(() => {
    if (activeTab === "leaderboard") loadLeaderboard();
    if (activeTab === "competitions") loadCompetitions();
    if (activeTab === "achievements") loadAchievements();
  }, [activeTab]);

  const createCompetition = async () => {
    if (!compForm.name) return;
    try {
      await fetchJson(`${API}/competitions`, {
        ...compForm,
        startDate: compForm.startDate ? new Date(compForm.startDate).toISOString() : undefined,
        endDate: compForm.endDate ? new Date(compForm.endDate).toISOString() : undefined,
      }, "POST");
      setShowCompModal(false);
      setCompForm({ name: "", description: "", subject: "", minLevel: "", maxLevel: "", startDate: "", endDate: "", status: "DRAFT" });
      loadCompetitions();
    } catch (e) { alert(e); }
  };

  const createAchievement = async () => {
    if (!achForm.name) return;
    try {
      await fetchJson(`${API}/gamification/achievements`, achForm, "POST");
      setShowAchModal(false);
      setAchForm({ name: "", description: "", icon: "🏆", criteria: "", pointReward: 100 });
      loadAchievements();
    } catch (e) { alert(e); }
  };

  const tabBtn = (tab: typeof activeTab) => ({
    padding: "8px 16px", fontSize: 13,
    fontWeight: activeTab === tab ? 700 : 400,
    background: activeTab === tab ? "var(--ink-900)" : "transparent",
    color: activeTab === tab ? "var(--chalk-100)" : "var(--ink-800)",
    border: "1px solid var(--chalk-200)", borderRadius: 8, cursor: "pointer",
  } as React.CSSProperties);

  const modalBackdrop: React.CSSProperties = {
    position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)", display: "flex",
    alignItems: "center", justifyContent: "center", zIndex: 1000,
  };
  const modalContent: React.CSSProperties = {
    background: "#fff", borderRadius: 12, padding: 24, maxWidth: 480, width: "90%", maxHeight: "80vh", overflowY: "auto",
  };
  const inputStyle: React.CSSProperties = { width: "100%", padding: 10, border: "1px solid var(--chalk-200)", borderRadius: 8, fontSize: 13, marginTop: 4, marginBottom: 12, boxSizing: "border-box" };

  return (
    <div>
      <div className="page-header">
        <h1>Subject Specialist Portal</h1>
        <p className="page-subtitle">Curriculum management, competitions, leaderboard, and achievements</p>
      </div>

      <div style={{ display: "flex", gap: 4, marginBottom: 24, flexWrap: "wrap" }}>
        {(["curriculum", "competitions", "leaderboard", "achievements", "copilot"] as const).map(tab => (
          <button key={tab} onClick={() => setActiveTab(tab)} style={tabBtn(tab)}>
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </div>

      {activeTab === "curriculum" && (
        <>
          <div className="card-grid" style={{ gridTemplateColumns: "repeat(3, 1fr)", marginBottom: 24 }}>
            <div className="card">
              <h4>Authorities</h4>
              <p className="panel-hint">{authorities.length} registered</p>
              <div style={{ marginTop: 8, display: "flex", flexDirection: "column", gap: 4 }}>
                {authorities.map((a: any) => (
                  <div key={a.id} style={{ fontSize: 13, padding: "4px 0" }}>• {a.name} ({a.code})</div>
                ))}
              </div>
            </div>
            <div className="card">
              <h4>Frameworks</h4>
              <p className="panel-hint">{frameworks.length} available</p>
              <div style={{ marginTop: 8, display: "flex", flexDirection: "column", gap: 4 }}>
                {frameworks.map((f: any) => (
                  <button key={f.id} onClick={() => loadLevels(f.id)} style={{
                    textAlign: "left", fontSize: 13, padding: "4px 8px",
                    background: selectedFramework === f.id ? "var(--chalk-200)" : "transparent",
                    border: "none", borderRadius: 4, cursor: "pointer",
                  }}>{f.name} ({f.year})</button>
                ))}
              </div>
            </div>
            <div className="card">
              <h4>Levels</h4>
              <p className="panel-hint">{levels.length} under selected framework</p>
              <div style={{ marginTop: 8, display: "flex", flexDirection: "column", gap: 4 }}>
                {levels.map((l: any) => (
                  <button key={l.id} onClick={() => loadSubjects(selectedFramework, l.id)} style={{
                    textAlign: "left", fontSize: 13, padding: "4px 8px",
                    border: "none", borderRadius: 4, cursor: "pointer", background: "transparent",
                  }}>{l.name} ({l.code})</button>
                ))}
              </div>
            </div>
          </div>
          {subjects.length > 0 && (
            <div className="panel">
              <h3>Subjects</h3>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 12 }}>
                {subjects.map((s: any) => (
                  <span key={s.id} style={{ background: "var(--chalk-200)", padding: "6px 14px", borderRadius: 20, fontSize: 13 }}>{s.name} ({s.code})</span>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {activeTab === "competitions" && (
        <div className="panel">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <h3>Competitions</h3>
            <button onClick={() => setShowCompModal(true)} style={{ padding: "8px 16px", border: "none", borderRadius: 8, background: "var(--ink-900)", color: "#fff", fontWeight: 600, fontSize: 13, cursor: "pointer" }}>+ New Competition</button>
          </div>
          {competitions.length === 0 && <p style={{ fontSize: 13, color: "#5b6b64" }}>No competitions found. Create one to engage students.</p>}
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {competitions.map((c: any) => (
              <div key={c.id} style={{ background: "#fff", border: "1px solid var(--chalk-200)", borderRadius: 10, padding: "14px 18px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div>
                    <strong>{c.name}</strong>
                    <p style={{ margin: "2px 0 0", fontSize: 12, color: "#5b6b64" }}>
                      {c.subject ?? "All"} · {c.minLevel ?? "Any"} - {c.maxLevel ?? "Any"}
                    </p>
                  </div>
                  <span style={{ fontSize: 11, padding: "2px 8px", borderRadius: 10, background: c.status === "ACTIVE" ? "#dbeafe" : "#e5e7eb", color: c.status === "ACTIVE" ? "#1d4ed8" : "#4b5563" }}>{c.status ?? "DRAFT"}</span>
                </div>
                {c.description && <p style={{ fontSize: 12, color: "#6b7280", marginTop: 6 }}>{c.description}</p>}
                {c.startDate && <p style={{ fontSize: 11, color: "#9ca3af", marginTop: 4 }}>
                  {new Date(c.startDate).toLocaleDateString()} - {c.endDate ? new Date(c.endDate).toLocaleDateString() : "ongoing"}
                </p>}
              </div>
            ))}
          </div>

          {showCompModal && (
            <div style={modalBackdrop} onClick={() => setShowCompModal(false)}>
              <div style={modalContent} onClick={e => e.stopPropagation()}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 16 }}>
                  <h3>New Competition</h3>
                  <button onClick={() => setShowCompModal(false)} style={{ background: "none", border: "none", fontSize: 20, cursor: "pointer" }}>×</button>
                </div>
                <label>Name *</label>
                <input style={inputStyle} value={compForm.name} onChange={e => setCompForm({ ...compForm, name: e.target.value })} placeholder="Competition name" />
                <label>Description</label>
                <textarea style={{ ...inputStyle, resize: "vertical", minHeight: 60 }} value={compForm.description} onChange={e => setCompForm({ ...compForm, description: e.target.value })} placeholder="Description" />
                <label>Subject</label>
                <input style={inputStyle} value={compForm.subject} onChange={e => setCompForm({ ...compForm, subject: e.target.value })} placeholder="Subject (or leave blank for all)" />
                <div style={{ display: "flex", gap: 8 }}>
                  <div style={{ flex: 1 }}>
                    <label>Min Level</label>
                    <input style={inputStyle} value={compForm.minLevel} onChange={e => setCompForm({ ...compForm, minLevel: e.target.value })} placeholder="e.g. Form 1" />
                  </div>
                  <div style={{ flex: 1 }}>
                    <label>Max Level</label>
                    <input style={inputStyle} value={compForm.maxLevel} onChange={e => setCompForm({ ...compForm, maxLevel: e.target.value })} placeholder="e.g. Form 4" />
                  </div>
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  <div style={{ flex: 1 }}>
                    <label>Start Date</label>
                    <input style={inputStyle} type="date" value={compForm.startDate} onChange={e => setCompForm({ ...compForm, startDate: e.target.value })} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <label>End Date</label>
                    <input style={inputStyle} type="date" value={compForm.endDate} onChange={e => setCompForm({ ...compForm, endDate: e.target.value })} />
                  </div>
                </div>
                <label>Status</label>
                <select style={inputStyle} value={compForm.status} onChange={e => setCompForm({ ...compForm, status: e.target.value })}>
                  <option value="DRAFT">Draft</option>
                  <option value="ACTIVE">Active</option>
                  <option value="COMPLETED">Completed</option>
                  <option value="CANCELLED">Cancelled</option>
                </select>
                <button onClick={createCompetition} disabled={!compForm.name} style={{ marginTop: 8, padding: "10px 0", width: "100%", border: "none", borderRadius: 8, background: "var(--ink-900)", color: "#fff", fontWeight: 600, fontSize: 14, cursor: "pointer" }}>Create Competition</button>
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === "leaderboard" && (
        <div className="panel">
          <h3>Leaderboard</h3>
          <p className="panel-hint">Top students by total points</p>
          {leaderboard.length === 0 && <p style={{ fontSize: 13, color: "#5b6b64", marginTop: 12 }}>No data yet</p>}
          <div style={{ marginTop: 12 }}>
            {leaderboard.map((e: any, i: number) => (
              <div key={e.studentProfileId ?? i} style={{ display: "flex", justifyContent: "space-between", padding: "10px 0", borderBottom: "1px solid var(--chalk-200)", fontSize: 13 }}>
                <span>
                  <span style={{ fontWeight: 700, marginRight: 8, color: i < 3 ? ["#f59e0b","#9ca3af","#d97706"][i] : undefined }}>#{i + 1}</span>
                  {e.studentName ?? `Student ${e.studentProfileId?.slice(0, 8)}`}
                  {e.lastActive && <span style={{ color: "#9ca3af", marginLeft: 8, fontSize: 11 }}>· last active {new Date(e.lastActive).toLocaleDateString()}</span>}
                </span>
                <span style={{ fontWeight: 700 }}>{e.totalPoints ?? 0} pts</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === "copilot" && (
        <div className="panel">
          <h3>AI Copilot</h3>
          <p className="panel-hint">Use AI to draft lesson plans and assist with curriculum tasks</p>
          <div style={{ marginTop: 16 }}>
            <h4>Draft Lesson Plan</h4>
            <div style={{ display: "flex", gap: 8, marginBottom: 8, flexWrap: "wrap" }}>
              <input placeholder="Subject" value={lessonForm.subject} onChange={e => setLessonForm({ ...lessonForm, subject: e.target.value })} style={inputStyle} />
              <input placeholder="Topic" value={lessonForm.topic} onChange={e => setLessonForm({ ...lessonForm, topic: e.target.value })} style={inputStyle} />
              <input placeholder="Level" value={lessonForm.level} onChange={e => setLessonForm({ ...lessonForm, level: e.target.value })} style={inputStyle} />
              <input type="number" placeholder="Duration (min)" value={lessonForm.duration} onChange={e => setLessonForm({ ...lessonForm, duration: parseInt(e.target.value) || 45 })} style={{ ...inputStyle, width: 140 }} />
            </div>
            <button onClick={async () => {
              setCopilotLoading(true); setCopilotResult("");
              try {
                const r = await fetch(`${API}/ai/assist/copilot/draft-lesson`, { method: "POST", headers: authHeaders(), body: JSON.stringify(lessonForm) });
                if (r.ok) { const d = await r.json(); setCopilotResult(d.lessonPlan || d.content || JSON.stringify(d, null, 2)); }
                else setCopilotResult("Error: " + (await r.json()).error);
              } catch { setCopilotResult("Failed to reach AI service"); }
              setCopilotLoading(false);
            }} disabled={copilotLoading || !lessonForm.subject} style={{ padding: "10px 24px", border: "none", borderRadius: 8, background: "var(--ink-900)", color: "#fff", fontWeight: 600, cursor: "pointer" }}>
              {copilotLoading ? "Drafting..." : "Draft Lesson Plan"}
            </button>
          </div>
          <div style={{ marginTop: 16 }}>
            <h4>Run Copilot Action</h4>
            <textarea placeholder="Describe what you need (e.g., 'Generate 5 revision questions on photosynthesis')" value={copilotPrompt} onChange={e => setCopilotPrompt(e.target.value)} style={{ ...inputStyle, resize: "vertical", minHeight: 80 }} />
            <button onClick={async () => {
              setCopilotLoading(true); setCopilotResult("");
              try {
                const r = await fetch(`${API}/ai/assist/copilot/run`, { method: "POST", headers: authHeaders(), body: JSON.stringify({ prompt: copilotPrompt }) });
                if (r.ok) { const d = await r.json(); setCopilotResult(d.response || d.result || JSON.stringify(d, null, 2)); }
                else setCopilotResult("Error: " + (await r.json()).error);
              } catch { setCopilotResult("Failed to reach AI service"); }
              setCopilotLoading(false);
            }} disabled={copilotLoading || !copilotPrompt} style={{ padding: "10px 24px", border: "none", borderRadius: 8, background: "var(--ink-900)", color: "#fff", fontWeight: 600, cursor: "pointer" }}>
              {copilotLoading ? "Running..." : "Run Action"}
            </button>
          </div>
          {copilotResult && (
            <div style={{ marginTop: 16, background: "#fff", border: "1px solid var(--chalk-200)", borderRadius: 10, padding: 16, whiteSpace: "pre-wrap", fontSize: 13, maxHeight: 400, overflowY: "auto" }}>
              <strong>Result:</strong>
              <div style={{ marginTop: 8 }}>{copilotResult}</div>
            </div>
          )}
        </div>
      )}

      {activeTab === "achievements" && (
        <div className="panel">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <h3>Achievements & Badges</h3>
            <button onClick={() => setShowAchModal(true)} style={{ padding: "8px 16px", border: "none", borderRadius: 8, background: "var(--ink-900)", color: "#fff", fontWeight: 600, fontSize: 13, cursor: "pointer" }}>+ New Achievement</button>
          </div>
          {achievements.length === 0 && <p style={{ fontSize: 13, color: "#5b6b64" }}>No achievements defined. Create one to motivate students.</p>}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))", gap: 12 }}>
            {achievements.map((a: any) => (
              <div key={a.id} style={{ background: "#fff", border: "1px solid var(--chalk-200)", borderRadius: 12, padding: 16, textAlign: "center" }}>
                <div style={{ fontSize: 36, marginBottom: 8 }}>{a.icon ?? "🏆"}</div>
                <strong style={{ fontSize: 13 }}>{a.name}</strong>
                {a.description && <p style={{ fontSize: 11, color: "#5b6b64", marginTop: 4 }}>{a.description}</p>}
                {a.pointReward && <p style={{ fontSize: 11, fontWeight: 600, color: "#f59e0b", marginTop: 4 }}>+{a.pointReward} pts</p>}
              </div>
            ))}
          </div>

          {showAchModal && (
            <div style={modalBackdrop} onClick={() => setShowAchModal(false)}>
              <div style={modalContent} onClick={e => e.stopPropagation()}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 16 }}>
                  <h3>New Achievement</h3>
                  <button onClick={() => setShowAchModal(false)} style={{ background: "none", border: "none", fontSize: 20, cursor: "pointer" }}>×</button>
                </div>
                <label>Name *</label>
                <input style={inputStyle} value={achForm.name} onChange={e => setAchForm({ ...achForm, name: e.target.value })} placeholder="e.g. Mastery Star" />
                <label>Description</label>
                <textarea style={{ ...inputStyle, resize: "vertical", minHeight: 60 }} value={achForm.description} onChange={e => setAchForm({ ...achForm, description: e.target.value })} placeholder="Description of the achievement" />
                <label>Icon (emoji)</label>
                <input style={inputStyle} value={achForm.icon} onChange={e => setAchForm({ ...achForm, icon: e.target.value })} placeholder="🏆" />
                <label>Criteria</label>
                <input style={inputStyle} value={achForm.criteria} onChange={e => setAchForm({ ...achForm, criteria: e.target.value })} placeholder="e.g. master_5_lessons" />
                <label>Point Reward</label>
                <input style={inputStyle} type="number" value={achForm.pointReward} onChange={e => setAchForm({ ...achForm, pointReward: parseInt(e.target.value) || 0 })} />
                <button onClick={createAchievement} disabled={!achForm.name} style={{ marginTop: 8, padding: "10px 0", width: "100%", border: "none", borderRadius: 8, background: "var(--ink-900)", color: "#fff", fontWeight: 600, fontSize: 14, cursor: "pointer" }}>Create Achievement</button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
