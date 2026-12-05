"""Grounded AI Resume Improvement & Recommendation Engine."""

import re
from typing import List, Dict, Any, Optional


class ResumeOptimizer:
    """Generates actionable, grounded resume improvement recommendations."""

    _WEAK_OPENINGS = (
        (re.compile(r"worked on\b", re.IGNORECASE), "Contributed to"),
        (re.compile(r"helped with\b", re.IGNORECASE), "Supported"),
        (re.compile(r"assisted with\b", re.IGNORECASE), "Supported"),
        (re.compile(r"was responsible for\b", re.IGNORECASE), "Handled"),
        (re.compile(r"responsible for\b", re.IGNORECASE), "Handled"),
        (re.compile(r"involved in\b", re.IGNORECASE), "Contributed to"),
        (re.compile(r"participated in\b", re.IGNORECASE), "Contributed to"),
    )
    _SKILLS_HEADING = re.compile(
        r"^\s*(?:skills|technical skills|core competencies|tech stack|expertise)"
        r"(?:\s*[:\-]\s*.*)?\s*$",
        re.IGNORECASE,
    )
    _SECTION_HEADING = re.compile(
        r"^\s*(?:summary|professional summary|objective|profile|experience|"
        r"work experience|professional experience|employment|work history|"
        r"internships?|internship experience|education|academic background|"
        r"projects?|personal projects|key projects|notable projects|"
        r"certifications?|achievements|awards|publications|languages|interests)"
        r"\s*[:\-]?\s*$",
        re.IGNORECASE,
    )

    def generate_tailored_resume(
        self,
        resume_text: str,
        missing_skills: List[Dict[str, Any]],
        confirmed_keywords: Optional[List[str]] = None,
    ) -> Dict[str, Any]:
        """Strengthen weak bullet openings without adding unsupported claims."""
        changes = []
        tailored_lines = []
        missing_keyword_names = list(dict.fromkeys(
            item["skill"]
            for item in missing_skills
            if item.get("skill")
        ))
        verified_keywords = list(dict.fromkeys(
            keyword
            for keyword in (confirmed_keywords or [])
            if keyword in missing_keyword_names
        ))

        for line in resume_text.splitlines(keepends=True):
            content = line.rstrip("\r\n")
            line_ending = line[len(content):]
            prefix_match = re.match(r"^(\s*(?:(?:[-*•]|\d+[.)])\s*)?)", content)
            prefix = prefix_match.group(1) if prefix_match else ""
            bullet_text = content[len(prefix):]

            for pattern, replacement in self._WEAK_OPENINGS:
                match = pattern.match(bullet_text)
                if match:
                    tailored_line = (
                        f"{prefix}{replacement}{bullet_text[match.end():]}{line_ending}"
                    )
                    changes.append({
                        "original": content,
                        "tailored": tailored_line.rstrip("\r\n"),
                        "reason": "Strengthens the opening verb while preserving the original claim and details.",
                    })
                    tailored_lines.append(tailored_line)
                    break
            else:
                tailored_lines.append(line)

        tailored_text = "".join(tailored_lines)
        if verified_keywords:
            tailored_text = self._insert_verified_skills(tailored_text, verified_keywords)

        keywords_to_verify = [
            keyword for keyword in missing_keyword_names if keyword not in verified_keywords
        ]
        return {
            "tailored_text": tailored_text,
            "changes": changes,
            "keywords_to_verify": keywords_to_verify,
            "keywords_added": verified_keywords,
            "metrics_guidance": (
                "Add measurable outcomes only when you can verify them; "
                "no numbers or experience have been invented."
            ),
        }

    def _insert_verified_skills(self, resume_text: str, keywords: List[str]) -> str:
        lines = resume_text.splitlines(keepends=True)
        heading_index = next(
            (index for index, line in enumerate(lines) if self._SKILLS_HEADING.match(line.strip())),
            None,
        )
        if heading_index is None:
            section_start = len(lines)
            existing_section = ""
        else:
            section_start = heading_index + 1
            section_end = next(
                (
                    index
                    for index in range(section_start, len(lines))
                    if self._SECTION_HEADING.match(lines[index].strip())
                ),
                len(lines),
            )
            existing_section = "".join(lines[section_start:section_end]).lower()
            section_start = section_end

        additions = [
            keyword for keyword in keywords
            if keyword.lower() not in existing_section
        ]
        if not additions:
            return resume_text

        skill_line = f"Verified skills: {', '.join(additions)}\n"
        if heading_index is None:
            separator = "" if not resume_text or resume_text.endswith("\n") else "\n"
            return f"{resume_text}{separator}Skills\n{skill_line}"

        if section_start > 0 and not lines[section_start - 1].endswith(("\n", "\r")):
            skill_line = "\n" + skill_line
        lines.insert(section_start, skill_line)
        return "".join(lines)

    def generate_recommendations(
        self,
        resume_text: str,
        missing_skills: List[Dict[str, Any]],
        matched_skills: List[Dict[str, Any]],
    ) -> List[Dict[str, str]]:
        """
        Generate grounded suggestions without fabricating candidate experience.
        """
        recommendations = []

        # 1. Critical Missing Skills Suggestion
        if missing_skills:
            top_missing = [s["skill"] for s in missing_skills[:3]]
            recommendations.append({
                "type": "CRITICAL_SKILL",
                "title": f"Target Role Keywords Missing ({', '.join(top_missing)})",
                "description": f"The job description highlights requirements for {', '.join(top_missing)}.",
                "suggestion": f"If you possess hands-on experience or academic projects using {top_missing[0]}, explicitly highlight it under your Technical Skills and Project sections."
            })

        # 2. Quantification / Metric Suggestion
        numbers_found = any(char.isdigit() for char in resume_text)
        if not numbers_found or resume_text.count("%") + sum(1 for w in resume_text.split() if w.replace(".", "").isdigit()) < 4:
            recommendations.append({
                "type": "QUANTIFICATION",
                "title": "Quantify Achievement Impact (Google X-Y-Z Formula)",
                "description": "Recruiters and ATS favor measurable outcomes when those measurements are known and verifiable.",
                "suggestion": "Add a verified scale or outcome to relevant bullets, such as [measured result] by [verified amount]. Do not estimate or invent metrics."
            })

        # 3. Action Verb & Evidence Reinforcement
        strong_verbs = ["architected", "engineered", "optimized", "spearheaded", "deployed", "scaled"]
        verbs_present = sum(1 for v in strong_verbs if v in resume_text.lower())
        if verbs_present < 2:
            recommendations.append({
                "type": "ACTION_VERB",
                "title": "Strengthen Action Verbs in Bullet Points",
                "description": "Replace passive verbs like 'worked on' or 'helped with' with active engineering verbs.",
                "suggestion": "Lead with impactful verbs such as 'Spearheaded', 'Engineered', 'Optimized', 'Integrated', or 'Refactored'."
            })

        # 4. ATS Structural Checklist
        recommendations.append({
            "type": "FORMATTING",
            "title": "ATS Formatting Compliance",
            "description": "Standard ATS parsers parse standard section headings most reliably.",
            "suggestion": "Ensure headings use standard naming: 'Professional Summary', 'Technical Skills', 'Experience', 'Projects', 'Education'."
        })

        return recommendations
