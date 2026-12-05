import { useState } from "react"

const PERSONAS = {
  frontend: {
    label: "Frontend Engineer",
    score: 88,
    breakdown: [
      { label: "Skills", score: 92, weight: "40%" },
      { label: "Experience", score: 84, weight: "25%" },
      { label: "Projects", score: 90, weight: "20%" },
      { label: "Education", score: 76, weight: "5%" },
      { label: "Semantic", score: 86, weight: "10%" },
    ],
  },
  product: {
    label: "Product Manager",
    score: 84,
    breakdown: [
      { label: "Skills", score: 82, weight: "40%" },
      { label: "Experience", score: 90, weight: "25%" },
      { label: "Projects", score: 86, weight: "20%" },
      { label: "Education", score: 78, weight: "5%" },
      { label: "Semantic", score: 80, weight: "10%" },
    ],
  },
}

export function LiveDiagnosticPreview() {
  const [selectedPersona, setSelectedPersona] = useState("frontend")
  const persona = PERSONAS[selectedPersona]

  return (
    <section className="live-preview card" aria-labelledby="live-preview-title">
      <div className="live-preview-copy">
        <div className="section-label">Live mini-preview · sample data</div>
        <h2 id="live-preview-title">See the score, not just the verdict.</h2>
        <p>Switch roles to explore the weighted signals behind a candidate match.</p>
        <div className="persona-switch" role="group" aria-label="Sample job persona">
          {Object.entries(PERSONAS).map(([id, option]) => (
            <button
              key={id}
              type="button"
              className={selectedPersona === id ? "persona-option active" : "persona-option"}
              aria-pressed={selectedPersona === id}
              onClick={() => setSelectedPersona(id)}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      <div className="live-score-panel" aria-live="polite">
        <div className="live-score-ring" style={{ "--score": `${persona.score}%` }}>
          <div className="live-score-center">
            <strong key={persona.score}>{persona.score}</strong>
            <span>/ 100</span>
          </div>
        </div>
        <div className="live-score-details">
          <div className="live-score-heading">
            <span>{persona.label}</span>
            <span className="sample-tag">DEMO</span>
          </div>
          {persona.breakdown.map((item) => (
            <div className="live-score-row" key={item.label}>
              <div className="live-score-label">
                <span>{item.label}</span>
                <span>{item.weight}</span>
              </div>
              <div className="live-score-track">
                <div className="live-score-fill" style={{ width: `${item.score}%` }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
