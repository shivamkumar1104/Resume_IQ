export function ProgressSteps({ steps, currentStep, progress }) {
  return (
    <div style={{ width: "100%", maxWidth: 520, margin: "0 auto" }}>
      {/* Progress bar */}
      <div className="progress-bar" style={{ height: 4, marginBottom: 32 }}>
        <div className="progress-fill" style={{
          width: `${progress}%`,
          background: "linear-gradient(90deg, #38BDF8, #F59E0B)"
        }} />
      </div>
      {/* Steps */}
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        {steps.map((step, i) => {
          const isDone    = i < currentStep
          const isCurrent = i === currentStep
          const isPending = i > currentStep
          return (
            <div
              key={step.id}
              style={{
                display: "flex", alignItems: "center", gap: 16,
                opacity: isPending ? 0.35 : 1,
                transition: "opacity 0.3s"
              }}
            >
              {/* Icon circle */}
              <div style={{
                width: 40, height: 40, borderRadius: "50%", flexShrink: 0,
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 18,
                background: isDone
                  ? "rgba(56,189,248,0.12)"
                  : isCurrent
                  ? "rgba(245,158,11,0.12)"
                  : "var(--bg-panel)",
                border: isDone
                  ? "2px solid rgba(56,189,248,0.36)"
                  : isCurrent
                  ? "2px solid rgba(245,158,11,0.5)"
                  : "2px solid var(--border)",
                transition: "all 0.4s"
              }}>
                {isDone ? "✓" : step.icon}
              </div>
              {/* Label */}
              <div>
                <div style={{
                  fontSize: 14, fontWeight: isCurrent ? 700 : 500,
                  color: isDone ? "var(--text-primary)" : isCurrent ? "var(--accent-primary)" : "var(--text-muted)",
                  transition: "color 0.3s"
                }}>
                  {step.label}
                </div>
                {isCurrent && (
                  <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 2 }}>
                    <span className="pulse-dot" style={{ display: "inline-block", width: 6, height: 6, background: "var(--accent-primary)", borderRadius: "50%", marginRight: 6 }} />
                    Processing…
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
