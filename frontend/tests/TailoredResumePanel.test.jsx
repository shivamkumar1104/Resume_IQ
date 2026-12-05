import { afterEach, expect, it, vi } from "vitest"
import { act, create } from "react-test-renderer"
import { ResultsDashboard } from "../src/components/ResultsDashboard.jsx"
import { TailoredResumePanel } from "../src/components/TailoredResumePanel.jsx"

let renderer

afterEach(() => {
  if (renderer) {
    act(() => renderer.unmount())
    renderer = null
  }
})

const result = {
  filename: "resume.txt",
  contact: {},
  scores: { final_score: 56 },
  skills: { matched: [], missing: [], all_candidate_skills: [] },
  ats_report: {},
  improvements: [],
  recommended_templates: [],
}

it("opens the tailoring panel from the score section and requests tailoring", () => {
  const onTailor = vi.fn()
  act(() => {
    renderer = create(
      <ResultsDashboard
        result={result}
        onTailor={onTailor}
        tailoring={{ status: "idle", result: null, error: null }}
      />,
    )
  })

  const button = renderer.root.findAllByType("button")
    .find((item) => item.children.join("").includes("Tailor Resume to Fix Gaps"))
  act(() => button.props.onClick())

  expect(onTailor).toHaveBeenCalledOnce()
  expect(renderer.root.findAll((node) => node.props.role === "dialog")).toHaveLength(1)
})

it("sends selected missing keywords for verification before applying them", () => {
  const onApplyVerifiedKeywords = vi.fn()
  act(() => {
    renderer = create(
      <TailoredResumePanel
        open
        onClose={() => {}}
        onApplyVerifiedKeywords={onApplyVerifiedKeywords}
        tailoring={{
          status: "success",
          result: {
            original_score: 50,
            projected_score: 70,
            score_note: "Heuristic projection.",
            tailored_text: "Skills\nPython\n",
            changes: [],
            keywords_to_verify: ["Kubernetes"],
            keywords_added: [],
            metrics_guidance: "Use verified metrics only.",
          },
        }}
      />,
    )
  })

  const checkbox = renderer.root.findByType("input")
  act(() => checkbox.props.onChange({ target: { checked: true } }))
  const applyButton = renderer.root.findAllByType("button")
    .find((button) => button.children.join("").includes("Add selected verified skills"))
  act(() => applyButton.props.onClick())

  expect(onApplyVerifiedKeywords).toHaveBeenCalledWith(["Kubernetes"])
})
