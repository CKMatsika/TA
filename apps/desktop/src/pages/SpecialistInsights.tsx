import { useState, useEffect } from "react";

const BASE = import.meta.env.VITE_API_URL ?? "http://localhost:4000";
const API = `${BASE}/api/v1/learning-intelligence`;
const token = () => localStorage.getItem("token") ?? "";
function headers() { return { Authorization: `Bearer ${token()}`, "Content-Type": "application/json" }; }

export default function SpecialistInsights() {
  const [insights, setInsights] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [expandedSubject, setExpandedSubject] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    fetch(`${API}/specialist-insights`, { headers: headers() })
      .then(r => r.json())
      .then(setInsights)
      .catch(() => setError("Failed to load specialist insights"))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="panel" style={{ textAlign: "center", padding: 48 }}><p style={{ color: "#5b6b64" }}>Loading specialist insights...</p></div>;

  return (
    <div>
      <div className="page-header">
        <h1>Specialist Insights</h1>
        <p className="page-subtitle">Subject specialist analytics dashboard</p>
      </div>

      {error && <div className="error-banner">{error}</div>}

      {insights && (
        <>
          <div className="card-grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", marginBottom: 24 }}>
            <div className="card" style={{ textAlign: "center" }}>
              <div style={{ fontSize: 28, fontWeight: 700, color: "var(--amber-600)" }}>{insights.totalObjectives ?? 0}</div>
              <p>Total Objectives</p>
            </div>
            <div className="card" style={{ textAlign: "center" }}>
              <div style={{ fontSize: 28, fontWeight: 700, color: "#10b981" }}>{(insights.avgMasteryRate ?? 0) * 100}%</div>
              <p>Avg Mastery Rate</p>
            </div>
            <div className="card" style={{ textAlign: "center" }}>
              <div style={{ fontSize: 28, fontWeight: 700, color: "#ef4444" }}>{(insights.lessonAbandonmentRate ?? 0) * 100}%</div>
              <p>Lesson Abandonment</p>
            </div>
            <div className="card" style={{ textAlign: "center" }}>
              <div style={{ fontSize: 28, fontWeight: 700, color: "#3b82f6" }}>{insights.cohortCount ?? 0}</div>
              <p>Cohort Count</p>
            </div>
          </div>

          {insights.subjects && (
            <div style={{ display: "grid", gap: 12 }}>
              {insights.subjects.map((s: any) => (
                <div key={s.subjectId ?? s.subject} className="card" style={{ cursor: "pointer" }} onClick={() => setExpandedSubject(expandedSubject === (s.subjectId ?? s.subject) ? null : (s.subjectId ?? s.subject))}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div>
                      <span style={{ fontWeight: 600, fontSize: 14 }}>{s.subjectName ?? s.subjectId ?? s.subject}</span>
                      {(s.cohortCount ?? 0) < 5 && (
                        <span style={{ marginLeft: 8, fontSize: 10, padding: "2px 8px", borderRadius: 10, background: "#fef2f2", color: "#ef4444" }}>INSUFFICIENT DATA</span>
                      )}
                    </div>
                    <span style={{ fontSize: 11, color: "#5b6b64" }}>{expandedSubject === (s.subjectId ?? s.subject) ? "▲" : "▼"}</span>
                  </div>
                  <div style={{ display: "flex", gap: 16, marginTop: 8, fontSize: 12, color: "#5b6b64" }}>
                    <span>Mastery: <strong>{(s.masteryRate ?? 0) * 100}%</strong></span>
                    <span>Abandonment: <strong>{(s.abandonmentRate ?? 0) * 100}%</strong></span>
                    {s.hintUsageRate != null && <span>Hint Usage: <strong>{(s.hintUsageRate ?? 0) * 100}%</strong></span>}
                  </div>

                  {expandedSubject === (s.subjectId ?? s.subject) && (
                    <div style={{ marginTop: 16, borderTop: "1px solid var(--chalk-200)", paddingTop: 16 }}>
                      {s.lowestMasteryObjectives?.length > 0 && (
                        <div style={{ marginBottom: 16 }}>
                          <h4 style={{ fontSize: 13, marginBottom: 8 }}>Lowest Mastery Objectives</h4>
                          <table style={{ width: "100%", fontSize: 12 }}>
                            <thead>
                              <tr style={{ borderBottom: "1px solid var(--chalk-200)" }}>
                                <th style={{ textAlign: "left", padding: 6 }}>Objective</th>
                                <th style={{ textAlign: "right", padding: 6 }}>Mastery</th>
                              </tr>
                            </thead>
                            <tbody>
                              {s.lowestMasteryObjectives.map((o: any, i: number) => (
                                <tr key={i} style={{ borderBottom: "1px solid var(--chalk-100)" }}>
                                  <td style={{ padding: 6 }}>{o.objectiveId ?? o.name}</td>
                                  <td style={{ padding: 6, textAlign: "right", color: (o.masteryScore ?? 0) < 0.4 ? "#ef4444" : "#f59e0b" }}>{((o.masteryScore ?? 0) * 100).toFixed(0)}%</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}

                      {s.contentProblems?.length > 0 && (
                        <div style={{ marginBottom: 16 }}>
                          <h4 style={{ fontSize: 13, marginBottom: 8 }}>Possible Content Problems</h4>
                          <div style={{ display: "grid", gap: 8 }}>
                            {s.contentProblems.map((p: any, i: number) => (
                              <div key={i} style={{ padding: 10, background: "var(--chalk-100)", borderRadius: 8, fontSize: 12 }}>
                                <strong>{p.objectiveId ?? p.name}</strong>
                                <p style={{ color: "#5b6b64", marginTop: 2 }}>{p.issue ?? p.description}</p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {s.highAbandonmentLessons?.length > 0 && (
                        <div>
                          <h4 style={{ fontSize: 13, marginBottom: 8 }}>High Abandonment Lessons</h4>
                          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                            {s.highAbandonmentLessons.map((l: any, i: number) => (
                              <span key={i} style={{ padding: "4px 10px", borderRadius: 12, background: "#fef2f2", color: "#ef4444", fontSize: 11 }}>
                                {l.lessonId ?? l.name} ({(l.abandonmentRate ?? 0) * 100}%)
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {insights.subjects?.length > 0 && (
            <div className="panel" style={{ marginTop: 24, textAlign: "center" }}>
              <p className="panel-hint">Create improvement proposals directly from specialist insights</p>
              <button onClick={() => window.open("/content-studio", "_self")}
                style={{ padding: "10px 24px", borderRadius: 6, border: "none", background: "var(--ink-900)", color: "var(--chalk-100)", fontWeight: 600, fontSize: 13, cursor: "pointer" }}>
                Open Content Studio
              </button>
            </div>
          )}
        </>
      )}

      {!insights && !error && (
        <div className="panel" style={{ textAlign: "center", padding: 48 }}><p style={{ color: "#5b6b64" }}>No specialist insights data available</p></div>
      )}
    </div>
  );
}
