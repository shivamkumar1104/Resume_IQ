import { useState, useCallback, useEffect, useRef } from "react"
import { screenResume } from "../utils/api.js"

const STEPS = [
  { id: "extract",  label: "Extracting Text",      icon: "▤" },
  { id: "skills",   label: "Analyzing Skills",      icon: "◇" },
  { id: "scoring",  label: "Computing Scores",      icon: "▥" },
  { id: "ats",      label: "Running ATS Diagnostics", icon: "⌕" },
  { id: "complete", label: "Generating Report",     icon: "✧" },
]

export function useScreening() {
  const [status, setStatus] = useState("idle") // idle | loading | success | error
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)
  const [currentStep, setCurrentStep] = useState(0)
  const [progress, setProgress] = useState(0)
  const progressTimerRef = useRef(null)

  useEffect(() => () => {
    if (progressTimerRef.current) clearInterval(progressTimerRef.current)
  }, [])

  const screen = useCallback(async (file, jobDescription) => {
    setStatus("loading")
    setResult(null)
    setError(null)
    setCurrentStep(0)
    setProgress(0)

    let stepIndex = 0

    if (progressTimerRef.current) clearInterval(progressTimerRef.current)

    progressTimerRef.current = setInterval(() => {
      if (stepIndex < STEPS.length - 1) {
        stepIndex++
        setCurrentStep(stepIndex)
        setProgress(Math.round((stepIndex / (STEPS.length - 1)) * 90))
      }
    }, 800)

    try {
      const data = await screenResume(file, jobDescription)
      clearInterval(progressTimerRef.current)
      progressTimerRef.current = null
      setCurrentStep(STEPS.length - 1)
      setProgress(100)
      setResult(data)
      setStatus("success")
      return data
    } catch (err) {
      clearInterval(progressTimerRef.current)
      progressTimerRef.current = null
      setError(err.message || "An unexpected error occurred.")
      setStatus("error")
      return null
    }
  }, [])

  const reset = useCallback(() => {
    if (progressTimerRef.current) {
      clearInterval(progressTimerRef.current)
      progressTimerRef.current = null
    }
    setStatus("idle")
    setResult(null)
    setError(null)
    setCurrentStep(0)
    setProgress(0)
  }, [])

  return { status, result, error, currentStep, progress, steps: STEPS, screen, reset }
}
