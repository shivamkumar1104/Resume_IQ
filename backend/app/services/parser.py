"""Resume contact and basic structure extractor.

Extracts:
- Name
- Email
- Phone
- LinkedIn
- GitHub
- Portfolio / personal website
- Resume sections
- Estimated experience
- Project count
"""

import re
import datetime
from typing import Dict, Optional, List

import spacy


# ---------------------------------------------------------------------
# SpaCy model
# ---------------------------------------------------------------------

try:
    nlp = spacy.load("en_core_web_sm")
except OSError:
    nlp = spacy.blank("en")


# ---------------------------------------------------------------------
# Constants
# ---------------------------------------------------------------------

_SECTION_HEADERS = [
    "summary",
    "professional summary",
    "objective",
    "profile",

    "experience",
    "work experience",
    "professional experience",
    "employment",
    "work history",
    "internship",
    "internships",
    "internship experience",

    "education",
    "academic background",
    "academic qualifications",

    "skills",
    "technical skills",
    "core competencies",
    "tech stack",
    "expertise",

    "projects",
    "project",
    "personal projects",
    "key projects",
    "notable projects",
    "academic projects",

    "certifications",
    "certificates",
    "professional certifications",

    "achievements",
    "awards",

    "publications",

    "languages",
    "interests",
]


# Common portfolio hosting platforms.
PORTFOLIO_HOSTS = (
    "vercel.app",
    "netlify.app",
    "github.io",
    "pages.dev",
    "web.app",
    "firebaseapp.com",
)


# ---------------------------------------------------------------------
# URL extraction
# ---------------------------------------------------------------------

URL_PATTERN = re.compile(
    r"""
    (?:
        https?://
    )?
    (?:
        www\.
    )?
    [a-zA-Z0-9-]+
    (?:
        \.[a-zA-Z0-9-]+
    )+
    (?:
        /[^\s<>()\[\]]*
    )?
    """,
    re.VERBOSE | re.IGNORECASE,
)


def normalize_url(url: str) -> str:
    """Clean and normalize an extracted URL."""

    url = url.strip()
    url = url.rstrip(".,;:!?)]}\"'")

    if not url.startswith(("http://", "https://")):
        url = "https://" + url

    return url


def extract_urls(text: str) -> List[str]:
    """Extract all URLs from resume text."""

    matches = URL_PATTERN.findall(text)

    urls = []

    for url in matches:
        normalized = normalize_url(url)

        if normalized not in urls:
            urls.append(normalized)

    return urls


# ---------------------------------------------------------------------
# Contact extraction
# ---------------------------------------------------------------------

def extract_contact_info(
    text: str,
) -> Dict[str, Optional[str]]:
    """
    Extract contact information from resume text.

    Returns:
        name
        email
        phone
        linkedin
        github
        portfolio
    """

    name = None
    email = None
    phone = None
    linkedin = None
    github = None
    portfolio = None

    # -------------------------------------------------------------
    # Email
    # -------------------------------------------------------------

    email_match = re.search(
        r"\b[a-zA-Z0-9._%+\-]+"
        r"@[a-zA-Z0-9.\-]+\."
        r"[a-zA-Z]{2,}\b",
        text,
        re.IGNORECASE,
    )

    if email_match:
        email = email_match.group(0).strip()


    # -------------------------------------------------------------
    # Phone
    # -------------------------------------------------------------

    phone_patterns = [
        r"\+?\d{1,3}[\s.-]?\(?\d{2,5}\)?[\s.-]?\d{3,5}[\s.-]?\d{3,5}",
        r"\b\d{10}\b",
    ]

    for pattern in phone_patterns:
        phone_match = re.search(pattern, text)

        if phone_match:
            phone = phone_match.group(0).strip()
            break


    # -------------------------------------------------------------
    # Extract URLs
    # -------------------------------------------------------------

    urls = extract_urls(text)


    # -------------------------------------------------------------
    # Identify LinkedIn / GitHub / Portfolio
    # -------------------------------------------------------------

    for url in urls:

        lower_url = url.lower()

        # LinkedIn
        if "linkedin.com/in/" in lower_url:
            linkedin = url
            continue

        # GitHub
        if "github.com/" in lower_url:
            github = url
            continue

        # Known portfolio hosting platforms
        if any(host in lower_url for host in PORTFOLIO_HOSTS):
            if portfolio is None:
                portfolio = url
            continue

        # Generic personal website
        #
        # We don't assume every unknown domain is a portfolio.
        # However, if it is not LinkedIn/GitHub and looks like a
        # personal domain, consider it a portfolio candidate.
        if portfolio is None:
            portfolio = url


    # -------------------------------------------------------------
    # SpaCy NER name extraction
    # -------------------------------------------------------------

    header_text = text[:1000]

    doc = nlp(header_text)

    for ent in doc.ents:

        if ent.label_ == "PERSON":

            candidate = ent.text.strip()

            words = candidate.split()

            if 2 <= len(words) <= 4:
                name = candidate
                break


    # -------------------------------------------------------------
    # Name fallback
    # -------------------------------------------------------------

    if not name:

        lines = [
            line.strip()
            for line in text.splitlines()
            if line.strip()
        ]

        # Usually the candidate's name is near the top.
        for line in lines[:10]:

            # Remove common labels.
            cleaned = re.sub(
                r"^(name|resume|cv)\s*[:\-]\s*",
                "",
                line,
                flags=re.IGNORECASE,
            ).strip()

            # Basic name pattern.
            if re.fullmatch(
                r"[A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+){1,3}",
                cleaned,
            ):
                name = cleaned
                break


    return {
        "name": name,
        "email": email,
        "phone": phone,
        "linkedin": linkedin,
        "github": github,
        "portfolio": portfolio,
    }


