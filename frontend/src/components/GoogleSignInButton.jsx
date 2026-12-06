import { useEffect, useRef } from "react"

const GOOGLE_IDENTITY_SCRIPT = "google-identity-services"

export function GoogleSignInButton({ clientId, onCredential, onError }) {
  const buttonRef = useRef(null)

  useEffect(() => {
    const buttonContainer = buttonRef.current
    if (!clientId || !buttonContainer || typeof document === "undefined") return
    let active = true

    const renderGoogleButton = () => {
      if (!active || !window.google?.accounts?.id) return

      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: (response) => {
          if (response.credential) onCredential(response.credential)
          else onError?.("Google did not return an ID token. Please try again.")
        },
      })
      window.google.accounts.id.renderButton(buttonContainer, {
        type: "standard",
        theme: document.documentElement.dataset.theme === "light" ? "outline" : "filled_black",
        size: "medium",
        shape: "pill",
        text: "signin_with",
      })
    }

    let script = document.getElementById(GOOGLE_IDENTITY_SCRIPT)
    if (!script) {
      script = document.createElement("script")
      script.id = GOOGLE_IDENTITY_SCRIPT
      script.src = "https://accounts.google.com/gsi/client"
      script.async = true
      script.defer = true
      script.addEventListener("load", renderGoogleButton, { once: true })
      script.addEventListener(
        "error",
        () => {
          if (active) onError?.("Could not load Google sign-in. Check your connection and try again.")
        },
        { once: true },
      )
      document.head.appendChild(script)
    } else if (window.google?.accounts?.id) {
      renderGoogleButton()
    } else {
      script.addEventListener("load", renderGoogleButton, { once: true })
    }

    return () => {
      active = false
      buttonContainer.replaceChildren()
    }
  }, [clientId, onCredential, onError])

  if (!clientId) {
    return <span className="auth-config-note">Google sign-in is not configured.</span>
  }
  return <div ref={buttonRef} className="google-signin-button" aria-label="Sign in with Google" />
}
