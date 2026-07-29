import { useState, useEffect } from "react";

const API = "http://localhost:4000/api/v1/adaptive-learning";
const token = () => localStorage.getItem("token") ?? "";
function headers() { return { Authorization: `Bearer ${token()}`, "Content-Type": "application/json" }; }

export default function Certificates() {
  const [certificates, setCertificates] = useState<any[]>([]);
  const [tab, setTab] = useState("list");
  const [newCert, setNewCert] = useState({ title: "", description: "", achievementType: "completion", metadata: "{}" });
  const [qrData, setQrData] = useState<{ id: string; qr: string } | null>(null);

  useEffect(() => { fetchCertificates(); }, []);

  async function fetchCertificates() {
    const r = await fetch(`${API}/certificates`, { headers: headers() });
    if (r.ok) setCertificates((await r.json()).items ?? []);
  }

  async function createCert() {
    const r = await fetch(`${API}/certificates`, { method: "POST", headers: headers(), body: JSON.stringify({ ...newCert, metadata: JSON.parse(newCert.metadata || "{}") }) });
    if (r.ok) { setNewCert({ title: "", description: "", achievementType: "completion", metadata: "{}" }); fetchCertificates(); }
  }

  async function loadQr(id: string) {
    const r = await fetch(`${API}/certificates/${id}/qr`, { headers: headers() });
    if (r.ok) { const d = await r.json(); setQrData({ id, qr: d.qrCode ?? d.qr }); setTab("qr"); }
  }

  return (
    <div>
      <div className="page-header">
        <h1>Certificates</h1>
        <p className="page-subtitle">Achievement certificates and verification</p>
      </div>

      <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
        <button onClick={() => setTab("list")} style={{ padding: "6px 16px", borderRadius: 6, border: "1px solid var(--chalk-300)", background: tab === "list" ? "var(--ink-900)" : "transparent", color: tab === "list" ? "var(--chalk-100)" : "var(--ink-900)", fontWeight: 600, fontSize: 12, cursor: "pointer" }}>All Certificates</button>
        <button onClick={() => setTab("create")} style={{ padding: "6px 16px", borderRadius: 6, border: "1px solid var(--chalk-300)", background: tab === "create" ? "var(--ink-900)" : "transparent", color: tab === "create" ? "var(--chalk-100)" : "var(--ink-900)", fontWeight: 600, fontSize: 12, cursor: "pointer" }}>Create</button>
        {qrData && <button onClick={() => setTab("qr")} style={{ padding: "6px 16px", borderRadius: 6, border: "1px solid var(--chalk-300)", background: "transparent", fontWeight: 600, fontSize: 12, cursor: "pointer" }}>QR Code</button>}
      </div>

      {tab === "create" && (
        <div className="panel">
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <input value={newCert.title} onChange={(e) => setNewCert({ ...newCert, title: e.target.value })} placeholder="Certificate title" style={{ padding: "8px 12px", borderRadius: 6, border: "1px solid var(--chalk-300)", fontSize: 13 }} />
            <input value={newCert.description} onChange={(e) => setNewCert({ ...newCert, description: e.target.value })} placeholder="Description" style={{ padding: "8px 12px", borderRadius: 6, border: "1px solid var(--chalk-300)", fontSize: 13 }} />
            <select value={newCert.achievementType} onChange={(e) => setNewCert({ ...newCert, achievementType: e.target.value })} style={{ padding: "8px 12px", borderRadius: 6, border: "1px solid var(--chalk-300)", fontSize: 13 }}>
              <option value="completion">Completion</option>
              <option value="excellence">Excellence</option>
              <option value="streak">Streak</option>
              <option value="custom">Custom</option>
            </select>
            <textarea value={newCert.metadata} onChange={(e) => setNewCert({ ...newCert, metadata: e.target.value })} placeholder='Metadata JSON (e.g. {"course":"Math"})' style={{ padding: "8px 12px", borderRadius: 6, border: "1px solid var(--chalk-300)", fontSize: 13, minHeight: 60 }} />
            <button onClick={createCert} style={{ alignSelf: "flex-start", padding: "8px 24px", borderRadius: 6, border: "none", background: "var(--ink-900)", color: "var(--chalk-100)", fontWeight: 600, fontSize: 13, cursor: "pointer" }}>Issue Certificate</button>
          </div>
        </div>
      )}

      {tab === "qr" && qrData && (
        <div className="panel" style={{ textAlign: "center" }}>
          <h3 style={{ fontSize: 14, marginBottom: 12 }}>QR Code</h3>
          <div style={{ background: "#fff", display: "inline-block", padding: 16, borderRadius: 8, border: "1px solid var(--chalk-200)" }}>
            <img src={qrData.qr} alt="QR Code" style={{ width: 200, height: 200 }} />
          </div>
          <p style={{ fontSize: 11, color: "#5b6b64", marginTop: 8 }}>Certificate ID: {qrData.id}</p>
          <button onClick={() => { navigator.clipboard?.writeText(qrData.qr); }} style={{ marginTop: 8, padding: "6px 16px", borderRadius: 6, border: "1px solid var(--chalk-300)", background: "transparent", fontSize: 12, cursor: "pointer" }}>Copy QR URL</button>
        </div>
      )}

      {tab === "list" && (
        <div style={{ display: "grid", gap: 12 }}>
          {certificates.map((c) => (
            <div key={c.id} className="card" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <span style={{ fontWeight: 600, fontSize: 14 }}>{c.title}</span>
                <span style={{ marginLeft: 8, fontSize: 11, color: "#5b6b64", textTransform: "capitalize" }}>({c.achievementType})</span>
                <p style={{ fontSize: 12, color: "#5b6b64", marginTop: 2 }}>{c.description}</p>
              </div>
              <div style={{ display: "flex", gap: 6 }}>
                <button onClick={() => loadQr(c.id)} style={{ padding: "4px 10px", borderRadius: 4, border: "1px solid var(--chalk-300)", background: "transparent", fontSize: 11, cursor: "pointer" }}>QR</button>
                <span style={{ fontSize: 11, color: "#5b6b64" }}>{new Date(c.createdAt).toLocaleDateString()}</span>
              </div>
            </div>
          ))}
          {certificates.length === 0 && <p style={{ color: "#5b6b64", textAlign: "center", padding: 20 }}>No certificates yet</p>}
        </div>
      )}
    </div>
  );
}
