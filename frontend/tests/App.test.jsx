import { afterEach, beforeEach, expect, it, vi } from "vitest"
import { act, create } from "react-test-renderer"
import App from "../src/App.jsx"

let renderer

const getText = (node) =>
  node.children.map((child) => (typeof child === "string" ? child : getText(child))).join("")

beforeEach(() => {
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
  vi.unstubAllGlobals()
})

it("returns to the landing page when Back is pressed", () => {
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      observe() {}
      disconnect() {}
    },
  )

  act(() => {
    renderer = create(<App />)
  })

  const findButton = (label) =>
    renderer.root.findAllByType("button").find((button) => button.children.join("").includes(label))

  act(() => findButton("Analyze a Resume").props.onClick())
  expect(renderer.root.findAll(
    (node) => node.props.role === "dialog" && node.props["aria-label"] === "Resume analysis",
  )).toHaveLength(1)
  expect(renderer.root.findAllByType("h1").some((heading) => heading.children.join("").includes("Analyze a"))).toBe(true)
  expect(findButton("Paste text")).toBeTruthy()

  act(() => findButton("Back").props.onClick())
  expect(findButton("Analyze a Resume")).toBeTruthy()
  expect(renderer.root.findAll(
    (node) => node.props.role === "dialog" && node.props["aria-label"] === "Resume analysis",
  )).toHaveLength(0)
  expect(renderer.root.findAllByType("h1").some((heading) => getText(heading).includes("Resume Intelligence"))).toBe(true)
})

it("updates the sample match score when a persona is selected", () => {
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      observe() {}
      disconnect() {}
    },
  )

  act(() => {
    renderer = create(<App />)
  })

  const productManagerButton = renderer.root.findAllByType("button")
    .find((button) => button.children.join("").includes("Product Manager"))
  act(() => productManagerButton.props.onClick())

  expect(renderer.root.findAllByType("strong").some((element) => element.children.join("") === "84")).toBe(true)
})

it("toggles the site between light and dark themes", () => {
  act(() => {
    renderer = create(<App />)
  })

  const getThemeButton = () =>
    renderer.root.findAllByType("button")
      .find((button) => button.props["aria-label"]?.startsWith("Switch to"))

  const initialLabel = getThemeButton().props["aria-label"]
  act(() => getThemeButton().props.onClick())
  expect(getThemeButton().props["aria-label"]).not.toBe(initialLabel)
})
