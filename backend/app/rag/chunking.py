"""Split extracted pages into overlapping chunks that remember their pages."""

from bisect import bisect_right
from collections.abc import Iterator, Sequence
from dataclasses import dataclass

from app.rag.extraction import PageText

PAGE_SEPARATOR = "\n\n"
# Preferred break points, best first, with how many characters stay in the chunk.
_BOUNDARIES = (("\n\n", 0), ("\n", 0), (". ", 1), (" ", 0))


@dataclass(frozen=True)
class Chunk:
    index: int
    text: str
    page_start: int | None
    page_end: int | None
    # Offsets into the page texts joined with PAGE_SEPARATOR.
    char_start: int
    char_end: int


def chunk_pages(pages: Sequence[PageText], *, size: int, overlap: int) -> list[Chunk]:
    """Chunk across page breaks, recording the first and last page of each chunk."""
    if size < 2 or not 0 <= overlap < size // 2:
        raise ValueError("overlap must be non-negative and less than half of size")

    text = PAGE_SEPARATOR.join(page.text for page in pages)
    page_offsets: list[int] = []
    offset = 0
    for page in pages:
        page_offsets.append(offset)
        offset += len(page.text) + len(PAGE_SEPARATOR)

    def page_at(position: int) -> int | None:
        return pages[bisect_right(page_offsets, position) - 1].page_number

    return [
        Chunk(index, text[start:end], page_at(start), page_at(end - 1), start, end)
        for index, (start, end) in enumerate(_spans(text, size, overlap))
    ]


def _spans(text: str, size: int, overlap: int) -> Iterator[tuple[int, int]]:
    """Yield ``(start, end)`` offsets with surrounding whitespace excluded."""
    length = len(text)
    start = 0
    while start < length:
        if text[start].isspace():
            start += 1
            continue
        end = min(start + size, length)
        if end < length:
            end = _break_point(text, start + size // 2, end)
        trimmed = end
        while text[trimmed - 1].isspace():
            trimmed -= 1
        yield start, trimmed
        if end >= length:
            return
        start = _overlap_start(text, end, overlap)


def _break_point(text: str, low: int, high: int) -> int:
    for separator, keep in _BOUNDARIES:
        position = text.rfind(separator, low, high)
        if position != -1:
            return position + keep
    return high  # no natural boundary: hard cut


def _overlap_start(text: str, end: int, overlap: int) -> int:
    start = end - overlap
    if overlap and not text[start - 1].isspace():
        # Do not begin mid-word if a word boundary exists inside the overlap.
        for position in range(start, end):
            if text[position].isspace():
                return position + 1
    return start
