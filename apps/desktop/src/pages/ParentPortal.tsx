import { useState, useEffect } from "react";
import { useAuth } from "../contexts/AuthContext";
import AddChildWizard from "../components/AddChildWizard";

const API = "http://localhost:4000/api/v1";

export default function ParentPortal() {
  const { user } = useAuth();
  const [dashboard, setDashboard] = useState<any>(null);
  const [activeChild, setActiveChild] = useState<any>(null);
  const [showWizard, setShowWizard] = useState(false);
  const [guidance, setGuidance] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"children" | "guidance">("children");
  const [genGuidanceLoading, setGenGuidanceLoading] = useState(false);

  const token = () => localStorage.getItem("accessToken");
  const authHeaders = (): Record<string, string> => ({ Authorization: `Bearer ${token()}` });

  const loadDashboard = () => {
    if (!user) return;
    setLoading(true);
    fetch(`${API}/parent/profile`, { headers: authHeaders() })
      .then(r => r.json())
      .then(profile => {
        if (profile.householdId) {
          return fetch(`${API}/parent-dashboard/dashboard`, { headers: authHeaders() })
            .then(r => r.json())
            .then(d => { setDashboard(d); return profile; });
        }
        setDashboard(profile);
        return profile;
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  const loadGuidance = () => {
    if (!dashboard?.household?.id) return;
    fetch(`${API}/parent-dashboard/guidance?householdId=${dashboard.household.id}`, { headers: authHeaders() })
      .then(r => r.json())
      .then(d => setGuidance(d.data ?? d ?? []))
      .catch(() => {});
  };

  useEffect(() => { loadDashboard(); }, [user]);

  useEffect(() => {
    if (activeTab === "guidance") loadGuidance();
  }, [activeTab, dashboard]);

  const handleWizardComplete = () => {
    setShowWizard(false);
    loadDashboard();
  };

  if (loading) return <div className="panel" style={{ textAlign: "center", padding: 48 }}><p>Loading parent dashboard...</p></div>;
  if (!dashboard) return <div className="panel" style={{ textAlign: "center", padding: 48 }}><p>Register as a parent to view this page</p></div>;

  if (activeChild) {
    return (
      <div>
        <div className="page-header">
          <button onClick={() => setActiveChild(null)} className="btn-ghost" style={{ marginBottom: 12, fontSize: 12, cursor: "pointer" }}>← Back to all children</button>
          <h1>{activeChild.firstName} {activeChild.lastName}</h1>
          <p className="page-subtitle">{activeChild.level ?? "No level set"} · {activeChild.curriculum ?? "No curriculum"}</p>
        </div>
        <div className="card-grid" style={{ gridTemplateColumns: "repeat(4, 1fr)", marginBottom: 24 }}>
          <div className="card" style={{ textAlign: "center" }}>
            <div style={{ fontSize: 28, fontWeight: 700, color: "var(--amber-600)" }}>{activeChild.progress?.completionPercent ?? 0}%</div>
            <p>Progress</p>
          </div>
          <div className="card" style={{ textAlign: "center" }}>
            <div style={{ fontSize: 28, fontWeight: 700, color: "#10b981" }}>{activeChild.progress?.mastered ?? 0}</div>
            <p>Mastered</p>
          </div>
          <div className="card" style={{ textAlign: "center" }}>
            <div style={{ fontSize: 28, fontWeight: 700, color: "#3b82f6" }}>{activeChild.streak ?? 0}</div>
            <p>Day Streak</p>
          </div>
          <div className="card" style={{ textAlign: "center" }}>
            <div style={{ fontSize: 28, fontWeight: 700, color: "#8b5cf6" }}>{activeChild.subjects?.length ?? 0}</div>
            <p>Subjects</p>
          </div>
        </div>
        {activeChild.subjects?.length > 0 && (
          <div className="panel" style={{ marginBottom: 24 }}>
            <h3>Enrolled Subjects</h3>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 12 }}>
              {activeChild.subjects.map((s: any) => (
                <span key={s.id} style={{ background: "var(--chalk-200)", padding: "4px 12px", borderRadius: 20, fontSize: 13 }}>{s.name}</span>
              ))}
            </div>
          </div>
        )}
        {activeChild.recentActivity?.length > 0 && (
          <div className="panel" style={{ marginBottom: 24 }}>
            <h3>Recent Activity</h3>
            <div style={{ marginTop: 8, display: "flex", flexDirection: "column", gap: 6 }}>
              {activeChild.recentActivity.map((a: any, i: number) => (
                <div key={i} style={{ fontSize: 13, padding: "6px 0", borderBottom: "1px solid var(--chalk-100)" }}>
                  {a.type}: {a.description ?? "Activity recorded"}
                  <span style={{ float: "right", color: "#9ca3af", fontSize: 11 }}>{a.date ? new Date(a.date).toLocaleDateString() : ""}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1>Parent Portal</h1>
        <p className="page-subtitle">Monitor your children's learning progress</p>
      </div>

      <div style={{ display: "flex", gap: 4, marginBottom: 20, flexWrap: "wrap" }}>
        <button onClick={() => setActiveTab("children")} style={{
          padding: "8px 16px", fontSize: 13, cursor: "pointer",
          fontWeight: activeTab === "children" ? 700 : 400,
          background: activeTab === "children" ? "var(--ink-900)" : "transparent",
          color: activeTab === "children" ? "var(--chalk-100)" : "var(--ink-800)",
          border: "1px solid var(--chalk-200)", borderRadius: 8,
        }}>Children</button>
        <button onClick={() => setActiveTab("guidance")} style={{
          padding: "8px 16px", fontSize: 13, cursor: "pointer",
          fontWeight: activeTab === "guidance" ? 700 : 400,
          background: activeTab === "guidance" ? "var(--ink-900)" : "transparent",
          color: activeTab === "guidance" ? "var(--chalk-100)" : "var(--ink-800)",
          border: "1px solid var(--chalk-200)", borderRadius: 8,
        }}>Guidance</button>
      </div>

      {dashboard.emailVerified === false && (
        <div className="error-banner" style={{ background: "#fef9e7", border: "1px solid #f5d76e", color: "#7d6608", padding: "10px 14px", borderRadius: 8, fontSize: 13, marginBottom: 16 }}>
          Email not verified — check your inbox for the verification link
        </div>
      )}

      {activeTab === "children" && (
        <>
          <div className="card-grid" style={{ gridTemplateColumns: "repeat(2, 1fr)", marginBottom: 24 }}>
            <div className="card" style={{ textAlign: "center" }}>
              <div style={{ fontSize: 28, fontWeight: 700, color: "var(--amber-600)" }}>{dashboard.children?.length ?? 0}</div>
              <p>Children Registered</p>
            </div>
            <div className="card" style={{ textAlign: "center" }}>
              <div style={{ fontSize: 28, fontWeight: 700, color: "#10b981" }}>{dashboard.household?.name ?? "Household"}</div>
              <p>Household</p>
            </div>
          </div>

          <div className="panel">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <h3>Your Children</h3>
              <button onClick={() => setShowWizard(true)} style={{ padding: "8px 16px", border: "none", borderRadius: 8, background: "var(--ink-900)", color: "#fff", fontWeight: 600, fontSize: 13, cursor: "pointer" }}>+ Add Child</button>
            </div>
            {dashboard.children?.length > 0 ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {dashboard.children.map((child: any) => (
                  <div key={child.id} onClick={() => setActiveChild(child)} style={{ cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center", background: "#fff", border: "1px solid var(--chalk-200)", borderRadius: 10, padding: "14px 18px" }}>
                    <div>
                      <strong>{child.firstName} {child.lastName}</strong>
                      <p style={{ margin: "2px 0 0", fontSize: 12, color: "#5b6b64" }}>{child.subjects?.length ?? 0} subjects · {child.progress?.completionPercent ?? 0}% complete</p>
                    </div>
                    <span style={{ fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--amber-600)" }}>→</span>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ textAlign: "center", padding: 20 }}>
                <p style={{ fontSize: 13, color: "#5b6b64", marginBottom: 12 }}>No children registered yet</p>
                <button onClick={() => setShowWizard(true)} style={{ padding: "10px 24px", border: "none", borderRadius: 8, background: "var(--ink-900)", color: "#fff", fontWeight: 600, fontSize: 13, cursor: "pointer" }}>Register Your First Child</button>
              </div>
            )}
          </div>
        </>
      )}

      {activeTab === "guidance" && (
        <div className="panel">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <div>
              <h3 style={{ margin: 0 }}>Parent Guidance</h3>
              <p className="panel-hint" style={{ margin: "4px 0 0" }}>AI-powered tips and resources to help your children learn</p>
            </div>
            <button onClick={async () => {
              if (!dashboard?.household?.id) return;
              setGenGuidanceLoading(true);
              try {
                const r = await fetch(`${API}/ai/safety/parent-guidance/generate`, { method: "POST", headers: authHeaders(), body: JSON.stringify({ householdId: dashboard.household.id, studentIds: (dashboard.children || []).map((c: any) => c.id) }) });
                if (r.ok) loadGuidance();
                else alert("Failed to generate guidance");
              } catch { alert("Network error"); }
              setGenGuidanceLoading(false);
            }} disabled={genGuidanceLoading} style={{ padding: "8px 16px", border: "none", borderRadius: 8, background: "var(--ink-900)", color: "#fff", fontWeight: 600, fontSize: 13, cursor: "pointer", whiteSpace: "nowrap" }}>
              {genGuidanceLoading ? "Generating..." : "Generate AI Report"}
            </button>
          </div>
          {guidance.length === 0 && <p style={{ fontSize: 13, color: "#5b6b64", marginTop: 12 }}>No guidance resources yet. Click "Generate AI Report" to create one.</p>}
          <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 12 }}>
            {guidance.map((g: any) => (
              <div key={g.id} style={{ background: "#fff", border: "1px solid var(--chalk-200)", borderRadius: 10, padding: "14px 18px" }}>
                <strong style={{ fontSize: 14 }}>{g.guidanceText?.slice(0, 80)}{g.guidanceText?.length > 80 ? "..." : ""}</strong>
                {g.summaryText && <p style={{ fontSize: 12, color: "#5b6b64", marginTop: 4 }}>{g.summaryText}</p>}
                {g.focusArea && <p style={{ fontSize: 11, color: "#9ca3af", marginTop: 4 }}>Focus: {g.focusArea}</p>}
                {g.createdAt && <p style={{ fontSize: 10, color: "#d4d4d4", marginTop: 4 }}>{new Date(g.createdAt).toLocaleDateString()}</p>}
              </div>
            ))}
          </div>
        </div>
      )}

      {showWizard && <AddChildWizard onClose={() => setShowWizard(false)} onComplete={handleWizardComplete} />}
    </div>
  );
}
