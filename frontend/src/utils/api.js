// API client for Resume Intelligence Platform backend
const rawBaseUrl = (import.meta.env.VITE_API_URL || "http://127.0.0.1:8000").trim()
const baseUrlWithProtocol = /^https?:\/\//i.test(rawBaseUrl)
  ? rawBaseUrl
  : `${/^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(rawBaseUrl) ? "http" : "https"}://${rawBaseUrl}`
export const BASE_URL = baseUrlWithProtocol.replace(/\/+$/, "")

async function postResume(endpoint, file, jobDescription, additionalFields = {}) {
  const formData = new FormData()
  formData.append("resume", file)
  formData.append("job_description", jobDescription)
  for (const [key, value] of Object.entries(additionalFields)) {
    formData.append(key, value)
  }

  const controller = new AbortController()
  const timeoutId = window.setTimeout(() => controller.abort(), 120_000)

  let response
  try {
    response = await fetch(`${BASE_URL}/api/${endpoint}`, {
      method: "POST",
      body: formData,
      signal: controller.signal,
      credentials: "include",
    })
  } catch (error) {
    if (error?.name === "AbortError") {
      throw new Error("Analysis timed out. Please try again with a smaller resume.")
    }
    throw new Error("Unable to reach the ResumeIQ server. Check your connection and try again.")
  } finally {
    window.clearTimeout(timeoutId)
  }

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: "Unknown server error" }))
    const detail = Array.isArray(error.detail)
      ? error.detail.map((item) => item.msg || item.message).filter(Boolean).join(", ")
      : error.detail
    throw new Error(detail || `Server error: ${response.status}`)
  }

  return response.json()
}

export function screenResume(file, jobDescription) {
  return postResume("screen", file, jobDescription)
}

export function tailorResume(file, jobDescription, confirmedKeywords = []) {
  return postResume("tailor", file, jobDescription, {
    confirmed_keywords: JSON.stringify(confirmedKeywords),
  })
}

async function authRequest(path, options = {}) {
  let response
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      ...options,
      credentials: "include",
      headers: {
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...options.headers,
      },
    })
  } catch {
    throw new Error("Unable to reach the ResumeIQ server. Check your connection and try again.")
  }
  if (!response.ok) {
    const body = await response.json().catch(() => ({}))
    const error = new Error(body.detail || `Authentication request failed: ${response.status}`)
    error.status = response.status
    throw error
  }
  return response.json()
}

export function loginWithGoogle(credential) {
  return authRequest("/auth/google", {
    method: "POST",
    body: JSON.stringify({ credential }),
  })
}

export async function getAuthProfile() {
  try {
    return (await authRequest("/auth/me")).user
  } catch (error) {
    if (error.status === 401) return null
    throw error
  }
}

export function logout() {
  return authRequest("/auth/logout", { method: "POST" })
}

export function getScreeningHistory(limit = 50) {
  const safeLimit = Math.max(1, Math.min(Number(limit) || 50, 100))
  return authRequest(`/api/history?limit=${safeLimit}`)
}

export async function getTemplates() {
  const response = await fetch(`${BASE_URL}/api/templates`, { credentials: "include" })
  if (!response.ok) throw new Error("Failed to load templates")
  return response.json()
}

export async function healthCheck() {
  const response = await fetch(`${BASE_URL}/api/health`, { credentials: "include" })
  return response.ok
}
