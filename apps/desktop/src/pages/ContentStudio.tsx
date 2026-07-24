import { useState, useEffect } from "react";

const API = "http://localhost:4000/api/v1";

const RESOURCE_TYPES = [
  { key: "LESSON_SUMMARY", label: "Lesson Summary", icon: "S", desc: "Generate a structured summary of the lesson content" },
  { key: "STUDY_GUIDE", label: "Study Guide", icon: "G", desc: "Comprehensive study guide with objectives, examples, and tips" },
  { key: "FAQ", label: "FAQ", icon: "Q", desc: "Frequently asked questions with answers and citations" },
  { key: "BRIEFING_DOCUMENT", label: "Briefing Document", icon: "B", desc: "Formal briefing with background, evidence, and conclusions" },
  { key: "REVISION_NOTES", label: "Revision Notes", icon: "R", desc: "Concise revision notes organised by section" },
  { key: "KEY_TERMS", label: "Key Terms", icon: "K", desc: "Key terminology with definitions and examples" },
  { key: "MISCONCEPTIONS", label: "Misconceptions", icon: "M", desc: "Common misconceptions with corrections and explanations" },
  { key: "EXAM_GUIDE", label: "Exam Guide", icon: "E", desc: "Exam preparation with practice questions and tips" },
  { key: "FLASHCARD_DECK", label: "Flashcards", icon: "F", desc: "Flashcard deck for spaced-repetition study" },
  { key: "QUIZ", label: "Quiz", icon: "Z", desc: "Quiz with multiple question types and scoring" },
  { key: "MIND_MAP", label: "Mind Map", icon: "P", desc: "Interactive mind map with nodes and connections" },
  { key: "AUDIO_OVERVIEW", label: "Audio Overview", icon: "A", desc: "Audio script with chapters and narration" },
  { key: "VIDEO_OVERVIEW", label: "Video Overview", icon: "V", desc: "Video storyboard with scenes and narration" },
];

const STATUS_COLORS: Record<string, string> = {
  DRAFT: "#6b7280",
  GENERATING: "#f59e0b",
  GENERATED: "#3b82f6",
  IN_REVIEW: "#8b5cf6",
  CHANGES_REQUESTED: "#f97316",
  APPROVED: "#10b981",
  PUBLISHED: "#059669",
  ARCHIVED: "#9ca3af",
  FAILED: "#ef4444",
};

