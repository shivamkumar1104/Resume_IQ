const TYPE_CONFIG = {
  CRITICAL_SKILL: { icon: "!", color: "var(--palette-amber-hover)", bg: "var(--accent-amber-soft)", border: "var(--palette-amber-hover)", cls: "rec-critical", label: "Critical Skill Gap" },
  ACTION_VERB:    { icon: "↗", color: "var(--palette-amber-hover)", bg: "var(--accent-amber-soft)", border: "var(--palette-amber-hover)", cls: "rec-action",   label: "Action Verbs" },
  QUANTIFICATION: { icon: "%", color: "var(--palette-cyan)", bg: "var(--accent-cyan-soft)", border: "var(--palette-cyan)", cls: "rec-quant",   label: "Quantification" },
  FORMATTING:     { icon: "✓", color: "var(--palette-cyan)", bg: "var(--accent-cyan-soft)", border: "var(--palette-cyan)", cls: "rec-format",  label: "ATS Formatting" },
}

export function RecommendationCard({ type, title, description, suggestion, index }) {
  const cfg = TYPE_CONFIG[type] || TYPE_CONFIG.FORMATTING
  return (
    <div
      className={`card fade-in-up`}
      style={{
        padding: "20px 20px 20px 24px",
        animationDelay: `${index * 0.08}s`,
        borderLeft: `3px solid ${cfg.border}`,
        background: cfg.bg,
      }}
    >
      <div style={{ display: "flex", alignItems: "flex-start", gap: 14 }}>
        <div style={{
          width: 38, height: 38, borderRadius: 10,
          background: cfg.bg,
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: 18, flexShrink: 0
        }}>
          {cfg.icon}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6, flexWrap: "wrap" }}>
            <span style={{ fontSize: 14, fontWeight: 700, color: "var(--text-primary)" }}>{title}</span>
            <span style={{
              fontSize: 10, fontWeight: 700, color: cfg.color,
              background: cfg.bg, border: `1px solid ${cfg.border}`,
              padding: "2px 8px", borderRadius: 20, textTransform: "uppercase", letterSpacing: "0.05em"
            }}>{cfg.label}</span>
          </div>
          <p style={{ fontSize: 13, color: "var(--text-secondary)", marginBottom: 10, lineHeight: 1.6 }}>
            {description}
          </p>
          <div style={{
            fontSize: 13, color: "var(--text-primary)", lineHeight: 1.6,
            background: "var(--bg-soft)", borderRadius: 8,
            padding: "10px 14px",
            borderLeft: `2px solid ${cfg.border}`
          }}>
            <span style={{ color: cfg.color, fontWeight: 700, marginRight: 6 }}>→</span>
            {suggestion}
          </div>
        </div>
      </div>
    </div>
  )
}
