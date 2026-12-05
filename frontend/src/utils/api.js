// API client for Resume Intelligence Platform backend
const rawBaseUrl = (import.meta.env.VITE_API_URL || "http://127.0.0.1:8000").trim()
const baseUrlWithProtocol = /^https?:\/\//i.test(rawBaseUrl)
  ? rawBaseUrl
  : `${/^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(rawBaseUrl) ? "http" : "https"}://${rawBaseUrl}`
export const BASE_URL = baseUrlWithProtocol.replace(/\/+$/, "")

export async function screenResume(file, jobDescription) {
  const formData = new FormData()
  formData.append("resume", file)
  formData.append("job_description", jobDescription)

  const controller = new AbortController()
  const timeoutId = window.setTimeout(() => controller.abort(), 120_000)

  let response
  try {
    response = await fetch(`${BASE_URL}/api/screen`, {
      method: "POST",
      body: formData,
      signal: controller.signal,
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

export async function getTemplates() {
  const response = await fetch(`${BASE_URL}/api/templates`)
  if (!response.ok) throw new Error("Failed to load templates")
  return response.json()
}

export async function healthCheck() {
  const response = await fetch(`${BASE_URL}/api/health`)
  return response.ok
}
