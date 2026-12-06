import unittest

from app.services.parser import (
    count_projects,
    extract_experience_summary,
    extract_experience_years,
    extract_resume_sections,
)


class ExperienceExtractionTests(unittest.TestCase):
    def test_project_experience_headings_and_inline_skills_are_extracted(self):
        resume = """Jordan Example
SKILLS: Python | React
EDUCATION:
B.Tech Computer Science 2023 - 2027
PROJECT EXPERIENCE
ResumeIQ — AI resume analyzer (React, FastAPI)
Built an analyzer used by 3 student groups.

Smart Planner (Python)
Developed a schedule optimizer.
INTERNSHIPS
Backend Intern | May 2025 - Aug 2025
"""

        sections = extract_resume_sections(resume)

        self.assertIn("Python | React", sections["skills"])
        self.assertIn("ResumeIQ", sections["projects"])
        self.assertEqual(count_projects(resume), 2)

    def test_education_and_project_dates_are_not_counted_as_experience(self):
        resume = """Education
B.Tech Computer Science 2023 - 2027

Projects
Campus Planner 2024 - 2026
- Built a course scheduling tool.

Internships
Software Engineering Intern
May 2025 - Aug 2025
"""

        summary = extract_experience_summary(resume)

        self.assertEqual(summary["experience_months"], 4)
        self.assertEqual(summary["experience_years"], 0.3)
        self.assertEqual(summary["full_time_months"], 0)
        self.assertEqual(summary["internship_months"], 4)
        self.assertEqual(summary["experience_label"], "4 Months (Internships)")
        self.assertTrue(summary["is_undergraduate"])
        self.assertEqual(extract_experience_years(resume), 0.3)

    def test_overlapping_internships_are_merged(self):
        resume = """Experience
Software Engineering Intern
May 2025 - Aug 2025
Research Intern
Jun 2025 - Sep 2025
"""

        summary = extract_experience_summary(resume)

        self.assertEqual(summary["internship_months"], 5)
        self.assertEqual(summary["experience_months"], 5)

    def test_internship_role_is_detected_across_multiline_employer_details(self):
        resume = """Experience
Backend Engineering Intern
Example Labs, Remote
May 2025 - Aug 2025
"""

        summary = extract_experience_summary(resume)

        self.assertEqual(summary["full_time_months"], 0)
        self.assertEqual(summary["internship_months"], 4)
        self.assertEqual(summary["experience_label"], "4 Months (Internships)")

    def test_project_count_stops_before_internship_section(self):
        resume = """Projects
Campus Planner | React
        Built a scheduling interface
Portfolio Tracker | Python
        Added reporting features

Internships
Data Science Intern | Example Lab
May 2025 - Aug 2025
"""

        self.assertEqual(count_projects(resume), 2)

    def test_project_titles_with_dates_and_bullet_markers_are_counted(self):
        resume = """Projects
- Campus Planner | May 2024 - Aug 2024
  - Built a scheduling interface.
Portfolio Tracker (Python) 2023 - 2024
Created a reporting dashboard.
"""

        self.assertEqual(count_projects(resume), 2)


if __name__ == "__main__":
    unittest.main()
