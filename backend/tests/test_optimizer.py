import unittest

from app.services.optimizer import ResumeOptimizer


class ResumeOptimizerTests(unittest.TestCase):
    def test_tailoring_preserves_claims_and_does_not_invent_metrics(self):
        source = "- Worked on a React dashboard used by 12 internal teams.\n"
        result = ResumeOptimizer().generate_tailored_resume(
            source,
            [{"skill": "Kubernetes"}, {"skill": "AWS"}],
        )

        self.assertEqual(
            result["tailored_text"],
            "- Contributed to a React dashboard used by 12 internal teams.\n",
        )
        self.assertEqual(len(result["changes"]), 1)
        self.assertEqual(result["keywords_to_verify"], ["Kubernetes", "AWS"])
        self.assertNotIn("25%", result["tailored_text"])
        self.assertIn("verify", result["metrics_guidance"])

    def test_recommendations_use_verified_metric_placeholders(self):
        recommendations = ResumeOptimizer().generate_recommendations(
            "Built API with FastAPI",
            [],
            [],
        )
        quantification = next(
            item for item in recommendations if item["type"] == "QUANTIFICATION"
        )

        self.assertIn("[verified amount]", quantification["suggestion"])
        self.assertNotIn("5k active users", quantification["suggestion"])

    def test_only_user_confirmed_missing_keywords_are_added_to_skills(self):
        source = "Skills\nPython, React\n\nExperience\nWorked on a dashboard.\n"
        result = ResumeOptimizer().generate_tailored_resume(
            source,
            [{"skill": "Kubernetes"}, {"skill": "AWS"}],
            ["Kubernetes", "Unlisted"],
        )

        self.assertIn("Verified skills: Kubernetes", result["tailored_text"])
        self.assertNotIn("AWS", result["tailored_text"])
        self.assertNotIn("Unlisted", result["tailored_text"])
        self.assertEqual(result["keywords_added"], ["Kubernetes"])
        self.assertEqual(result["keywords_to_verify"], ["AWS"])


if __name__ == "__main__":
    unittest.main()
