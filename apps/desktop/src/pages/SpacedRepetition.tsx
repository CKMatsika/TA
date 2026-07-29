import { useState, useEffect } from "react";

const API = "http://localhost:4000/api/v1/adaptive-learning";
const token = () => localStorage.getItem("token") ?? "";

function headers() { return { Authorization: `Bearer ${token()}`, "Content-Type": "application/json" }; }

const qualityLabels = ["Blackout", "Forgot", "Hesitant", "Recalled with effort", "Perfect"];

export default function SpacedRepetition() {
  const [cards, setCards] = useState<any[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [stats, setStats] = useState<any>(null);
  const [tab, setTab] = useState("review");

  useEffect(() => {
    fetch(`${API}/spaced-repetition/due`, { headers: headers() })
      .then((r) => r.json()).then((d) => setCards(d.items ?? [])).catch(() => {});
    fetch(`${API}/spaced-repetition/stats`, { headers: headers() })
      .then((r) => r.json()).then(setStats).catch(() => {});
  }, []);

  async function rateCard(quality: number) {
    const card = cards[currentIdx];
    if (!card) return;
    const r = await fetch(`${API}/spaced-repetition/${card.id}/review`, { method: "POST", headers: headers(), body: JSON.stringify({ quality }) });
    if (r.ok) {
      const updated = await r.json();
      const newCards = [...cards];
      newCards[currentIdx] = { ...newCards[currentIdx], ...updated };
      setCards(newCards);
    }
    setFlipped(false);
    if (currentIdx < cards.length - 1) {
      setCurrentIdx(currentIdx + 1);
    }
    fetch(`${API}/spaced-repetition/stats`, { headers: headers() }).then((r) => r.json()).then(setStats).catch(() => {});
  }

  const card = cards[currentIdx];

  if (tab === "stats") {
    return (
      <div>
        <div className="page-header">
          <h1>Spaced Repetition Stats</h1>
          <button onClick={() => setTab("review")} style={{ padding: "6px 16px", borderRadius: 6, border: "1px solid var(--chalk-300)", background: "transparent", cursor: "pointer", fontSize: 12 }}>Back to Review</button>
        </div>
        <div className="panel">
          {stats ? (
            <table style={{ width: "100%", fontSize: 13 }}>
              <tbody>
                {Object.entries(stats).map(([key, val]) => (
                  <tr key={key}>
                    <td style={{ padding: "6px 12px", color: "#5b6b64", textTransform: "capitalize" }}>{key.replace(/([A-Z])/g, " $1")}</td>
                    <td style={{ fontWeight: 600, padding: "6px 12px" }}>{String(val)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p style={{ color: "#5b6b64", textAlign: "center", padding: 20 }}>No stats available</p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1>Spaced Repetition</h1>
        <p className="page-subtitle">Flashcard review with SM-2 algorithm</p>
        <button onClick={() => setTab("stats")} style={{ padding: "6px 16px", borderRadius: 6, border: "1px solid var(--chalk-300)", background: "transparent", cursor: "pointer", fontSize: 12 }}>Stats</button>
      </div>

      {stats && (
        <div className="card-grid" style={{ gridTemplateColumns: "repeat(4, 1fr)", marginBottom: 20 }}>
          <div className="card" style={{ textAlign: "center" }}>
            <div style={{ fontSize: 24, fontWeight: 700, color: "var(--amber-600)" }}>{stats.totalCards}</div>
            <p style={{ fontSize: 12 }}>Total</p>
          </div>
          <div className="card" style={{ textAlign: "center" }}>
            <div style={{ fontSize: 24, fontWeight: 700, color: "#3b82f6" }}>{stats.dueCards ?? 0}</div>
            <p style={{ fontSize: 12 }}>Due</p>
          </div>
          <div className="card" style={{ textAlign: "center" }}>
            <div style={{ fontSize: 24, fontWeight: 700, color: "#10b981" }}>{stats.masteredCards ?? 0}</div>
            <p style={{ fontSize: 12 }}>Mastered</p>
          </div>
          <div className="card" style={{ textAlign: "center" }}>
            <div style={{ fontSize: 24, fontWeight: 700, color: "#8b5cf6" }}>{(stats.averageEase ?? 2.5).toFixed(2)}</div>
            <p style={{ fontSize: 12 }}>Avg Ease</p>
          </div>
        </div>
      )}

      <div className="panel" style={{ minHeight: 300, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
        {cards.length === 0 ? (
          <p style={{ color: "#5b6b64", textAlign: "center", padding: 40 }}>No cards due for review. Great job!</p>
        ) : card ? (
          <>
            <div style={{ fontSize: 12, color: "#5b6b64", marginBottom: 8 }}>{currentIdx + 1} of {cards.length}</div>
            <div onClick={() => setFlipped(!flipped)} style={{ width: "100%", maxWidth: 500, minHeight: 200, padding: 32, borderRadius: 12, background: flipped ? "var(--chalk-100)" : "var(--ink-900)", color: flipped ? "var(--ink-900)" : "var(--chalk-100)", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", fontSize: 18, textAlign: "center", lineHeight: 1.6, transition: "all 0.2s" }}>
              {flipped ? card.back : card.front}
            </div>
            <p style={{ fontSize: 11, color: "#5b6b64", marginTop: 8 }}>Click card to flip</p>

            {flipped && (
              <div style={{ marginTop: 20, display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "center" }}>
                {qualityLabels.map((label, i) => (
                  <button key={i} onClick={() => rateCard(i)} style={{ padding: "8px 14px", borderRadius: 6, border: "1px solid var(--chalk-300)", background: "transparent", fontSize: 11, cursor: "pointer", maxWidth: 130 }}>
                    <div style={{ fontWeight: 600 }}>{i}</div>
                    <div style={{ fontSize: 10, color: "#5b6b64" }}>{label}</div>
                  </button>
                ))}
              </div>
            )}
          </>
        ) : null}
      </div>
    </div>
  );
}