# ---------------------------------------------------------------------
# Section detection
# ---------------------------------------------------------------------

def detect_sections(text: str) -> Dict[str, bool]:
    """
    Detect standard resume sections.

    Uses line-based matching to reduce false positives.
    """

    detected = {
        header: False
        for header in _SECTION_HEADERS
    }

    for header in _SECTION_HEADERS:
        detected[header] = any(
            _matches_section_heading(line, (header,))
            for line in text.splitlines()
        )

    return detected


# ---------------------------------------------------------------------
# Experience calculation
# ---------------------------------------------------------------------

MONTHS = {
    "jan": 1,
    "january": 1,
    "feb": 2,
    "february": 2,
    "mar": 3,
    "march": 3,
    "apr": 4,
    "april": 4,
    "may": 5,
    "jun": 6,
    "june": 6,
    "jul": 7,
    "july": 7,
    "aug": 8,
    "august": 8,
    "sep": 9,
    "sept": 9,
    "september": 9,
    "oct": 10,
    "october": 10,
    "nov": 11,
    "november": 11,
    "dec": 12,
    "december": 12,
}

_SECTION_KIND_ALIASES = {
    "summary": None,
    "professional summary": None,
    "objective": None,
    "profile": None,
    "experience": "experience",
    "work experience": "experience",
    "professional experience": "experience",
    "employment": "experience",
    "employment history": "experience",
    "work history": "experience",
    "experience internships": "experience",
    "work experience internships": "experience",
    "professional experience internships": "experience",
    "internship": "internships",
    "internships": "internships",
    "internship experience": "internships",
    "experience and internships": "internships",
    "work experience and internships": "internships",
    "experience internship": "experience",
    "education": "education",
    "academic background": "education",
    "academic qualifications": "education",
    "qualifications": "education",
    "skills": "skills",
    "technical skills": "skills",
    "core competencies": "skills",
    "tech stack": "skills",
    "expertise": "skills",
    "projects": "projects",
    "project": "projects",
    "personal projects": "projects",
    "key projects": "projects",
    "notable projects": "projects",
    "academic projects": "projects",
    "project experience": "projects",
    "project work": "projects",
    "certifications": None,
    "certificates": None,
    "professional certifications": None,
    "licenses": None,
    "achievements": None,
    "awards": None,
    "publications": None,
    "languages": None,
    "interests": None,
    "volunteer experience": None,
    "references": None,
}

_DATE_RANGE_PATTERN = re.compile(
    r"""
    (
        (?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|
        Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|
        Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|
        Nov(?:ember)?|Dec(?:ember)?)\.?\s+\d{4}
        |
        \d{4}
    )
    \s*(?:[-–—]|\bto\b)\s*
    (
        (?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|
        Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|
        Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|
        Nov(?:ember)?|Dec(?:ember)?)\.?\s+\d{4}
        |
        \d{4}
        |
        present
        |
        current
        |
        now
    )
    """,
    re.IGNORECASE | re.VERBOSE,
)


def _parse_date(value: str) -> Optional[datetime.date]:
    """Parse common resume date formats."""

    value = value.strip().lower()

    # Present / current
    if value in {"present", "current", "now"}:
        today = datetime.date.today()
        return datetime.date(today.year, today.month, 1)

    # Month + year
    month_year = re.fullmatch(
        r"([a-z]+)\.?\s+(\d{4})",
        value,
    )

    if month_year:

        month_name = month_year.group(1)
        year = int(month_year.group(2))

        month = MONTHS.get(month_name)

        if month:
            return datetime.date(year, month, 1)

    # Year only
    if re.fullmatch(r"\d{4}", value):

        year = int(value)

        return datetime.date(year, 1, 1)

    return None


