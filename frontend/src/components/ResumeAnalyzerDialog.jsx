import { useEffect, useRef } from "react"

export function ResumeAnalyzerDialog({ children, onClose, closeDisabled = false }) {
  const dialogRef = useRef(null)

  useEffect(() => {
    if (typeof document === "undefined") return undefined

    const previousOverflow = document.body.style.overflow
    const previousFocus = document.activeElement
    document.body.style.overflow = "hidden"
    dialogRef.current?.focus()

    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !closeDisabled) onClose()
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener("keydown", handleKeyDown)
      previousFocus?.focus?.()
    }
  }, [closeDisabled, onClose])

  return (
    <div
      className="analyzer-overlay"
      onClick={(event) => {
        if (event.target === event.currentTarget && !closeDisabled) onClose()
      }}
    >
      <section
        ref={dialogRef}
        className="analyzer-drawer"
        role="dialog"
        aria-modal="true"
        aria-label="Resume analysis"
        tabIndex={-1}
      >
        {children}
      </section>
    </div>
  )
}
