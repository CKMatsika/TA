import { useState, useEffect } from "react";

const API = "http://localhost:4000/api/v1";
const stages = ["understand", "brainstorm", "outline", "draft", "feedback", "revision", "final_review"] as const;
const stageLabels: Record<string, string> = {
  understand: "Understand", brainstorm: "Brainstorm", outline: "Outline",
  draft: "Draft", feedback: "Feedback", revision: "Revision", final_review: "Final Review",
};

export default function Writing() {
  const [sessions, setSessions] = useState<any[]>([]);
  const [activeSession, setActiveSession] = useState<any>(null);
  const [content, setContent] = useState("");
  const [title, setTitle] = useState("");
  const [prompt, setPrompt] = useState("");
  const [feedback, setFeedback] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [studentId, setStudentId] = useState("");

  const token = () => localStorage.getItem("accessToken");
  const authHeaders = (): Record<string, string> => ({ Authorization: `Bearer ${token()}`, "Content-Type": "application/json" });

  useEffect(() => {
    const sid = localStorage.getItem("studentProfileId") || "student-demo";
    setStudentId(sid);
    loadSessions(sid);
  }, []);

  const loadSessions = async (sid: string) => {
    try {
      const res = await fetch(`${API}/ai-tutor/writing?studentId=${encodeURIComponent(sid)}`, { headers: authHeaders() });
      if (res.ok) setSessions(await res.json());
    } catch {}
  };

  const createSession = async () => {
    if (!studentId || !title) return;
    try {
      const res = await fetch(`${API}/ai-tutor/writing`, {
        method: "POST", headers: authHeaders(),
        body: JSON.stringify({ studentId, title, prompt }),
      });
      if (res.ok) {
        const s = await res.json();
        setActiveSession(s);
        setTitle(""); setPrompt("");
        loadSessions(studentId);
      }
    } catch {}
  };

  const loadSession = async (session: any) => {
    setActiveSession(session);
    setContent("");
    setFeedback(null);
    try {
      const res = await fetch(`${API}/ai-tutor/writing/${session.id}/drafts`, { headers: authHeaders() });
      if (res.ok) {
        const drafts = await res.json();
        if (drafts.length > 0) setContent(drafts[drafts.length - 1].content);
      }
    } catch {}
  };

  const saveDraft = async () => {
    if (!activeSession || !content) return;
    try {
      await fetch(`${API}/ai-tutor/writing/${activeSession.id}/draft`, {
        method: "POST", headers: authHeaders(),
        body: JSON.stringify({ content }),
      });
    } catch {}
  };

  const requestFeedback = async () => {
    if (!activeSession || !content) return;
    setLoading(true);
    try {
      const res = await fetch(`${API}/ai-tutor/writing/${activeSession.id}/feedback`, {
        method: "POST", headers: authHeaders(),
        body: JSON.stringify({ content }),
      });
      if (res.ok) setFeedback(await res.json());
    } catch {}
    setLoading(false);
  };

  const advanceStage = async () => {
    if (!activeSession) return;
    const idx = stages.indexOf(activeSession.stage);
    if (idx >= stages.length - 1) return;
    const nextStage = stages[idx + 1];
    try {
      const res = await fetch(`${API}/ai-tutor/writing/${activeSession.id}/stage`, {
        method: "PATCH", headers: authHeaders(),
        body: JSON.stringify({ stage: nextStage }),
      });
      if (res.ok) setActiveSession({ ...activeSession, stage: nextStage });
    } catch {}
  };

  const inputStyle = { width: "100%", padding: 10, border: "1px solid var(--chalk-200)", borderRadius: 8, fontSize: 13, marginBottom: 8, boxSizing: "border-box" as const };

  return (
    <div>
      <div className="page-header">
        <h1>Writing Support</h1>
        <p className="page-subtitle">Plan, draft, and improve your writing with AI feedback</p>
      </div>

      <div style={{ display: "flex", gap: 24 }}>
        <div style={{ width: 240, flexShrink: 0 }}>
          <div className="card" style={{ padding: 12 }}>
            <h4 style={{ margin: "0 0 8px", fontSize: 13 }}>My Writing</h4>
            {sessions.length === 0 && <p style={{ fontSize: 12, color: "#5b6b64" }}>No sessions yet</p>}
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              {sessions.map((s: any) => (
                <button key={s.id} onClick={() => loadSession(s)} style={{
                  textAlign: "left", fontSize: 12, padding: "8px 10px", border: "none", borderRadius: 6,
                  background: activeSession?.id === s.id ? "var(--chalk-200)" : "transparent", cursor: "pointer",
                }}>
                  <div style={{ fontWeight: 600 }}>{s.title}</div>
                  <div style={{ color: "#5b6b64", fontSize: 11 }}>{stageLabels[s.stage] || s.stage}</div>
                </button>
              ))}
            </div>
            <hr style={{ margin: "12px 0", border: "none", borderTop: "1px solid var(--chalk-200)" }} />
            <h4 style={{ margin: "0 0 8px", fontSize: 13 }}>New Session</h4>
            <input value={title} onChange={e => setTitle(e.target.value)} placeholder="Title *" style={inputStyle} />
            <textarea value={prompt} onChange={e => setPrompt(e.target.value)} placeholder="Prompt (optional)" style={{ ...inputStyle, minHeight: 60, resize: "vertical" }} />
            <button onClick={createSession} disabled={!title} style={{ width: "100%", padding: "8px 0", border: "none", borderRadius: 8, background: "var(--ink-900)", color: "#fff", fontWeight: 600, fontSize: 13, cursor: "pointer" }}>Create</button>
          </div>
        </div>

        <div style={{ flex: 1 }}>
          {!activeSession && (
            <div className="panel" style={{ textAlign: "center", padding: 60 }}>
              <h3>Start writing</h3>
              <p className="panel-hint">Create a new writing session or select an existing one to continue.</p>
            </div>
          )}

          {activeSession && (
            <>
              <div className="card" style={{ marginBottom: 16, padding: "12px 20px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <h3 style={{ margin: 0 }}>{activeSession.title}</h3>
                  <p style={{ margin: "4px 0 0", fontSize: 12, color: "#5b6b64" }}>
                    Stage: <strong>{stageLabels[activeSession.stage] || activeSession.stage}</strong>
                  </p>
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  {stages.map((s) => (
                    <div key={s} style={{
                      width: 24, height: 24, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center",
                      fontSize: 10, fontWeight: 700,
                      background: stages.indexOf(s) <= stages.indexOf(activeSession.stage) ? "var(--ink-900)" : "var(--chalk-200)",
                      color: stages.indexOf(s) <= stages.indexOf(activeSession.stage) ? "#fff" : "#5b6b64",
                    }} title={stageLabels[s]}>{stages.indexOf(s) + 1}</div>
                  ))}
                </div>
              </div>

              <div className="panel" style={{ marginBottom: 16 }}>
                <textarea value={content} onChange={e => setContent(e.target.value)} placeholder="Start writing..." style={{ width: "100%", minHeight: 250, padding: 14, border: "1px solid var(--chalk-200)", borderRadius: 8, fontSize: 14, lineHeight: 1.6, resize: "vertical", fontFamily: "var(--font-body)" }} />
                <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
                  <button onClick={saveDraft} disabled={!content} style={{ padding: "8px 16px", border: "none", borderRadius: 8, background: "var(--ink-900)", color: "#fff", fontWeight: 600, fontSize: 13, cursor: "pointer" }}>Save Draft</button>
                  <button onClick={requestFeedback} disabled={!content || loading} style={{ padding: "8px 16px", border: "1px solid var(--chalk-200)", borderRadius: 8, background: "#fff", fontWeight: 600, fontSize: 13, cursor: "pointer" }}>{loading ? "Analysing..." : "Get AI Feedback"}</button>
                  <button onClick={advanceStage} style={{ padding: "8px 16px", border: "1px solid var(--chalk-200)", borderRadius: 8, background: "#fff", fontSize: 13, cursor: "pointer", marginLeft: "auto" }}>
                    Next: {stages[stages.indexOf(activeSession.stage) + 1] ? stageLabels[stages[stages.indexOf(activeSession.stage) + 1]] : "Done ✓"}
                  </button>
                </div>
              </div>

              {feedback && (
                <div className="card" style={{ padding: 20 }}>
                  <h4 style={{ margin: "0 0 12px", fontSize: 15 }}>AI Feedback</h4>
                  <div style={{ fontSize: 13, lineHeight: 1.6, whiteSpace: "pre-wrap" }}>{feedback.feedback}</div>
                  {feedback.suggestions && feedback.suggestions.length > 0 && (
                    <div style={{ marginTop: 12 }}>
                      <h5 style={{ fontSize: 13, margin: "0 0 8px" }}>Suggestions</h5>
                      <ul style={{ margin: 0, paddingLeft: 20, fontSize: 13 }}>
                        {feedback.suggestions.map((s: string, i: number) => <li key={i} style={{ marginBottom: 4 }}>{s}</li>)}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
