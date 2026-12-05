import { useState, useCallback, useEffect, useRef } from "react"
import { screenResume, tailorResume } from "../utils/api.js"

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
  const [tailoringStatus, setTailoringStatus] = useState("idle")
  const [tailoringResult, setTailoringResult] = useState(null)
  const [tailoringError, setTailoringError] = useState(null)
  const progressTimerRef = useRef(null)
  const sourceRef = useRef(null)

  useEffect(() => () => {
    if (progressTimerRef.current) clearInterval(progressTimerRef.current)
  }, [])

  const screen = useCallback(async (file, jobDescription) => {
    sourceRef.current = null
    setTailoringStatus("idle")
    setTailoringResult(null)
    setTailoringError(null)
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
      sourceRef.current = { file, jobDescription }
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

  const tailor = useCallback(async (confirmedKeywords = []) => {
    if (!sourceRef.current) {
      const message = "The original resume and job description are no longer available. Run the analysis again."
      setTailoringError(message)
      setTailoringStatus("error")
      return null
    }

    setTailoringStatus("loading")
    setTailoringError(null)
    try {
      const data = await tailorResume(
        sourceRef.current.file,
        sourceRef.current.jobDescription,
        confirmedKeywords,
      )
      setTailoringResult(data)
      setTailoringStatus("success")
      return data
    } catch (err) {
      setTailoringError(err.message || "Unable to tailor this resume.")
      setTailoringStatus("error")
      return null
    }
  }, [])

  const reset = useCallback(() => {
    sourceRef.current = null
    if (progressTimerRef.current) {
      clearInterval(progressTimerRef.current)
      progressTimerRef.current = null
    }
    setStatus("idle")
    setResult(null)
    setError(null)
    setCurrentStep(0)
    setProgress(0)
    setTailoringStatus("idle")
    setTailoringResult(null)
    setTailoringError(null)
  }, [])

  return {
    status,
    result,
    error,
    currentStep,
    progress,
    steps: STEPS,
    screen,
    tailor,
    tailoring: {
      status: tailoringStatus,
      result: tailoringResult,
      error: tailoringError,
    },
    reset,
  }
}
