import { useEffect, useRef, useState } from "react"

const SCORE_COLORS = {
  low: { stroke: "var(--score-low)", glow: "rgba(248,113,113,0.2)", soft: "var(--score-low-soft)" },
  medium: { stroke: "var(--score-medium)", glow: "rgba(251,191,36,0.18)", soft: "var(--score-medium-soft)" },
  high: { stroke: "var(--score-high)", glow: "rgba(74,222,128,0.2)", soft: "var(--score-high-soft)" },
}

export function getScoreColors(score) {
  if (score > 75) return SCORE_COLORS.high
  if (score >= 50) return SCORE_COLORS.medium
  return SCORE_COLORS.low
}

function getLabel(score) {
  if (score >= 80) return "Excellent Match"
  if (score >= 65) return "Good Match"
  if (score >= 45) return "Fair Match"
  return "Low Match"
}

export function ScoreRing({ score = 0, size = 200, label = "Overall Fit" }) {
  const [animatedScore, setAnimatedScore] = useState(0)
  const animRef = useRef(null)
  const safeScore = Math.max(0, Math.min(Number(score) || 0, 100))

  const radius = (size - 28) / 2
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (animatedScore / 100) * circumference
  const colors = getScoreColors(safeScore)

  useEffect(() => {
    let start = null
    const duration = 1500
    const animate = (ts) => {
      if (!start) start = ts
      const elapsed = ts - start
      const progress = Math.min(elapsed / duration, 1)
      // ease-out-cubic
      const eased = 1 - Math.pow(1 - progress, 3)
      setAnimatedScore(Math.round(eased * safeScore))
      if (progress < 1) animRef.current = requestAnimationFrame(animate)
    }
    const timeout = setTimeout(() => {
      animRef.current = requestAnimationFrame(animate)
    }, 200)
    return () => {
      clearTimeout(timeout)
      if (animRef.current) cancelAnimationFrame(animRef.current)
    }
  }, [safeScore])

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
      <svg
        width={size}
        height={size}
        className="score-ring-svg"
        style={{ filter: `drop-shadow(0 0 16px ${colors.glow})` }}
      >
        {/* Background track */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--border)"
          strokeWidth={12}
        />
        {/* Progress arc */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={colors.stroke}
          strokeWidth={12}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
        {/* Score text */}
        <text
          x={size / 2}
          y={size / 2 - 6}
          textAnchor="middle"
          fill={colors.stroke}
          fontSize={size * 0.22}
          fontWeight="900"
          fontFamily="Inter, sans-serif"
          letterSpacing="-2"
        >
          {animatedScore}
        </text>
        <text
          x={size / 2}
          y={size / 2 + 18}
          textAnchor="middle"
          fill="var(--text-muted)"
          fontSize={size * 0.07}
          fontWeight="600"
          fontFamily="Inter, sans-serif"
        >
          / 100
        </text>
      </svg>
      <div style={{ textAlign: "center" }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: colors.stroke }}>{getLabel(safeScore)}</div>
        <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 2 }}>{label}</div>
      </div>
    </div>
  )
}

export function MiniScoreBar({ label, score, color, delay = 0 }) {
  const [width, setWidth] = useState(0)
  const safeScore = Math.max(0, Math.min(Number(score) || 0, 100))
  const scoreColor = color || getScoreColors(safeScore).stroke
  useEffect(() => {
    const t = setTimeout(() => setWidth(safeScore), 300 + delay)
    return () => clearTimeout(t)
  }, [safeScore, delay])

  return (
    <div style={{ marginBottom: 14 }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
        <span style={{ fontSize: 13, color: "var(--text-secondary)", fontWeight: 500 }}>{label}</span>
        <span style={{ fontSize: 13, color: scoreColor, fontWeight: 700, fontFamily: "JetBrains Mono, monospace" }}>
          {Math.round(safeScore)}%
        </span>
      </div>
      <div className="progress-bar">
        <div
          className="progress-fill"
          style={{ width: `${width}%`, background: scoreColor }}
        />
      </div>
    </div>
  )
}
