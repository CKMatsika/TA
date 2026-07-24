import { useState, useEffect } from "react";

const API = "http://localhost:4000/api/v1";

const TAB_CONFIG: Array<{ key: string; label: string; icon: string; resourceType: string }> = [
  { key: "summary", label: "Summary", icon: "S", resourceType: "LESSON_SUMMARY" },
  { key: "study-guide", label: "Study Guide", icon: "G", resourceType: "STUDY_GUIDE" },
  { key: "faq", label: "FAQ", icon: "Q", resourceType: "FAQ" },
  { key: "revision-notes", label: "Revision", icon: "R", resourceType: "REVISION_NOTES" },
  { key: "flashcards", label: "Flashcards", icon: "F", resourceType: "FLASHCARD_DECK" },
  { key: "quiz", label: "Quiz", icon: "Z", resourceType: "QUIZ" },
  { key: "mindmap", label: "Mind Map", icon: "P", resourceType: "MIND_MAP" },
  { key: "audio", label: "Audio", icon: "A", resourceType: "AUDIO_OVERVIEW" },
  { key: "video", label: "Video", icon: "V", resourceType: "VIDEO_OVERVIEW" },
  { key: "key-terms", label: "Key Terms", icon: "K", resourceType: "KEY_TERMS" },
  { key: "exam-guide", label: "Exam Guide", icon: "E", resourceType: "EXAM_GUIDE" },
  { key: "sources", label: "Sources", icon: "Src", resourceType: "__sources__" },
];

