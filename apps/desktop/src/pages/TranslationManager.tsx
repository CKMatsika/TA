import { useState, useEffect } from "react";

const BASE = import.meta.env.VITE_API_URL ?? "http://localhost:4000";
const API = `${BASE}/api/v1/translations`;
const headers = () => ({ Authorization: `Bearer ${localStorage.getItem("token") ?? ""}`, "Content-Type": "application/json" });

type Tab = "translations" | "terminology";
type Status = "DRAFT" | "IN_PROGRESS" | "TRANSLATOR_REVIEW" | "LANGUAGE_REVIEW" | "SUBJECT_REVIEW" | "CHANGES_REQUESTED" | "APPROVED" | "PUBLISHED" | "ARCHIVED";

const STATUS_ORDER: Status[] = ["DRAFT", "IN_PROGRESS", "TRANSLATOR_REVIEW", "LANGUAGE_REVIEW", "SUBJECT_REVIEW", "CHANGES_REQUESTED", "APPROVED", "PUBLISHED", "ARCHIVED"];

const STATUS_LABELS: Record<Status, string> = {
  DRAFT: "Draft", IN_PROGRESS: "In Progress", TRANSLATOR_REVIEW: "Translator Review",
  LANGUAGE_REVIEW: "Language Review", SUBJECT_REVIEW: "Subject Review", CHANGES_REQUESTED: "Changes Requested",
  APPROVED: "Approved", PUBLISHED: "Published", ARCHIVED: "Archived",
};

const STATUS_COLORS: Record<Status, string> = {
  DRAFT: "#6b7280", IN_PROGRESS: "#2563eb", TRANSLATOR_REVIEW: "#ca8a04",
  LANGUAGE_REVIEW: "#9333ea", SUBJECT_REVIEW: "#0891b2", CHANGES_REQUESTED: "#dc2626",
  APPROVED: "#16a34a", PUBLISHED: "#059669", ARCHIVED: "#9ca3af",
};

