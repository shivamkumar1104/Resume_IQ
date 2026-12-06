const GA4_ID = (
  import.meta.env.VITE_GA_MEASUREMENT_ID ||
  import.meta.env.VITE_GA4_ID ||
  ""
).trim()
const hasAnalytics = /^G-[A-Z0-9]{6,}$/i.test(GA4_ID)

export function SiteFooter() {
  const openCookieSettings = () => {
    window.dispatchEvent(new Event("resumeiq:show-cookie-settings"))
  }

  return (
    <footer className="site-footer">
      <a className="footer-brand" href="/" aria-label="ResumeIQ home">
        <img src="/icon_resume_iq.png" alt="" />
        <span>ResumeIQ</span>
      </a>
      <nav className="footer-links" aria-label="Legal and privacy">
        <a href="/privacy">Privacy</a>
        <a href="/terms">Terms &amp; Conditions</a>
        {hasAnalytics && (
          <button type="button" onClick={openCookieSettings}>Cookie settings</button>
        )}
      </nav>
    </footer>
  )
}
