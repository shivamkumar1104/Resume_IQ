import { afterEach, expect, it, vi } from "vitest"
import { act, create } from "react-test-renderer"
import App from "../src/App.jsx"

let renderer

const getText = (node) =>
  node.children.map((child) => (typeof child === "string" ? child : getText(child))).join("")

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
  expect(renderer.root.findAllByType("h1").some((heading) => heading.children.join("").includes("Analyze a"))).toBe(true)

  act(() => findButton("Back").props.onClick())
  expect(findButton("Analyze a Resume")).toBeTruthy()
  expect(renderer.root.findAllByType("h1").some((heading) => getText(heading).includes("Resume Intelligence"))).toBe(true)
})