def _normalize_section_heading(line: str) -> str:
    line = re.sub(r"^\s*(?:[-*•▪]\s*)", "", line)
    cleaned = re.sub(r"[^a-zA-Z0-9\s]", " ", line)
    return re.sub(r"\s+", " ", cleaned).strip().lower()


def _matches_section_heading(line: str, aliases: tuple) -> bool:
    normalized_line = _normalize_section_heading(line)
    if normalized_line in aliases:
        return True

    raw_line = re.sub(r"^\s*(?:[-*•▪]\s*)", "", line).strip()
    for alias in sorted(aliases, key=len, reverse=True):
        flexible_alias = r"\s+".join(re.escape(part) for part in alias.split())
        if re.match(
            rf"^{flexible_alias}\s*[:|–—-]\s*",
            raw_line,
            re.IGNORECASE,
        ):
            return True
    return False


def has_section_heading(text: str, aliases: List[str]) -> bool:
    """Check heading lines, not incidental mentions of section names in prose."""
    return any(
        _matches_section_heading(line, tuple(alias.lower() for alias in aliases))
        for line in text.splitlines()
    )


def extract_resume_sections(text: str) -> Dict[str, str]:
    """Extract recognized resume sections without treating their dates as work history."""
    sections = {
        "experience": [],
        "internships": [],
        "education": [],
        "skills": [],
        "projects": [],
    }
    active_section = None

    for line in text.splitlines():
        matched_heading = next(
            (
                heading
                for heading in sorted(_SECTION_KIND_ALIASES, key=len, reverse=True)
                if _matches_section_heading(line, (heading,))
            ),
            None,
        )
        if matched_heading is not None:
            section_kind = _SECTION_KIND_ALIASES[matched_heading]
            active_section = section_kind
            if active_section in sections:
                heading_pattern = re.compile(
                    rf"^\s*(?:[-*•▪]\s*)?"
                    + r"\s+".join(re.escape(part) for part in matched_heading.split())
                    + r"\s*[:|–—-]\s*(.*?)\s*$",
                    re.IGNORECASE,
                )
                heading_match = heading_pattern.match(line)
                if heading_match and heading_match.group(1):
                    sections[active_section].append(heading_match.group(1))
        elif active_section in sections:
            sections[active_section].append(line)

    return {
        section: "\n".join(lines).strip()
        for section, lines in sections.items()
    }


def _merge_interval_months(intervals: List[tuple]) -> int:
    """Return unique calendar months covered by date intervals."""
    month_ranges = sorted(
        (
            start.year * 12 + start.month - 1,
            end.year * 12 + end.month - 1,
        )
        for start, end in intervals
    )
    if not month_ranges:
        return 0

    total_months = 0
    current_start, current_end = month_ranges[0]
    for start, end in month_ranges[1:]:
        if start <= current_end:
            current_end = max(current_end, end)
        else:
            total_months += current_end - current_start + 1
            current_start, current_end = start, end
    return total_months + current_end - current_start + 1


def _experience_intervals(section_text: str, internship_section: bool = False) -> tuple:
    full_time = []
    internships = []
    lines = section_text.splitlines()
    role_context = []

    for line in lines:
        date_matches = list(_DATE_RANGE_PATTERN.finditer(line))
        if not date_matches:
            role_context.append(line)
            role_context = role_context[-4:]
            continue

        context = " ".join([*role_context, line])
        is_internship = internship_section or bool(
            re.search(r"\bintern(?:ship)?s?\b", context, re.IGNORECASE)
        )
        for match in date_matches:
            start = _parse_date(match.group(1))
            end = _parse_date(match.group(2))
            if not start or not end or end < start:
                continue
            (internships if is_internship else full_time).append((start, end))
        role_context = []

    return full_time, internships


