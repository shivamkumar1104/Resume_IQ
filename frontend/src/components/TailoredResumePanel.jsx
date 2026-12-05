import { useState } from "react"
import { getScoreColors } from "./ui/ScoreRing.jsx"

export function TailoredResumePanel({
  open,
  onClose,
  onApplyVerifiedKeywords,
  tailoring,
}) {
  const [actionError, setActionError] = useState("")
  const [selectedKeywords, setSelectedKeywords] = useState([])
  if (!open) return null

  const { status = "idle", result, error } = tailoring || {}
  const resumeText = result?.tailored_text || ""
  const projectedColors = result ? getScoreColors(result.projected_score) : null

  const handleCopy = async () => {
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error("Clipboard access is unavailable in this browser.")
      }
      await navigator.clipboard.writeText(resumeText)
      setActionError("")
    } catch (copyError) {
      setActionError(copyError.message || "Could not copy the tailored resume.")
    }
  }

  const handleDownload = () => {
    try {
      const fileUrl = URL.createObjectURL(
        new Blob([resumeText], { type: "text/plain;charset=utf-8" }),
      )
      const downloadLink = document.createElement("a")
      downloadLink.href = fileUrl
      downloadLink.download = "tailored-resume.txt"
      downloadLink.click()
      window.setTimeout(() => URL.revokeObjectURL(fileUrl), 0)
      setActionError("")
    } catch (downloadError) {
      setActionError(downloadError.message || "Could not download the tailored resume.")
    }
  }

  return (
    <div
      className="tailor-overlay"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section
        className="tailor-panel card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="tailor-panel-title"
      >
        <header className="tailor-panel-header">
          <div>
            <div className="section-label">Grounded resume edits</div>
            <h2 id="tailor-panel-title">Tailor Resume to Fix Gaps</h2>
          </div>
          <button className="btn-secondary" type="button" onClick={onClose} aria-label="Close tailoring panel">
            Close
          </button>
        </header>

        {status === "loading" && (
          <p role="status" className="tailor-status">
            Reviewing your resume and job description…
          </p>
        )}
        {status === "error" && (
          <p role="alert" className="tailor-error">{error}</p>
        )}

        {result && (
          <>
            <div className="tailor-score-summary">
              <span>
                Current match <strong>{Math.round(result.original_score)}%</strong>
              </span>
              <span aria-hidden="true">→</span>
              <span>
                Projected match{" "}
                <strong style={{ color: projectedColors.stroke }}>
                  {Math.round(result.projected_score)}%
                </strong>
              </span>
              <small>{result.score_note}</small>
            </div>

            <h3>Suggested bullet improvements</h3>
            {result.changes.length > 0 ? (
              <div className="tailor-diff-list">
                {result.changes.map((change, index) => (
                  <article className="tailor-diff" key={`${change.original}-${index}`}>
                    <div>
                      <span className="tailor-diff-label">Original</span>
                      <p>{change.original}</p>
                    </div>
                    <div>
                      <span className="tailor-diff-label">Suggested</span>
                      <p>{change.tailored}</p>
                      <small>{change.reason}</small>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <p className="tailor-status">
                {result.keywords_added?.length
                  ? "No weak bullet openings were found; your verified keywords were added to Skills."
                  : "No weak bullet openings were found. Your resume text is unchanged."}
              </p>
            )}

            {result.keywords_to_verify.length > 0 && (
              <aside className="tailor-keywords">
                <strong>Job keywords to verify</strong>
                <p>
                  These were not found in the resume. Select only skills you have
                  actually used; selected terms are added to Skills, never to
                  experience bullets.
                </p>
                <div className="tailor-keyword-list tailor-keyword-options">
                  {result.keywords_to_verify.map((keyword) => (
                    <label className="tailor-keyword-option" key={keyword}>
                      <input
                        type="checkbox"
                        checked={selectedKeywords.includes(keyword)}
                        onChange={(event) => {
                          setSelectedKeywords((current) => event.target.checked
                            ? [...current, keyword]
                            : current.filter((item) => item !== keyword))
                        }}
                      />
                      {keyword}
                    </label>
                  ))}
                </div>
                <button
                  className="btn-secondary"
                  type="button"
                  disabled={!selectedKeywords.length || status === "loading"}
                  onClick={() => onApplyVerifiedKeywords?.(selectedKeywords)}
                >
                  Add selected verified skills
                </button>
              </aside>
            )}

            {result.keywords_added?.length > 0 && (
              <p className="tailor-metrics-note">
                Added to Skills based on your confirmation: {result.keywords_added.join(", ")}.
              </p>
            )}
            <p className="tailor-metrics-note">{result.metrics_guidance}</p>
            <label className="tailor-preview-label" htmlFor="tailored-resume-preview">
              Tailored resume preview
            </label>
            <textarea
              id="tailored-resume-preview"
              className="input-field tailor-preview"
              value={resumeText}
              readOnly
            />
            <div className="tailor-actions">
              <button className="btn-primary" type="button" onClick={handleCopy}>
                Copy tailored resume
              </button>
              <button className="btn-secondary" type="button" onClick={handleDownload}>
                Download .txt
              </button>
            </div>
            {actionError && <p role="alert" className="tailor-error">{actionError}</p>}
          </>
        )}
      </section>
    </div>
  )
}
