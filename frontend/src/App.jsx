import { useCallback, useEffect, useLayoutEffect, useState } from "react"
import { LandingHero } from "./components/LandingHero.jsx"
import { AuthControl } from "./components/AuthControl.jsx"
import { ResumeAnalyzer } from "./components/ResumeAnalyzer.jsx"
import { ResumeAnalyzerDialog } from "./components/ResumeAnalyzerDialog.jsx"
import { ResultsDashboard } from "./components/ResultsDashboard.jsx"
import { CookieConsent } from "./components/CookieConsent.jsx"
import { LegalPage, NotFoundPage } from "./components/LegalPages.jsx"
import { SiteFooter } from "./components/SiteFooter.jsx"
import SandRipple, {
  DARK_SAND_COLORS,
  LIGHT_SAND_COLORS,
} from "./components/animations/Sand-ripple.jsx"
import { useScreening } from "./hooks/useScreening.js"
import { getAuthProfile, loginWithGoogle, logout } from "./utils/api.js"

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
  const [user, setUser] = useState(null)
  const [authBusy, setAuthBusy] = useState(false)
  const [authError, setAuthError] = useState("")
  const screening = useScreening()
  const resetScreening = screening.reset
  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim() || ""
  const pathname = typeof window === "undefined"
    ? "/"
    : window.location.pathname.replace(/\/+$/, "") || "/"

  useEffect(() => {
    if (pathname !== "/") return undefined
    let active = true
    getAuthProfile()
      .then((profile) => {
        if (active) setUser(profile)
      })
      .catch((error) => {
        if (active) setAuthError(error.message)
      })
    return () => {
      active = false
    }
  }, [pathname])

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
  const handleGoogleCredential = useCallback(async (credential) => {
    setAuthBusy(true)
    setAuthError("")
    try {
      const { user: authenticatedUser } = await loginWithGoogle(credential)
      setUser(authenticatedUser)
    } catch (error) {
      setAuthError(error.message || "Google sign-in failed. Please try again.")
    } finally {
      setAuthBusy(false)
    }
  }, [])
  const handleAuthError = useCallback((message) => setAuthError(message), [])
  const handleLogout = useCallback(async () => {
    setAuthBusy(true)
    setAuthError("")
    try {
      await logout()
      setUser(null)
    } catch (error) {
      setAuthError(error.message || "Could not sign out. Please try again.")
    } finally {
      setAuthBusy(false)
    }
  }, [])
  const authControl = (
    <AuthControl
      clientId={googleClientId}
      user={user}
      busy={authBusy}
      error={authError}
      onCredential={handleGoogleCredential}
      onError={handleAuthError}
      onLogout={handleLogout}
    />
  )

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

  if (pathname === "/privacy" || pathname === "/terms") {
    return (
      <div className="app-shell">
        <LegalPage type={pathname.slice(1)} />
        <CookieConsent />
      </div>
    )
  }

  if (pathname !== "/") {
    return (
      <div className="app-shell">
        <NotFoundPage />
        <CookieConsent />
      </div>
    )
  }

  return (
    <div className="app-shell">
      <SandRipple
        colors={theme === "light" ? LIGHT_SAND_COLORS : DARK_SAND_COLORS}
        enableTrail
        dragOnly={false}
      />
      {view === "landing" && (
        <LandingHero
          onStart={handleStart}
          theme={theme}
          onToggleTheme={handleToggleTheme}
          authControl={authControl}
        />
      )}
      {view === "results" && (
        <ResultsDashboard
          result={screening.result}
          onReset={handleReset}
          theme={theme}
          onToggleTheme={handleToggleTheme}
          onTailor={screening.tailor}
          tailoring={screening.tailoring}
          authControl={authControl}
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
            authControl={authControl}
          />
        </ResumeAnalyzerDialog>
      )}
      <SiteFooter />
      <CookieConsent />
    </div>
  )
}