export default function StudentResources({ lessonId }: { lessonId?: string }) {
  const [resources, setResources] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<string>("summary");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!lessonId) return;
    setLoading(true);
    fetch(`${API}/generated-resources/published/lesson/${lessonId}`)
      .then((r) => r.json())
      .then((d) => setResources(Array.isArray(d) ? d : []))
      .catch(() => setResources([]))
      .finally(() => setLoading(false));
  }, [lessonId]);

  const availableTabs = TAB_CONFIG.filter((tab) => {
    if (tab.resourceType === "__sources__") return true;
    return resources.some((r) => r.resourceType === tab.resourceType);
  });

  const activeResource = resources.find((r) => r.resourceType === TAB_CONFIG.find((t) => t.key === activeTab)?.resourceType);
  const parsed = activeResource ? (() => { try { return JSON.parse(activeResource.contentJson ?? "{}"); } catch { return {}; } })() : {};

  if (loading) return <div className="panel" style={{ textAlign: "center", padding: 48 }}><p style={{ color: "#5b6b64" }}>Loading resources...</p></div>;
  if (!lessonId) return <div className="panel" style={{ textAlign: "center", padding: 48 }}><p style={{ color: "#5b6b64" }}>Select a lesson to view resources</p></div>;

  return (
    <div>
      <div className="page-header">
        <h1>Lesson Resources</h1>
        <p className="page-subtitle">Published learning resources for this lesson</p>
      </div>

      {availableTabs.length === 0 ? (
        <div className="panel" style={{ textAlign: "center", padding: 48 }}>
          <p style={{ color: "#5b6b64", fontSize: 14 }}>No published resources available for this lesson yet.</p>
        </div>
      ) : (
        <>
          <div style={{ display: "flex", gap: 4, marginBottom: 24, flexWrap: "wrap" }}>
            {availableTabs.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                style={{
                  padding: "6px 14px",
                  borderRadius: 6,
                  border: activeTab === tab.key ? "2px solid var(--ink-900)" : "1px solid var(--chalk-200)",
                  background: activeTab === tab.key ? "var(--ink-900)" : "#fff",
                  color: activeTab === tab.key ? "var(--chalk-100)" : "var(--ink-800)",
                  fontWeight: activeTab === tab.key ? 600 : 400,
                  fontSize: 13,
                  cursor: "pointer",
                }}
              >
                {tab.icon} {tab.label}
              </button>
            ))}
          </div>

          <div className="panel">
            {activeResource ? (
              <ResourceContent resource={activeResource} parsed={parsed} />
            ) : (
              <div style={{ textAlign: "center", padding: 48 }}>
                <p style={{ color: "#5b6b64" }}>No {TAB_CONFIG.find((t) => t.key === activeTab)?.label} available</p>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

function ResourceContent({ resource, parsed }: { resource: any; parsed: any }) {
  return (
    <div>
      <h3 style={{ fontFamily: "var(--font-display)", marginBottom: 4 }}>{parsed.title ?? resource.title}</h3>
      <p style={{ fontSize: 12, color: "#5b6b64", marginBottom: 24 }}>
        {resource.resourceType?.replace(/_/g, " ")} &middot; Published {new Date(resource.publishedAt ?? resource.createdAt).toLocaleDateString()}
      </p>

      {parsed.briefSummary && (
        <div style={{ marginBottom: 20 }}>
          <h5 style={{ fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Overview</h5>
          <p style={{ fontSize: 13, lineHeight: 1.7 }}>{parsed.briefSummary}</p>
        </div>
      )}

      {parsed.detailedSummary && (
        <div style={{ marginBottom: 20 }}>
          <h5 style={{ fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Detailed Summary</h5>
          <p style={{ fontSize: 13, lineHeight: 1.7 }}>{parsed.detailedSummary}</p>
        </div>
      )}

      {parsed.introduction && (
        <div style={{ marginBottom: 20 }}>
          <h5 style={{ fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Introduction</h5>
          <p style={{ fontSize: 13, lineHeight: 1.7 }}>{parsed.introduction}</p>
        </div>
      )}

      {parsed.mainExplanation && (
        <div style={{ marginBottom: 20 }}>
          <h5 style={{ fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Main Content</h5>
          <p style={{ fontSize: 13, lineHeight: 1.7 }}>{parsed.mainExplanation}</p>
        </div>
      )}

      {parsed.summary && !parsed.briefSummary && (
        <div style={{ marginBottom: 20 }}>
          <h5 style={{ fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Summary</h5>
          <p style={{ fontSize: 13, lineHeight: 1.7 }}>{parsed.summary}</p>
        </div>
      )}

      {Array.isArray(parsed.keyPoints) && parsed.keyPoints.length > 0 && (
        <div style={{ marginBottom: 20 }}>
          <h5 style={{ fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Key Points</h5>
          <ul style={{ margin: 0, paddingLeft: 20, fontSize: 13, lineHeight: 1.7 }}>
            {parsed.keyPoints.map((p: string, i: number) => <li key={i}>{p}</li>)}
          </ul>
        </div>
      )}

      {Array.isArray(parsed.definitions) && parsed.definitions.length > 0 && (
        <div style={{ marginBottom: 20 }}>
          <h5 style={{ fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Definitions</h5>
          {parsed.definitions.map((d: any, i: number) => (
            <div key={i} style={{ marginBottom: 8, padding: "10px 14px", background: "var(--chalk-100)", borderRadius: 6, borderLeft: "3px solid var(--amber-500)" }}>
              <strong style={{ fontSize: 13 }}>{d.term}:</strong> <span style={{ fontSize: 13 }}>{d.definition}</span>
            </div>
          ))}
        </div>
      )}

      {Array.isArray(parsed.items) && parsed.items.length > 0 && (
        <div style={{ marginBottom: 20 }}>
          <h5 style={{ fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Questions & Answers</h5>
          {parsed.items.map((item: any, i: number) => (
            <div key={i} style={{ marginBottom: 12, padding: "12px 14px", background: "var(--chalk-100)", borderRadius: 6 }}>
              <p style={{ fontWeight: 600, fontSize: 13, margin: "0 0 6px" }}>Q{i + 1}: {item.question ?? item.term}</p>
              <p style={{ fontSize: 13, margin: 0, color: "#3c4a45", lineHeight: 1.6 }}>A: {item.answer ?? item.definition}</p>
            </div>
          ))}
        </div>
      )}

      {Array.isArray(parsed.terms) && parsed.terms.length > 0 && (
        <div style={{ marginBottom: 20 }}>
          <h5 style={{ fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Key Terms</h5>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            {parsed.terms.map((t: any, i: number) => (
              <div key={i} style={{ padding: 12, background: "var(--chalk-100)", borderRadius: 6 }}>
                <p style={{ fontWeight: 600, fontSize: 13, margin: "0 0 4px" }}>{t.term}</p>
                <p style={{ fontSize: 12, margin: 0, color: "#3c4a45" }}>{t.definition}</p>
                {t.example && <p style={{ fontSize: 12, margin: "4px 0 0", color: "#5b6b64", fontStyle: "italic" }}>e.g. {t.example}</p>}
              </div>
            ))}
          </div>
        </div>
      )}

      {Array.isArray(parsed.sections) && parsed.sections.length > 0 && (
        <div style={{ marginBottom: 20 }}>
          {parsed.sections.map((s: any, i: number) => (
            <div key={i} style={{ marginBottom: 16 }}>
              <h5 style={{ fontSize: 14, fontWeight: 600, marginBottom: 6 }}>{s.heading ?? s.title ?? `Section ${i + 1}`}</h5>
              <p style={{ fontSize: 13, lineHeight: 1.7 }}>{s.content}</p>
              {Array.isArray(s.keyPoints) && s.keyPoints.length > 0 && (
                <ul style={{ margin: "8px 0 0", paddingLeft: 20, fontSize: 13 }}>
                  {s.keyPoints.map((kp: string, j: number) => <li key={j}>{kp}</li>)}
                </ul>
              )}
            </div>
          ))}
        </div>
      )}

      {Array.isArray(parsed.cards) && parsed.cards.length > 0 && (
        <div style={{ marginBottom: 20 }}>
          <h5 style={{ fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Flashcards ({parsed.cards.length})</h5>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
            {parsed.cards.map((c: any, i: number) => (
              <div key={i} style={{ padding: 14, background: "var(--chalk-100)", borderRadius: 8, borderLeft: "3px solid var(--amber-500)" }}>
                <p style={{ fontWeight: 600, fontSize: 12, margin: "0 0 6px" }}>{c.front}</p>
                <p style={{ fontSize: 12, margin: 0, color: "#5b6b64" }}>{c.back}</p>
                {c.hint && <p style={{ fontSize: 11, margin: "4px 0 0", color: "var(--amber-600)", fontStyle: "italic" }}>Hint: {c.hint}</p>}
              </div>
            ))}
          </div>
        </div>
      )}

      {Array.isArray(parsed.questions) && parsed.questions.length > 0 && (
        <div style={{ marginBottom: 20 }}>
          <h5 style={{ fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Practice Questions ({parsed.questions.length})</h5>
          {parsed.questions.map((q: any, i: number) => (
            <div key={i} style={{ marginBottom: 12, padding: 14, background: "var(--chalk-100)", borderRadius: 6 }}>
              <p style={{ fontWeight: 600, fontSize: 13, margin: "0 0 8px" }}>{i + 1}. {q.text} {q.marks ? `(${q.marks} marks)` : ""}</p>
              {Array.isArray(q.options) && q.options.map((o: string, j: number) => (
                <p key={j} style={{ fontSize: 12, margin: "2px 0 2px 16px", color: "#3c4a45" }}>
                  {String.fromCharCode(65 + j)}. {o} {o === q.correctAnswer ? "✓" : ""}
                </p>
              ))}
            </div>
          ))}
        </div>
      )}

      {Array.isArray(parsed.examTips) && parsed.examTips.length > 0 && (
        <div style={{ marginBottom: 20 }}>
          <h5 style={{ fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Exam Tips</h5>
          <ul style={{ margin: 0, paddingLeft: 20, fontSize: 13, lineHeight: 1.7 }}>
            {parsed.examTips.map((tip: string, i: number) => <li key={i}>{tip}</li>)}
          </ul>
        </div>
      )}

      {Array.isArray(parsed.misconceptions) && parsed.misconceptions.length > 0 && (
        <div style={{ marginBottom: 20 }}>
          <h5 style={{ fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Common Misconceptions</h5>
          {parsed.misconceptions.map((m: any, i: number) => (
            <div key={i} style={{ marginBottom: 10, padding: 12, background: "#fdecea", borderRadius: 6, borderLeft: "3px solid #ef4444" }}>
              <p style={{ fontWeight: 600, fontSize: 12, margin: "0 0 4px", color: "#7a2c22" }}>Myth: {m.statement}</p>
              <p style={{ fontSize: 12, margin: 0, color: "#059669" }}>Correction: {m.correction}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
