import unittest

from app.services.scorer import ScorerService


class GroundedScoringTests(unittest.TestCase):
    def test_missing_evidence_does_not_receive_fallback_section_scores(self):
        result = ScorerService().evaluate_candidate_fit(
            resume_text="",
            jd_text="",
            resume_skills=[],
            jd_skills=[],
            experience_years=0,
            project_count=0,
        )

        self.assertEqual(result["skill_coverage"], 0)
        self.assertEqual(result["experience_score"], 0)
        self.assertEqual(result["projects_score"], 0)
        self.assertEqual(result["education_score"], 0)


if __name__ == "__main__":
    unittest.main()
