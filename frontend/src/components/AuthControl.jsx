import { GoogleSignInButton } from "./GoogleSignInButton.jsx"

export function AuthControl({
  clientId,
  user,
  busy = false,
  error,
  onCredential,
  onError,
  onLogout,
}) {
  if (user) {
    return (
      <div className="auth-control">
        <div className="auth-user" title={user.email}>
          {user.picture ? (
            <img src={user.picture} alt="" referrerPolicy="no-referrer" />
          ) : (
            <span aria-hidden="true">{user.name?.charAt(0) || user.email?.charAt(0) || "U"}</span>
          )}
          <span>{user.name || user.email}</span>
        </div>
        <button className="btn-nav-ghost auth-logout" type="button" onClick={onLogout} disabled={busy}>
          {busy ? "Signing out…" : "Sign out"}
        </button>
        {error && <span className="auth-error" role="alert">{error}</span>}
      </div>
    )
  }

  return (
    <div className="auth-control">
      {busy ? (
        <span className="auth-config-note" role="status">Signing in…</span>
      ) : (
        <GoogleSignInButton
          clientId={clientId}
          onCredential={onCredential}
          onError={onError}
        />
      )}
      {error && <span className="auth-error" role="alert">{error}</span>}
    </div>
  )
}
