export default function Notebook() {
  return (
    <div className="page">
      <header className="page-header">
        <h1>Form 3B — Mathematics</h1>
        <p className="page-subtitle">4 sources · Last updated today</p>
      </header>

      <div className="notebook-layout">
        <section className="notebook-sources">
          <div className="notebook-sources-head">
            <h3>Sources</h3>
            <button type="button" className="btn-ghost">
              + Add source
            </button>
          </div>
          <ul className="source-list">
            <li className="source-item">
              <span className="source-icon">PDF</span>
              Form 3 Mathematics Syllabus
            </li>
            <li className="source-item">
              <span className="source-icon">PDF</span>
              2024 Past Paper — Paper 1
            </li>
            <li className="source-item">
              <span className="source-icon">DOC</span>
              Algebra Notes — Term 2
            </li>
            <li className="source-item">
              <span className="source-icon">PDF</span>
              Marking Scheme — Quiz 2
            </li>
          </ul>
        </section>

        <section className="notebook-generate">
          <h3>Generate from these sources</h3>
          <div className="generate-grid">
            <button type="button" className="generate-tile">
              Summary
            </button>
            <button type="button" className="generate-tile">
              Quiz
            </button>
            <button type="button" className="generate-tile">
              Worksheet
            </button>
            <button type="button" className="generate-tile">
              Study guide
            </button>
            <button type="button" className="generate-tile">
              Audio overview
            </button>
          </div>

          <h3 className="mt">Ask a question</h3>
          <div className="ask-box">
            <input type="text" placeholder="What does this notebook say about..." />
            <button type="button">Ask</button>
          </div>
          <p className="panel-hint">
            Answers are generated only from the sources listed on the left,
            with citations back to the exact source.
          </p>
        </section>
      </div>
    </div>
  );
}
