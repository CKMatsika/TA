import { useState, useEffect } from "react";

const API = "http://localhost:4000/api/v1";

const readinessColors: Record<string, string> = {
  NOT_ENOUGH_DATA: "#9ca3af", STARTING: "#f59e0b", DEVELOPING: "#3b82f6",
  ON_TRACK: "#10b981", STRONG: "#059669", REVISION_REQUIRED: "#ef4444",
};

export default function Revision() {
  const [plans, setPlans] = useState<any[]>([]);
  const [readiness, setReadiness] = useState<any>(null);
  const [studentId, setStudentId] = useState("");
  const [subject, setSubject] = useState("");
  const [topic, setTopic] = useState("");
  const [targetDate, setTargetDate] = useState("");
  const [creating, setCreating] = useState(false);
  const [readinessSubject, setReadinessSubject] = useState("");

  const token = () => localStorage.getItem("accessToken");
  const authHeaders = (): Record<string, string> => ({ Authorization: `Bearer ${token()}`, "Content-Type": "application/json" });

  useEffect(() => {
    const sid = localStorage.getItem("studentProfileId") || "student-demo";
    setStudentId(sid);
    loadPlans(sid);
  }, []);

  const loadPlans = async (sid: string) => {
    try {
      const res = await fetch(`${API}/ai-tutor/revision/plans?studentId=${encodeURIComponent(sid)}`, { headers: authHeaders() });
      if (res.ok) setPlans(await res.json());
    } catch {}
  };

  const createPlan = async () => {
    if (!studentId || !subject || !topic || !targetDate) return;
    setCreating(true);
    try {
      const res = await fetch(`${API}/ai-tutor/revision/plan`, {
        method: "POST", headers: authHeaders(),
        body: JSON.stringify({ studentId, subject, topic, targetDate: new Date(targetDate).toISOString() }),
      });
      if (res.ok) {
        setSubject(""); setTopic(""); setTargetDate("");
        loadPlans(studentId);
      }
    } catch {}
    setCreating(false);
  };

  const checkReadiness = async () => {
    if (!studentId || !readinessSubject) return;
    try {
      const res = await fetch(`${API}/ai-tutor/exam-readiness`, {
        method: "POST", headers: authHeaders(),
        body: JSON.stringify({ studentId, subject: readinessSubject }),
      });
      if (res.ok) setReadiness(await res.json());
    } catch {}
  };

  const completeItem = async (planId: string, itemId: string) => {
    try {
      await fetch(`${API}/ai-tutor/revision/item/${itemId}/complete`, {
        method: "PATCH", headers: authHeaders(),
        body: JSON.stringify({ completed: true }),
      });
      loadPlans(studentId);
    } catch {}
  };

  const inputStyle = { width: "100%", padding: 10, border: "1px solid var(--chalk-200)", borderRadius: 8, fontSize: 13, marginBottom: 8, boxSizing: "border-box" as const };

  return (
    <div>
      <div className="page-header">
        <h1>Revision Planner</h1>
        <p className="page-subtitle">AI-generated revision plans and exam readiness assessment</p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24 }}>
        <div className="card" style={{ padding: 20 }}>
          <h3 style={{ margin: "0 0 12px", fontSize: 16 }}>Create Revision Plan</h3>
          <input value={subject} onChange={e => setSubject(e.target.value)} placeholder="Subject *" style={inputStyle} />
          <input value={topic} onChange={e => setTopic(e.target.value)} placeholder="Topic *" style={inputStyle} />
          <input type="date" value={targetDate} onChange={e => setTargetDate(e.target.value)} style={inputStyle} />
          <button onClick={createPlan} disabled={creating || !subject || !topic || !targetDate} style={{ padding: "10px 24px", border: "none", borderRadius: 8, background: "var(--ink-900)", color: "#fff", fontWeight: 600, fontSize: 13, cursor: "pointer" }}>
            {creating ? "Generating..." : "Generate Plan"}
          </button>
        </div>

        <div className="card" style={{ padding: 20 }}>
          <h3 style={{ margin: "0 0 12px", fontSize: 16 }}>Exam Readiness</h3>
          <input value={readinessSubject} onChange={e => setReadinessSubject(e.target.value)} placeholder="Subject *" style={inputStyle} />
          <button onClick={checkReadiness} disabled={!readinessSubject} style={{ padding: "10px 24px", border: "none", borderRadius: 8, background: "var(--ink-900)", color: "#fff", fontWeight: 600, fontSize: 13, cursor: "pointer", marginBottom: 12 }}>
            Assess Readiness
          </button>
          {readiness && (
            <div style={{ background: "var(--chalk-100)", borderRadius: 8, padding: 16 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                <strong style={{ fontSize: 14 }}>Status</strong>
                <span style={{ padding: "4px 10px", borderRadius: 12, fontSize: 11, fontWeight: 700, background: readinessColors[readiness.readinessLevel] || "#e5e7eb", color: "#fff" }}>
                  {readiness.readinessLevel?.replace(/_/g, " ")}
                </span>
              </div>
              <div style={{ fontSize: 13, display: "flex", flexDirection: "column", gap: 6 }}>
                <div>Topic Coverage: <strong>{Math.round(readiness.topicMasteryCoverage * 100)}%</strong></div>
                <div>Weak Topics: <strong>{readiness.weakTopicCount}</strong></div>
                <div>Objective Coverage: <strong>{Math.round(readiness.objectiveCoverage * 100)}%</strong></div>
              </div>
              {readiness.supportingReasons && readiness.supportingReasons.length > 0 && (
                <div style={{ marginTop: 8 }}>
                  <strong style={{ fontSize: 12 }}>Reasons</strong>
                  <ul style={{ margin: "4px 0 0", paddingLeft: 16, fontSize: 12, color: "#5b6b64" }}>
                    {readiness.supportingReasons.map((r: string, i: number) => <li key={i} style={{ marginBottom: 2 }}>{r}</li>)}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <div style={{ marginTop: 24 }}>
        <h3 style={{ fontSize: 16, marginBottom: 12 }}>Revision Plans</h3>
        {plans.length === 0 && <p style={{ fontSize: 13, color: "#5b6b64" }}>No revision plans yet. Create one above.</p>}
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {plans.map((plan: any) => (
            <div key={plan.id} className="card" style={{ padding: 16 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                <div>
                  <h4 style={{ margin: 0, fontSize: 14 }}>{plan.title || "Revision Plan"}</h4>
                  <p style={{ margin: "2px 0 0", fontSize: 12, color: "#5b6b64" }}>
                    Created {new Date(plan.createdAt).toLocaleDateString()} · {plan.items?.length || 0} items · {plan.dailyGoalMinutes || 60} min/day
                  </p>
                </div>
                <span style={{ fontSize: 11, padding: "2px 8px", borderRadius: 10, background: plan.isActive ? "#dbeafe" : "#e5e7eb", color: plan.isActive ? "#1d4ed8" : "#4b5563" }}>
                  {plan.isActive ? "Active" : "Completed"}
                </span>
              </div>
              {plan.items && plan.items.length > 0 && (
                <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                  {plan.items.map((item: any) => (
                    <div key={item.id} style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 8px", background: item.isCompleted ? "rgba(16,185,129,0.08)" : "transparent", borderRadius: 6, fontSize: 12 }}>
                      <input type="checkbox" checked={item.isCompleted} onChange={() => completeItem(plan.id, item.id)} style={{ cursor: "pointer" }} />
                      <span style={{ flex: 1, textDecoration: item.isCompleted ? "line-through" : "none", color: item.isCompleted ? "#9ca3af" : "var(--ink-900)" }}>
                        {item.title}
                      </span>
                      <span style={{ color: "#5b6b64", fontSize: 11 }}>{item.durationMinutes} min</span>
                      <span style={{ fontSize: 10, padding: "1px 6px", borderRadius: 8, background: "var(--chalk-200)" }}>{item.itemType?.replace(/_/g, " ")}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
