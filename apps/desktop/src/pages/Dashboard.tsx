export default function Dashboard() {
  return (
    <div className="page">
      <header className="page-header">
        <h1>Good morning.</h1>
        <p className="page-subtitle">Here's where your classes stand today.</p>
      </header>

      <section className="card-grid">
        <div className="card">
          <span className="card-eyebrow">Today</span>
          <h2>3 classes scheduled</h2>
          <p>Form 3B · Form 4A · Form 2C</p>
        </div>
        <div className="card">
          <span className="card-eyebrow">Notebooks</span>
          <h2>5 active</h2>
          <p>12 sources uploaded across all subjects</p>
        </div>
        <div className="card">
          <span className="card-eyebrow">To mark</span>
          <h2>18 submissions</h2>
          <p>Form 4A — Algebra Quiz 2</p>
        </div>
      </section>

      <section className="panel">
        <h3>Ask your notebooks</h3>
        <p className="panel-hint">
          Ask a question and get an answer grounded in your own uploaded
          sources — with citations back to exactly where it came from.
        </p>
        <div className="ask-box">
          <input
            type="text"
            placeholder="e.g. Summarize the key formulas in Chapter 4 of the Form 3 syllabus"
          />
          <button type="button">Ask</button>
        </div>
      </section>
    </div>
  );
}