def extract_experience_summary(text: str) -> Dict[str, object]:
    """Estimate work and internship duration only from their own resume sections."""
    sections = extract_resume_sections(text)
    full_time, experience_internships = _experience_intervals(sections["experience"])
    _, section_internships = _experience_intervals(
        sections["internships"],
        internship_section=True,
    )
    internships = experience_internships + section_internships
    total_months = _merge_interval_months(full_time + internships)
    full_time_months = _merge_interval_months(full_time)
    internship_months = _merge_interval_months(internships)

    education = sections["education"]
    is_undergraduate = bool(
        re.search(
            r"\b(?:undergraduate|currently\s+pursuing|pursuing|currently\s+enrolled|"
            r"expected\s+(?:graduation|to\s+graduate)|student)\b",
            education,
            re.IGNORECASE,
        )
    )
    if not is_undergraduate:
        for match in _DATE_RANGE_PATTERN.finditer(education):
            end = _parse_date(match.group(2))
            if end and end.year > datetime.date.today().year:
                is_undergraduate = True
                break

    if full_time_months and internship_months:
        experience_label = (
            f"{full_time_months / 12:.1f} y full-time + "
            f"{internship_months} mo internships"
        )
    elif internship_months:
        experience_label = f"{internship_months} Month{'s' if internship_months != 1 else ''} (Internships)"
    elif full_time_months:
        experience_label = (
            f"{full_time_months} Months (Work Experience)"
            if full_time_months < 12
            else f"{full_time_months / 12:.1f} y"
        )
    elif is_undergraduate:
        experience_label = "Fresher / Undergraduate"
    else:
        experience_label = "Fresher"

    return {
        "experience_years": round(total_months / 12, 1),
        "experience_months": total_months,
        "full_time_months": full_time_months,
        "internship_months": internship_months,
        "is_undergraduate": is_undergraduate,
        "experience_label": experience_label,
    }


def extract_experience_years(text: str) -> float:
    """Return dated work/internship experience, excluding education and projects."""
    return extract_experience_summary(text)["experience_years"]


# ---------------------------------------------------------------------
# Project counting
# ---------------------------------------------------------------------

def count_projects(text: str) -> int:
    """
    Estimate number of projects in the resume.

    Uses the Projects section and project-like headings.
    """

    project_lines = [
        line.strip()
        for line in extract_resume_sections(text)["projects"].splitlines()
        if line.strip()
    ]
    if not project_lines:
        return 0


    # -------------------------------------------------------------
    # Detect project headings
    # -------------------------------------------------------------

    project_count = 0
    description_start = re.compile(
        r"^(?:a|an|the|my|our|this|these|built|developed|created|implemented|"
        r"designed|worked|helped|assisted|contributed|added|supported|used|using|"
        r"led|managed|automated|integrated|deployed|optimized|reduced|increased|"
        r"analyzed|configured|collaborated|provided|performed|responsible|"
        r"experience|education|skills|technologies|tools|tech\s+stack|"
        r"technologies\s+used)\b",
        re.IGNORECASE,
    )
    action_description_start = re.compile(
        r"^(?:built|developed|created|implemented|designed|worked|helped|"
        r"assisted|contributed|added|supported|used|using|led|managed|"
        r"automated|integrated|deployed|optimized|reduced|increased|analyzed|"
        r"configured|collaborated|provided|performed|responsible|leveraged|"
        r"utilized|achieved|delivered|engineered|architected|researched|"
        r"consists|features|allows|enables)\b",
        re.IGNORECASE,
    )

    for index, line in enumerate(project_lines):
        project_line = re.sub(r"^\s*[-*•▪]\s*", "", line).strip()

        # Example:
        # Resume Analyzer
        # AI Resume Parser
        # E-Commerce Platform

        matches_title_shape = bool(
            re.match(r"^[\w][\w .,&()/#+'’|:–—-]{1,120}$", project_line, re.UNICODE)
        )
        is_formatted_title = project_line[0].isupper() or any(
            separator in project_line for separator in ("|", ":", "–", "—")
        )
        is_title = (
            matches_title_shape
            and is_formatted_title
            and bool(re.search(r"[A-Za-z]", project_line))
            and not description_start.match(project_line)
            and not project_line.endswith((".", "!", "?"))
        )
        if not is_title and index + 1 < len(project_lines):
            next_line = re.sub(r"^\s*[-*•▪]\s*", "", project_lines[index + 1]).strip()
            is_title = (
                matches_title_shape
                and bool(re.search(r"[A-Za-z]", project_line))
                and not description_start.match(project_line)
                and not project_line.endswith((".", "!", "?"))
                and (
                    action_description_start.match(next_line) is not None
                )
            )
        if is_title:
            project_count += 1


    # -------------------------------------------------------------
    # Fallback: project numbers
    # -------------------------------------------------------------

    numbered_projects = re.findall(
        r"\bproject\s*\d+\b",
        "\n".join(project_lines),
        re.IGNORECASE,
    )

    project_count = max(
        project_count,
        len(numbered_projects),
    )


    return min(project_count, 20)