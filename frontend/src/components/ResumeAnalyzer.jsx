import { useState } from "react"
import { FileDropZone } from "./ui/FileDropZone.jsx"
import { ProgressSteps } from "./ui/ProgressSteps.jsx"
import { ThemeToggle } from "./ThemeToggle.jsx"

const JD_PLACEHOLDER = `Paste the job description here...

Example:
We are looking for a Senior Full Stack Engineer with 4+ years of experience building scalable web applications using React.js, Node.js, and PostgreSQL. Strong knowledge of REST APIs, Docker, AWS, and CI/CD pipelines required. Experience with TypeScript, Redis, and system design a plus.`

export function ResumeAnalyzer({
  onResult,
  onBack,
  screening,
  theme,
  onToggleTheme,
  authControl,
}) {
  const [file, setFile] = useState(null)
  const [resumeText, setResumeText] = useState("")
  const [inputMode, setInputMode] = useState("file")
  const [jd, setJd] = useState("")
  const [charCount, setCharCount] = useState(0)

  const handleJdChange = (e) => {
    setJd(e.target.value)
    setCharCount(e.target.value.length)
  }

  const handleSubmit = async () => {
    const resumeFile = inputMode === "text"
      ? new File([resumeText], "resume.txt", { type: "text/plain" })
      : file
    if (!resumeFile || !jd.trim()) return
    const result = await screening.screen(resumeFile, jd)
    if (result) onResult(result)
  }

  const isLoading = screening.status === "loading"
  const hasResume = inputMode === "file" ? Boolean(file) : resumeText.trim().length >= 50
  const canSubmit = hasResume && jd.trim().length >= 50 && !isLoading

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      {/* Header bar */}
      <div className="analyzer-header" style={{
        display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "18px 40px",
        background: "var(--bg-glass)", backdropFilter: "blur(12px)",
        borderBottom: "1px solid var(--border-subtle)"
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <img className="brand-icon" src="/icon_resume_iq.png" alt="" />
          <span style={{ fontWeight: 800, fontSize: 15 }}>ResumeIQ</span>
        </div>
        <div className="header-actions">
          {authControl}
          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
          <button className="btn-secondary" style={{ fontSize: 12, padding: "7px 16px" }} onClick={onBack}>
            ← Back
          </button>
        </div>
      </div>

      {isLoading ? (
        /* ── Loading State ── */
        <div style={{
          flex: 1, display: "flex", flexDirection: "column",
          alignItems: "center", justifyContent: "center", padding: 40
        }}>
          <div style={{
            width: 80, height: 80, borderRadius: 22, marginBottom: 32,
            background: "linear-gradient(135deg, rgba(56,189,248,0.12), rgba(245,158,11,0.12))",
            border: "2px solid rgba(245,158,11,0.36)",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 36, animation: "pulse-dot 2s ease-in-out infinite"
          }}>
            ◇
          </div>
          <h2 style={{ fontWeight: 800, fontSize: 24, marginBottom: 8, letterSpacing: "-0.02em" }}>
            Analyzing Resume
          </h2>
          <p style={{ color: "var(--text-muted)", fontSize: 14, marginBottom: 48 }}>
            Running AI intelligence pipeline…
          </p>
          <ProgressSteps
            steps={screening.steps}
            currentStep={screening.currentStep}
            progress={screening.progress}
          />
        </div>
      ) : (
        /* ── Input Form ── */
        <div className="analyzer-content" style={{
          flex: 1, maxWidth: 1200, width: "100%",
          margin: "0 auto", padding: "48px 32px"
        }}>
          <div style={{ marginBottom: 40, textAlign: "center" }}>
            <h1 style={{ fontSize: 32, fontWeight: 800, letterSpacing: "-0.03em", marginBottom: 10 }}>
              Analyze a <span className="gradient-text">Candidate</span>
            </h1>
            <p style={{ color: "var(--text-muted)", fontSize: 15 }}>
              Paste resume text or upload a PDF/DOCX, then add a job description for a full report.
            </p>
          </div>

          <div className="analyzer-grid" style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 28, marginBottom: 32
          }}>
            {/* Left: Upload */}
            <div>
              <div className="resume-input-heading">
                <div className="section-label">Resume</div>
                <div className="resume-mode-switch" role="group" aria-label="Resume input method">
                  <button
                    type="button"
                    className={inputMode === "file" ? "resume-mode-option active" : "resume-mode-option"}
                    aria-pressed={inputMode === "file"}
                    onClick={() => setInputMode("file")}
                  >
                    Upload PDF/DOCX
                  </button>
                  <button
                    type="button"
                    className={inputMode === "text" ? "resume-mode-option active" : "resume-mode-option"}
                    aria-pressed={inputMode === "text"}
                    onClick={() => setInputMode("text")}
                  >
                    Paste text
                  </button>
                </div>
              </div>
              {inputMode === "file" ? (
                <FileDropZone file={file} onFile={setFile} />
              ) : (
                <textarea
                  className="input-field resume-text-input"
                  placeholder="Paste the resume text here..."
                  value={resumeText}
                  maxLength={1_000_000}
                  onChange={(event) => setResumeText(event.target.value)}
                  aria-label="Resume text"
                />
              )}
            </div>

            {/* Right: JD */}
            <div>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
                <div className="section-label">Job Description</div>
                <span style={{
                  fontSize: 11, color: charCount < 50 ? "var(--accent-warning)" : "var(--text-muted)",
                  fontFamily: "JetBrains Mono, monospace"
                }}>
                  {charCount} chars {charCount < 50 ? "(min 50)" : "✓"}
                </span>
              </div>
              <textarea
                className="input-field jd-description"
                style={{ lineHeight: 1.65 }}
                placeholder={JD_PLACEHOLDER}
                value={jd}
                onChange={handleJdChange}
              />
            </div>
          </div>

          {/* Checklist */}
          <div className="analyzer-checklist" style={{
            display: "flex", gap: 24, marginBottom: 32, flexWrap: "wrap",
            padding: "16px 20px",
            background: "var(--bg-panel)", borderRadius: 12,
            border: "1px solid var(--border)"
          }}>
            {[
              { ok: hasResume, label: inputMode === "file" ? "Resume uploaded" : "Resume text added (50+ chars)" },
              { ok: charCount >= 50, label: "JD entered (50+ chars)" },
            ].map((item, i) => (
              <div key={i} className="analyzer-checklist-item" style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ fontSize: 14, color: "var(--accent-primary)" }}>{item.ok ? "✓" : "○"}</span>
                <span style={{ fontSize: 13, color: item.ok ? "var(--text-primary)" : "var(--text-muted)" }}>
                  {item.label}
                </span>
              </div>
            ))}
          </div>

          {/* Error */}
          {screening.error && (
            <div style={{
              marginBottom: 24, padding: "14px 18px", borderRadius: 10,
              background: "rgba(245,158,11,0.1)", border: "1px solid rgba(245,158,11,0.3)",
              color: "var(--text-primary)", fontSize: 14
            }}>
              ! {screening.error}
            </div>
          )}

          {/* Submit */}
          <div style={{ display: "flex", justifyContent: "center" }}>
            <button
              className="btn-primary"
              style={{
                fontSize: 16, padding: "16px 56px",
                cursor: canSubmit ? "pointer" : "not-allowed",
                pointerEvents: canSubmit ? "auto" : "none"
              }}
              onClick={handleSubmit}
              disabled={!canSubmit}
            >
              ↗ Run Intelligence Analysis
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