export default function TranslationManager() {
  const [tab, setTab] = useState<Tab>("translations");
  const [translations, setTranslations] = useState<any[]>([]);
  const [terminology, setTerminology] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [localeFilter, setLocaleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (localeFilter) params.set("targetLocale", localeFilter);
    if (statusFilter) params.set("status", statusFilter);
    Promise.all([
      fetch(`${API}?${params.toString()}`, { headers: headers() }).then(r => r.json()).catch(() => []),
      fetch(`${API}/terminology`, { headers: headers() }).then(r => r.json()).catch(() => []),
    ]).then(([t, term]) => {
      setTranslations(t);
      setTerminology(term);
    }).catch(() => setError("Failed to load data")).finally(() => setLoading(false));
  }, [localeFilter, statusFilter]);

  async function updateStatus(id: string, status: Status) {
    try {
      const r = await fetch(`${API}/${id}/status`, { method: "PUT", headers: headers(), body: JSON.stringify({ status }) });
      if (r.ok) {
        setTranslations(translations.map(t => t.id === id ? { ...t, status } : t));
      }
    } catch { setError("Failed to update status"); }
  }

  const tabStyle = (t: Tab): React.CSSProperties => ({
    padding: "8px 16px", border: "none", borderRadius: 6, cursor: "pointer",
    fontWeight: 600, fontSize: 13, background: tab === t ? "var(--moss-700)" : "var(--chalk-100)",
    color: tab === t ? "#fff" : "var(--moss-700)",
  });

  const cardStyle: React.CSSProperties = {
    background: "#fff", borderRadius: 12, padding: 24, border: "1px solid var(--chalk-200)", marginBottom: 24,
  };

  const selectStyle: React.CSSProperties = {
    padding: "6px 10px", border: "1px solid var(--chalk-200)", borderRadius: 6, fontSize: 12,
  };

  if (loading) return <div className="panel" style={{ textAlign: "center", padding: 48 }}><p style={{ color: "#5b6b64" }}>Loading translations...</p></div>;

  return (
    <div>
      <div className="page-header">
        <h1>Translation Manager</h1>
        <p className="page-subtitle">Multilingual content workflow for Shona, Ndebele, and more</p>
      </div>
      {error && <div style={{ background: "#fef2f2", color: "#b91c1c", padding: "8px 16px", borderRadius: 8, marginBottom: 16 }}>{error}<button onClick={() => setError("")} style={{ marginLeft: 16, background: "none", border: "none", cursor: "pointer", fontWeight: 700 }}>×</button></div>}
      <div style={{ display: "flex", gap: 8, marginBottom: 24 }}>
        <button style={tabStyle("translations")} onClick={() => setTab("translations")}>Translations</button>
        <button style={tabStyle("terminology")} onClick={() => setTab("terminology")}>Glossary</button>
      </div>
      {tab === "translations" && (
        <div style={cardStyle}>
          <div style={{ display: "flex", gap: 12, marginBottom: 16, alignItems: "center" }}>
            <span style={{ fontSize: 13, fontWeight: 600 }}>Filter:</span>
            <select value={localeFilter} onChange={e => setLocaleFilter(e.target.value)} style={selectStyle}>
              <option value="">All Locales</option>
              <option value="sn">Shona (sn)</option>
              <option value="nd">Ndebele (nd)</option>
            </select>
            <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} style={selectStyle}>
              <option value="">All Statuses</option>
              {STATUS_ORDER.map(s => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
            </select>
            <span style={{ fontSize: 13, color: "#5b6b64" }}>{translations.length} items</span>
          </div>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead><tr style={{ borderBottom: "2px solid var(--chalk-200)" }}>
              <th style={{ textAlign: "left", padding: "8px 12px" }}>Lesson</th>
              <th style={{ textAlign: "left", padding: "8px 12px" }}>Locale</th>
              <th style={{ textAlign: "left", padding: "8px 12px" }}>Status</th>
              <th style={{ textAlign: "left", padding: "8px 12px" }}>Quality</th>
              <th style={{ textAlign: "left", padding: "8px 12px" }}>Updated</th>
              <th style={{ textAlign: "left", padding: "8px 12px" }}>Actions</th>
            </tr></thead>
            <tbody>
              {translations.length === 0 && <tr><td colSpan={6} style={{ textAlign: "center", padding: 24, color: "#5b6b64" }}>No translations found.</td></tr>}
              {translations.map(t => {
                const nextStatus = STATUS_ORDER[STATUS_ORDER.indexOf(t.status) + 1];
                return (
                  <tr key={t.id} style={{ borderBottom: "1px solid var(--chalk-150)" }}>
                    <td style={{ padding: "8px 12px", maxWidth: 200, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.sourceLessonId.substring(0, 12)}...</td>
                    <td style={{ padding: "8px 12px" }}>{t.targetLocale}</td>
                    <td style={{ padding: "8px 12px" }}><span style={{ color: STATUS_COLORS[t.status as Status] || "#6b7280", fontWeight: 600 }}>{STATUS_LABELS[t.status as Status] || t.status}</span></td>
                    <td style={{ padding: "8px 12px" }}>{t.qualityStatus || "—"}</td>
                    <td style={{ padding: "8px 12px", fontSize: 12, color: "#5b6b64" }}>{new Date(t.updatedAt).toLocaleDateString()}</td>
                    <td style={{ padding: "8px 12px" }}>
                      {nextStatus && nextStatus !== "ARCHIVED" && (
                        <button onClick={() => updateStatus(t.id, nextStatus)} style={{ padding: "4px 10px", background: "var(--moss-600)", color: "#fff", border: "none", borderRadius: 4, cursor: "pointer", fontSize: 11, fontWeight: 600 }}>
                          {t.status === "DRAFT" ? "Start" : t.status === "PUBLISHED" ? "Published" : `→ ${STATUS_LABELS[nextStatus].split(" ")[0]}`}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {tab === "terminology" && (
        <div style={cardStyle}>
          <h2 style={{ marginTop: 0, fontSize: 18, fontWeight: 700, color: "var(--moss-700)" }}>Terminology Glossary</h2>
          <p style={{ fontSize: 13, color: "#5b6b64", marginBottom: 16 }}>Approved translations for consistent terminology across all content.</p>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead><tr style={{ borderBottom: "2px solid var(--chalk-200)" }}>
              <th style={{ textAlign: "left", padding: "8px 12px" }}>Term</th>
              <th style={{ textAlign: "left", padding: "8px 12px" }}>Language</th>
              <th style={{ textAlign: "left", padding: "8px 12px" }}>Translation</th>
              <th style={{ textAlign: "left", padding: "8px 12px" }}>Country</th>
              <th style={{ textAlign: "left", padding: "8px 12px" }}>Active</th>
            </tr></thead>
            <tbody>
              {terminology.length === 0 && <tr><td colSpan={5} style={{ textAlign: "center", padding: 24, color: "#5b6b64" }}>No glossary entries yet.</td></tr>}
              {terminology.map(e => (
                <tr key={e.id} style={{ borderBottom: "1px solid var(--chalk-150)" }}>
                  <td style={{ padding: "8px 12px", fontWeight: 600 }}>{e.term}</td>
                  <td style={{ padding: "8px 12px" }}>{e.language}</td>
                  <td style={{ padding: "8px 12px" }}><em>{e.approvedTranslation}</em></td>
                  <td style={{ padding: "8px 12px" }}>{e.countryCode}</td>
                  <td style={{ padding: "8px 12px" }}>{e.isActive ? "✓" : "✗"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