export default function ContentStudio() {
  const [resources, setResources] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [selectedSources, setSelectedSources] = useState<string[]>([]);
  const [sources, setSources] = useState<any[]>([]);
  const [generating, setGenerating] = useState(false);
  const [viewMode, setViewMode] = useState<"studio" | "review" | "published">("studio");
  const [selectedResource, setSelectedResource] = useState<any>(null);
  const [notebookId, setNotebookId] = useState("");
  const [notebooks, setNotebooks] = useState<any[]>([]);

  useEffect(() => {
    fetch(`${API}/notebooks`)
      .then((r) => r.json())
      .then((d) => setNotebooks(Array.isArray(d) ? d : d.items ?? []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!notebookId) return;
    fetch(`${API}/source-library?search=`)
      .then((r) => r.json())
      .then((d) => setSources(Array.isArray(d) ? d : d.items ?? []))
      .catch(() => {});
  }, [notebookId]);

  useEffect(() => {
    setLoading(true);
    const params = viewMode === "review" ? "?status=IN_REVIEW" : viewMode === "published" ? "?status=PUBLISHED" : "";
    fetch(`${API}/generated-resources${params}`)
      .then((r) => r.json())
      .then((d) => setResources(Array.isArray(d) ? d : d.items ?? []))
      .catch(() => setResources([]))
      .finally(() => setLoading(false));
  }, [viewMode]);

  async function handleGenerate() {
    if (!selectedType || !title || !notebookId) return;
    setGenerating(true);
    try {
      const typeToEndpoint: Record<string, string> = {
        LESSON_SUMMARY: "generate-summary",
        STUDY_GUIDE: "generate-study-guide",
        FAQ: "generate-faq",
        BRIEFING_DOCUMENT: "generate-briefing",
        REVISION_NOTES: "generate-revision-notes",
        KEY_TERMS: "generate-key-terms",
        MISCONCEPTIONS: "generate-misconceptions",
        EXAM_GUIDE: "generate-exam-guide",
        FLASHCARD_DECK: "generate-flashcards",
        QUIZ: "generate-quiz",
        MIND_MAP: "generate-mind-map",
        AUDIO_OVERVIEW: "generate-audio",
        VIDEO_OVERVIEW: "generate-video",
      };
      const endpoint = typeToEndpoint[selectedType] ?? "generate-summary";
      const res = await fetch(`${API}/studio/${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          notebookId,
          title,
          sourceIds: selectedSources.length > 0 ? selectedSources : sources.slice(0, 3).map((s: any) => s.id),
          creatorId: "demo-teacher",
          language: "en",
          useMock: true,
        }),
      });
      const data = await res.json();
      if (data.id) {
        setResources((prev) => [data, ...prev]);
        setSelectedType(null);
        setTitle("");
      }
    } catch (err) {
      console.error("Generation failed:", err);
    } finally {
      setGenerating(false);
    }
  }

  async function handleAction(id: string, action: string, body?: any) {
    try {
      let url = `${API}/generated-resources/${id}/${action}`;
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reviewerId: "demo-reviewer", publishedById: "demo-reviewer", ...body }),
      });
      const updated = await res.json();
      setResources((prev) => prev.map((r) => (r.id === id ? { ...r, ...updated } : r)));
      if (selectedResource?.id === id) setSelectedResource({ ...selectedResource, ...updated });
    } catch (err) {
      console.error("Action failed:", err);
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1>Content Studio</h1>
        <p className="page-subtitle">Generate, review, and publish AI-powered learning resources</p>
      </div>

      <div style={{ display: "flex", gap: 8, marginBottom: 24 }}>
        {(["studio", "review", "published"] as const).map((mode) => (
          <button
            key={mode}
            className={viewMode === mode ? "btn-ghost" : ""}
            style={{
              padding: "8px 16px",
              borderRadius: 6,
              border: viewMode === mode ? "2px solid var(--ink-900)" : "1px solid var(--chalk-200)",
              background: viewMode === mode ? "var(--ink-900)" : "transparent",
              color: viewMode === mode ? "var(--chalk-100)" : "var(--ink-800)",
              fontWeight: viewMode === mode ? 600 : 400,
              fontSize: 13,
            }}
            onClick={() => { setViewMode(mode); setSelectedResource(null); }}
          >
            {mode === "studio" ? "Studio" : mode === "review" ? "Review Queue" : "Published"}
          </button>
        ))}
      </div>

      {viewMode === "studio" && !selectedResource && (
        <>
          <div className="panel" style={{ marginBottom: 24 }}>
            <h3>Generate New Resource</h3>
            <p className="panel-hint">Select a notebook, choose resource type, and provide a title</p>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 16 }}>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, display: "block", marginBottom: 4 }}>Notebook</label>
                <select
                  value={notebookId}
                  onChange={(e) => setNotebookId(e.target.value)}
                  style={{ width: "100%", padding: "8px 12px", borderRadius: 6, border: "1px solid var(--chalk-200)", fontSize: 13 }}
                >
                  <option value="">Select notebook...</option>
                  {notebooks.map((n: any) => (
                    <option key={n.id} value={n.id}>{n.title}</option>
                  ))}
                </select>
              </div>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, display: "block", marginBottom: 4 }}>Resource Title</label>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Photosynthesis Overview"
                  style={{ width: "100%", padding: "8px 12px", borderRadius: 6, border: "1px solid var(--chalk-200)", fontSize: 13 }}
                />
              </div>
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 16 }}>
              <label style={{ fontSize: 12, fontWeight: 600, width: "100%", marginBottom: 4 }}>Select Sources</label>
              {sources.map((s: any) => (
                <button
                  key={s.id}
                  onClick={() => {
                    setSelectedSources((prev) =>
                      prev.includes(s.id) ? prev.filter((id) => id !== s.id) : [...prev, s.id]
                    );
                  }}
                  style={{
                    padding: "4px 10px",
                    borderRadius: 4,
                    border: selectedSources.includes(s.id) ? "2px solid var(--amber-500)" : "1px solid var(--chalk-200)",
                    background: selectedSources.includes(s.id) ? "rgba(217,154,61,0.1)" : "#fff",
                    fontSize: 12,
                    cursor: "pointer",
                  }}
                >
                  {s.title?.slice(0, 30) ?? s.fileName}
                </button>
              ))}
              {sources.length === 0 && <span style={{ fontSize: 12, color: "#5b6b64" }}>Select a notebook to see sources</span>}
            </div>
          </div>

          <h3 style={{ fontFamily: "var(--font-display)", fontSize: 18, marginBottom: 16 }}>Resource Types</h3>
          <div className="card-grid" style={{ gridTemplateColumns: "repeat(4, 1fr)" }}>
            {RESOURCE_TYPES.map((rt) => (
              <button
                key={rt.key}
                className="card"
                style={{
                  cursor: "pointer",
                  textAlign: "left",
                  borderColor: selectedType === rt.key ? "var(--amber-500)" : undefined,
                  boxShadow: selectedType === rt.key ? "0 0 0 2px rgba(217,154,61,0.3)" : undefined,
                }}
                onClick={() => setSelectedType(rt.key)}
              >
                <div className="card-eyebrow">{rt.icon}</div>
                <h2 style={{ fontSize: 15 }}>{rt.label}</h2>
                <p>{rt.desc}</p>
              </button>
            ))}
          </div>

          {selectedType && (
            <div style={{ position: "sticky", bottom: 0, background: "var(--chalk-100)", padding: "16px 0", borderTop: "1px solid var(--chalk-200)", display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <button className="btn-ghost" onClick={() => setSelectedType(null)}>Cancel</button>
              <button
                onClick={handleGenerate}
                disabled={generating || !title || !notebookId}
                style={{
                  padding: "10px 24px",
                  borderRadius: 8,
                  border: "none",
                  background: generating ? "#9ca3af" : "var(--ink-900)",
                  color: "var(--chalk-100)",
                  fontWeight: 600,
                  fontSize: 14,
                  cursor: generating ? "not-allowed" : "pointer",
                }}
              >
                {generating ? "Generating..." : `Generate ${RESOURCE_TYPES.find((r) => r.key === selectedType)?.label}`}
              </button>
            </div>
          )}
        </>
      )}

      {(viewMode !== "studio" || selectedResource) && selectedResource && (
        <ResourceDetail resource={selectedResource} onBack={() => setSelectedResource(null)} onAction={handleAction} />
      )}

      {(viewMode !== "studio" || selectedResource) && !selectedResource && (
        <div>
          {loading ? (
            <p style={{ color: "#5b6b64" }}>Loading...</p>
          ) : resources.length === 0 ? (
            <div className="panel" style={{ textAlign: "center", padding: 48 }}>
              <p style={{ color: "#5b6b64", fontSize: 14 }}>
                {viewMode === "review" ? "No resources pending review" : viewMode === "published" ? "No published resources yet" : "No resources yet"}
              </p>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {resources.map((r: any) => (
                <div key={r.id} className="lesson-row" style={{ cursor: "pointer" }} onClick={() => setSelectedResource(r)}>
                  <div style={{ width: 36, height: 36, borderRadius: 8, background: STATUS_COLORS[r.status] ?? "#9ca3af", display: "grid", placeItems: "center", color: "#fff", fontSize: 12, fontWeight: 700 }}>
                    {RESOURCE_TYPES.find((rt) => rt.key === r.resourceType)?.icon ?? "R"}
                  </div>
                  <div className="lesson-body">
                    <h4>{r.title}</h4>
                    <p>{r.resourceType?.replace(/_/g, " ")} &middot; v{r.version} &middot; {r.status}</p>
                  </div>
                  <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                    <span style={{ fontSize: 11, padding: "2px 8px", borderRadius: 4, background: STATUS_COLORS[r.status] ?? "#9ca3af", color: "#fff" }}>
                      {r.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function ResourceDetail({ resource, onBack, onAction }: { resource: any; onBack: () => void; onAction: (id: string, action: string, body?: any) => void }) {
  const [content, setContent] = useState("");
  const parsed = (() => { try { return JSON.parse(resource.contentJson ?? "{}"); } catch { return {}; } })();

  useEffect(() => {
    setContent(resource.contentJson ?? "{}");
  }, [resource]);

  return (
    <div>
      <button className="btn-ghost" onClick={onBack} style={{ marginBottom: 16 }}>&larr; Back to list</button>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 300px", gap: 24 }}>
        <div className="panel">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16 }}>
            <div>
              <h3>{resource.title}</h3>
              <p className="panel-hint">{resource.resourceType?.replace(/_/g, " ")} &middot; Version {resource.version}</p>
            </div>
            <span style={{ fontSize: 11, padding: "2px 8px", borderRadius: 4, background: STATUS_COLORS[resource.status] ?? "#9ca3af", color: "#fff" }}>
              {resource.status}
            </span>
          </div>

          {parsed.briefSummary && (
            <div style={{ marginBottom: 16 }}>
              <h5 style={{ fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Brief Summary</h5>
              <p style={{ fontSize: 13, lineHeight: 1.6 }}>{parsed.briefSummary}</p>
            </div>
          )}
          {parsed.detailedSummary && (
            <div style={{ marginBottom: 16 }}>
              <h5 style={{ fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Detailed Summary</h5>
              <p style={{ fontSize: 13, lineHeight: 1.6 }}>{parsed.detailedSummary}</p>
            </div>
          )}
          {parsed.summary && (
            <div style={{ marginBottom: 16 }}>
              <h5 style={{ fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Summary</h5>
              <p style={{ fontSize: 13, lineHeight: 1.6 }}>{parsed.summary}</p>
            </div>
          )}
          {Array.isArray(parsed.keyPoints) && parsed.keyPoints.length > 0 && (
            <div style={{ marginBottom: 16 }}>
              <h5 style={{ fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Key Points</h5>
              <ul style={{ margin: 0, paddingLeft: 20, fontSize: 13 }}>{parsed.keyPoints.map((p: string, i: number) => <li key={i} style={{ marginBottom: 4 }}>{p}</li>)}</ul>
            </div>
          )}
          {Array.isArray(parsed.items) && parsed.items.length > 0 && (
            <div style={{ marginBottom: 16 }}>
              <h5 style={{ fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Items</h5>
              {parsed.items.map((item: any, i: number) => (
                <div key={i} style={{ marginBottom: 12, padding: 12, background: "var(--chalk-100)", borderRadius: 6 }}>
                  <p style={{ fontWeight: 600, fontSize: 13, margin: "0 0 4px" }}>{item.question ?? item.term ?? `Item ${i + 1}`}</p>
                  <p style={{ fontSize: 13, margin: 0, color: "#3c4a45" }}>{item.answer ?? item.definition ?? ""}</p>
                </div>
              ))}
            </div>
          )}
          {Array.isArray(parsed.terms) && parsed.terms.length > 0 && (
            <div style={{ marginBottom: 16 }}>
              <h5 style={{ fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Terms</h5>
              {parsed.terms.map((t: any, i: number) => (
                <div key={i} style={{ marginBottom: 8 }}>
                  <strong style={{ fontSize: 13 }}>{t.term}:</strong> <span style={{ fontSize: 13 }}>{t.definition}</span>
                </div>
              ))}
            </div>
          )}
          {Array.isArray(parsed.sections) && parsed.sections.length > 0 && (
            <div style={{ marginBottom: 16 }}>
              <h5 style={{ fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Sections</h5>
              {parsed.sections.map((s: any, i: number) => (
                <div key={i} style={{ marginBottom: 12 }}>
                  <h6 style={{ fontSize: 13, fontWeight: 600, margin: "0 0 4px" }}>{s.heading ?? s.title ?? `Section ${i + 1}`}</h6>
                  <p style={{ fontSize: 13, margin: 0, lineHeight: 1.6 }}>{s.content}</p>
                </div>
              ))}
            </div>
          )}
          {Array.isArray(parsed.practiceQuestions) && (
            <div style={{ marginBottom: 16 }}>
              <h5 style={{ fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Practice Questions</h5>
              {parsed.practiceQuestions.map((q: any, i: number) => (
                <div key={i} style={{ marginBottom: 8, padding: 12, background: "var(--chalk-100)", borderRadius: 6 }}>
                  <p style={{ fontWeight: 600, fontSize: 13, margin: "0 0 4px" }}>{q.question ?? q.text}</p>
                  <p style={{ fontSize: 13, margin: 0, color: "#3c4a45" }}>Answer: {q.answer ?? q.correctAnswer} {q.marks ? `(${q.marks} marks)` : ""}</p>
                </div>
              ))}
            </div>
          )}
          {Array.isArray(parsed.cards) && (
            <div style={{ marginBottom: 16 }}>
              <h5 style={{ fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Flashcards ({parsed.cards.length})</h5>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                {parsed.cards.slice(0, 6).map((c: any, i: number) => (
                  <div key={i} style={{ padding: 12, background: "var(--chalk-100)", borderRadius: 6, borderLeft: "3px solid var(--amber-500)" }}>
                    <p style={{ fontWeight: 600, fontSize: 12, margin: "0 0 4px" }}>{c.front}</p>
                    <p style={{ fontSize: 12, margin: 0, color: "#5b6b64" }}>{c.back}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
          {Array.isArray(parsed.questions) && (
            <div style={{ marginBottom: 16 }}>
              <h5 style={{ fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Questions ({parsed.questions.length})</h5>
              {parsed.questions.slice(0, 5).map((q: any, i: number) => (
                <div key={i} style={{ marginBottom: 8, padding: 12, background: "var(--chalk-100)", borderRadius: 6 }}>
                  <p style={{ fontWeight: 600, fontSize: 13, margin: "0 0 4px" }}>{q.text}</p>
                  {Array.isArray(q.options) && (
                    <div style={{ marginTop: 4 }}>{q.options.map((o: string, j: number) => (
                      <p key={j} style={{ fontSize: 12, margin: "2px 0", color: o === q.correctAnswer ? "#059669" : "#3c4a45" }}>{o} {o === q.correctAnswer ? "✓" : ""}</p>
                    ))}</div>
                  )}
                </div>
              ))}
            </div>
          )}

          <div style={{ borderTop: "1px solid var(--chalk-200)", paddingTop: 16, marginTop: 16 }}>
            <h5 style={{ fontSize: 12, fontWeight: 600, marginBottom: 8, color: "#5b6b64" }}>JSON Content (editable)</h5>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              style={{ width: "100%", minHeight: 200, fontFamily: "var(--font-mono)", fontSize: 11, padding: 12, borderRadius: 6, border: "1px solid var(--chalk-200)", resize: "vertical" }}
            />
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div className="panel">
            <h3 style={{ fontSize: 14 }}>Actions</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 12 }}>
              {resource.status === "DRAFT" && (
                <button onClick={() => onAction(resource.id, "submit-review")} style={{ padding: "8px 12px", borderRadius: 6, border: "1px solid var(--amber-500)", background: "transparent", fontWeight: 600, fontSize: 13 }}>
                  Submit for Review
                </button>
              )}
              {resource.status === "IN_REVIEW" && (
                <>
                  <button onClick={() => onAction(resource.id, "approve")} style={{ padding: "8px 12px", borderRadius: 6, border: "none", background: "#059669", color: "#fff", fontWeight: 600, fontSize: 13 }}>
                    Approve
                  </button>
                  <button onClick={() => onAction(resource.id, "request-changes", { comment: "Please revise" })} style={{ padding: "8px 12px", borderRadius: 6, border: "1px solid #f97316", background: "transparent", fontWeight: 600, fontSize: 13 }}>
                    Request Changes
                  </button>
                  <button onClick={() => onAction(resource.id, "reject", { comment: "Not suitable" })} style={{ padding: "8px 12px", borderRadius: 6, border: "1px solid #ef4444", background: "transparent", fontWeight: 600, fontSize: 13, color: "#ef4444" }}>
                    Reject
                  </button>
                </>
              )}
              {resource.status === "APPROVED" && (
                <button onClick={() => onAction(resource.id, "publish")} style={{ padding: "8px 12px", borderRadius: 6, border: "none", background: "var(--ink-900)", color: "var(--chalk-100)", fontWeight: 600, fontSize: 13 }}>
                  Publish
                </button>
              )}
              {resource.status === "PUBLISHED" && (
                <button onClick={() => onAction(resource.id, "archive")} style={{ padding: "8px 12px", borderRadius: 6, border: "1px solid #9ca3af", background: "transparent", fontWeight: 600, fontSize: 13 }}>
                  Archive
                </button>
              )}
            </div>
          </div>

          <div className="panel">
            <h3 style={{ fontSize: 14 }}>Details</h3>
            <div style={{ fontSize: 12, color: "#5b6b64", marginTop: 8 }}>
              <p><strong>Type:</strong> {resource.resourceType?.replace(/_/g, " ")}</p>
              <p><strong>Version:</strong> {resource.version}</p>
              <p><strong>Review Status:</strong> {resource.reviewStatus}</p>
              <p><strong>Publication:</strong> {resource.publicationStatus}</p>
              <p><strong>Created:</strong> {new Date(resource.createdAt).toLocaleDateString()}</p>
              {resource.publishedAt && <p><strong>Published:</strong> {new Date(resource.publishedAt).toLocaleDateString()}</p>}
              {resource.aiProvider && <p><strong>AI Provider:</strong> {resource.aiProvider}</p>}
            </div>
          </div>

          {(resource.citations?.length > 0) && (
            <div className="panel">
              <h3 style={{ fontSize: 14 }}>Citations</h3>
              <div style={{ marginTop: 8 }}>
                {resource.citations.map((c: any, i: number) => (
                  <div key={i} style={{ fontSize: 12, padding: 8, background: "var(--chalk-100)", borderRadius: 4, marginBottom: 4 }}>
                    <p style={{ margin: 0, fontStyle: "italic" }}>"{c.excerpt}"</p>
                    {c.pageNumber && <p style={{ margin: "2px 0 0", color: "#5b6b64" }}>Page {c.pageNumber}</p>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {(resource.reviews?.length > 0) && (
            <div className="panel">
              <h3 style={{ fontSize: 14 }}>Review History</h3>
              <div style={{ marginTop: 8 }}>
                {resource.reviews.map((rev: any, i: number) => (
                  <div key={i} style={{ fontSize: 12, padding: 8, background: "var(--chalk-100)", borderRadius: 4, marginBottom: 4 }}>
                    <p style={{ margin: 0, fontWeight: 600 }}>{rev.status}</p>
                    {rev.comment && <p style={{ margin: "4px 0 0", color: "#3c4a45" }}>{rev.comment}</p>}
                    <p style={{ margin: "2px 0 0", color: "#5b6b64" }}>{new Date(rev.createdAt).toLocaleString()}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {resource.versions?.length > 0 && (
            <div className="panel">
              <h3 style={{ fontSize: 14 }}>Version History</h3>
              <div style={{ marginTop: 8 }}>
                {resource.versions.map((v: any, i: number) => (
                  <div key={i} style={{ fontSize: 12, padding: 8, background: "var(--chalk-100)", borderRadius: 4, marginBottom: 4 }}>
                    <p style={{ margin: 0, fontWeight: 600 }}>v{v.version}{v.changeNote ? ` — ${v.changeNote}` : ""}</p>
                    <p style={{ margin: "2px 0 0", color: "#5b6b64" }}>{new Date(v.createdAt).toLocaleString()}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
