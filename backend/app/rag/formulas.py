"""Complexity expressions from a PDF's own text layer.

OCR reads Bengali pages well but garbles formulas, ``O(NK²)`` becoming
``0(112)``. The text layer of the same PDF usually still has them, so they are
read from there when a chat answer is written. Nothing is stored.
"""

import re
from collections.abc import Sequence
from pathlib import Path

import pymupdf

MAX_PER_PAGE = 12
_MAX_LENGTH = 80

# Big-O, Theta and Omega. Script capital O (U+1D4AA) and the Ohm sign included.
_START = re.compile("(?<![A-Za-z])[O\U0001d4aaΘΩΩ]\\s*\\(")
_COMPLEXITY_WORDS = re.compile("complexit|big[- ]?o\\b|কমপ্লেক্সিটি|জটিলতা", re.IGNORECASE)
_UNICODE_SCRIPTS = {
    "^": dict(zip("⁰¹²³⁴⁵⁶⁷⁸⁹ⁿⁱ⁺⁻", "0123456789ni+-", strict=True)),
    "_": dict(zip("₀₁₂₃₄₅₆₇₈₉", "0123456789", strict=True)),
}


def asks_about_complexity(question: str) -> bool:
    return bool(_COMPLEXITY_WORDS.search(question))


def find_complexities(text: str) -> list[str]:
    """Each asymptotic expression in the text, once, with its brackets balanced."""
    found: dict[str, None] = {}
    for line in text.split("\n"):
        for match in _START.finditer(line):
            depth = 0
            for end in range(match.end() - 1, min(len(line), match.start() + _MAX_LENGTH)):
                depth += {"(": 1, ")": -1}.get(line[end], 0)
                if depth == 0:
                    expression = " ".join(line[match.start() : end + 1].split())
                    found[expression.replace("\U0001d4aa", "O").replace("O (", "O(")] = None
                    break
    return list(found)


def _script(char: dict, size: float, base_size: float, baseline: float) -> tuple[str, str]:
    """("^", text) for a superscript, ("_", text) for a subscript, else ("", text)."""
    for mark, characters in _UNICODE_SCRIPTS.items():
        if char["c"] in characters:
            return mark, characters[char["c"]]
    if size < 0.85 * base_size and not char["c"].isspace():
        raised = baseline - char["origin"][1]  # y grows downwards
        if raised > 0.15 * base_size:
            return "^", char["c"]
        if raised < -0.08 * base_size:
            return "_", char["c"]
    return "", char["c"]


def marked_line(line: dict) -> str:
    """A ``rawdict`` line with superscripts written ``^`` and subscripts ``_``.

    Flattened, n³ would read as n3 and n₁ as n1.
    """
    chars = [(char, span["size"]) for span in line["spans"] for char in span["chars"]]
    if not chars:
        return ""
    base_size = max(size for _, size in chars)
    baseline = next(char["origin"][1] for char, size in chars if size == base_size)
    runs: list[list[str]] = []  # [mark, text]
    for char, size in chars:
        mark, text = _script(char, size, base_size, baseline)
        if runs and runs[-1][0] == mark:
            runs[-1][1] += text
        else:
            runs.append([mark, text])
    # Brackets show where an exponent ends: 2^2n would read as (2^2)n. One
    # character or one number cannot be split that way.
    return "".join(
        text if not mark else mark + (text if len(text) == 1 or text.isdigit() else f"({text})")
        for mark, text in runs
    )


def page_complexities(path: Path, pages: Sequence[int], lock) -> dict[int, list[str]]:
    """Expressions on each of these pages; pages without any are left out."""
    result: dict[int, list[str]] = {}
    with lock, pymupdf.open(path, filetype="pdf") as document:
        for number in pages:
            if not 1 <= number <= document.page_count:
                continue
            blocks = document.load_page(number - 1).get_text("rawdict")["blocks"]
            text = "\n".join(
                marked_line(line) for block in blocks for line in block.get("lines", [])
            )
            if found := find_complexities(text):
                result[number] = found[:MAX_PER_PAGE]
    return result
