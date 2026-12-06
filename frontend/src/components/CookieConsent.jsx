import { useEffect, useState } from "react"

const CONSENT_KEY = "resumeiq-analytics-consent"
const GA4_ID = (
  import.meta.env.VITE_GA_MEASUREMENT_ID ||
  import.meta.env.VITE_GA4_ID ||
  ""
).trim()
const validMeasurementId = /^G-[A-Z0-9]{6,}$/i.test(GA4_ID)

function loadAnalytics() {
  if (!validMeasurementId) return
  if (typeof window.gtag === "function") {
    window.gtag("consent", "update", { analytics_storage: "granted" })
    return
  }

  window.dataLayer = window.dataLayer || []
  window.gtag = function gtag() {
    window.dataLayer.push(arguments)
  }
  window.gtag("js", new Date())
  window.gtag("consent", "default", {
    analytics_storage: "denied",
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
  })
  window.gtag("consent", "update", { analytics_storage: "granted" })
  window.gtag("config", GA4_ID, { anonymize_ip: true })

  const script = document.createElement("script")
  script.id = "resumeiq-ga4"
  script.async = true
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA4_ID)}`
  document.head.appendChild(script)
}

export function CookieConsent() {
  const [consent, setConsent] = useState(() => (
    typeof window === "undefined" ? null : window.localStorage.getItem(CONSENT_KEY)
  ))

  useEffect(() => {
    if (typeof window === "undefined") return undefined
    const reopen = () => setConsent(null)
    window.addEventListener("resumeiq:show-cookie-settings", reopen)
    return () => window.removeEventListener("resumeiq:show-cookie-settings", reopen)
  }, [])

  useEffect(() => {
    if (typeof window === "undefined") return
    if (consent === "accepted") {
      loadAnalytics()
    } else if (consent === "rejected" && typeof window.gtag === "function") {
      window.gtag("consent", "update", { analytics_storage: "denied" })
    }
  }, [consent])

  const choose = (choice) => {
    window.localStorage.setItem(CONSENT_KEY, choice)
    setConsent(choice)
  }

  if (!validMeasurementId || consent === "accepted" || consent === "rejected") return null

  return (
    <aside className="cookie-consent" role="dialog" aria-label="Optional analytics consent">
      <div>
        <strong>Your privacy matters</strong>
        <p>
          Optional Google Analytics helps us understand site usage. It stays off unless you accept.
          Read our <a href="/privacy">Privacy Policy</a>.
        </p>
      </div>
      <div className="cookie-consent-actions">
        <button className="btn-secondary" type="button" onClick={() => choose("rejected")}>
          Reject
        </button>
        <button className="btn-primary" type="button" onClick={() => choose("accepted")}>
          Accept
        </button>
      </div>
    </aside>
  )
}
