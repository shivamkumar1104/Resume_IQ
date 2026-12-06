import { useEffect } from "react"
import { SiteFooter } from "./SiteFooter.jsx"

const SITE_URL = (import.meta.env.VITE_SITE_URL || "https://resume-iq-frontend-zvqb.onrender.com")
  .trim()
  .replace(/\/+$/, "")

const PAGE_META = {
  privacy: {
    title: "Privacy Policy",
    description: "Learn how ResumeIQ processes resume uploads, account information, screening history, and optional analytics.",
  },
  terms: {
    title: "Terms and Conditions",
    description: "Read the terms for using ResumeIQ resume analysis, matching scores, and recommendations.",
  },
}

export function LegalPage({ type }) {
  const page = PAGE_META[type]

  useEffect(() => {
    if (typeof document === "undefined") return
    const pageUrl = `${SITE_URL}/${type}`
    document.title = `${page.title} | ResumeIQ`
    document.querySelector('meta[name="description"]')?.setAttribute("content", page.description)
    document.querySelector('meta[property="og:title"]')?.setAttribute("content", `${page.title} | ResumeIQ`)
    document.querySelector('meta[property="og:description"]')?.setAttribute("content", page.description)
    document.querySelector('meta[property="og:url"]')?.setAttribute("content", pageUrl)
    document.querySelector('link[rel="canonical"]')?.setAttribute("href", pageUrl)
  }, [page, type])

  return (
    <>
      <header className="legal-header">
        <a className="footer-brand" href="/" aria-label="ResumeIQ home">
          <img src="/icon_resume_iq.png" alt="" />
          <span>ResumeIQ</span>
        </a>
        <a className="btn-secondary" href="/">Back to Home</a>
      </header>
      <main className="legal-page">
        <p className="section-label">ResumeIQ · {type === "privacy" ? "Privacy" : "Terms"}</p>
        <h1>{page.title}</h1>
        {type === "privacy" ? <PrivacyContent /> : <TermsContent />}
      </main>
      <SiteFooter />
    </>
  )
}

function PrivacyContent() {
  return (
    <div className="legal-copy">
      <p>
        This policy describes what ResumeIQ processes when you use this application. For privacy
        questions or requests, email{" "}
        <a href="mailto:shivambarnwal1110@gmail.com">shivambarnwal1110@gmail.com</a>.
      </p>

      <h2>Information we process</h2>
      <ul>
        <li>
          <strong>Resume and job description:</strong> The resume file and job description are
          processed to produce an analysis. They are not written to the application database;
          uploaded files may be held temporarily while the request is being handled.
        </li>
        <li>
          <strong>Google sign-in:</strong> If you sign in, Google provides your verified account
          identifier, email, name, and profile image. ResumeIQ stores account details and uses a
          seven-day HttpOnly session cookie.
        </li>
        <li>
          <strong>Screening history:</strong> A signed-in analysis may be saved as a minimized
          report linked to your account, containing scores, skill matches, ATS findings,
          recommendations, and templates.
          It excludes the original resume, extracted contact details, filename, and job description.
          Anonymous analyses are not saved. Saved reports remain in the configured database until
          the service operator removes them; self-service deletion is not currently available.
        </li>
        <li>
          <strong>Preferences:</strong> The selected color theme and optional analytics consent
          choice are stored in this browser.
        </li>
      </ul>

      <h2>Analytics and cookies</h2>
      <p>
        ResumeIQ does not load analytics by default. If the operator configures a Google Analytics
        measurement ID, analytics is loaded only after you select “Accept” in the consent banner.
        “Reject” keeps analytics disabled. You can reopen Cookie settings in the footer to change
        your choice. Google Analytics may use cookies and process usage information under Google’s
        privacy terms.
      </p>
      <p>
        Signing in uses an essential HttpOnly session cookie. It is necessary for authentication
        and is not an analytics cookie. Google Sign-In and the configured database/hosting
        providers process information as needed to provide the service.
      </p>

      <h2>Security and your choices</h2>
      <p>
        Use the deployed HTTPS site when uploading resumes or signing in. Do not upload information
        you are not authorized to share. To request account or saved-report removal, email{" "}
        <a href="mailto:shivambarnwal1110@gmail.com">shivambarnwal1110@gmail.com</a>.
      </p>

      <h2>Policy updates</h2>
      <p>
        This policy may be updated when the service or its data practices change. Review this page
        periodically for the current version.
      </p>
    </div>
  )
}

function TermsContent() {
  return (
    <div className="legal-copy">
      <p>
        By using ResumeIQ, you agree to use the service lawfully and to provide information you
        are authorized to submit.
      </p>

      <h2>What the service does</h2>
      <p>
        ResumeIQ analyzes resume text against a job description and provides matching scores,
        ATS observations, and suggestions. Results are automated estimates, may be incomplete,
        and are not a guarantee of interview, hiring, or job performance. They should not be the
        sole basis for employment decisions.
      </p>

      <h2>Your responsibilities</h2>
      <ul>
        <li>Upload only resumes and job descriptions you have permission to process.</li>
        <li>Review analysis and tailoring suggestions for accuracy before using or sharing them.</li>
        <li>Do not use the service to make unlawful or discriminatory employment decisions.</li>
        <li>Keep your Google account and access to your signed-in device secure.</li>
      </ul>

      <h2>Availability and changes</h2>
      <p>
        The service is provided on an “as available” basis and may change or become unavailable.
        To the extent allowed by applicable law, ResumeIQ makes no warranties about the accuracy,
        completeness, or suitability of its output. Nothing here limits rights that cannot be
        excluded under applicable law.
      </p>

      <h2>Contact</h2>
      <p>
        For questions about these terms, contact{" "}
        <a href="mailto:shivambarnwal1110@gmail.com">shivambarnwal1110@gmail.com</a>.
      </p>
    </div>
  )
}

export function NotFoundPage() {
  useEffect(() => {
    if (typeof document === "undefined") return
    document.title = "Page Not Found | ResumeIQ"
    const description = "The page you requested could not be found. Return to ResumeIQ to analyze a resume."
    document.querySelector('meta[name="description"]')?.setAttribute("content", description)
    document.querySelector('meta[property="og:title"]')?.setAttribute("content", "Page Not Found | ResumeIQ")
    document.querySelector('meta[property="og:description"]')?.setAttribute("content", description)
    document.querySelector('meta[name="robots"]')?.setAttribute("content", "noindex,follow")
    document.querySelector('link[rel="canonical"]')?.remove()
  }, [])

  return (
    <>
      <header className="legal-header">
        <a className="footer-brand" href="/" aria-label="ResumeIQ home">
          <img src="/icon_resume_iq.png" alt="" />
          <span>ResumeIQ</span>
        </a>
      </header>
      <main className="not-found-page">
        <p className="section-label">404 · Page not found</p>
        <h1>This page isn’t in your resume.</h1>
        <p>Check the address or return to ResumeIQ to continue.</p>
        <a className="btn-primary" href="/">Back to Home</a>
      </main>
      <SiteFooter />
    </>
  )
}
