import { useEffect, useRef, useState } from "react"
import { LiveDiagnosticPreview } from "./LiveDiagnosticPreview.jsx"
import { ThemeToggle } from "./ThemeToggle.jsx"

const VALUE_PROPOSITIONS = [
  "Beyond Keyword Matching",
  "Built for Explainable Hiring",
  "Zero-Hallucination Scoring",
]

const FEATURES = [
  {
    icon: "▥",
    title: "Explainable Match Scoring",
    desc: "Every score is traceable: skills 40%, experience 25%, projects 20%, education 5%, semantic fit 10%.",
    visual: "score",
    wide: true,
  },
  {
    icon: "⌕",
    title: "Full ATS Diagnostics",
    desc: "Seven practical checks for resume structure, action verbs, keywords, length, and formatting.",
    visual: "ats",
    wide: true,
  },
  {
    icon: "◎",
    title: "Universal Skill Extraction",
    desc: "Finds modern, niche, and emerging skills with grounded evidence from the resume.",
  },
  {
    icon: "✧",
    title: "Grounded Improvements",
    desc: "Specific rewrite suggestions tied to candidate evidence, not invented experience.",
  },
  {
    icon: "▤",
    title: "Company-Ready Reports",
    desc: "Screening summaries, interview checklists, and role-matched templates in one report.",
  },
  {
    icon: "↯",
    title: "Fast, Focused Analysis",
    desc: "Lightweight text and skill analysis—no model download or account required to try it.",
  },
]

const STATS = [
  { value: 95, suffix: "%", label: "ATS compatibility" },
  { value: 5, suffix: "", label: "Analysis stages" },
  { value: 7, suffix: "", label: "ATS diagnostic checks" },
  { value: 40, suffix: "+", label: "Skill categories" },
]

function AnimatedCounter({ target, duration = 1400 }) {
  const [value, setValue] = useState(0)
  const ref = useRef(null)

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") {
      setValue(target)
      return undefined
    }
    if (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      setValue(target)
      return undefined
    }

    let frameId
    let startedAt
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      const animate = (time) => {
        if (startedAt === undefined) startedAt = time
        const progress = Math.min((time - startedAt) / duration, 1)
        setValue(Math.round((1 - (1 - progress) ** 3) * target))
        if (progress < 1) frameId = requestAnimationFrame(animate)
      }
      frameId = requestAnimationFrame(animate)
      observer.disconnect()
    })

    if (ref.current) observer.observe(ref.current)
    return () => {
      observer.disconnect()
      if (frameId !== undefined) cancelAnimationFrame(frameId)
    }
  }, [duration, target])

  return <span ref={ref}>{value}</span>
}

function useTypewriterPhrase() {
  const [phrase, setPhrase] = useState(VALUE_PROPOSITIONS[0])

  useEffect(() => {
    if (typeof window === "undefined") return undefined
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return undefined

    let phraseIndex = 0
    let characterIndex = VALUE_PROPOSITIONS[0].length
    let deleting = false
    let timerId

    const tick = () => {
      const current = VALUE_PROPOSITIONS[phraseIndex]
      if (!deleting && characterIndex === current.length) {
        deleting = true
        timerId = window.setTimeout(tick, 1700)
        return
      }
      if (deleting && characterIndex === 0) {
        deleting = false
        phraseIndex = (phraseIndex + 1) % VALUE_PROPOSITIONS.length
        timerId = window.setTimeout(tick, 250)
        return
      }

      characterIndex += deleting ? -1 : 1
      setPhrase(current.slice(0, characterIndex))
      timerId = window.setTimeout(tick, deleting ? 28 : 48)
    }

    timerId = window.setTimeout(tick, 1700)
    return () => window.clearTimeout(timerId)
  }, [])

  return phrase
}

function FeatureVisual({ type }) {
  if (type === "score") {
    return (
      <div className="feature-mini-breakdown" aria-label="Example weighted match breakdown">
        {[
          ["Skills", 82, "40%"],
          ["Experience", 74, "25%"],
          ["Projects", 91, "20%"],
        ].map(([label, score, weight]) => (
          <div className="feature-mini-row" key={label}>
            <span>{label}</span>
            <div className="feature-mini-track"><span style={{ width: `${score}%` }} /></div>
            <strong>{weight}</strong>
          </div>
        ))}
      </div>
    )
  }

  if (type === "ats") {
    return (
      <ul className="feature-mini-checks" aria-label="Example ATS checks">
        <li><span>✓</span> Clear section headings</li>
        <li><span>✓</span> Role-aligned keywords</li>
        <li><span className="check-attention">!</span> Add measurable impact</li>
      </ul>
    )
  }

  return null
}

