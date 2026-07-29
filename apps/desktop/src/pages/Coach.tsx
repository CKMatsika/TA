import { useState, useEffect, useRef } from "react";

const API = "http://localhost:4000/api/v1/adaptive-learning";
const token = () => localStorage.getItem("token") ?? "";

function headers() { return { Authorization: `Bearer ${token()}`, "Content-Type": "application/json" }; }

export default function Coach() {
  const [messages, setMessages] = useState<any[]>([]);
  const [input, setInput] = useState("");
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch(`${API}/ai-coach/sessions`, { headers: headers() })
      .then((r) => r.json())
      .then((data) => {
        const sessions = data.items ?? [];
        if (sessions.length > 0) {
          const sid = sessions[0].id;
          setSessionId(sid);
          fetch(`${API}/ai-coach/sessions/${sid}/messages`, { headers: headers() })
            .then((r) => r.json())
            .then((d) => setMessages(d.items ?? []));
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  async function send() {
    if (!input.trim() || loading) return;
    let sid = sessionId;
    if (!sid) {
      const r = await fetch(`${API}/ai-coach/sessions`, { method: "POST", headers: headers(), body: JSON.stringify({ context: "general" }) });
      if (!r.ok) return;
      const s = await r.json();
      sid = s.id;
      setSessionId(sid);
    }
    const userMsg = { content: input, role: "user", createdAt: new Date().toISOString() };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);
    try {
      const r = await fetch(`${API}/ai-coach/sessions/${sid}/chat`, { method: "POST", headers: headers(), body: JSON.stringify({ message: input }) });
      if (r.ok) {
        const d = await r.json();
        setMessages((prev) => [...prev, d]);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1>AI Learning Coach</h1>
        <p className="page-subtitle">Your personal study assistant</p>
      </div>

      <div className="panel" style={{ display: "flex", flexDirection: "column", minHeight: 500 }}>
        <div style={{ flex: 1, overflowY: "auto", marginBottom: 16 }}>
          {messages.length === 0 && (
            <p style={{ color: "#5b6b64", textAlign: "center", padding: 40 }}>
              Start a conversation with your AI coach. Ask about study tips, explanations, or learning strategies.
            </p>
          )}
          {messages.map((m, i) => (
            <div key={i} style={{ display: "flex", justifyContent: m.role === "user" ? "flex-end" : "flex-start", marginBottom: 12 }}>
              <div style={{ maxWidth: "75%", padding: "10px 16px", borderRadius: 12, background: m.role === "user" ? "var(--ink-900)" : "var(--chalk-200)", color: m.role === "user" ? "var(--chalk-100)" : "var(--ink-900)", fontSize: 13, lineHeight: 1.6 }}>
                {m.content}
                <div style={{ fontSize: 10, color: m.role === "user" ? "var(--chalk-300)" : "#5b6b64", marginTop: 4 }}>{m.role} · {new Date(m.createdAt).toLocaleTimeString()}</div>
              </div>
            </div>
          ))}
          {loading && (
            <div style={{ display: "flex", justifyContent: "flex-start", marginBottom: 12 }}>
              <div style={{ padding: "10px 16px", borderRadius: 12, background: "var(--chalk-200)", fontSize: 13, color: "#5b6b64" }}>Thinking...</div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        <div style={{ display: "flex", gap: 8, borderTop: "1px solid var(--chalk-200)", paddingTop: 12 }}>
          <input value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send()} placeholder="Ask your coach anything..." style={{ flex: 1, padding: "10px 14px", borderRadius: 8, border: "1px solid var(--chalk-300)", fontSize: 13, outline: "none" }} />
          <button onClick={send} disabled={loading} style={{ padding: "10px 24px", borderRadius: 8, border: "none", background: loading ? "#9ca3af" : "var(--ink-900)", color: "var(--chalk-100)", fontWeight: 600, fontSize: 12, cursor: loading ? "not-allowed" : "pointer" }}>
            Send
          </button>
        </div>
      </div>
    </div>
  );
}
