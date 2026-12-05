export function ProgressSteps({ steps, currentStep, progress }) {
  return (
    <div style={{ width: "100%", maxWidth: 520, margin: "0 auto" }}>
      {/* Progress bar */}
      <div className="progress-bar" style={{ height: 4, marginBottom: 32 }}>
        <div className="progress-fill" style={{
          width: `${progress}%`,
          background: "linear-gradient(90deg, #168db5, #64cef5)"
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
                  ? "rgba(100,206,245,0.35)"
                  : isCurrent
                  ? "rgba(100,206,245,0.2)"
                  : "rgba(232,248,253,0.75)",
                border: isDone
                  ? "2px solid rgba(0,0,0,0.35)"
                  : isCurrent
                  ? "2px solid rgba(22,141,181,0.56)"
                  : "2px solid rgba(0,0,0,0.14)",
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