function FeatureCard({ feature, index }) {
  const updateSpotlight = (event) => {
    const bounds = event.currentTarget.getBoundingClientRect()
    event.currentTarget.style.setProperty("--spotlight-x", `${event.clientX - bounds.left}px`)
    event.currentTarget.style.setProperty("--spotlight-y", `${event.clientY - bounds.top}px`)
  }

  return (
    <article
      className={`feature-card card fade-in-up${feature.wide ? " feature-card-wide" : ""}`}
      style={{ animationDelay: `${index * 0.06}s` }}
      onPointerMove={updateSpotlight}
    >
      <div className="feature-card-content">
        <div className="feature-icon" aria-hidden="true">{feature.icon}</div>
        <h3>{feature.title}</h3>
        <p>{feature.desc}</p>
        <FeatureVisual type={feature.visual} />
      </div>
    </article>
  )
}

export function LandingHero({ onStart, theme, onToggleTheme, authControl }) {
  const phrase = useTypewriterPhrase()

  return (
    <div className="landing-page">
      <div className="hero-ambient" aria-hidden="true" />

      <nav className="landing-nav">
        <a className="brand-lockup" href="#home" aria-label="ResumeIQ home">
          <img className="brand-icon" src="/icon_resume_iq.png" alt="" />
          <span>ResumeIQ</span>
        </a>
        <div className="landing-nav-actions">
          {authControl}
          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
          <button className="btn-nav-ghost" onClick={onStart}>Try the analyzer <span aria-hidden="true">→</span></button>
        </div>
      </nav>

      <main>
        <section id="home" className="landing-hero">
          <div className="engine-badge fade-in-up">
            <span className="engine-dot" />
            <span>v2.4 ENGINE</span>
          </div>

          <h1 className="fade-in-up fade-in-up-d1">
            <span className="hero-title">Resume Intelligence</span>
            <span className="typewriter-line" aria-label={phrase}>
              <span className="typewriter-phrase">{phrase}</span>
              <span className="typewriter-caret" aria-hidden="true" />
            </span>
          </h1>

          <p className="hero-description fade-in-up fade-in-up-d2">
            Deterministic skill extraction and explainable ATS scoring—so every hiring signal has evidence behind it.
          </p>

          <div className="hero-actions fade-in-up fade-in-up-d3">
            <button className="btn-primary hero-cta" onClick={onStart}>
              Analyze a Resume <span aria-hidden="true">↗</span>
            </button>
            {/* <span className="hero-no-login">No account required</span> */}
          </div>

          <div className="landing-stats fade-in-up fade-in-up-d4" aria-label="ResumeIQ metrics">
            {STATS.map((stat) => (
              <div className="stat-cell" key={stat.label}>
                <div className="stat-value">
                  <AnimatedCounter target={stat.value} />
                  {stat.suffix && <span className="stat-suffix">{stat.suffix}</span>}
                </div>
                <div className="stat-label">{stat.label}</div>
              </div>
            ))}
          </div>

          <LiveDiagnosticPreview />
        </section>

        <section className="features-section" aria-labelledby="features-title">
          <div className="features-heading">
            <div className="section-label">Evidence at every step</div>
            <h2 id="features-title">Every Layer of Intelligence</h2>
            <p>Inspect how the resume turns into clear, actionable hiring signals.</p>
          </div>
          <div className="feature-grid">
            {FEATURES.map((feature, index) => (
              <FeatureCard key={feature.title} feature={feature} index={index} />
            ))}
          </div>
        </section>

        <section className="cta-section">
          <div className="cta-card">
            <div className="section-label">Try ResumeIQ</div>
            <h2>Make the next hiring decision with evidence.</h2>
            <p>Paste resume text or upload a PDF/DOCX to run a real analysis—without a login.</p>
            <button className="btn-primary" onClick={onStart}>
              Open the analyzer <span aria-hidden="true">→</span>
            </button>
          </div>
        </section>
      </main>
    </div>
  )
}
