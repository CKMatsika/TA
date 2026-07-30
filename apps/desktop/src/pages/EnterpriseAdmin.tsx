import { useState, useEffect } from "react";

const BASE = import.meta.env.VITE_API_URL ?? "http://localhost:4000";
const API = `${BASE}/api/v1/enterprise`;
function headers() { return { Authorization: `Bearer ${localStorage.getItem("token") ?? ""}`, "Content-Type": "application/json" }; }

type Tab = "countries" | "tenants" | "api-clients" | "audit";

export default function EnterpriseAdmin() {
  const [tab, setTab] = useState<Tab>("countries");
  const [countries, setCountries] = useState<any[]>([]);
  const [tenants, setTenants] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedTenant, setSelectedTenant] = useState<any>(null);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      fetch(`${API}/countries`, { headers: headers() }).then(r => r.json()).catch(() => []),
      fetch(`${API}/tenants`, { headers: headers() }).then(r => r.json()).catch(() => []),
    ]).then(([c, t]) => {
      setCountries(c);
      setTenants(t);
    }).catch(() => setError("Failed to load data")).finally(() => setLoading(false));
  }, []);

  function loadAudit(tenantId: string) {
    fetch(`${API}/tenants/${tenantId}/audit?limit=20`, { headers: headers() })
      .then(r => r.json()).then(d => setAuditLogs(d.logs ?? [])).catch(() => {});
  }

  function selectTenant(t: any) {
    setSelectedTenant(t);
    loadAudit(t.id);
  }

  async function activateTenant(id: string) {
    try {
      const r = await fetch(`${API}/tenants/${id}/activate`, { method: "POST", headers: headers() });
      if (r.ok) {
        setTenants(tenants.map(t => t.id === id ? { ...t, status: "ACTIVE" } : t));
        if (selectedTenant?.id === id) setSelectedTenant({ ...selectedTenant, status: "ACTIVE" });
      }
    } catch { setError("Failed to activate tenant"); }
  }

  async function suspendTenant(id: string) {
    if (!confirm("Are you sure you want to suspend this tenant?")) return;
    try {
      const r = await fetch(`${API}/tenants/${id}/suspend`, { method: "POST", headers: headers() });
      if (r.ok) {
        setTenants(tenants.map(t => t.id === id ? { ...t, status: "SUSPENDED" } : t));
        if (selectedTenant?.id === id) setSelectedTenant({ ...selectedTenant, status: "SUSPENDED" });
      }
    } catch { setError("Failed to suspend tenant"); }
  }

  const tabStyle = (t: Tab): React.CSSProperties => ({
    padding: "8px 16px", border: "none", borderRadius: 6, cursor: "pointer",
    fontWeight: 600, fontSize: 13, background: tab === t ? "var(--moss-700)" : "var(--chalk-100)",
    color: tab === t ? "#fff" : "var(--moss-700)",
  });

  const cardStyle: React.CSSProperties = {
    background: "#fff", borderRadius: 12, padding: 24, border: "1px solid var(--chalk-200)",
    marginBottom: 24,
  };

  if (loading) return <div className="panel" style={{ textAlign: "center", padding: 48 }}><p style={{ color: "#5b6b64" }}>Loading enterprise admin...</p></div>;

  return (
    <div>
      <div className="page-header">
        <h1>Enterprise Admin</h1>
        <p className="page-subtitle">Multi-country, multi-tenant platform administration</p>
      </div>
      {error && <div style={{ background: "#fef2f2", color: "#b91c1c", padding: "8px 16px", borderRadius: 8, marginBottom: 16 }}>{error}<button onClick={() => setError("")} style={{ marginLeft: 16, background: "none", border: "none", cursor: "pointer", fontWeight: 700 }}>×</button></div>}
      <div style={{ display: "flex", gap: 8, marginBottom: 24 }}>
        <button style={tabStyle("countries")} onClick={() => setTab("countries")}>Countries</button>
        <button style={tabStyle("tenants")} onClick={() => setTab("tenants")}>Tenants</button>
        <button style={tabStyle("api-clients")} onClick={() => setTab("api-clients")}>API Clients</button>
        <button style={tabStyle("audit")} onClick={() => setTab("audit")}>Audit Log</button>
      </div>
      {tab === "countries" && (
        <div style={cardStyle}>
          <h2 style={{ marginTop: 0, fontSize: 18, fontWeight: 700, color: "var(--moss-700)" }}>Supported Countries ({countries.length})</h2>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead><tr style={{ borderBottom: "2px solid var(--chalk-200)" }}>
              <th style={{ textAlign: "left", padding: "8px 12px" }}>Code</th>
              <th style={{ textAlign: "left", padding: "8px 12px" }}>Name</th>
              <th style={{ textAlign: "left", padding: "8px 12px" }}>Language</th>
              <th style={{ textAlign: "left", padding: "8px 12px" }}>Timezone</th>
              <th style={{ textAlign: "left", padding: "8px 12px" }}>Currency</th>
              <th style={{ textAlign: "left", padding: "8px 12px" }}>Active</th>
            </tr></thead>
            <tbody>
              {countries.map(c => (
                <tr key={c.countryCode} style={{ borderBottom: "1px solid var(--chalk-150)" }}>
                  <td style={{ padding: "8px 12px", fontWeight: 600 }}>{c.countryCode}</td>
                  <td style={{ padding: "8px 12px" }}>{c.countryName}</td>
                  <td style={{ padding: "8px 12px" }}>{c.defaultLanguage}</td>
                  <td style={{ padding: "8px 12px" }}>{c.timezone}</td>
                  <td style={{ padding: "8px 12px" }}>{c.currency} {c.currencySymbol}</td>
                  <td style={{ padding: "8px 12px" }}>{c.isActive ? "✓" : "✗"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {tab === "tenants" && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24 }}>
          <div style={cardStyle}>
            <h2 style={{ marginTop: 0, fontSize: 18, fontWeight: 700, color: "var(--moss-700)" }}>Tenants ({tenants.length})</h2>
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              {tenants.map(t => (
                <button key={t.id} onClick={() => selectTenant(t)} style={{
                  display: "flex", alignItems: "center", gap: 12, padding: "10px 14px",
                  border: selectedTenant?.id === t.id ? "2px solid var(--moss-600)" : "1px solid var(--chalk-200)",
                  borderRadius: 8, background: selectedTenant?.id === t.id ? "var(--moss-50)" : "#fff",
                  cursor: "pointer", textAlign: "left", width: "100%", fontSize: 13,
                }}>
                  <span style={{ fontWeight: 700, flex: 1 }}>{t.organizationName}</span>
                  <span style={{ color: t.status === "ACTIVE" ? "#16a34a" : t.status === "SUSPENDED" ? "#dc2626" : "#ca8a04", fontWeight: 600, fontSize: 11 }}>{t.status}</span>
                  <span style={{ color: "#5b6b64", fontSize: 11 }}>{t.tenantType}</span>
                </button>
              ))}
            </div>
          </div>
          {selectedTenant && (
            <div style={cardStyle}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: "var(--moss-700)" }}>{selectedTenant.organizationName}</h2>
                <div style={{ display: "flex", gap: 8 }}>
                  {selectedTenant.status !== "ACTIVE" && <button onClick={() => activateTenant(selectedTenant.id)} style={{ padding: "6px 14px", background: "#16a34a", color: "#fff", border: "none", borderRadius: 6, cursor: "pointer", fontWeight: 600, fontSize: 12 }}>Activate</button>}
                  {selectedTenant.status === "ACTIVE" && <button onClick={() => suspendTenant(selectedTenant.id)} style={{ padding: "6px 14px", background: "#dc2626", color: "#fff", border: "none", borderRadius: 6, cursor: "pointer", fontWeight: 600, fontSize: 12 }}>Suspend</button>}
                </div>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, fontSize: 13, marginBottom: 16 }}>
                <div><strong>Slug:</strong> {selectedTenant.organizationSlug}</div>
                <div><strong>Type:</strong> {selectedTenant.tenantType}</div>
                <div><strong>Country:</strong> {selectedTenant.countryCode}</div>
                <div><strong>Contact:</strong> {selectedTenant.contactEmail || "—"}</div>
                <div><strong>User Limit:</strong> {selectedTenant.userLimit ?? "Unlimited"}</div>
                <div><strong>Data Retention:</strong> {selectedTenant.dataRetentionDays}d</div>
              </div>
              <h3 style={{ fontSize: 14, fontWeight: 700, color: "var(--moss-700)", marginBottom: 8 }}>Audit Log</h3>
              <div style={{ maxHeight: 300, overflow: "auto" }}>
                {auditLogs.map(log => (
                  <div key={log.id} style={{ padding: "6px 0", borderBottom: "1px solid var(--chalk-150)", fontSize: 12, display: "flex", justifyContent: "space-between" }}>
                    <span><strong>{log.action}</strong> {log.details ? `— ${log.details.substring(0, 80)}` : ""}</span>
                    <span style={{ color: "#5b6b64" }}>{new Date(log.createdAt).toLocaleDateString()}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
      {tab === "api-clients" && (
        <div style={cardStyle}>
          <h2 style={{ marginTop: 0, fontSize: 18, fontWeight: 700, color: "var(--moss-700)" }}>Partner API Clients</h2>
          <p style={{ fontSize: 13, color: "#5b6b64" }}>Select a tenant to view its API clients from the Tenants tab.</p>
        </div>
      )}
      {tab === "audit" && (
        <div style={cardStyle}>
          <h2 style={{ marginTop: 0, fontSize: 18, fontWeight: 700, color: "var(--moss-700)" }}>Platform Audit Log</h2>
          <p style={{ fontSize: 13, color: "#5b6b64" }}>Select a tenant from the Tenants tab to view its audit logs.</p>
        </div>
      )}
    </div>
  );
}
