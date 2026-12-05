import { expect, it } from "vitest"
import { getScoreColors } from "../src/components/ui/ScoreRing.jsx"

it("uses low, medium, and high score colors at the configured thresholds", () => {
  expect(getScoreColors(49).stroke).toBe("var(--score-low)")
  expect(getScoreColors(50).stroke).toBe("var(--score-medium)")
  expect(getScoreColors(75).stroke).toBe("var(--score-medium)")
  expect(getScoreColors(76).stroke).toBe("var(--score-high)")
})
