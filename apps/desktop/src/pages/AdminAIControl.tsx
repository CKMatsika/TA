import { useState, useEffect } from "react";

const API = "http://localhost:4000/api/v1";

export default function AdminAIControl() {
  const [tab, setTab] = useState<"providers" | "flags" | "moderation" | "usage">("providers");
  const [providers, setProviders] = useState<any[]>([]);
  const [models, setModels] = useState<any[]>([]);
  const [flags, setFlags] = useState<any[]>([]);
  const [cases, setCases] = useState<any[]>([]);
  const [limits, setLimits] = useState<any[]>([]);
  const [editingFlag, setEditingFlag] = useState<string | null>(null);
  const [editValue, setEditValue] = useState(false);

  const token = () => localStorage.getItem("accessToken");
  const authHeaders = (): Record<string, string> => ({ Authorization: `Bearer ${token()}`, "Content-Type": "application/json" });

  const loadProviders = async () => {
    try {
      const r = await fetch(`${API}/ai/config/providers`, { headers: authHeaders() });
      if (r.ok) setProviders(await r.json());
    } catch {}
  };
  const loadModels = async () => {
    try {
      const r = await fetch(`${API}/ai/config/models`, { headers: authHeaders() });
      if (r.ok) setModels(await r.json());
    } catch {}
  };
  const loadFlags = async () => {
    try {
      const r = await fetch(`${API}/ai/config/flags`, { headers: authHeaders() });
      if (r.ok) setFlags(await r.json());
    } catch {}
  };
  const loadLimits = async () => {
    try {
      const r = await fetch(`${API}/ai/config/usage/limits`, { headers: authHeaders() });
      if (r.ok) setLimits(await r.json());
    } catch {}
  };
  const loadCases = async () => {
    try {
      const r = await fetch(`${API}/ai/safety/moderation/safety-events`, { headers: authHeaders() });
      if (r.ok) setCases(await r.json());
    } catch {}
  };

  useEffect(() => { loadProviders(); }, []);
  useEffect(() => { loadModels(); }, []);

  const handleToggleFlag = async (feature: string, value: boolean) => {
    try {
      await fetch(`${API}/ai/admin/flags/${feature}`, { method: "PUT", headers: authHeaders(), body: JSON.stringify({ isEnabled: value }) });
      loadFlags();
    } catch {}
  };

  const handleResolveCase = async (id: string, resolution: string) => {
    try {
      await fetch(`${API}/ai/admin/moderation/cases/${id}/resolve`, { method: "PATCH", headers: authHeaders(), body: JSON.stringify({ resolution, reviewedBy: "admin" }) });
      loadCases();
    } catch {}
  };

  const handleSetLimit = async () => {
    const feature = (document.getElementById("limit-feature") as HTMLInputElement)?.value || "tutor";
    const maxValue = parseInt((document.getElementById("limit-value") as HTMLInputElement)?.value || "100");
    try {
      await fetch(`${API}/ai/admin/usage/limits`, { method: "POST", headers: authHeaders(), body: JSON.stringify({ scope: "global", feature, limitType: "daily_requests", maxValue }) });
      loadLimits();
    } catch {}
  };

  useEffect(() => { if (tab === "flags") loadFlags(); }, [tab]);
  useEffect(() => { if (tab === "moderation") loadCases(); }, [tab]);
  useEffect(() => { if (tab === "usage") loadLimits(); }, [tab]);

  return (
    <div className="page">
      <h1>AI Control Centre</h1>
      <div className="tabs" style={{ marginBottom: 16 }}>
        {(["providers", "flags", "moderation", "usage"] as const).map(t => (
          <button key={t} className={`tab ${tab === t ? "active" : ""}`} onClick={() => setTab(t)}>{t}</button>
        ))}
      </div>

      {tab === "providers" && (
        <section>
          <h2>AI Providers ({providers.length})</h2>
          <table className="table">
            <thead><tr><th>Name</th><th>Type</th><th>Capabilities</th></tr></thead>
            <tbody>
              {providers.map((p: any) => (
                <tr key={p.id}><td>{p.displayName || p.name}</td><td>{p.providerType}</td><td>{(p.capabilities || []).join(", ")}</td></tr>
              ))}
            </tbody>
          </table>
          <h2 style={{ marginTop: 24 }}>AI Models ({models.length})</h2>
          <table className="table">
            <thead><tr><th>Model ID</th><th>Display Name</th><th>Capabilities</th></tr></thead>
            <tbody>
              {models.map((m: any) => (
                <tr key={m.id}><td>{m.modelId}</td><td>{m.displayName}</td><td>{(m.capabilities || []).join(", ")}</td></tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {tab === "flags" && (
        <section>
          <h2>Feature Flags</h2>
          <table className="table">
            <thead><tr><th>Feature</th><th>Enabled</th><th>Toggle</th></tr></thead>
            <tbody>
              {(flags || []).map((f: any) => (
                <tr key={f.feature}>
                  <td>{f.feature}</td>
                  <td>{f.isEnabled ? "Yes" : "No"}</td>
                  <td>
                    <button onClick={() => handleToggleFlag(f.feature, !f.isEnabled)}>
                      {f.isEnabled ? "Disable" : "Enable"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {tab === "moderation" && (
        <section>
          <h2>Recent Safety Events ({cases.length})</h2>
          {(cases || []).length === 0 ? <p>No moderation events.</p> : (
            <table className="table">
              <thead><tr><th>Type</th><th>Content</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                {cases.map((c: any) => (
                  <tr key={c.id}>
                    <td>{c.flagType || c.type}</td>
                    <td style={{ maxWidth: 300, overflow: "hidden", textOverflow: "ellipsis" }}>{c.content || c.sourceText}</td>
                    <td>{c.status || c.resolution || "PENDING"}</td>
                    <td>
                      <select onChange={e => handleResolveCase(c.id, e.target.value)} defaultValue="">
                        <option value="" disabled>Resolve as…</option>
                        <option value="APPROVED">Approve</option>
                        <option value="REJECTED">Reject</option>
                        <option value="FLAGGED">Flag</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      )}

      {tab === "usage" && (
        <section>
          <h2>Usage Limits</h2>
          <div style={{ marginBottom: 12, display: "flex", gap: 8, alignItems: "center" }}>
            <input id="limit-feature" placeholder="feature (tutor)" />
            <input id="limit-value" type="number" placeholder="max daily" />
            <button onClick={handleSetLimit}>Set Limit</button>
          </div>
          <table className="table">
            <thead><tr><th>Feature</th><th>Type</th><th>Max Value</th><th>Scope</th></tr></thead>
            <tbody>
              {(limits || []).map((l: any) => (
                <tr key={l.id}><td>{l.feature}</td><td>{l.limitType}</td><td>{l.maxValue}</td><td>{l.scope}</td></tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </div>
  );
}
