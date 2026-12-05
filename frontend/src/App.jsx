import { useCallback, useLayoutEffect, useState } from "react"
import { LandingHero } from "./components/LandingHero.jsx"
import { ResumeAnalyzer } from "./components/ResumeAnalyzer.jsx"
import { ResumeAnalyzerDialog } from "./components/ResumeAnalyzerDialog.jsx"
import { ResultsDashboard } from "./components/ResultsDashboard.jsx"
import SandRipple, {
  DARK_SAND_COLORS,
  LIGHT_SAND_COLORS,
} from "./components/animations/sand-ripple.jsx"
import { useScreening } from "./hooks/useScreening.js"

function getInitialTheme() {
  if (typeof window === "undefined") return "dark"

  const storedTheme = window.localStorage.getItem("resumeiq-theme")
  if (storedTheme === "light" || storedTheme === "dark") return storedTheme

  return window.matchMedia?.("(prefers-color-scheme: light)").matches ? "light" : "dark"
}

export default function App() {
  const [view, setView] = useState("landing")
  const [analyzerOpen, setAnalyzerOpen] = useState(false)
  const [theme, setTheme] = useState(getInitialTheme)
  const screening = useScreening()
  const resetScreening = screening.reset

  useLayoutEffect(() => {
    if (typeof document === "undefined") return

    document.documentElement.dataset.theme = theme
    window.localStorage.setItem("resumeiq-theme", theme)
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", theme === "dark" ? "#0B0D11" : "#F4F7FB")
  }, [theme])

  const handleStart = useCallback(() => setAnalyzerOpen(true), [])
  const handleToggleTheme = useCallback(() => {
    setTheme((currentTheme) => (currentTheme === "dark" ? "light" : "dark"))
  }, [])

  const handleResult = useCallback(() => {
    setAnalyzerOpen(false)
    setView("results")
  }, [])

  const handleBack = useCallback(() => {
    resetScreening()
    setAnalyzerOpen(false)
    setView("landing")
  }, [resetScreening])

  const handleReset = useCallback(() => {
    resetScreening()
    setView("landing")
    setAnalyzerOpen(true)
  }, [resetScreening])

  return (
    <div className="app-shell">
      <SandRipple
        colors={theme === "light" ? LIGHT_SAND_COLORS : DARK_SAND_COLORS}
        enableTrail
        dragOnly={false}
      />
      {view === "landing" && (
        <LandingHero onStart={handleStart} theme={theme} onToggleTheme={handleToggleTheme} />
      )}
      {view === "results" && (
        <ResultsDashboard
          result={screening.result}
          onReset={handleReset}
          theme={theme}
          onToggleTheme={handleToggleTheme}
          onTailor={screening.tailor}
          tailoring={screening.tailoring}
        />
      )}
      {view === "landing" && analyzerOpen && (
        <ResumeAnalyzerDialog
          onClose={handleBack}
          closeDisabled={screening.status === "loading"}
        >
          <ResumeAnalyzer
            screening={screening}
            onResult={handleResult}
            onBack={handleBack}
            theme={theme}
            onToggleTheme={handleToggleTheme}
          />
        </ResumeAnalyzerDialog>
      )}
    </div>
  )
}
