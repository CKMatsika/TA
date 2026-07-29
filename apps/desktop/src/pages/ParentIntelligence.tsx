import { useState, useEffect } from "react";

const BASE = import.meta.env.VITE_API_URL ?? "http://localhost:4000";
const API = `${BASE}/api/v1/learning-intelligence`;
const token = () => localStorage.getItem("token") ?? "";
function headers() { return { Authorization: `Bearer ${token()}`, "Content-Type": "application/json" }; }

export default function ParentIntelligence() {
  const [studentId, setStudentId] = useState("");
  const [loadedId, setLoadedId] = useState("");
  const [tab, setTab] = useState("summary");
  const [insight, setInsight] = useState<any>(null);
  const [reports, setReports] = useState<any[]>([]);
  const [selectedReport, setSelectedReport] = useState<any>(null);
  const [recommendations, setRecommendations] = useState<any[]>([]);
  const [interventions, setInterventions] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [declineReason, setDeclineReason] = useState("");
  const [declineId, setDeclineId] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);

  function loadData(sId: string) {
    if (!sId) return;
    setLoading(true);
    setError("");
    setLoadedId(sId);
    Promise.all([
      fetch(`${API}/insights?t=${Date.now()}`, { headers: headers() }).then(r => r.json()).catch(() => null),
      fetch(`${API}/parent-reports/${sId}`, { headers: headers() }).then(r => r.json()).catch(() => ({ items: [] })),
      fetch(`${API}/recommendations?status=GENERATED`, { headers: headers() }).then(r => r.json()).catch(() => ({ items: [] })),
      fetch(`${API}/interventions`, { headers: headers() }).then(r => r.json()).catch(() => ({ items: [] })),
    ]).then(([i, rp, rr, iv]) => {
      setInsight(i);
      setReports(rp.items ?? rp ?? []);
      setRecommendations(rr.items ?? rr ?? []);
      setInterventions(iv.items ?? iv ?? []);
    }).catch(() => setError("Failed to load data")).finally(() => setLoading(false));
  }

  async function generateReport() {
    if (!loadedId) return;
    setGenerating(true);
    const now = new Date();
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    try {
      const r = await fetch(`${API}/parent-reports/${loadedId}/generate`, {
        method: "POST", headers: headers(),
        body: JSON.stringify({ reportType: "WEEKLY_SUMMARY", periodStart: weekAgo.toISOString(), periodEnd: now.toISOString() }),
      });
      if (r.ok) { const d = await r.json(); setReports([d, ...reports]); }
    } catch { setError("Failed to generate report"); }
    setGenerating(false);
  }

  async function approveIntervention(id: string) {
    try {
      const r = await fetch(`${API}/interventions/${id}/status`, {
        method: "PATCH", headers: headers(),
        body: JSON.stringify({ status: "APPROVED", parentApprovalStatus: "APPROVED" }),
      });
      if (r.ok) setInterventions(interventions.map(iv => iv.id === id ? { ...iv, status: "APPROVED", parentApprovalStatus: "APPROVED" } : iv));
    } catch { setError("Failed to approve intervention"); }
  }

  async function declineIntervention(id: string, reason: string) {
    if (!reason) return;
    try {
      const r = await fetch(`${API}/interventions/${id}/status`, {
        method: "PATCH", headers: headers(),
        body: JSON.stringify({ status: "DECLINED", parentApprovalStatus: "DECLINED", declineReason: reason }),
      });
      if (r.ok) { setInterventions(interventions.map(iv => iv.id === id ? { ...iv, status: "DECLINED", parentApprovalStatus: "DECLINED" } : iv)); setDeclineId(null); setDeclineReason(""); }
    } catch { setError("Failed to decline intervention"); }
  }

  const tabBtn = (t: string) => ({
    padding: "6px 16px", borderRadius: 6, border: "1px solid var(--chalk-300)",
    background: tab === t ? "var(--ink-900)" : "transparent",
    color: tab === t ? "var(--chalk-100)" : "var(--ink-900)",
    fontWeight: 600, fontSize: 12, cursor: "pointer", textTransform: "capitalize",
  } as React.CSSProperties);

  const priorityColors: Record<string, string> = { LOW: "#6b7280", MEDIUM: "#f59e0b", HIGH: "#ef4444", URGENT: "#dc2626" };

  return (
    <div>
      <div className="page-header">
        <h1>Parent Intelligence</h1>
        <p className="page-subtitle">Parent-facing learning intelligence dashboard</p>
      </div>

      {error && <div className="error-banner">{error}</div>}

      <div className="panel" style={{ marginBottom: 24 }}>
        <label style={{ fontSize: 13, fontWeight: 600, marginRight: 8 }}>Student ID:</label>
        <input value={studentId} onChange={e => setStudentId(e.target.value)} placeholder="Enter student ID" style={{ padding: "8px 12px", border: "1px solid var(--chalk-200)", borderRadius: 6, fontSize: 13, marginRight: 8 }} />
        <button onClick={() => loadData(studentId)} disabled={!studentId || loading} style={{ padding: "8px 20px", borderRadius: 6, border: "none", background: "var(--ink-900)", color: "var(--chalk-100)", fontWeight: 600, fontSize: 12, cursor: "pointer" }}>
          {loading ? "Loading..." : "Load"}
        </button>
      </div>

      {loadedId && !loading && (
        <>
          <div style={{ display: "flex", gap: 4, marginBottom: 24, flexWrap: "wrap" }}>
            {["summary", "reports", "recommendations", "interventions"].map(t => (
              <button key={t} onClick={() => { setTab(t); setSelectedReport(null); }} style={tabBtn(t)}>{t}</button>
            ))}
          </div>

          {tab === "summary" && insight && (
            <div>
              <div className="card-grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", marginBottom: 24 }}>
                <div className="card" style={{ textAlign: "center" }}>
                  <div style={{ fontSize: 28, fontWeight: 700, color: "var(--amber-600)" }}>{insight.weeklyProgress ?? 0}%</div>
                  <p>Weekly Progress</p>
                </div>
                <div className="card" style={{ textAlign: "center" }}>
                  <div style={{ fontSize: 28, fontWeight: 700, color: "#10b981" }}>{(insight.studyConsistency ?? 0) * 100}%</div>
                  <p>Study Consistency</p>
                </div>
                <div className="card" style={{ textAlign: "center" }}>
                  <div style={{ fontSize: 28, fontWeight: 700, color: "#3b82f6" }}>{insight.achievements?.length ?? 0}</div>
                  <p>Achievements</p>
                </div>
              </div>
              {insight.strengths?.length > 0 && (
                <div className="panel" style={{ marginBottom: 16 }}>
                  <h3>Strengths</h3>
                  <ul style={{ fontSize: 13, color: "#5b6b64" }}>
                    {insight.strengths.map((s: string, i: number) => <li key={i}>{s}</li>)}
                  </ul>
                </div>
              )}
              {insight.priorityAreas?.length > 0 && (
                <div className="panel" style={{ marginBottom: 16 }}>
                  <h3>Priority Areas</h3>
                  <ul style={{ fontSize: 13, color: "#5b6b64" }}>
                    {insight.priorityAreas.map((p: string, i: number) => <li key={i}>{p}</li>)}
                  </ul>
                </div>
              )}
              {insight.parentActions?.length > 0 && (
                <div className="panel">
                  <h3>How You Can Help</h3>
                  <ul style={{ fontSize: 13, color: "#5b6b64" }}>
                    {insight.parentActions.map((a: string, i: number) => <li key={i}>{a}</li>)}
                  </ul>
                </div>
              )}
            </div>
          )}

          {tab === "summary" && !insight && (
            <div className="panel" style={{ textAlign: "center", padding: 48 }}><p style={{ color: "#5b6b64" }}>No summary data available</p></div>
          )}

          {tab === "reports" && (
            <div>
              <button onClick={generateReport} disabled={generating} style={{ marginBottom: 16, padding: "8px 20px", borderRadius: 6, border: "none", background: "var(--ink-900)", color: "var(--chalk-100)", fontWeight: 600, fontSize: 12, cursor: "pointer" }}>
                {generating ? "Generating..." : "Generate New Report"}
              </button>

              {selectedReport ? (
                <div className="panel">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                    <h3>{selectedReport.reportType}</h3>
                    <button onClick={() => setSelectedReport(null)} style={{ padding: "4px 10px", borderRadius: 4, border: "1px solid var(--chalk-300)", background: "transparent", fontSize: 11, cursor: "pointer" }}>Back</button>
                  </div>
                  <p className="panel-hint">{selectedReport.period} · Generated {new Date(selectedReport.generatedAt ?? selectedReport.createdAt).toLocaleDateString()}</p>
                  {selectedReport.summary && <p style={{ fontSize: 13, color: "#5b6b64", marginBottom: 12 }}>{selectedReport.summary}</p>}
                  {selectedReport.strengths?.length > 0 && (
                    <div style={{ marginBottom: 12 }}>
                      <strong style={{ fontSize: 13 }}>Strengths</strong>
                      <ul style={{ fontSize: 12, color: "#5b6b64", marginTop: 4 }}>{selectedReport.strengths.map((s: string, i: number) => <li key={i}>{s}</li>)}</ul>
                    </div>
                  )}
                  {selectedReport.supportPriorities?.length > 0 && (
                    <div style={{ marginBottom: 12 }}>
                      <strong style={{ fontSize: 13 }}>Support Priorities</strong>
                      <ul style={{ fontSize: 12, color: "#5b6b64", marginTop: 4 }}>{selectedReport.supportPriorities.map((p: string, i: number) => <li key={i}>{p}</li>)}</ul>
                    </div>
                  )}
                  {selectedReport.parentActions?.length > 0 && (
                    <div style={{ marginBottom: 12 }}>
                      <strong style={{ fontSize: 13 }}>Parent Actions</strong>
                      <ul style={{ fontSize: 12, color: "#5b6b64", marginTop: 4 }}>{selectedReport.parentActions.map((a: string, i: number) => <li key={i}>{a}</li>)}</ul>
                    </div>
                  )}
                  <button style={{ marginTop: 12, padding: "6px 16px", borderRadius: 4, border: "1px solid var(--chalk-300)", background: "transparent", fontSize: 12, cursor: "pointer" }}>Download Report</button>
                </div>
              ) : (
                <div style={{ display: "grid", gap: 12 }}>
                  {reports.length === 0 && <div className="panel" style={{ textAlign: "center", padding: 48 }}><p style={{ color: "#5b6b64" }}>No reports yet</p></div>}
                  {reports.map((r: any) => (
                    <div key={r.id} className="card" style={{ cursor: "pointer" }} onClick={() => setSelectedReport(r)}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <div>
                          <span style={{ fontWeight: 600, fontSize: 14 }}>{r.title ?? r.reportType}</span>
                          <span style={{ marginLeft: 8, fontSize: 11, padding: "2px 8px", borderRadius: 10, background: "#f3f4f6", color: "#4b5563" }}>{r.reportType}</span>
                        </div>
                        <span style={{ fontSize: 11, color: "#5b6b64" }}>{new Date(r.generatedAt ?? r.createdAt).toLocaleDateString()}</span>
                      </div>
                      {r.period && <p style={{ fontSize: 12, color: "#5b6b64", marginTop: 4 }}>Period: {r.period}</p>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === "recommendations" && (
            <div style={{ display: "grid", gap: 12 }}>
              {recommendations.length === 0 && <div className="panel" style={{ textAlign: "center", padding: 48 }}><p style={{ color: "#5b6b64" }}>No recommendations available</p></div>}
              {recommendations.map((r: any) => (
                <div key={r.id} className="card">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                    <div>
                      <span style={{ fontWeight: 600, fontSize: 14 }}>{r.title}</span>
                      <span style={{ marginLeft: 8, fontSize: 11, padding: "2px 8px", borderRadius: 10, background: (priorityColors[r.priority] ?? "#6b7280") + "20", color: priorityColors[r.priority] ?? "#6b7280", fontWeight: 600 }}>
                        {r.priority ?? "LOW"}
                      </span>
                    </div>
                    {r.estimatedMinutes && <span style={{ fontSize: 11, color: "#5b6b64", whiteSpace: "nowrap" }}>{r.estimatedMinutes} min</span>}
                  </div>
                  <p style={{ fontSize: 12, color: "#5b6b64", marginTop: 6 }}>{r.description}</p>
                  {r.evidenceSummary && <p style={{ fontSize: 11, color: "#9ca3af", marginTop: 4 }}>{r.evidenceSummary}</p>}
                </div>
              ))}
            </div>
          )}

          {tab === "interventions" && (
            <div style={{ display: "grid", gap: 12 }}>
              {interventions.length === 0 && <div className="panel" style={{ textAlign: "center", padding: 48 }}><p style={{ color: "#5b6b64" }}>No intervention plans</p></div>}
              {interventions.map((iv: any) => (
                <div key={iv.id} className="card">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span style={{ fontWeight: 600, fontSize: 14 }}>{iv.title ?? iv.planName ?? `Intervention ${iv.id.slice(0, 8)}`}</span>
                    <span style={{ fontSize: 11, padding: "2px 8px", borderRadius: 10, background: iv.status === "APPROVED" ? "#f0fdf4" : iv.status === "DECLINED" ? "#fef2f2" : "#dbeafe", color: iv.status === "APPROVED" ? "#16a34a" : iv.status === "DECLINED" ? "#ef4444" : "#1d4ed8" }}>
                      {iv.status ?? "PENDING"}
                    </span>
                  </div>
                  <div style={{ marginTop: 8 }}>
                    <div style={{ width: "100%", height: 6, background: "var(--chalk-200)", borderRadius: 3 }}>
                      <div style={{ width: `${(iv.progress ?? 0) * 100}%`, height: 6, background: "var(--amber-500)", borderRadius: 3 }} />
                    </div>
                    <span style={{ fontSize: 11, color: "#5b6b64", marginTop: 2 }}>{((iv.progress ?? 0) * 100).toFixed(0)}% complete · {iv.tasks?.length ?? 0} tasks</span>
                  </div>
                  {iv.status !== "APPROVED" && iv.status !== "DECLINED" && (
                    <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
                      <button onClick={() => approveIntervention(iv.id)} style={{ padding: "4px 12px", borderRadius: 4, border: "none", background: "#10b981", color: "#fff", fontWeight: 600, fontSize: 11, cursor: "pointer" }}>Approve</button>
                      <button onClick={() => setDeclineId(declineId === iv.id ? null : iv.id)} style={{ padding: "4px 12px", borderRadius: 4, border: "1px solid #ef4444", color: "#ef4444", background: "transparent", fontSize: 11, cursor: "pointer" }}>Decline</button>
                    </div>
                  )}
                  {declineId === iv.id && (
                    <div style={{ marginTop: 8, display: "flex", gap: 8 }}>
                      <input value={declineReason} onChange={e => setDeclineReason(e.target.value)} placeholder="Reason for declining..." style={{ flex: 1, padding: "6px 10px", border: "1px solid var(--chalk-200)", borderRadius: 4, fontSize: 12 }} />
                      <button onClick={() => declineIntervention(iv.id, declineReason)} disabled={!declineReason} style={{ padding: "6px 12px", borderRadius: 4, border: "none", background: "#ef4444", color: "#fff", fontSize: 11, cursor: "pointer" }}>Submit</button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
