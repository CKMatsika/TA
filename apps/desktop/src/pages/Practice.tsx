import { useState } from "react";

const API = "http://localhost:4000/api/v1";

const difficulties = ["FOUNDATION", "DEVELOPING", "PROFICIENT", "ADVANCED", "CHALLENGE"];
const questionTypes = ["mcq", "true_false", "short_answer", "fill_blank", "calculation"];

export default function Practice() {
  const [studentId] = useState(localStorage.getItem("studentProfileId") || "student-demo");
  const [subject, setSubject] = useState("");
  const [topics, setTopics] = useState("");
  const [count, setCount] = useState(5);
  const [difficulty, setDifficulty] = useState("DEVELOPING");
  const [questions, setQuestions] = useState<any[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState("");
  const [attemptResult, setAttemptResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [showAnswers, setShowAnswers] = useState(false);

  const token = () => localStorage.getItem("accessToken");
  const authHeaders = (): Record<string, string> => ({ Authorization: `Bearer ${token()}`, "Content-Type": "application/json" });

  const generateQuestions = async () => {
    if (!subject || !topics) return;
    setLoading(true);
    try {
      const res = await fetch(`${API}/ai-tutor/practice/generate`, {
        method: "POST", headers: authHeaders(),
        body: JSON.stringify({ studentId, subject, topics: topics.split(",").map(t => t.trim()), count, difficulty }),
      });
      if (res.ok) {
        const data = await res.json();
        setQuestions(data.questions || []);
        setCurrentIndex(0);
        setSelectedAnswer("");
        setAttemptResult(null);
        setShowAnswers(false);
      }
    } catch {}
    setLoading(false);
  };

  const submitAnswer = async () => {
    if (!questions[currentIndex] || !selectedAnswer) return;
    try {
      const res = await fetch(`${API}/ai-tutor/practice/attempt`, {
        method: "POST", headers: authHeaders(),
        body: JSON.stringify({ questionId: questions[currentIndex].id || "q-demo", studentId, studentAnswer: selectedAnswer, isCorrect: selectedAnswer === (questions[currentIndex].correctAnswer || questions[currentIndex].answer) }),
      });
      if (res.ok) setAttemptResult(await res.json());
    } catch {}
  };

  const nextQuestion = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex(i => i + 1);
      setSelectedAnswer("");
      setAttemptResult(null);
    }
  };

  const inputStyle = { width: "100%", padding: 10, border: "1px solid var(--chalk-200)", borderRadius: 8, fontSize: 13, marginBottom: 8, boxSizing: "border-box" as const };

  return (
    <div>
      <div className="page-header">
        <h1>Practice Questions</h1>
        <p className="page-subtitle">Generate AI-powered practice questions for any subject and topic</p>
      </div>

      <div className="card" style={{ padding: 20, marginBottom: 24 }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 100px", gap: 12, alignItems: "end" }}>
          <div>
            <label style={{ fontSize: 12, fontWeight: 600, display: "block", marginBottom: 4 }}>Subject *</label>
            <input value={subject} onChange={e => setSubject(e.target.value)} placeholder="e.g. Mathematics" style={inputStyle} />
          </div>
          <div>
            <label style={{ fontSize: 12, fontWeight: 600, display: "block", marginBottom: 4 }}>Topics (comma-separated) *</label>
            <input value={topics} onChange={e => setTopics(e.target.value)} placeholder="e.g. algebra, equations" style={inputStyle} />
          </div>
          <div>
            <label style={{ fontSize: 12, fontWeight: 600, display: "block", marginBottom: 4 }}>Difficulty</label>
            <select value={difficulty} onChange={e => setDifficulty(e.target.value)} style={inputStyle}>
              {difficulties.map(d => <option key={d} value={d}>{d.charAt(0) + d.slice(1).toLowerCase()}</option>)}
            </select>
          </div>
          <div>
            <label style={{ fontSize: 12, fontWeight: 600, display: "block", marginBottom: 4 }}>Count</label>
            <input type="number" value={count} onChange={e => setCount(Math.min(20, Math.max(1, Number(e.target.value))))} min={1} max={20} style={inputStyle} />
          </div>
        </div>
        <button onClick={generateQuestions} disabled={loading || !subject || !topics} style={{ padding: "10px 24px", border: "none", borderRadius: 8, background: "var(--ink-900)", color: "#fff", fontWeight: 600, fontSize: 13, cursor: "pointer", marginTop: 8 }}>
          {loading ? "Generating..." : "Generate Questions"}
        </button>
      </div>

      {questions.length > 0 && (
        <div className="panel">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <h3 style={{ margin: 0, fontSize: 15 }}>Question {currentIndex + 1} of {questions.length}</h3>
            <div style={{ display: "flex", gap: 4 }}>
              {questions.map((_: any, i: number) => (
                <div key={i} style={{ width: 8, height: 8, borderRadius: "50%", background: i <= currentIndex ? "var(--ink-900)" : "var(--chalk-200)" }} />
              ))}
            </div>
          </div>

          <div style={{ fontSize: 15, lineHeight: 1.6, marginBottom: 16, padding: 16, background: "var(--chalk-100)", borderRadius: 8 }}>
            {questions[currentIndex]?.question || questions[currentIndex]?.questionText}
            {questions[currentIndex]?.concept && <div style={{ fontSize: 11, color: "var(--amber-600)", marginTop: 4 }}>Concept: {questions[currentIndex].concept}</div>}
          </div>

          {questions[currentIndex]?.options && questions[currentIndex].options.length > 0 ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 16 }}>
              {questions[currentIndex].options.map((opt: string, i: number) => (
                <button key={i} onClick={() => setSelectedAnswer(opt)} style={{
                  textAlign: "left", padding: "12px 14px", border: `1px solid ${selectedAnswer === opt ? "var(--amber-500)" : "var(--chalk-200)"}`,
                  borderRadius: 8, background: selectedAnswer === opt ? "rgba(217,154,61,0.1)" : "#fff", fontSize: 13, cursor: "pointer",
                }}>{String.fromCharCode(65 + i)}. {opt}</button>
              ))}
            </div>
          ) : (
            <div style={{ marginBottom: 16 }}>
              <textarea value={selectedAnswer} onChange={e => setSelectedAnswer(e.target.value)} placeholder="Type your answer..." style={{ width: "100%", minHeight: 80, padding: 12, border: "1px solid var(--chalk-200)", borderRadius: 8, fontSize: 13, resize: "vertical" }} />
            </div>
          )}

          <div style={{ display: "flex", gap: 8 }}>
            <button onClick={submitAnswer} disabled={!selectedAnswer} style={{ padding: "10px 24px", border: "none", borderRadius: 8, background: "var(--ink-900)", color: "#fff", fontWeight: 600, fontSize: 13, cursor: "pointer" }}>Submit Answer</button>
            <button onClick={() => setShowAnswers(!showAnswers)} style={{ padding: "10px 16px", border: "1px solid var(--chalk-200)", borderRadius: 8, background: "#fff", fontSize: 13, cursor: "pointer" }}>
              {showAnswers ? "Hide" : "Show"} Answer
            </button>
            {currentIndex < questions.length - 1 && (
              <button onClick={nextQuestion} style={{ padding: "10px 16px", border: "1px solid var(--chalk-200)", borderRadius: 8, background: "#fff", fontSize: 13, cursor: "pointer", marginLeft: "auto" }}>Next →</button>
            )}
          </div>

          {showAnswers && (
            <div style={{ marginTop: 16, padding: 16, background: "rgba(16,185,129,0.08)", borderRadius: 8 }}>
              <strong style={{ fontSize: 13 }}>Answer: </strong>
              <span style={{ fontSize: 13 }}>{questions[currentIndex]?.correctAnswer || questions[currentIndex]?.answer}</span>
              {questions[currentIndex]?.explanation && (
                <p style={{ fontSize: 12, color: "#5b6b64", marginTop: 4, lineHeight: 1.5 }}>{questions[currentIndex].explanation}</p>
              )}
            </div>
          )}

          {attemptResult && (
            <div style={{ marginTop: 12, padding: 12, background: "var(--chalk-100)", borderRadius: 8, fontSize: 13 }}>
              {attemptResult.feedback && <p style={{ margin: 0 }}>{attemptResult.feedback}</p>}
            </div>
          )}
        </div>
      )}

      {questions.length === 0 && !loading && (
        <div className="panel" style={{ textAlign: "center", padding: 40 }}>
          <h3>Ready to practice?</h3>
          <p className="panel-hint">Enter a subject and topics above to generate custom practice questions.</p>
        </div>
      )}
    </div>
  );
}
