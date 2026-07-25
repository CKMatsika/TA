import { useState, useEffect } from "react";

const API = "http://localhost:4000/api/v1";

export default function StudentPortal() {
  const [studentId, setStudentId] = useState("");
  const [dashboard, setDashboard] = useState<any>(null);
  const [mastery, setMastery] = useState<any>(null);
  const [achievements, setAchievements] = useState<any[]>([]);
  const [homeworkSessions, setHomeworkSessions] = useState<any[]>([]);
  const [notebooks, setNotebooks] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<"overview" | "mastery" | "homework" | "notebook" | "achievements">("overview");

  // Homework create modal
  const [showHomeworkModal, setShowHomeworkModal] = useState(false);
  const [hwQuestion, setHwQuestion] = useState("");
  const [hwSubject, setHwSubject] = useState("");

  // Notebook create modal
  const [showNotebookModal, setShowNotebookModal] = useState(false);
  const [nbTitle, setNbTitle] = useState("");
  const [nbDesc, setNbDesc] = useState("");

  const token = () => localStorage.getItem("accessToken");
  const authHeaders = (): Record<string, string> => ({ Authorization: `Bearer ${token()}`, "Content-Type": "application/json" });
  const fetchJson = async (url: string, body?: any) => {
    const opts: RequestInit = { headers: authHeaders() };
    if (body) { opts.method = "POST"; opts.body = JSON.stringify(body); }
    const res = await fetch(url, opts);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Request failed");
    return data;
  };

  const loadStudent = () => {
    if (!studentId.trim()) return;
    setLoading(true);
    Promise.all([
      fetch(`${API}/learning/students/${studentId}/dashboard`, { headers: authHeaders() }).then(r => r.json()).catch(() => null),
      fetch(`${API}/mastery/${studentId}`, { headers: authHeaders() }).then(r => r.json()).catch(() => null),
      fetch(`${API}/gamification/achievements?studentProfileId=${studentId}`, { headers: authHeaders() }).then(r => r.json()).catch(() => null),
      fetch(`${API}/learning/homework/sessions?studentProfileId=${studentId}`, { headers: authHeaders() }).then(r => r.json()).catch(() => null),
      fetch(`${API}/learning/notebooks?studentProfileId=${studentId}`, { headers: authHeaders() }).then(r => r.json()).catch(() => null),
    ]).then(([d, m, a, hw, nb]) => {
      setDashboard(d);
      setMastery(m);
      setAchievements(a?.data ?? a ?? []);
      setHomeworkSessions(hw?.data ?? hw ?? []);
      setNotebooks(nb?.data ?? nb ?? []);
    }).finally(() => setLoading(false));
  };

  const createHomework = async () => {
    if (!hwQuestion) return;
    try {
      const session = await fetchJson(`${API}/learning/homework/sessions`, { studentProfileId: studentId, question: hwQuestion, subject: hwSubject || undefined });
      setHomeworkSessions(prev => [session, ...prev]);
      setShowHomeworkModal(false); setHwQuestion(""); setHwSubject("");
    } catch (e) { alert(e); }
  };

  const createNotebook = async () => {
    if (!nbTitle) return;
    try {
      const nb = await fetchJson(`${API}/learning/notebooks`, { studentProfileId: studentId, title: nbTitle, description: nbDesc || undefined });
      setNotebooks(prev => [nb, ...prev]);
      setShowNotebookModal(false); setNbTitle(""); setNbDesc("");
    } catch (e) { alert(e); }
  };

  useEffect(() => { if (showHomeworkModal || showNotebookModal) return; }, [showHomeworkModal, showNotebookModal]);

  const tabLabel = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
  const tabBtn = (tab: typeof activeTab) => ({
    padding: "8px 16px", fontSize: 13,
    fontWeight: activeTab === tab ? 700 : 400,
    background: activeTab === tab ? "var(--ink-900)" : "transparent",
    color: activeTab === tab ? "var(--chalk-100)" : "var(--ink-800)",
    border: "1px solid var(--chalk-200)", borderRadius: 8, cursor: "pointer",
  } as React.CSSProperties);

  return (
    <div>
      <div className="page-header">
        <h1>Student Portal</h1>
        <p className="page-subtitle">Learning dashboard, mastery, homework, notebooks, and achievements</p>
      </div>

      <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
        <input value={studentId} onChange={e => setStudentId(e.target.value)} placeholder="Enter Student Profile ID" style={{ flex: 1, padding: "10px 14px", border: "1px solid var(--chalk-200)", borderRadius: 8, fontSize: 14 }} />
        <button onClick={loadStudent} style={{ padding: "0 20px", border: "none", borderRadius: 8, background: "var(--ink-900)", color: "var(--chalk-100)", fontWeight: 600, fontSize: 14, cursor: "pointer" }}>Load</button>
      </div>

      <div style={{ display: "flex", gap: 4, marginBottom: 24, flexWrap: "wrap" }}>
        {(["overview", "mastery", "homework", "notebook", "achievements"] as const).map(tab => (
          <button key={tab} onClick={() => setActiveTab(tab)} style={tabBtn(tab)}>{tabLabel(tab)}</button>
        ))}
      </div>

      {loading && <div className="panel" style={{ textAlign: "center", padding: 48 }}><p>Loading...</p></div>}

      {!loading && !dashboard && (
        <div className="panel" style={{ textAlign: "center", padding: 48 }}>
          <p>Enter a valid Student Profile ID and click Load</p>
        </div>
      )}

      {!loading && dashboard && activeTab === "overview" && (
        <>
          <div className="card-grid" style={{ gridTemplateColumns: "repeat(4, 1fr)", marginBottom: 24 }}>
            <div className="card" style={{ textAlign: "center" }}>
              <div style={{ fontSize: 28, fontWeight: 700, color: "var(--amber-600)" }}>{dashboard.progress?.completionPercent ?? 0}%</div>
              <p>Progress</p>
            </div>
            <div className="card" style={{ textAlign: "center" }}>
              <div style={{ fontSize: 28, fontWeight: 700, color: "#10b981" }}>{dashboard.progress?.masteredLessons ?? 0}/{dashboard.progress?.totalLessons ?? 0}</div>
              <p>Lessons Mastered</p>
            </div>
            <div className="card" style={{ textAlign: "center" }}>
              <div style={{ fontSize: 28, fontWeight: 700, color: "#3b82f6" }}>{dashboard.subjects?.length ?? 0}</div>
              <p>Subjects</p>
            </div>
            <div className="card" style={{ textAlign: "center" }}>
              <div style={{ fontSize: 28, fontWeight: 700, color: "#8b5cf6" }}>{dashboard.learnerProfile?.currentStreak ?? 0}</div>
              <p>Day Streak</p>
            </div>
          </div>
          {dashboard.subjects?.length > 0 && (
            <div className="panel" style={{ marginBottom: 24 }}>
              <h3>Enrolled Subjects</h3>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 12 }}>
                {dashboard.subjects.map((s: any) => (
                  <span key={s.id} style={{ background: "var(--chalk-200)", padding: "4px 12px", borderRadius: 20, fontSize: 13 }}>{s.name}{s.syllabus ? ` (${s.syllabus})` : ""}</span>
                ))}
              </div>
            </div>
          )}
          {dashboard.academicProfile && (
            <div className="panel" style={{ marginBottom: 24 }}>
              <h3>Academic Profile</h3>
              <div style={{ fontSize: 13, marginTop: 8, display: "grid", gridTemplateColumns: "120px 1fr", gap: "6px 12px" }}>
                <span style={{ color: "#5b6b64" }}>Curriculum:</span><span>{dashboard.academicProfile?.curriculum?.name ?? "-"}</span>
                <span style={{ color: "#5b6b64" }}>Level:</span><span>{dashboard.academicProfile?.level?.name ?? "-"}</span>
                {dashboard.academicProfile?.school && <><span style={{ color: "#5b6b64" }}>School:</span><span>{dashboard.academicProfile.school.officialName}</span></>}
              </div>
            </div>
          )}
        </>
      )}

      {!loading && dashboard && activeTab === "mastery" && (
        <div className="panel">
          <h3>Mastery Tracking</h3>
          <p className="panel-hint">Subject, topic, and objective-level mastery</p>
          {mastery?.subjects?.length > 0 && (
            <div style={{ marginTop: 16 }}>
              <h4 style={{ fontSize: 14, marginBottom: 10 }}>Subjects</h4>
              {mastery.subjects.map((s: any) => (
                <div key={s.id} style={{ display: "flex", justifyContent: "space-between", padding: "10px 0", borderBottom: "1px solid var(--chalk-200)", fontSize: 13 }}>
                  <span>Subject {s.subjectId?.slice(0, 8)}</span>
                  <span style={{ fontWeight: 600 }}>{s.averageMasteryScore?.toFixed(1) ?? "-"} avg · {s.lessonsMastered}/{s.lessonsCompleted} mastered</span>
                </div>
              ))}
            </div>
          )}
          {mastery?.topics?.length > 0 && (
            <div style={{ marginTop: 16 }}>
              <h4 style={{ fontSize: 14, marginBottom: 10 }}>Topics</h4>
              {mastery.topics.map((t: any) => (
                <div key={t.id} style={{ display: "flex", justifyContent: "space-between", padding: "10px 0", borderBottom: "1px solid var(--chalk-200)", fontSize: 13 }}>
                  <span>Topic {t.topicId?.slice(0, 8)}</span>
                  <span style={{ fontWeight: 600 }}>{t.averageScore?.toFixed(1) ?? "-"} avg</span>
                </div>
              ))}
            </div>
          )}
          {mastery?.objectives?.length > 0 && (
            <div style={{ marginTop: 16 }}>
              <h4 style={{ fontSize: 14, marginBottom: 10 }}>Objectives</h4>
              {mastery.objectives.map((o: any) => (
                <div key={o.id} style={{ display: "flex", justifyContent: "space-between", padding: "10px 0", borderBottom: "1px solid var(--chalk-200)", fontSize: 13 }}>
                  <span>Objective {o.objectiveId?.slice(0, 8)}</span>
                  <span style={{ fontWeight: 600 }}>{o.masteryLevel?.toFixed(1) ?? "-"} level</span>
                </div>
              ))}
            </div>
          )}
          {(!mastery?.subjects?.length && !mastery?.topics?.length) && <p style={{ fontSize: 13, color: "#5b6b64", marginTop: 12 }}>No mastery data yet. Complete lessons to generate mastery tracking.</p>}
        </div>
      )}

      {!loading && dashboard && activeTab === "homework" && (
        <div className="panel">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <h3>Homework Sessions</h3>
            <button onClick={() => setShowHomeworkModal(true)} style={{ padding: "8px 16px", border: "none", borderRadius: 8, background: "var(--ink-900)", color: "#fff", fontWeight: 600, fontSize: 13, cursor: "pointer" }}>+ New Session</button>
          </div>
          {homeworkSessions.length === 0 && <p style={{ fontSize: 13, color: "#5b6b64" }}>No homework sessions yet. Create one to get AI-powered study assistance.</p>}
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {homeworkSessions.map((s: any) => (
              <div key={s.id} style={{ background: "#fff", border: "1px solid var(--chalk-200)", borderRadius: 10, padding: "14px 18px" }}>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <strong style={{ fontSize: 14 }}>{s.question?.slice(0, 60)}{s.question?.length > 60 ? "..." : ""}</strong>
                  <span style={{ fontSize: 11, padding: "2px 8px", borderRadius: 10, background: s.status === "active" ? "#dbeafe" : "#e5e7eb", color: s.status === "active" ? "#1d4ed8" : "#4b5563" }}>{s.status}</span>
                </div>
                {s.subject && <p style={{ fontSize: 12, color: "#5b6b64", marginTop: 4 }}>{s.subject} · {s.mode}</p>}
              </div>
            ))}
          </div>

          {showHomeworkModal && (
            <div className="modal-overlay" onClick={() => setShowHomeworkModal(false)}>
              <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 480 }}>
                <div className="modal-header"><h3>New Homework Session</h3><button onClick={() => setShowHomeworkModal(false)} style={{ background: "none", border: "none", fontSize: 20, cursor: "pointer" }}>×</button></div>
                <label>Question / Topic</label>
                <textarea value={hwQuestion} onChange={e => setHwQuestion(e.target.value)} placeholder="What do you need help with?" rows={4} style={{ width: "100%", padding: 10, border: "1px solid var(--chalk-200)", borderRadius: 8, fontSize: 13, resize: "vertical" }} />
                <label>Subject (optional)</label>
                <input value={hwSubject} onChange={e => setHwSubject(e.target.value)} placeholder="e.g. Mathematics" style={{ width: "100%", padding: 10, border: "1px solid var(--chalk-200)", borderRadius: 8, fontSize: 13 }} />
                <button onClick={createHomework} disabled={!hwQuestion} style={{ marginTop: 12, padding: "10px 0", width: "100%", border: "none", borderRadius: 8, background: "var(--ink-900)", color: "#fff", fontWeight: 600, fontSize: 14, cursor: "pointer" }}>Create Session</button>
              </div>
            </div>
          )}
        </div>
      )}

      {!loading && dashboard && activeTab === "notebook" && (
        <div className="panel">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <h3>Study Notebooks</h3>
            <button onClick={() => setShowNotebookModal(true)} style={{ padding: "8px 16px", border: "none", borderRadius: 8, background: "var(--ink-900)", color: "#fff", fontWeight: 600, fontSize: 13, cursor: "pointer" }}>+ New Notebook</button>
          </div>
          {notebooks.length === 0 && <p style={{ fontSize: 13, color: "#5b6b64" }}>No notebooks yet. Create one to store study notes and resources.</p>}
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {notebooks.map((nb: any) => (
              <div key={nb.id} style={{ background: "#fff", border: "1px solid var(--chalk-200)", borderRadius: 10, padding: "14px 18px" }}>
                <strong style={{ fontSize: 14 }}>{nb.title}</strong>
                {nb.description && <p style={{ fontSize: 12, color: "#5b6b64", marginTop: 2 }}>{nb.description}</p>}
                <p style={{ fontSize: 11, color: "#9ca3af", marginTop: 4 }}>{new Date(nb.createdAt).toLocaleDateString()}</p>
              </div>
            ))}
          </div>

          {showNotebookModal && (
            <div className="modal-overlay" onClick={() => setShowNotebookModal(false)}>
              <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 480 }}>
                <div className="modal-header"><h3>New Notebook</h3><button onClick={() => setShowNotebookModal(false)} style={{ background: "none", border: "none", fontSize: 20, cursor: "pointer" }}>×</button></div>
                <label>Title *</label>
                <input value={nbTitle} onChange={e => setNbTitle(e.target.value)} placeholder="Notebook title" style={{ width: "100%", padding: 10, border: "1px solid var(--chalk-200)", borderRadius: 8, fontSize: 13 }} />
                <label>Description</label>
                <textarea value={nbDesc} onChange={e => setNbDesc(e.target.value)} placeholder="Optional description" rows={3} style={{ width: "100%", padding: 10, border: "1px solid var(--chalk-200)", borderRadius: 8, fontSize: 13, resize: "vertical" }} />
                <button onClick={createNotebook} disabled={!nbTitle} style={{ marginTop: 12, padding: "10px 0", width: "100%", border: "none", borderRadius: 8, background: "var(--ink-900)", color: "#fff", fontWeight: 600, fontSize: 14, cursor: "pointer" }}>Create Notebook</button>
              </div>
            </div>
          )}
        </div>
      )}

      {!loading && dashboard && activeTab === "achievements" && (
        <div className="panel">
          <h3>Achievements & Badges</h3>
          <p className="panel-hint">Milestones earned and badges collected</p>
          {achievements.length === 0 && <p style={{ fontSize: 13, color: "#5b6b64", marginTop: 12 }}>No achievements earned yet. Complete lessons and challenges to earn your first badge.</p>}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))", gap: 12, marginTop: 16 }}>
            {achievements.map((a: any) => (
              <div key={a.id} style={{ background: "#fff", border: "1px solid var(--chalk-200)", borderRadius: 12, padding: 16, textAlign: "center" }}>
                <div style={{ fontSize: 32, marginBottom: 8 }}>{a.icon ?? "🏆"}</div>
                <strong style={{ fontSize: 13 }}>{a.name ?? a.achievement?.name ?? "Achievement"}</strong>
                {a.description && <p style={{ fontSize: 11, color: "#5b6b64", marginTop: 4 }}>{a.description}</p>}
                {a.earnedAt && <p style={{ fontSize: 10, color: "#9ca3af", marginTop: 4 }}>{new Date(a.earnedAt).toLocaleDateString()}</p>}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
