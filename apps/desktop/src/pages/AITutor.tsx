import { useState, useEffect, useRef } from "react";

const API = "http://localhost:4000/api/v1";
const tutorModes = [
  { value: "explain_simply", label: "Explain Simply" },
  { value: "explain_detail", label: "Explain in Detail" },
  { value: "give_example", label: "Give Example" },
  { value: "ask_questions", label: "Ask Me Questions" },
  { value: "give_hint", label: "Give Hint" },
  { value: "help_revise", label: "Help Revise" },
  { value: "summarise_topic", label: "Summarise Topic" },
];

const styleOptions = [
  { value: "simple", label: "Simple" },
  { value: "step_by_step", label: "Step by Step" },
  { value: "real_life", label: "Real Life" },
  { value: "zim_example", label: "Zimbabwe Example" },
  { value: "story", label: "Story" },
];

export default function AITutor() {
  const [conversations, setConversations] = useState<any[]>([]);
  const [activeConv, setActiveConv] = useState<string | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [input, setInput] = useState("");
  const [mode, setMode] = useState("explain_simply");
  const [style, setStyle] = useState("simple");
  const [loading, setLoading] = useState(false);
  const [studentId, setStudentId] = useState("");
  const [showNewConv, setShowNewConv] = useState(false);
  const chatEnd = useRef<HTMLDivElement>(null);

  const token = () => localStorage.getItem("accessToken");
  const authHeaders = (): Record<string, string> => ({ Authorization: `Bearer ${token()}`, "Content-Type": "application/json" });

  useEffect(() => {
    const sid = localStorage.getItem("studentProfileId") || "student-demo";
    setStudentId(sid);
    fetchConversations(sid);
  }, []);

  useEffect(() => { chatEnd.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  const fetchConversations = async (sid: string) => {
    try {
      const res = await fetch(`${API}/ai/learning/tutor/conversations/active/${encodeURIComponent(sid)}`, { headers: authHeaders() });
      if (res.ok) setConversations(await res.json());
    } catch {}
  };

  const createConversation = async () => {
    if (!studentId) return;
    try {
      const res = await fetch(`${API}/ai/learning/tutor/conversations`, {
        method: "POST", headers: authHeaders(),
        body: JSON.stringify({ studentId, source: "practice", mode, explanationStyle: style }),
      });
      if (res.ok) {
        const conv = await res.json();
        setActiveConv(conv.id);
        setMessages([]);
        setShowNewConv(false);
        fetchConversations(studentId);
      }
    } catch {}
  };

  const loadMessages = async (convId: string) => {
    setActiveConv(convId);
    try {
      const res = await fetch(`${API}/ai/learning/tutor/conversations/${convId}/messages`, { headers: authHeaders() });
      if (res.ok) setMessages(await res.json());
    } catch {}
  };

  const sendMessage = async () => {
    if (!input.trim() || !activeConv) return;
    const userMsg = { role: "user", content: input, createdAt: new Date().toISOString() };
    setMessages(prev => [...prev, userMsg]);
    setInput("");
    setLoading(true);
    try {
      const res = await fetch(`${API}/ai/learning/tutor/conversations/${activeConv}/chat`, {
        method: "POST", headers: authHeaders(),
        body: JSON.stringify({ message: userMsg.content, mode }),
      });
      if (res.ok) {
        const data = await res.json();
        setMessages(prev => [...prev, { role: "assistant", content: data.message?.content || data.response || JSON.stringify(data), mode: data.mode, createdAt: new Date().toISOString() }]);
      }
    } catch {}
    setLoading(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); } };

  const inputStyle = { width: "100%", padding: 10, border: "1px solid var(--chalk-200)", borderRadius: 8, fontSize: 13, marginBottom: 8, boxSizing: "border-box" as const };

  return (
    <div>
      <div className="page-header">
        <h1>AI Tutor</h1>
        <p className="page-subtitle">Get personalised explanations, examples, and practice with your AI tutor</p>
      </div>

      <div style={{ display: "flex", gap: 16, marginBottom: 16, flexWrap: "wrap", alignItems: "center" }}>
        <button onClick={() => setShowNewConv(true)} style={{ padding: "8px 16px", border: "none", borderRadius: 8, background: "var(--ink-900)", color: "#fff", fontWeight: 600, fontSize: 13, cursor: "pointer" }}>+ New Conversation</button>
        <select style={{ ...inputStyle, width: "auto", margin: 0 }} value={mode} onChange={e => setMode(e.target.value)}>
          {tutorModes.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
        </select>
        <select style={{ ...inputStyle, width: "auto", margin: 0 }} value={style} onChange={e => setStyle(e.target.value)}>
          {styleOptions.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
      </div>

      <div style={{ display: "flex", gap: 24 }}>
        <div style={{ width: 240, flexShrink: 0 }}>
          <div className="card" style={{ padding: 12 }}>
            <h4 style={{ margin: "0 0 8px", fontSize: 13 }}>Conversations</h4>
            {conversations.length === 0 && <p style={{ fontSize: 12, color: "#5b6b64" }}>No conversations yet</p>}
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              {conversations.map((c: any) => (
                <button key={c.id} onClick={() => loadMessages(c.id)} style={{
                  textAlign: "left", fontSize: 12, padding: "8px 10px", border: "none", borderRadius: 6,
                  background: activeConv === c.id ? "var(--chalk-200)" : "transparent", cursor: "pointer",
                }}>
                  <div style={{ fontWeight: 600 }}>{c.title || "Tutor session"}</div>
                  <div style={{ color: "#5b6b64", fontSize: 11, marginTop: 2 }}>{c.mode} · {c.messageCount} msgs</div>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
          {!activeConv && !showNewConv && (
            <div className="panel" style={{ textAlign: "center", padding: 60 }}>
              <h3>Start a conversation</h3>
              <p className="panel-hint">Select a conversation or create a new one to begin learning with your AI tutor.</p>
            </div>
          )}

          {showNewConv && (
            <div className="panel" style={{ marginBottom: 16 }}>
              <h3 style={{ margin: "0 0 12px" }}>New Conversation</h3>
              <button onClick={createConversation} disabled={!studentId} style={{ padding: "10px 24px", border: "none", borderRadius: 8, background: "var(--ink-900)", color: "#fff", fontWeight: 600, fontSize: 14, cursor: "pointer" }}>
                Start Tutoring
              </button>
              <button onClick={() => setShowNewConv(false)} style={{ marginLeft: 8, padding: "10px 16px", border: "1px solid var(--chalk-200)", borderRadius: 8, background: "transparent", fontSize: 13, cursor: "pointer" }}>Cancel</button>
            </div>
          )}

          {activeConv && (
            <div className="panel" style={{ flex: 1, display: "flex", flexDirection: "column" }}>
              <div style={{ flex: 1, overflowY: "auto", maxHeight: "55vh", marginBottom: 16 }}>
                {messages.length === 0 && <p style={{ textAlign: "center", color: "#5b6b64", fontSize: 13, padding: 40 }}>Start the conversation by sending a message below.</p>}
                {messages.map((m, i) => (
                  <div key={i} style={{ marginBottom: 12, display: "flex", justifyContent: m.role === "user" ? "flex-end" : "flex-start" }}>
                    <div style={{
                      maxWidth: "75%", padding: "10px 14px", borderRadius: 12,
                      background: m.role === "user" ? "var(--ink-900)" : "var(--chalk-200)",
                      color: m.role === "user" ? "#fff" : "var(--ink-900)",
                      fontSize: 13, lineHeight: 1.5,
                    }}>
                      {m.content}
                      <div style={{ fontSize: 10, marginTop: 4, opacity: 0.6 }}>{m.role === "assistant" ? "AI Tutor" : "You"} · {m.createdAt ? new Date(m.createdAt).toLocaleTimeString() : ""}</div>
                    </div>
                  </div>
                ))}
                {loading && <div style={{ textAlign: "center", color: "#5b6b64", fontSize: 12, padding: 8 }}>AI Tutor is thinking...</div>}
                <div ref={chatEnd} />
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <input value={input} onChange={e => setInput(e.target.value)} onKeyDown={handleKeyDown} placeholder="Ask a question..." style={{ flex: 1, padding: "12px 14px", border: "1px solid var(--chalk-200)", borderRadius: 8, fontSize: 14 }} />
                <button onClick={sendMessage} disabled={loading || !input.trim()} style={{ padding: "0 20px", border: "none", borderRadius: 8, background: "var(--ink-900)", color: "#fff", fontWeight: 600, fontSize: 14, cursor: "pointer" }}>Send</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
