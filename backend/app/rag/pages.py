"""Page numbers named in a question, in English or Bengali.

They mean physical PDF pages (the position in the file), which can differ from
the numbers printed on the pages.
"""

import re
import unicodedata

MAX_PAGES = 5  # a longer range is cut to its first pages

# \d matches Bengali digits too, and int() reads them.
_NUMBER = r"(\d{1,4})"
_TO = r"\s*(?:-|–|—|to\b|and\b|&|থেকে|ও(?![ঀ-৿])|এবং)\s*"
_RANGE = rf"{_NUMBER}(?:{_TO}{_NUMBER})?"
_BENGALI_PAGE = "(?:পৃষ্ঠা|পাতা|পেজ)"  # also matches পৃষ্ঠায়, পৃষ্ঠার, ...
_PATTERNS = [
    re.compile(unicodedata.normalize("NFC", pattern), re.IGNORECASE)
    for pattern in (
        # page 10, pages 10-12, page no. 10, pg 10
        rf"\b(?:pages?|pg\.?)\s*(?:numbers?\b|no\.?|#)?\s*[:\-]?\s*{_RANGE}",
        # 10th page
        r"\b(\d{1,4})(?:st|nd|rd|th)\s+page\b",
        # পৃষ্ঠা ১০, পৃষ্ঠা নম্বর ১০, পেজ নং ১০
        rf"{_BENGALI_PAGE}\s*(?:নম্বর|নং|সংখ্যা)?\s*[:\-]?\s*{_RANGE}",
        # ১০ নম্বর পৃষ্ঠা, ১০ম পৃষ্ঠা, ১০ থেকে ১২ পৃষ্ঠা
        rf"{_RANGE}\s*(?:নম্বর|নং|তম|ম|য়|র্থ|ষ্ঠ)?\s*(?:-?এর\s*)?{_BENGALI_PAGE}",
    )
]


def requested_pages(question: str) -> list[int]:
    """The pages the question asks about, in order. Empty if it names none."""
    text = unicodedata.normalize("NFC", question)
    pages: set[int] = set()
    for pattern in _PATTERNS:
        for match in pattern.finditer(text):
            numbers = [int(group) for group in match.groups() if group]
            first, last = numbers[0], numbers[-1]
            if first <= last:
                pages.update(range(first, min(last, first + MAX_PAGES - 1) + 1))
            else:
                pages.update(numbers)
    return sorted(page for page in pages if page > 0)[:MAX_PAGES]
