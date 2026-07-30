import { useState, useEffect } from "react";

const BASE = import.meta.env.VITE_API_URL ?? "http://localhost:4000";
const API = `${BASE}/api/v1/enterprise`;
const headers = () => ({ Authorization: `Bearer ${localStorage.getItem("token") ?? ""}`, "Content-Type": "application/json" });

type Tab = "entitlements" | "branding" | "webhooks" | "api-keys";

export default function TenantAdmin() {
  const [tab, setTab] = useState<Tab>("entitlements");
  const [tenant, setTenant] = useState<any>(null);
  const [tenantId, setTenantId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const stored = localStorage.getItem("tenantId");
    if (stored) {
      setTenantId(stored);
      loadTenant(stored);
    }
  }, []);

  async function loadTenant(id: string) {
    setLoading(true);
    try {
      const r = await fetch(`${API}/tenants/${id}`, { headers: headers() });
      if (r.ok) setTenant(await r.json());
    } catch { setError("Failed to load tenant"); }
    finally { setLoading(false); }
  }

  async function updateEntitlement(feature: string, isEnabled: boolean, quota?: number) {
    try {
      const r = await fetch(`${API}/tenants/${tenantId}/entitlements`, {
        method: "PUT", headers: headers(),
        body: JSON.stringify({ entitlements: [{ feature, isEnabled, quota }] }),
      });
      if (r.ok) loadTenant(tenantId);
    } catch { setError("Failed to update entitlement"); }
  }

  async function updateBranding(data: any) {
    try {
      const r = await fetch(`${API}/tenants/${tenantId}/branding`, {
        method: "PUT", headers: headers(), body: JSON.stringify(data),
      });
      if (r.ok) loadTenant(tenantId);
    } catch { setError("Failed to update branding"); }
  }

  const tabStyle = (t: Tab): React.CSSProperties => ({
    padding: "8px 16px", border: "none", borderRadius: 6, cursor: "pointer",
    fontWeight: 600, fontSize: 13, background: tab === t ? "var(--moss-700)" : "var(--chalk-100)",
    color: tab === t ? "#fff" : "var(--moss-700)",
  });

  const cardStyle: React.CSSProperties = {
    background: "#fff", borderRadius: 12, padding: 24, border: "1px solid var(--chalk-200)", marginBottom: 24,
  };

  const features = [
    { key: "ai_tutor", label: "AI Tutor" },
    { key: "ocr", label: "OCR" },
    { key: "audio", label: "Audio" },
    { key: "uploads", label: "Uploads" },
    { key: "storage", label: "Storage" },
    { key: "offline", label: "Offline" },
    { key: "analytics", label: "Analytics" },
    { key: "multilingual", label: "Multilingual" },
    { key: "competitions", label: "Competitions" },
    { key: "certificates", label: "Certificates" },
  ];

  if (!tenantId) {
    return (
      <div className="panel" style={{ textAlign: "center", padding: 48 }}>
        <h2 style={{ color: "var(--moss-700)" }}>Tenant Admin</h2>
        <p style={{ color: "#5b6b64" }}>No tenant selected. Go to Enterprise Admin to select and manage a tenant.</p>
      </div>
    );
  }

  if (loading) return <div className="panel" style={{ textAlign: "center", padding: 48 }}><p style={{ color: "#5b6b64" }}>Loading tenant...</p></div>;

  return (
    <div>
      <div className="page-header">
        <h1>{tenant?.organizationName ?? "Tenant Admin"}</h1>
        <p className="page-subtitle">Manage tenant configuration and entitlements</p>
      </div>
      {error && <div style={{ background: "#fef2f2", color: "#b91c1c", padding: "8px 16px", borderRadius: 8, marginBottom: 16 }}>{error}<button onClick={() => setError("")} style={{ marginLeft: 16, background: "none", border: "none", cursor: "pointer", fontWeight: 700 }}>×</button></div>}
      <div style={{ display: "flex", gap: 8, marginBottom: 24 }}>
        <button style={tabStyle("entitlements")} onClick={() => setTab("entitlements")}>Entitlements</button>
        <button style={tabStyle("branding")} onClick={() => setTab("branding")}>Branding</button>
        <button style={tabStyle("webhooks")} onClick={() => setTab("webhooks")}>Webhooks</button>
        <button style={tabStyle("api-keys")} onClick={() => setTab("api-keys")}>API Keys</button>
      </div>
      {tab === "entitlements" && (
        <div style={cardStyle}>
          <h2 style={{ marginTop: 0, fontSize: 18, fontWeight: 700, color: "var(--moss-700)" }}>Feature Entitlements</h2>
          <div style={{ display: "grid", gap: 8 }}>
            {features.map(f => {
              const ent = tenant?.entitlements?.find((e: any) => e.feature === f.key);
              const enabled = ent?.isEnabled ?? false;
              return (
                <div key={f.key} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 14px", border: "1px solid var(--chalk-200)", borderRadius: 8 }}>
                  <span style={{ fontWeight: 600, fontSize: 13 }}>{f.label}</span>
                  <label style={{ position: "relative", display: "inline-block", width: 44, height: 24, cursor: "pointer" }}>
                    <input type="checkbox" checked={enabled} onChange={e => updateEntitlement(f.key, e.target.checked)} style={{ opacity: 0, width: 0, height: 0 }} />
                    <span style={{
                      position: "absolute", cursor: "pointer", top: 0, left: 0, right: 0, bottom: 0,
                      background: enabled ? "var(--moss-600)" : "#ccc", borderRadius: 24, transition: "0.3s",
                    }}>
                      <span style={{
                        position: "absolute", content: "", height: 18, width: 18, borderRadius: "50%",
                        left: enabled ? 22 : 3, top: 3, background: "#fff", transition: "0.3s",
                      }} />
                    </span>
                  </label>
                </div>
              );
            })}
          </div>
        </div>
      )}
      {tab === "branding" && (
        <div style={cardStyle}>
          <h2 style={{ marginTop: 0, fontSize: 18, fontWeight: 700, color: "var(--moss-700)" }}>Tenant Branding</h2>
          {["logoUrl", "accentColor", "loginMessage", "supportContact", "footerText", "emailSenderName", "reportHeader"].map(field => (
            <div key={field} style={{ marginBottom: 12 }}>
              <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "var(--moss-600)", marginBottom: 4 }}>{field.replace(/([A-Z])/g, " $1").replace(/^./, s => s.toUpperCase())}</label>
              <input defaultValue={tenant?.branding?.[field] ?? ""} onBlur={e => updateBranding({ [field]: e.target.value })} style={{ width: "100%", padding: "8px 12px", border: "1px solid var(--chalk-200)", borderRadius: 6, fontSize: 13, boxSizing: "border-box" }} />
            </div>
          ))}
        </div>
      )}
      {tab === "webhooks" && (
        <div style={cardStyle}>
          <h2 style={{ marginTop: 0, fontSize: 18, fontWeight: 700, color: "var(--moss-700)" }}>Webhook Endpoints</h2>
          {tenant?.webhookEndpoints?.length > 0 ? tenant.webhookEndpoints.map((w: any) => (
            <div key={w.id} style={{ padding: "12px 14px", border: "1px solid var(--chalk-200)", borderRadius: 8, marginBottom: 8 }}>
              <div style={{ fontWeight: 600, fontSize: 13 }}>{w.url}</div>
              <div style={{ fontSize: 12, color: "#5b6b64", marginTop: 4 }}>Events: {w.events} {w.isActive ? "• Active" : "• Inactive"}</div>
            </div>
          )) : <p style={{ fontSize: 13, color: "#5b6b64" }}>No webhooks configured.</p>}
        </div>
      )}
      {tab === "api-keys" && (
        <div style={cardStyle}>
          <h2 style={{ marginTop: 0, fontSize: 18, fontWeight: 700, color: "var(--moss-700)" }}>API Keys</h2>
          {tenant?.partnerClients?.map((c: any) => c.keys?.map((k: any) => (
            <div key={k.id} style={{ padding: "12px 14px", border: "1px solid var(--chalk-200)", borderRadius: 8, marginBottom: 8, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <div style={{ fontWeight: 600, fontSize: 13 }}>{c.name}</div>
                <div style={{ fontSize: 12, color: "#5b6b64" }}>{k.keyPrefix}...{k.keyLastChars} {k.revokedAt ? "(revoked)" : ""}</div>
              </div>
              <div style={{ fontSize: 11, color: "#5b6b64" }}>{k.lastUsedAt ? `Last used: ${new Date(k.lastUsedAt).toLocaleDateString()}` : "Never used"}</div>
            </div>
          ))) || <p style={{ fontSize: 13, color: "#5b6b64" }}>No API keys configured.</p>}
        </div>
      )}
    </div>
  );
}
