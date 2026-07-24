import { useEffect, useState } from "react";
import type { LessonPlan, StudyAidSet, Language } from "@teacher-assistant/shared";
import { api } from "../api";

const DEMO_CLASS_ID = "class-1";

export default function Lessons() {
  const [lessons, setLessons] = useState<LessonPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [studyAids, setStudyAids] = useState<Record<string, StudyAidSet[]>>({});
  const [generatingId, setGeneratingId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  async function loadLessons() {
    setLoading(true);
    setError(null);
    try {
      const result = await api.getLessons(DEMO_CLASS_ID);
      setLessons(result);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadLessons();
  }, []);

  async function createSampleLesson() {
    setError(null);
    try {
      await api.createLesson({
        classId: DEMO_CLASS_ID,
        title: "Linear Equations — Solving for x",
        term: "Term 2",
        week: 1,
        objectives: [
          "Solve single-variable linear equations",
          "Apply linear equations to word problems",
        ],
        activities: ["Worked examples on the board", "Pair practice worksheet"],
        resources: ["Form 3 Mathematics textbook, Chapter 4"],
      });
      await loadLessons();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function generateStudyAids(lessonId: string, language: Language = "en") {
    setGeneratingId(lessonId);
    setError(null);
    try {
      const set = await api.generateStudyAids({ lessonId, language });
      setStudyAids((prev) => ({
        ...prev,
        [lessonId]: [set, ...(prev[lessonId] ?? [])],
      }));
      setExpandedId(lessonId);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setGeneratingId(null);
    }
  }

  return (
    <div className="page">
      <header className="page-header">
        <h1>Scheme of work</h1>
        <p className="page-subtitle">Form 3B — Mathematics — Term 2</p>
      </header>

      {error && <div className="error-banner">{error}</div>}

      {loading ? (
        <p>Loading…</p>
      ) : lessons.length === 0 ? (
        <div className="panel">
          <h3>No lessons yet</h3>
          <p className="panel-hint">
            Create a sample lesson to try generating home-study aids from it.
          </p>
          <button type="button" className="btn-ghost" onClick={createSampleLesson}>
            + Create sample lesson
          </button>
        </div>
      ) : (
        <section className="lesson-list">
          {lessons.map((lesson) => {
            const aids = studyAids[lesson.id] ?? [];
            const latest = aids[0];
            const isExpanded = expandedId === lesson.id;
            return (
              <div key={lesson.id} className="lesson-card">
                <div className="lesson-row">
                  <span className="lesson-week">Wk {lesson.week}</span>
                  <div className="lesson-body">
                    <h4>{lesson.title}</h4>
                    <p>{lesson.objectives.join("; ")}</p>
                  </div>
                  <button
                    type="button"
                    className="btn-ghost"
                    disabled={generatingId === lesson.id}
                    onClick={() => generateStudyAids(lesson.id)}
                  >
                    {generatingId === lesson.id
                      ? "Generating…"
                      : latest
                      ? "Regenerate study aids"
                      : "Generate study aids"}
                  </button>
                  {latest && (
                    <button
                      type="button"
                      className="btn-ghost"
                      onClick={() =>
                        setExpandedId(isExpanded ? null : lesson.id)
                      }
                    >
                      {isExpanded ? "Hide" : "View"}
                    </button>
                  )}
                </div>

                {isExpanded && latest && (
                  <div className="study-aids">
                    <div className="study-aids-block">
                      <h5>Summary for the child</h5>
                      <p>{latest.summary}</p>
                    </div>

                    {latest.glossary.length > 0 && (
                      <div className="study-aids-block">
                        <h5>Key terms</h5>
                        <ul>
                          {latest.glossary.map((g, i) => (
                            <li key={i}>
                              <strong>{g.term}:</strong> {g.definition}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {latest.workedExamples.length > 0 && (
                      <div className="study-aids-block">
                        <h5>Worked examples</h5>
                        {latest.workedExamples.map((ex, i) => (
                          <div key={i} className="worked-example">
                            <strong>{ex.title}</strong>
                            <ol>
                              {ex.steps.map((step, j) => (
                                <li key={j}>{step}</li>
                              ))}
                            </ol>
                          </div>
                        ))}
                      </div>
                    )}

                    {latest.quiz.length > 0 && (
                      <div className="study-aids-block">
                        <h5>Practice quiz</h5>
                        <ol className="quiz-list">
                          {latest.quiz.map((q, i) => (
                            <li key={i}>
                              <p>{q.question}</p>
                              <ul>
                                {q.options.map((opt, j) => (
                                  <li
                                    key={j}
                                    className={opt === q.answer ? "quiz-correct" : ""}
                                  >
                                    {opt}
                                  </li>
                                ))}
                              </ul>
                            </li>
                          ))}
                        </ol>
                      </div>
                    )}

                    <div className="study-aids-block">
                      <h5>Audio script</h5>
                      <p className="panel-hint">{latest.audioScript}</p>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </section>
      )}
    </div>
  );
}
