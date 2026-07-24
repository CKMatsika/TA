import { useState, useEffect } from "react";

const API = "http://localhost:4000/api/v1";

export default function StudentDashboard({ studentId }: { studentId?: string }) {
  const [dashboard, setDashboard] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!studentId) { setLoading(false); return; }
    setLoading(true);
    fetch(`${API}/progress/dashboard/${studentId}`)
      .then((r) => r.json())
      .then(setDashboard)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [studentId]);

  if (!studentId) return <div className="panel" style={{ textAlign: "center", padding: 48 }}><p style={{ color: "#5b6b64" }}>Enter a student ID to view dashboard</p></div>;
  if (loading) return <div className="panel" style={{ textAlign: "center", padding: 48 }}><p style={{ color: "#5b6b64" }}>Loading...</p></div>;

  const mastered = dashboard?.flashcardStats?.find((s: any) => s.masteryStatus === "mastered")?._count || 0;
  const learning = dashboard?.flashcardStats?.find((s: any) => s.masteryStatus === "learning")?._count || 0;
  const newCards = dashboard?.flashcardStats?.find((s: any) => s.masteryStatus === "new")?._count || 0;

  return (
    <div>
      <div className="page-header">
        <h1>Student Dashboard</h1>
        <p className="page-subtitle">Progress tracking and analytics</p>
      </div>

      <div className="card-grid" style={{ gridTemplateColumns: "repeat(4, 1fr)", marginBottom: 24 }}>
        <div className="card" style={{ textAlign: "center" }}>
          <div style={{ fontSize: 28, fontWeight: 700, color: "var(--amber-600)" }}>{mastered}</div>
          <p>Mastered Cards</p>
        </div>
        <div className="card" style={{ textAlign: "center" }}>
          <div style={{ fontSize: 28, fontWeight: 700, color: "#3b82f6" }}>{learning}</div>
          <p>Learning</p>
        </div>
        <div className="card" style={{ textAlign: "center" }}>
          <div style={{ fontSize: 28, fontWeight: 700, color: "#9ca3af" }}>{newCards}</div>
          <p>New Cards</p>
        </div>
        <div className="card" style={{ textAlign: "center" }}>
          <div style={{ fontSize: 28, fontWeight: 700, color: "#10b981" }}>{dashboard?.quizStats?.length ?? 0}</div>
          <p>Quiz Attempts</p>
        </div>
      </div>

      {dashboard?.quizStats?.length > 0 && (
        <div className="panel" style={{ marginBottom: 24 }}>
          <h3 style={{ fontSize: 14, marginBottom: 12 }}>Recent Quiz Results</h3>
          {dashboard.quizStats.map((attempt: any, i: number) => (
            <div key={i} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid var(--chalk-200)", fontSize: 13 }}>
              <span>{attempt.quiz?.title ?? "Quiz"}</span>
              <span style={{ fontWeight: 600, color: attempt.percentage >= 70 ? "#059669" : "#ef4444" }}>{attempt.percentage?.toFixed(0)}%</span>
            </div>
          ))}
        </div>
      )}

      {dashboard?.studySessions?.length > 0 && (
        <div className="panel">
          <h3 style={{ fontSize: 14, marginBottom: 12 }}>Recent Study Sessions</h3>
          {dashboard.studySessions.map((session: any, i: number) => (
            <div key={i} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid var(--chalk-200)", fontSize: 13 }}>
              <span>{session.sessionType}</span>
              <span style={{ color: "#5b6b64" }}>{new Date(session.startTime).toLocaleDateString()}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
