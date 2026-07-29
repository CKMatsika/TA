import { useState, useEffect, useRef } from "react";

const API = "http://localhost:4000/api/v1/adaptive-learning";
const token = () => localStorage.getItem("token") ?? "";

function headers() { return { Authorization: `Bearer ${token()}`, "Content-Type": "application/json" }; }

export default function KnowledgeMap() {
  const [map, setMap] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    fetch(`${API}/knowledge-map`, { headers: headers() })
      .then((r) => r.json())
      .then((d) => { setMap(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!map || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.scale(dpr, dpr);

    ctx.clearRect(0, 0, w, h);
    const nodes = map.nodes ?? [];
    const edges = map.edges ?? [];

    if (nodes.length === 0) {
      ctx.fillStyle = "#5b6b64";
      ctx.textAlign = "center";
      ctx.font = "14px system-ui";
      ctx.fillText("No knowledge map data available", w / 2, h / 2);
      return;
    }

    const centerX = w / 2;
    const centerY = h / 2;
    const radius = Math.min(w, h) * 0.3;
    const nodePositions: Record<string, { x: number; y: number }> = {};
    nodes.forEach((n: any, i: number) => {
      const angle = (2 * Math.PI * i) / nodes.length - Math.PI / 2;
      nodePositions[n.id] = { x: centerX + radius * Math.cos(angle), y: centerY + radius * Math.sin(angle) };
    });

    // Draw edges
    edges.forEach((e: any) => {
      const src = nodePositions[e.sourceId ?? e.source];
      const tgt = nodePositions[e.targetId ?? e.target];
      if (!src || !tgt) return;
      ctx.beginPath();
      ctx.moveTo(src.x, src.y);
      ctx.lineTo(tgt.x, tgt.y);
      ctx.strokeStyle = "#d0d7de";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      const label = e.relationship ?? e.label ?? "";
      if (label) {
        const mx = (src.x + tgt.x) / 2;
        const my = (src.y + tgt.y) / 2;
        ctx.fillStyle = "#5b6b64";
        ctx.font = "9px system-ui";
        ctx.textAlign = "center";
        ctx.fillText(label, mx, my - 4);
      }
    });

    // Draw nodes
    nodes.forEach((n: any) => {
      const pos = nodePositions[n.id];
      if (!pos) return;
      const strength = n.strength ?? n.confidence ?? 0.5;
      const isStrong = strength >= 0.7;
      const isWeak = strength <= 0.3;
      const color = isStrong ? "#16a34a" : isWeak ? "#ef4444" : "var(--amber-500)";

      ctx.beginPath();
      ctx.arc(pos.x, pos.y, 24, 0, 2 * Math.PI);
      ctx.fillStyle = color;
      ctx.globalAlpha = 0.15;
      ctx.fill();
      ctx.globalAlpha = 1;

      ctx.beginPath();
      ctx.arc(pos.x, pos.y, 18, 0, 2 * Math.PI);
      ctx.fillStyle = color;
      ctx.globalAlpha = 0.6;
      ctx.fill();
      ctx.globalAlpha = 1;

      ctx.fillStyle = "#fff";
      ctx.font = "bold 11px system-ui";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const label = n.label ?? n.name ?? n.id.substring(0, 6);
      ctx.fillText(label, pos.x, pos.y);

      if (n.masteryLevel !== undefined) {
        ctx.fillStyle = "#1e293b";
        ctx.font = "9px system-ui";
        ctx.textBaseline = "top";
        ctx.fillText(`${(n.masteryLevel * 100).toFixed(0)}%`, pos.x, pos.y + 20);
      }
    });
  }, [map]);

  if (loading) return <div className="panel" style={{ textAlign: "center", padding: 48 }}><p style={{ color: "#5b6b64" }}>Loading knowledge map...</p></div>;

  return (
    <div>
      <div className="page-header">
        <h1>Knowledge Map</h1>
        <p className="page-subtitle">Visual overview of your topic mastery</p>
      </div>

      <div className="card-grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", marginBottom: 16 }}>
        <div className="card" style={{ textAlign: "center" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
            <span style={{ width: 12, height: 12, borderRadius: "50%", background: "#16a34a", display: "inline-block" }} />
            <span style={{ fontWeight: 600 }}>Strong</span>
          </div>
          <p style={{ fontSize: 12, color: "#5b6b64" }}>&ge;70%</p>
        </div>
        <div className="card" style={{ textAlign: "center" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
            <span style={{ width: 12, height: 12, borderRadius: "50%", background: "var(--amber-500)", display: "inline-block" }} />
            <span style={{ fontWeight: 600 }}>Learning</span>
          </div>
          <p style={{ fontSize: 12, color: "#5b6b64" }}>31-69%</p>
        </div>
        <div className="card" style={{ textAlign: "center" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
            <span style={{ width: 12, height: 12, borderRadius: "50%", background: "#ef4444", display: "inline-block" }} />
            <span style={{ fontWeight: 600 }}>Weak</span>
          </div>
          <p style={{ fontSize: 12, color: "#5b6b64" }}>&le;30%</p>
        </div>
      </div>

      <div className="panel" style={{ overflow: "hidden" }}>
        <canvas ref={canvasRef} style={{ width: "100%", height: 500, display: "block" }} />
      </div>

      {map?.nodes?.length > 0 && (
        <div className="panel" style={{ marginTop: 16 }}>
          <h3 style={{ fontSize: 14, marginBottom: 12 }}>Topic Details</h3>
          <div style={{ display: "grid", gap: 8 }}>
            {map.nodes.map((n: any) => (
              <div key={n.id} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid var(--chalk-200)", fontSize: 13 }}>
                <span><strong>{n.label ?? n.name}</strong></span>
                <div style={{ display: "flex", gap: 12 }}>
                  <span style={{ color: "#5b6b64" }}>Mastery: {(n.masteryLevel * 100).toFixed(0)}%</span>
                  <span style={{ color: "#5b6b64" }}>Confidence: {(n.confidence * 100).toFixed(0)}%</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
