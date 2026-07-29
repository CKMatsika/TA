import { useState, useEffect } from "react";

const API = "http://localhost:4000/api/v1/adaptive-learning";
const token = () => localStorage.getItem("token") ?? "";

function headers() { return { Authorization: `Bearer ${token()}`, "Content-Type": "application/json" }; }

export default function MockExams() {
  const [exams, setExams] = useState<any[]>([]);
  const [tab, setTab] = useState("list");
  const [selectedExam, setSelectedExam] = useState<any>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [result, setResult] = useState<any>(null);
  const [timeLeft, setTimeLeft] = useState(0);
  const [creating, setCreating] = useState(false);
  const [newExam, setNewExam] = useState({ subjectId: "general", title: "Practice Exam", questionCount: 5, durationMinutes: 10 });

  useEffect(() => { if (tab === "list") fetchExams(); }, [tab]);

  useEffect(() => {
    if (timeLeft <= 0 || tab !== "taking") return;
    const t = setInterval(() => setTimeLeft((p) => p - 1), 1000);
    return () => clearInterval(t);
  }, [timeLeft, tab]);

  async function fetchExams() {
    const r = await fetch(`${API}/mock-exams`, { headers: headers() });
    if (r.ok) setExams((await r.json()).items ?? []);
  }

  async function createExam() {
    setCreating(true);
    const r = await fetch(`${API}/mock-exams/generate`, { method: "POST", headers: headers(), body: JSON.stringify(newExam) });
    if (r.ok) { fetchExams(); setCreating(false); }
  }

  async function startExam(exam: any) {
    setSelectedExam(exam);
    setAnswers({});
    setResult(null);
    setTimeLeft(exam.durationMinutes * 60);
    setTab("taking");
    const r = await fetch(`${API}/mock-exams/${exam.id}/attempt`, { method: "POST", headers: headers() });
    if (r.ok) {
      const d = await r.json();
      setSelectedExam({ ...exam, attemptId: d.attemptId ?? d.id });
    }
  }

  async function submitExam() {
    if (!selectedExam) return;
    const r = await fetch(`${API}/mock-exams/${selectedExam.id}/submit`, { method: "POST", headers: headers(), body: JSON.stringify({ answers }) });
    if (r.ok) {
      const res = await r.json();
      setResult(res);
      setTab("result");
    }
  }

  async function fetchPastResults() {
    setTab("results");
    const r = await fetch(`${API}/mock-exams/results/history`, { headers: headers() });
    if (r.ok) setExams((await r.json()).items ?? []);
  }

  if (tab === "taking" && selectedExam) {
    const minutes = Math.floor(timeLeft / 60);
    const seconds = timeLeft % 60;

    return (
      <div>
        <div className="page-header">
          <h1>{selectedExam.title}</h1>
          <div style={{ fontSize: 20, fontWeight: 700, color: timeLeft < 60 ? "#ef4444" : "var(--ink-900)" }}>{minutes}:{seconds.toString().padStart(2, "0")}</div>
        </div>

        {selectedExam.questions?.length > 0 ? (
          <div className="panel">
            {selectedExam.questions.map((q: any, i: number) => (
              <div key={q.id ?? i} style={{ padding: "12px 0", borderBottom: "1px solid var(--chalk-200)" }}>
                <p style={{ fontSize: 14, marginBottom: 8 }}><strong>Q{i + 1}.</strong> {q.question}</p>
                {q.options?.length > 0 ? (
                  <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                    {q.options.map((opt: string, j: number) => (
                      <label key={j} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, cursor: "pointer", padding: "4px 0" }}>
                        <input type="radio" name={`q-${i}`} value={opt} checked={answers[q.id ?? i] === opt} onChange={() => setAnswers({ ...answers, [q.id ?? i]: opt })} />
                        {opt}
                      </label>
                    ))}
                  </div>
                ) : (
                  <textarea value={answers[q.id ?? i] ?? ""} onChange={(e) => setAnswers({ ...answers, [q.id ?? i]: e.target.value })} style={{ width: "100%", minHeight: 60, padding: 8, borderRadius: 6, border: "1px solid var(--chalk-300)", fontSize: 13 }} />
                )}
              </div>
            ))}
            <button onClick={submitExam} style={{ marginTop: 16, padding: "10px 32px", borderRadius: 6, border: "none", background: "var(--ink-900)", color: "var(--chalk-100)", fontWeight: 600, fontSize: 13, cursor: "pointer" }}>Submit Exam</button>
          </div>
        ) : (
          <p style={{ color: "#5b6b64", textAlign: "center", padding: 40 }}>No questions loaded</p>
        )}
      </div>
    );
  }

  if (tab === "result" && result) {
    return (
      <div>
        <div className="page-header">
          <h1>Exam Results</h1>
          <button onClick={() => { setTab("list"); setResult(null); setSelectedExam(null); }} style={{ padding: "6px 16px", borderRadius: 6, border: "1px solid var(--chalk-300)", background: "transparent", cursor: "pointer", fontSize: 12 }}>Back</button>
        </div>
        <div className="card-grid" style={{ gridTemplateColumns: "repeat(3, 1fr)", marginBottom: 20 }}>
          <div className="card" style={{ textAlign: "center" }}>
            <div style={{ fontSize: 28, fontWeight: 700, color: result.percentage >= 70 ? "#10b981" : "#ef4444" }}>{result.percentage?.toFixed(1)}%</div>
            <p>Score</p>
          </div>
          <div className="card" style={{ textAlign: "center" }}>
            <div style={{ fontSize: 28, fontWeight: 700 }}>{result.correctAnswers}/{result.totalQuestions}</div>
            <p>Correct</p>
          </div>
          <div className="card" style={{ textAlign: "center" }}>
            <div style={{ fontSize: 28, fontWeight: 700, color: "var(--amber-600)" }}>+{result.xpEarned ?? 0}</div>
            <p>XP Earned</p>
          </div>
        </div>
        <div className="panel">
          <h3 style={{ fontSize: 14, marginBottom: 12 }}>Feedback</h3>
          <div style={{ fontSize: 13, lineHeight: 1.8 }}>{result.feedback ?? "No feedback available"}</div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1>Mock Exams</h1>
        <p className="page-subtitle">Practice with AI-generated exams</p>
        <div style={{ display: "flex", gap: 8 }}>
          <button onClick={() => fetchPastResults()} style={{ padding: "6px 16px", borderRadius: 6, border: "1px solid var(--chalk-300)", background: "transparent", cursor: "pointer", fontSize: 12 }}>Past Results</button>
        </div>
      </div>

      <div className="panel" style={{ marginBottom: 16 }}>
        <h3 style={{ fontSize: 14, marginBottom: 12 }}>Generate New Exam</h3>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <input value={newExam.title} onChange={(e) => setNewExam({ ...newExam, title: e.target.value })} placeholder="Exam title" style={{ padding: "6px 10px", borderRadius: 6, border: "1px solid var(--chalk-300)", fontSize: 13 }} />
          <input value={newExam.subjectId} onChange={(e) => setNewExam({ ...newExam, subjectId: e.target.value })} placeholder="Subject ID" style={{ padding: "6px 10px", borderRadius: 6, border: "1px solid var(--chalk-300)", fontSize: 13, width: 100 }} />
          <input type="number" value={newExam.questionCount} onChange={(e) => setNewExam({ ...newExam, questionCount: Number(e.target.value) })} style={{ padding: "6px 10px", borderRadius: 6, border: "1px solid var(--chalk-300)", fontSize: 13, width: 60 }} />
          <input type="number" value={newExam.durationMinutes} onChange={(e) => setNewExam({ ...newExam, durationMinutes: Number(e.target.value) })} style={{ padding: "6px 10px", borderRadius: 6, border: "1px solid var(--chalk-300)", fontSize: 13, width: 60 }} />
          <button onClick={createExam} disabled={creating} style={{ padding: "6px 16px", borderRadius: 6, border: "none", background: "var(--ink-900)", color: "var(--chalk-100)", fontWeight: 600, fontSize: 12, cursor: "pointer" }}>
            {creating ? "Generating..." : "Generate"}
          </button>
        </div>
      </div>

      <div style={{ display: "grid", gap: 12 }}>
        {exams.map((e) => (
          <div key={e.id} className="card" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <span style={{ fontWeight: 600, fontSize: 14 }}>{e.title}</span>
              <p style={{ fontSize: 12, color: "#5b6b64", marginTop: 2 }}>{e.subjectId} · {e.questionCount} questions · {e.durationMinutes}min</p>
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              {e.attempts?.[0]?.status === "completed" ? (
                <span style={{ fontSize: 11, color: "#10b981", fontWeight: 600 }}>{e.attempts[0].percentage?.toFixed(0)}%</span>
              ) : e.attempts?.[0]?.status === "in_progress" ? (
                <span style={{ fontSize: 11, color: "var(--amber-600)" }}>In progress</span>
              ) : (
                <button onClick={() => startExam(e)} style={{ padding: "6px 16px", borderRadius: 4, border: "none", background: "var(--ink-900)", color: "var(--chalk-100)", fontSize: 12, cursor: "pointer" }}>Start</button>
              )}
            </div>
          </div>
        ))}
        {exams.length === 0 && <p style={{ color: "#5b6b64", textAlign: "center", padding: 20 }}>No exams yet. Generate one above.</p>}
      </div>
    </div>
  );
}
