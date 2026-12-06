import unittest

from app.services.ats_engine import ATSEngine


class ATSSectionDetectionTests(unittest.TestCase):
    def test_section_names_in_prose_do_not_count_as_real_headings(self):
        score, found, missing = ATSEngine()._check_sections(
            "My experience includes education, projects, and technical skills."
        )

        self.assertEqual(score, 0)
        self.assertEqual(found, [])
        self.assertEqual(missing, ["experience", "education", "skills"])

    def test_project_experience_and_internships_count_as_section_headings(self):
        score, found, missing = ATSEngine()._check_sections(
            "PROJECT EXPERIENCE\nResume analyzer\n\nINTERNSHIPS\n"
        )

        self.assertIn("experience", found)
        self.assertIn("projects", found)
        self.assertIn("skills", missing)
        self.assertNotIn("experience", missing)


if __name__ == "__main__":
    unittest.main()
