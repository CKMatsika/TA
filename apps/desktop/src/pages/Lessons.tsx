export default function Lessons() {
  return (
    <div className="page">
      <header className="page-header">
        <h1>Scheme of work</h1>
        <p className="page-subtitle">Form 3B — Mathematics — Term 2</p>
      </header>

      <section className="lesson-list">
        {[1, 2, 3].map((week) => (
          <div className="lesson-row" key={week}>
            <span className="lesson-week">Week {week}</span>
            <div className="lesson-body">
              <h4>Linear Equations — Solving for x</h4>
              <p>Objectives: solve single-variable linear equations; apply to word problems.</p>
            </div>
            <button type="button" className="btn-ghost">
              Edit
            </button>
          </div>
        ))}
      </section>
    </div>
  );
}
