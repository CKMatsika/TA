import { useState } from "react";

const API = "http://localhost:4000/api/v1";

export default function HomeworkHelp() {
  const [studentId, setStudentId] = useState(localStorage.getItem("studentProfileId") || "student-demo");
  const [question, setQuestion] = useState("");
  const [subject, setSubject] = useState("");
  const [sessionId, setSessionId] = useState("");
  const [messages, setMessages] = useState<any[]>([]);
  const [hintLevel, setHintLevel] = useState(1);
  const [currentHint, setCurrentHint] = useState<any>(null);
  const [answer, setAnswer] = useState("");
  const [checkResult, setCheckResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<"chat" | "hints" | "check">("chat");

  const token = () => localStorage.getItem("accessToken");
  const authHeaders = (): Record<string, string> => ({ Authorization: `Bearer ${token()}`, "Content-Type": "application/json" });

  const startChat = async () => {
    if (!question) return;
    setLoading(true);
    const userMsg = { role: "user", content: question };
    setMessages(prev => [...prev, userMsg]);
    try {
      const res = await fetch(`${API}/ai-tutor/homework/chat`, {
        method: "POST", headers: authHeaders(),
        body: JSON.stringify({ studentId, question, subject: subject || undefined }),
      });
      if (res.ok) {
        const data = await res.json();
        setMessages(prev => [...prev, { role: "assistant", content: data.response || data.answer || "I'm here to help!" }]);
        if (data.sessionId) setSessionId(data.sessionId);
      }
    } catch {}
    setQuestion("");
    setLoading(false);
  };

  const getHint = async () => {
    if (!question) return;
    setLoading(true);
    try {
      const res = await fetch(`${API}/ai-tutor/homework/hint`, {
        method: "POST", headers: authHeaders(),
        body: JSON.stringify({ studentId, question, level: hintLevel, subject: subject || undefined }),
      });
      if (res.ok) setCurrentHint(await res.json());
    } catch {}
    setLoading(false);
  };

  const checkAnswer = async () => {
    if (!question || !answer) return;
    setLoading(true);
    try {
      const res = await fetch(`${API}/ai-tutor/homework/check`, {
        method: "POST", headers: authHeaders(),
        body: JSON.stringify({ studentId, question, studentAnswer: answer, subject: subject || undefined }),
      });
      if (res.ok) setCheckResult(await res.json());
    } catch {}
    setLoading(false);
  };

  const tabBtn = (tab: typeof activeTab) => ({
    padding: "8px 16px", fontSize: 13, fontWeight: activeTab === tab ? 700 : 400,
    background: activeTab === tab ? "var(--ink-900)" : "transparent",
    color: activeTab === tab ? "var(--chalk-100)" : "var(--ink-800)",
    border: "1px solid var(--chalk-200)", borderRadius: 8, cursor: "pointer",
  } as React.CSSProperties);

  const inputStyle = { width: "100%", padding: 10, border: "1px solid var(--chalk-200)", borderRadius: 8, fontSize: 13, marginBottom: 8, boxSizing: "border-box" as const };

  return (
    <div>
      <div className="page-header">
        <h1>Socratic Homework Help</h1>
        <p className="page-subtitle">Get guided support with homework — hints, explanations, and answer checking</p>
      </div>

      <div className="card" style={{ padding: 20, marginBottom: 16 }}>
        <div style={{ display: "flex", gap: 12, alignItems: "flex-end" }}>
          <div style={{ flex: 1 }}>
            <label style={{ fontSize: 12, fontWeight: 600, display: "block", marginBottom: 4 }}>Your Question</label>
            <textarea value={question} onChange={e => setQuestion(e.target.value)} placeholder="What do you need help with?" style={{ ...inputStyle, minHeight: 60, resize: "vertical" }} />
          </div>
          <div style={{ width: 180 }}>
            <label style={{ fontSize: 12, fontWeight: 600, display: "block", marginBottom: 4 }}>Subject (optional)</label>
            <input value={subject} onChange={e => setSubject(e.target.value)} placeholder="e.g. Mathematics" style={inputStyle} />
          </div>
        </div>
      </div>

      <div style={{ display: "flex", gap: 4, marginBottom: 16 }}>
        <button onClick={() => setActiveTab("chat")} style={tabBtn("chat")}>Chat</button>
        <button onClick={() => setActiveTab("hints")} style={tabBtn("hints")}>Hints</button>
        <button onClick={() => setActiveTab("check")} style={tabBtn("check")}>Check Answer</button>
      </div>

      {activeTab === "chat" && (
        <div className="panel">
          <div style={{ maxHeight: 300, overflowY: "auto", marginBottom: 12 }}>
            {messages.length === 0 && <p style={{ textAlign: "center", color: "#5b6b64", fontSize: 13, padding: 20 }}>Start a conversation about your homework question.</p>}
            {messages.map((m, i) => (
              <div key={i} style={{ marginBottom: 8, display: "flex", justifyContent: m.role === "user" ? "flex-end" : "flex-start" }}>
                <div style={{ maxWidth: "80%", padding: "8px 12px", borderRadius: 10, background: m.role === "user" ? "var(--ink-900)" : "var(--chalk-200)", color: m.role === "user" ? "#fff" : "var(--ink-900)", fontSize: 13 }}>{m.content}</div>
              </div>
            ))}
            {loading && <p style={{ textAlign: "center", fontSize: 12, color: "#5b6b64" }}>Thinking...</p>}
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <input value={question} onChange={e => setQuestion(e.target.value)} onKeyDown={e => { if (e.key === "Enter") startChat(); }} placeholder="Ask a follow-up..." style={{ flex: 1, padding: "10px 12px", border: "1px solid var(--chalk-200)", borderRadius: 8, fontSize: 13 }} />
            <button onClick={startChat} disabled={loading} style={{ padding: "0 16px", border: "none", borderRadius: 8, background: "var(--ink-900)", color: "#fff", fontWeight: 600, fontSize: 13, cursor: "pointer" }}>Send</button>
          </div>
        </div>
      )}

      {activeTab === "hints" && (
        <div className="panel">
          <div style={{ display: "flex", gap: 12, alignItems: "center", marginBottom: 12 }}>
            <label style={{ fontSize: 12, fontWeight: 600 }}>Hint Level:</label>
            <select value={hintLevel} onChange={e => setHintLevel(Number(e.target.value))} style={{ padding: "6px 10px", border: "1px solid var(--chalk-200)", borderRadius: 6, fontSize: 13 }}>
              {[1, 2, 3, 4, 5].map(l => <option key={l} value={l}>Level {l} — {["Concept Reminder", "Direction", "Partial Step", "Worked Example", "Strong Guidance"][l - 1]}</option>)}
            </select>
            <button onClick={getHint} disabled={loading || !question} style={{ padding: "8px 16px", border: "none", borderRadius: 8, background: "var(--ink-900)", color: "#fff", fontWeight: 600, fontSize: 13, cursor: "pointer" }}>Get Hint</button>
          </div>
          {currentHint && (
            <div style={{ background: "var(--chalk-100)", borderRadius: 8, padding: 16 }}>
              <div style={{ fontSize: 12, fontWeight: 600, color: "var(--amber-600)", marginBottom: 4 }}>Level {currentHint.level} Hint</div>
              <div style={{ fontSize: 14, lineHeight: 1.6 }}>{currentHint.hint}</div>
              {currentHint.nextLevelAvailable && <p style={{ fontSize: 11, color: "#5b6b64", marginTop: 8 }}>Need more help? Increase the hint level.</p>}
            </div>
          )}
          {!currentHint && <p style={{ fontSize: 13, color: "#5b6b64" }}>Set a hint level and click "Get Hint" to receive guidance.</p>}
        </div>
      )}

      {activeTab === "check" && (
        <div className="panel">
          <h4 style={{ margin: "0 0 12px", fontSize: 14 }}>Your Answer</h4>
          <textarea value={answer} onChange={e => setAnswer(e.target.value)} placeholder="Type your answer here..." style={{ width: "100%", minHeight: 100, padding: 12, border: "1px solid var(--chalk-200)", borderRadius: 8, fontSize: 13, resize: "vertical" }} />
          <button onClick={checkAnswer} disabled={loading || !answer || !question} style={{ marginTop: 8, padding: "10px 24px", border: "none", borderRadius: 8, background: "var(--ink-900)", color: "#fff", fontWeight: 600, fontSize: 13, cursor: "pointer" }}>
            {loading ? "Checking..." : "Check Answer"}
          </button>
          {checkResult && (
            <div style={{ marginTop: 16, padding: 16, background: checkResult.isCorrect ? "rgba(16,185,129,0.08)" : "rgba(239,68,68,0.08)", borderRadius: 8 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                <span style={{ fontSize: 20 }}>{checkResult.isCorrect ? "✓" : "✗"}</span>
                <strong style={{ fontSize: 14 }}>{checkResult.isCorrect ? "Correct!" : "Not quite right"}</strong>
              </div>
              <p style={{ fontSize: 13, margin: 0, lineHeight: 1.5 }}>{checkResult.feedback}</p>
              {checkResult.correctAnswer && !checkResult.isCorrect && (
                <p style={{ fontSize: 13, marginTop: 8 }}>Correct answer: <strong>{checkResult.correctAnswer}</strong></p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
