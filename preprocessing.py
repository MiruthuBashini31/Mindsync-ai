"""Text cleaning and section splitting for DPR documents."""
import re
from typing import Dict

from config import DPR_SECTIONS

_HEADER_PREFIX = re.compile(r"^\s*(?:section\s+)?(?:\d+(?:\.\d+)*[.)]?|[ivxlc]+[.)]|[A-Z][.)])\s*", re.I)


def clean_text(text: str) -> str:
    """Normalise whitespace and strip control characters, keeping line breaks."""
    text = text.replace("\r\n", "\n").replace("\r", "\n")
    text = re.sub(r"[^\S\n]+", " ", text)
    text = re.sub(r"[\x00-\x08\x0b-\x1f]", "", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


def _match_section(line: str):
    """Return the section name if the line looks like a section header."""
    stripped = line.strip()
    if not stripped or len(stripped) > 80:
        return None
    candidate = _HEADER_PREFIX.sub("", stripped).strip(" :-–").lower()
    if not candidate:
        return None
    best, best_len = None, 0
    for name, keywords in DPR_SECTIONS.items():
        for kw in keywords:
            # header must be (almost) just the keyword, not a full sentence
            if candidate == kw or (candidate.startswith(kw) and len(candidate) <= len(kw) + 25):
                if len(kw) > best_len:
                    best, best_len = name, len(kw)
    return best


def split_sections(text: str) -> Dict[str, str]:
    """Split a DPR into {section_name: body_text} using header-line detection."""
    sections: Dict[str, str] = {}
    current = None
    buf = []
    for line in clean_text(text).split("\n"):
        name = _match_section(line)
        if name:
            if current is not None:
                sections[current] = (sections.get(current, "") + "\n" + "\n".join(buf)).strip()
            current, buf = name, []
        elif current is not None:
            buf.append(line)
    if current is not None:
        sections[current] = (sections.get(current, "") + "\n" + "\n".join(buf)).strip()
    return sections
