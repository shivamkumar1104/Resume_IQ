import { afterEach, expect, it, vi } from "vitest"
import {
  getAuthProfile,
  getScreeningHistory,
  loginWithGoogle,
  logout,
  screenResume,
} from "../src/utils/api.js"

afterEach(() => vi.unstubAllGlobals())

it("sends Google credentials and includes cookies in authentication requests", async () => {
  const fetchMock = vi.fn()
    .mockResolvedValueOnce({
      ok: true,
      json: async () => ({ user: { id: "google-sub", email: "user@example.com" } }),
    })
    .mockResolvedValueOnce({
      ok: true,
      json: async () => ({ user: { id: "google-sub", email: "user@example.com" } }),
    })
    .mockResolvedValueOnce({
      ok: true,
      json: async () => ({ reports: [] }),
    })
    .mockResolvedValueOnce({
      ok: true,
      json: async () => ({ message: "Logged out" }),
    })
  vi.stubGlobal("fetch", fetchMock)

  await loginWithGoogle("signed-google-id-token")
  expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({
    credential: "signed-google-id-token",
  })
  expect(fetchMock.mock.calls[0][1].credentials).toBe("include")
  await getAuthProfile()
  await getScreeningHistory()
  await logout()
  expect(fetchMock.mock.calls.every(([, options]) => options.credentials === "include")).toBe(true)
})

it("treats a missing session as signed out", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
    ok: false,
    status: 401,
    json: async () => ({ detail: "Not authenticated" }),
  }))

  await expect(getAuthProfile()).resolves.toBeNull()
})

it("includes the HttpOnly session cookie when screening a resume", async () => {
  vi.stubGlobal("window", {
    setTimeout: vi.fn(() => 1),
    clearTimeout: vi.fn(),
  })
  const fetchMock = vi.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ scores: {} }),
  })
  vi.stubGlobal("fetch", fetchMock)

  await screenResume(new Blob(["resume content"]), "job description")

  expect(fetchMock.mock.calls[0][1].credentials).toBe("include")
  expect(fetchMock.mock.calls[0][1].body.get("job_description")).toBe("job description")
})
