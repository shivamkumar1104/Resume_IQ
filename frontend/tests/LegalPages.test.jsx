import { afterEach, beforeEach, expect, it, vi } from "vitest"
import { act, create } from "react-test-renderer"
import App from "../src/App.jsx"

let renderer

const getText = (node) => (
  node.children.map((child) => (typeof child === "string" ? child : getText(child))).join("")
)

beforeEach(() => {
  const mockWindow = {
    location: { pathname: "/" },
    localStorage: {
      getItem: vi.fn(() => null),
      setItem: vi.fn(),
    },
    history: {
      replaceState: vi.fn((_state, _title, path) => {
        mockWindow.location.pathname = path
      }),
    },
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }
  vi.stubGlobal("window", mockWindow)
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
    ok: false,
    status: 401,
    json: async () => ({ detail: "Not authenticated" }),
  }))
})

afterEach(() => {
  if (renderer) {
    act(() => renderer.unmount())
    renderer = null
  }
  if (typeof window !== "undefined") window.history.replaceState({}, "", "/")
  vi.unstubAllGlobals()
})

it("renders the privacy policy at its public route", () => {
  window.history.replaceState({}, "", "/privacy")
  act(() => {
    renderer = create(<App />)
  })

  expect(renderer.root.findAllByType("h1").some((heading) => getText(heading) === "Privacy Policy")).toBe(true)
  expect(renderer.root.findAllByType("a").some((link) => link.props.href === "/terms")).toBe(true)
  expect(renderer.root.findAllByType("a").some(
    (link) => link.props.href === "mailto:shivambarnwal1110@gmail.com",
  )).toBe(true)
})

it("renders terms and conditions with the configured contact email", () => {
  window.history.replaceState({}, "", "/terms")
  act(() => {
    renderer = create(<App />)
  })

  expect(renderer.root.findAllByType("h1").some((heading) => getText(heading) === "Terms and Conditions")).toBe(true)
  expect(renderer.root.findAllByType("a").some(
    (link) => link.props.href === "mailto:shivambarnwal1110@gmail.com",
  )).toBe(true)
})

it("renders a home link for unknown routes", () => {
  window.history.replaceState({}, "", "/unknown-page")
  act(() => {
    renderer = create(<App />)
  })

  expect(renderer.root.findAllByType("h1").some((heading) => getText(heading).includes("isn’t in your resume"))).toBe(true)
  expect(renderer.root.findAllByType("a").some((link) => link.props.href === "/")).toBe(true)
})
