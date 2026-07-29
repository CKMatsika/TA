import { useState, useEffect } from "react";

const BASE = import.meta.env.VITE_API_URL ?? "http://localhost:4000";
const API = `${BASE}/api/v1/learning-intelligence`;
const token = () => localStorage.getItem("token") ?? "";
function headers() { return { Authorization: `Bearer ${token()}`, "Content-Type": "application/json" }; }

export default function LearningInsights() {
  const [tab, setTab] = useState("overview");
  const [insight, setInsight] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [mastery, setMastery] = useState<any[]>([]);
  const [masteryFilter, setMasteryFilter] = useState("all");
  const [recommendations, setRecommendations] = useState<any[]>([]);
  const [weakTopics, setWeakTopics] = useState<any[]>([]);
  const [expandedTopic, setExpandedTopic] = useState<string | null>(null);
  const [topicDetail, setTopicDetail] = useState<any>(null);
  const [interventions, setInterventions] = useState<any[]>([]);
  const [expandedIntervention, setExpandedIntervention] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    setLoading(true);
    setError("");
    Promise.all([
      fetch(`${API}/insights?t=${Date.now()}`, { headers: headers() }).then(r => r.json()).catch(() => null),
      fetch(`${API}/mastery`, { headers: headers() }).then(r => r.json()).catch(() => ({ items: [] })),
      fetch(`${API}/recommendations?status=GENERATED`, { headers: headers() }).then(r => r.json()).catch(() => ({ items: [] })),
      fetch(`${API}/weak-topics`, { headers: headers() }).then(r => r.json()).catch(() => ({ items: [] })),
      fetch(`${API}/interventions`, { headers: headers() }).then(r => r.json()).catch(() => ({ items: [] })),
    ]).then(([i, m, r, w, iv]) => {
      setInsight(i);
      setMastery(m.items ?? m ?? []);
      setRecommendations(r.items ?? r ?? []);
      setWeakTopics(w.items ?? w ?? []);
      setInterventions(iv.items ?? iv ?? []);
    }).catch(() => setError("Failed to load learning insights")).finally(() => setLoading(false));
  }, []);

  async function updateRecommendationStatus(id: string, body: any) {
    try {
      const r = await fetch(`${API}/recommendations/${id}/status`, { method: "PATCH", headers: headers(), body: JSON.stringify(body) });
      if (r.ok) setRecommendations(recommendations.map(rec => rec.id === id ? { ...rec, ...body } : rec));
    } catch { setError("Failed to update recommendation"); }
  }

  async function expandTopic(topicId: string) {
    if (expandedTopic === topicId) { setExpandedTopic(null); setTopicDetail(null); return; }
    setExpandedTopic(topicId);
    try {
      const r = await fetch(`${API}/weak-topics/${topicId}`, { headers: headers() });
      if (r.ok) setTopicDetail(await r.json());
    } catch { setTopicDetail(null); }
  }

  const tabBtn = (t: string) => ({
    padding: "6px 16px", borderRadius: 6, border: "1px solid var(--chalk-300)",
    background: tab === t ? "var(--ink-900)" : "transparent",
    color: tab === t ? "var(--chalk-100)" : "var(--ink-900)",
    fontWeight: 600, fontSize: 12, cursor: "pointer", textTransform: "capitalize",
  } as React.CSSProperties);

  const priorityColors: Record<string, string> = { LOW: "#6b7280", MEDIUM: "#f59e0b", HIGH: "#ef4444", URGENT: "#dc2626" };
  const stateColors: Record<string, string> = { NOVICE: "#ef4444", EMERGING: "#f59e0b", DEVELOPING: "#3b82f6", PROFICIENT: "#10b981", MASTERED: "#059669" };
  const causeColors: Record<string, string> = { KNOWLEDGE_GAP: "#ef4444", PREREQUISITE_GAP: "#f59e0b", MISCONCEPTION: "#8b5cf6", LACK_OF_PRACTICE: "#3b82f6", FORGETTING: "#10b981" };

  if (loading) return <div className="panel" style={{ textAlign: "center", padding: 48 }}><p style={{ color: "#5b6b64" }}>Loading insights...</p></div>;

  return (
    <div>
      <div className="page-header">
        <h1>Learning Insights</h1>
        <p className="page-subtitle">AI-powered learning intelligence dashboard</p>
      </div>

      {error && <div className="error-banner">{error}</div>}

      <div style={{ display: "flex", gap: 4, marginBottom: 24, flexWrap: "wrap" }}>
        {["overview", "mastery", "recommendations", "weak topics", "interventions"].map(t => (
          <button key={t} onClick={() => setTab(t === "weak topics" ? "weak-topics" : t === "recommendations" ? "recommendations" : t === "interventions" ? "interventions" : t)} style={tabBtn(t)}>{t}</button>
        ))}
      </div>

      {tab === "overview" && insight && (
        <div>
          <div className="card-grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", marginBottom: 24 }}>
            <div className="card" style={{ textAlign: "center" }}>
              <div style={{ fontSize: 28, fontWeight: 700, color: "var(--amber-600)" }}>{insight.weeklyProgress ?? 0}%</div>
              <p>Weekly Progress</p>
            </div>
            <div className="card" style={{ textAlign: "center" }}>
              <div style={{ fontSize: 28, fontWeight: 700, color: "#3b82f6" }}>{(insight.studyConsistency ?? 0) * 100}%</div>
              <p>Study Consistency</p>
            </div>
            <div className="card" style={{ textAlign: "center" }}>
              <div style={{ fontSize: 28, fontWeight: 700, color: "#ef4444" }}>{insight.revisionDueCount ?? 0}</div>
              <p>Revision Due</p>
            </div>
            <div className="card" style={{ textAlign: "center" }}>
              <div style={{ fontSize: 28, fontWeight: 700, color: "#10b981" }}>{insight.acceptedRecommendations ?? 0}</div>
              <p>Accepted Recs</p>
            </div>
          </div>
          {insight.nextBestAction && (
            <div className="panel">
              <h3>Next Best Action</h3>
              <p className="panel-hint">{insight.nextBestAction.title}</p>
              <p style={{ fontSize: 13, color: "#5b6b64" }}>{insight.nextBestAction.description}</p>
            </div>
          )}
        </div>
      )}

      {tab === "overview" && !insight && (
        <div className="panel" style={{ textAlign: "center", padding: 48 }}><p style={{ color: "#5b6b64" }}>No insight data available</p></div>
      )}

      {tab === "mastery" && (
        <div className="panel">
          <div style={{ display: "flex", gap: 8, marginBottom: 16, flexWrap: "wrap" }}>
            {["all", "NOVICE", "EMERGING", "DEVELOPING", "PROFICIENT", "MASTERED"].map(s => (
              <button key={s} onClick={() => setMasteryFilter(s)}
                style={{ padding: "4px 12px", borderRadius: 4, border: "1px solid var(--chalk-300)", background: masteryFilter === s ? "var(--ink-900)" : "transparent", color: masteryFilter === s ? "var(--chalk-100)" : "var(--ink-900)", fontWeight: 600, fontSize: 11, cursor: "pointer" }}>
                {s === "all" ? "All" : s.charAt(0) + s.slice(1).toLowerCase()}
              </button>
            ))}
          </div>
          {mastery.length === 0 && <p style={{ color: "#5b6b64", textAlign: "center", padding: 20 }}>No mastery data yet</p>}
          {mastery.filter(m => masteryFilter === "all" || m.currentState === masteryFilter).map((m: any) => (
            <div key={m.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0", borderBottom: "1px solid var(--chalk-200)", fontSize: 13 }}>
              <div style={{ flex: 1 }}>
                <span style={{ fontWeight: 600 }}>{m.objectiveId}</span>
                <span style={{ marginLeft: 8, fontSize: 11, padding: "2px 8px", borderRadius: 10, background: stateColors[m.currentState] + "20", color: stateColors[m.currentState] }}>
                  {m.currentState}
                </span>
              </div>
              <div style={{ width: 120, marginRight: 16 }}>
                <div style={{ width: "100%", height: 6, background: "var(--chalk-200)", borderRadius: 3 }}>
                  <div style={{ width: `${(m.masteryScore ?? 0) * 100}%`, height: 6, background: stateColors[m.currentState] ?? "var(--amber-500)", borderRadius: 3 }} />
                </div>
                <span style={{ fontSize: 10, color: "#5b6b64" }}>{((m.masteryScore ?? 0) * 100).toFixed(0)}%</span>
              </div>
              <span style={{ width: 60, textAlign: "right", fontSize: 11, color: "#5b6b64" }}>{(m.confidenceScore ?? 0) * 100}%</span>
              <span style={{ width: 100, textAlign: "right", fontSize: 11, color: "#5b6b64" }}>{m.nextReviewAt ? new Date(m.nextReviewAt).toLocaleDateString() : "-"}</span>
            </div>
          ))}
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
              {r.status === "GENERATED" && (
                <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
                  <button onClick={() => updateRecommendationStatus(r.id, { status: "ACCEPTED" })} style={{ padding: "4px 12px", borderRadius: 4, border: "none", background: "var(--ink-900)", color: "var(--chalk-100)", fontWeight: 600, fontSize: 11, cursor: "pointer" }}>Accept</button>
                  <button onClick={() => updateRecommendationStatus(r.id, { status: "DISMISSED", dismissedReason: "not_relevant" })} style={{ padding: "4px 12px", borderRadius: 4, border: "1px solid var(--chalk-300)", background: "transparent", fontSize: 11, cursor: "pointer" }}>Dismiss</button>
                  <div style={{ display: "flex", gap: 4, alignItems: "center", marginLeft: "auto" }}>
                    <span style={{ fontSize: 10, color: "#5b6b64" }}>Helpful?</span>
                    {[1, 2, 3, 4, 5].map(n => (
                      <button key={n} onClick={() => updateRecommendationStatus(r.id, { status: "COMPLETED", helpfulRating: n })}
                        style={{ padding: "2px 6px", borderRadius: 3, border: "1px solid var(--chalk-200)", background: "transparent", fontSize: 10, cursor: "pointer" }}>{n}</button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {tab === "weak-topics" && (
        <div style={{ display: "grid", gap: 12 }}>
          {weakTopics.length === 0 && <div className="panel" style={{ textAlign: "center", padding: 48 }}><p style={{ color: "#5b6b64" }}>No weak topics identified</p></div>}
          {weakTopics.map((t: any) => (
            <div key={t.id} className="card" style={{ cursor: "pointer" }} onClick={() => expandTopic(t.id)}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <span style={{ fontWeight: 600, fontSize: 14 }}>{t.objectiveId ?? t.topicId ?? t.id}</span>
                  <span style={{ marginLeft: 8, fontSize: 11, padding: "2px 8px", borderRadius: 10, background: (causeColors[t.cause] ?? "#6b7280") + "20", color: causeColors[t.cause] ?? "#6b7280" }}>
                    {t.cause ?? "UNKNOWN"}
                  </span>
                </div>
                <span style={{ fontSize: 11, color: "#5b6b64" }}>{expandedTopic === t.id ? "▲" : "▼"}</span>
              </div>
              <p style={{ fontSize: 12, color: "#5b6b64", marginTop: 6 }}>{t.explanation}</p>
              {t.evidence && <p style={{ fontSize: 11, color: "#9ca3af", marginTop: 2 }}>{t.evidence}</p>}
              {expandedTopic === t.id && topicDetail && (
                <div style={{ marginTop: 12, padding: 12, background: "var(--chalk-100)", borderRadius: 8, fontSize: 13 }}>
                  <pre style={{ whiteSpace: "pre-wrap", margin: 0 }}>{JSON.stringify(topicDetail, null, 2)}</pre>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {tab === "interventions" && (
        <div style={{ display: "grid", gap: 12 }}>
          {interventions.length === 0 && <div className="panel" style={{ textAlign: "center", padding: 48 }}><p style={{ color: "#5b6b64" }}>No intervention plans</p></div>}
          {interventions.map((iv: any) => (
            <div key={iv.id} className="card" style={{ cursor: "pointer" }} onClick={() => setExpandedIntervention(expandedIntervention === iv.id ? null : iv.id)}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontWeight: 600, fontSize: 14 }}>{iv.title ?? iv.planName ?? `Intervention ${iv.id.slice(0, 8)}`}</span>
                <span style={{ fontSize: 11, padding: "2px 8px", borderRadius: 10, background: iv.status === "ACTIVE" ? "#dbeafe" : "#e5e7eb", color: iv.status === "ACTIVE" ? "#1d4ed8" : "#4b5563" }}>
                  {iv.status ?? "PENDING"}
                </span>
              </div>
              <div style={{ marginTop: 8 }}>
                <div style={{ width: "100%", height: 6, background: "var(--chalk-200)", borderRadius: 3 }}>
                  <div style={{ width: `${(iv.progress ?? 0) * 100}%`, height: 6, background: "var(--amber-500)", borderRadius: 3 }} />
                </div>
                <span style={{ fontSize: 11, color: "#5b6b64", marginTop: 2 }}>{((iv.progress ?? 0) * 100).toFixed(0)}% complete · {iv.tasks?.length ?? 0} tasks</span>
              </div>
              {expandedIntervention === iv.id && iv.tasks?.length > 0 && (
                <div style={{ marginTop: 12, borderTop: "1px solid var(--chalk-200)", paddingTop: 12 }}>
                  {iv.tasks.map((task: any, i: number) => (
                    <div key={i} style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", fontSize: 12, borderBottom: "1px solid var(--chalk-100)" }}>
                      <span>{task.title ?? task.description ?? `Task ${i + 1}`}</span>
                      <span style={{ fontSize: 11, padding: "1px 6px", borderRadius: 6, background: task.status === "COMPLETED" ? "#f0fdf4" : task.status === "IN_PROGRESS" ? "#fefce8" : "#f3f4f6", color: task.status === "COMPLETED" ? "#16a34a" : task.status === "IN_PROGRESS" ? "#ca8a04" : "#6b7280" }}>
                        {task.status ?? "PENDING"}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
