import { useState, useEffect } from "react";

const BASE = import.meta.env.VITE_API_URL ?? "http://localhost:4000";
const API = `${BASE}/api/v1/learning-intelligence`;
const token = () => localStorage.getItem("token") ?? "";
function headers() { return { Authorization: `Bearer ${token()}`, "Content-Type": "application/json" }; }

export default function AdminOutcomes() {
  const [metrics, setMetrics] = useState<any>(null);
  const [failedJobs, setFailedJobs] = useState<any[]>([]);
  const [pendingJobs, setPendingJobs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filters, setFilters] = useState({ curriculum: "", programme: "", level: "", subject: "", province: "", city: "", dateFrom: "", dateTo: "" });

  function loadData() {
    setLoading(true);
    setError("");
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => { if (v) params.set(k, v); });
    Promise.all([
      fetch(`${API}/admin/metrics?${params.toString()}`, { headers: headers() }).then(r => r.json()).catch(() => null),
      fetch(`${API}/jobs/failed`, { headers: headers() }).then(r => r.json()).catch(() => ({ items: [] })),
      fetch(`${API}/jobs/pending`, { headers: headers() }).then(r => r.json()).catch(() => ({ items: [] })),
    ]).then(([m, f, p]) => {
      setMetrics(m);
      setFailedJobs(f.items ?? f ?? []);
      setPendingJobs(p.items ?? p ?? []);
    }).catch(() => setError("Failed to load admin data")).finally(() => setLoading(false));
  }

  useEffect(() => { loadData(); }, []);

  async function retryJob(id: string) {
    try {
      const r = await fetch(`${API}/jobs/${id}/retry`, { method: "POST", headers: headers() });
      if (r.ok) { setFailedJobs(failedJobs.filter(j => j.id !== id)); }
    } catch { setError("Failed to retry job"); }
  }

  const inputStyle: React.CSSProperties = { padding: "6px 10px", border: "1px solid var(--chalk-200)", borderRadius: 6, fontSize: 12, width: "100%", boxSizing: "border-box" };

  if (loading) return <div className="panel" style={{ textAlign: "center", padding: 48 }}><p style={{ color: "#5b6b64" }}>Loading admin outcomes...</p></div>;

  return (
    <div>
      <div className="page-header">
        <h1>Admin Outcomes</h1>
        <p className="page-subtitle">Learning outcomes analytics dashboard</p>
      </div>

      {error && <div className="error-banner">{error}</div>}

      {metrics && (
        <div className="card-grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", marginBottom: 24 }}>
          <div className="card" style={{ textAlign: "center" }}>
            <div style={{ fontSize: 24, fontWeight: 700, color: "var(--amber-600)" }}>{metrics.activeLearners ?? 0}</div>
            <p>Active Learners</p>
          </div>
          <div className="card" style={{ textAlign: "center" }}>
            <div style={{ fontSize: 24, fontWeight: 700, color: "#3b82f6" }}>{metrics.avgStudyDuration ?? 0}m</div>
            <p>Avg Study Duration</p>
          </div>
          <div className="card" style={{ textAlign: "center" }}>
            <div style={{ fontSize: 24, fontWeight: 700, color: "#10b981" }}>{(metrics.lessonCompletionRate ?? 0) * 100}%</div>
            <p>Lesson Completion</p>
          </div>
          <div className="card" style={{ textAlign: "center" }}>
            <div style={{ fontSize: 24, fontWeight: 700, color: "#8b5cf6" }}>{(metrics.masteryRate ?? 0) * 100}%</div>
            <p>Mastery Rate</p>
          </div>
          <div className="card" style={{ textAlign: "center" }}>
            <div style={{ fontSize: 24, fontWeight: 700, color: "#f59e0b" }}>{(metrics.recommendationAcceptanceRate ?? 0) * 100}%</div>
            <p>Rec Acceptance</p>
          </div>
          <div className="card" style={{ textAlign: "center" }}>
            <div style={{ fontSize: 24, fontWeight: 700, color: "#ec4899" }}>{(metrics.interventionCompletionRate ?? 0) * 100}%</div>
            <p>Intervention Completion</p>
          </div>
        </div>
      )}

      <div className="panel" style={{ marginBottom: 24 }}>
        <h3>Filters</h3>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))", gap: 8, marginTop: 12 }}>
          <div><label style={{ fontSize: 11, color: "#5b6b64" }}>Curriculum</label><input style={inputStyle} value={filters.curriculum} onChange={e => setFilters({ ...filters, curriculum: e.target.value })} placeholder="Curriculum" /></div>
          <div><label style={{ fontSize: 11, color: "#5b6b64" }}>Programme</label><input style={inputStyle} value={filters.programme} onChange={e => setFilters({ ...filters, programme: e.target.value })} placeholder="Programme" /></div>
          <div><label style={{ fontSize: 11, color: "#5b6b64" }}>Level</label><input style={inputStyle} value={filters.level} onChange={e => setFilters({ ...filters, level: e.target.value })} placeholder="Level" /></div>
          <div><label style={{ fontSize: 11, color: "#5b6b64" }}>Subject</label><input style={inputStyle} value={filters.subject} onChange={e => setFilters({ ...filters, subject: e.target.value })} placeholder="Subject" /></div>
          <div><label style={{ fontSize: 11, color: "#5b6b64" }}>Province</label><input style={inputStyle} value={filters.province} onChange={e => setFilters({ ...filters, province: e.target.value })} placeholder="Province" /></div>
          <div><label style={{ fontSize: 11, color: "#5b6b64" }}>City</label><input style={inputStyle} value={filters.city} onChange={e => setFilters({ ...filters, city: e.target.value })} placeholder="City" /></div>
          <div><label style={{ fontSize: 11, color: "#5b6b64" }}>Date From</label><input style={inputStyle} type="date" value={filters.dateFrom} onChange={e => setFilters({ ...filters, dateFrom: e.target.value })} /></div>
          <div><label style={{ fontSize: 11, color: "#5b6b64" }}>Date To</label><input style={inputStyle} type="date" value={filters.dateTo} onChange={e => setFilters({ ...filters, dateTo: e.target.value })} /></div>
        </div>
        <button onClick={loadData} style={{ marginTop: 12, padding: "6px 16px", borderRadius: 6, border: "none", background: "var(--ink-900)", color: "var(--chalk-100)", fontWeight: 600, fontSize: 12, cursor: "pointer" }}>Apply Filters</button>
      </div>

      {metrics?.masteryDistribution && (
        <div className="panel" style={{ marginBottom: 24 }}>
          <h3>Mastery Distribution</h3>
          <div style={{ marginTop: 12, display: "flex", flexDirection: "column", gap: 8 }}>
            {Object.entries(metrics.masteryDistribution).map(([state, pct]) => (
              <div key={state} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ width: 100, fontSize: 12, textTransform: "capitalize" }}>{state.replace(/_/g, " ").toLowerCase()}</span>
                <div style={{ flex: 1, height: 20, background: "var(--chalk-200)", borderRadius: 4, position: "relative" }}>
                  <div style={{ width: `${(pct as number) * 100}%`, height: 20, borderRadius: 4, background: state === "NOVICE" ? "#ef4444" : state === "EMERGING" ? "#f59e0b" : state === "DEVELOPING" ? "#3b82f6" : state === "PROFICIENT" ? "#8b5cf6" : "#10b981" }} />
                </div>
                <span style={{ width: 50, fontSize: 12, textAlign: "right" }}>{((pct as number) * 100).toFixed(0)}%</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {metrics?.engagementTrend && (
        <div className="panel" style={{ marginBottom: 24 }}>
          <h3>Engagement Trend</h3>
          <p className="panel-hint">Summary of engagement metrics over time</p>
          <p style={{ fontSize: 13, color: "#5b6b64" }}>
            {typeof metrics.engagementTrend === "string" ? metrics.engagementTrend :
             `Current engagement: ${((metrics.engagementTrend.current ?? 0) * 100).toFixed(0)}% | Previous: ${((metrics.engagementTrend.previous ?? 0) * 100).toFixed(0)}% | Change: ${(((metrics.engagementTrend.current ?? 0) - (metrics.engagementTrend.previous ?? 0)) * 100).toFixed(1)}%`}
          </p>
        </div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
        <div className="panel">
          <h3>Failed Jobs ({failedJobs.length})</h3>
          {failedJobs.length === 0 && <p className="panel-hint">No failed jobs</p>}
          {failedJobs.map((j: any) => (
            <div key={j.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 0", borderBottom: "1px solid var(--chalk-200)", fontSize: 12 }}>
              <div>
                <span style={{ fontWeight: 600 }}>{j.jobType ?? j.type ?? "Job"}</span>
                <p style={{ color: "#5b6b64", fontSize: 11, marginTop: 2 }}>{j.error ?? j.errorMessage ?? j.lastError}</p>
              </div>
              <button onClick={() => retryJob(j.id)} style={{ padding: "4px 10px", borderRadius: 4, border: "1px solid var(--chalk-300)", background: "transparent", fontSize: 10, cursor: "pointer", whiteSpace: "nowrap" }}>Retry</button>
            </div>
          ))}
        </div>

        <div className="panel">
          <h3>Pending Jobs ({pendingJobs.length})</h3>
          {pendingJobs.length === 0 && <p className="panel-hint">No pending jobs</p>}
          {pendingJobs.map((j: any) => (
            <div key={j.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 0", borderBottom: "1px solid var(--chalk-200)", fontSize: 12 }}>
              <div>
                <span style={{ fontWeight: 600 }}>{j.jobType ?? j.type ?? "Job"}</span>
                <p style={{ color: "#5b6b64", fontSize: 11, marginTop: 2 }}>Attempts: {j.attempts ?? 0}</p>
              </div>
              <span style={{ fontSize: 10, padding: "2px 8px", borderRadius: 10, background: "#fefce8", color: "#ca8a04" }}>{j.status ?? "PENDING"}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
