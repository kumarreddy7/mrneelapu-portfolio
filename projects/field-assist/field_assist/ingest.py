"""Turn the FAA handbook PDFs into page-tagged passages.

Usage: python -m field_assist.ingest <folder with the chapter PDFs>
Needs the `pdftotext` command (Poppler).
"""

import json
import re
import subprocess
import sys
from pathlib import Path

BASE_URL = "https://www.faa.gov/sites/faa.gov/files/"
CHAPTERS = [
    (2, "Engine Fuel & Fuel Metering Systems", "04_amtp_ch2.pdf"),
    (4, "Engine Ignition & Electrical Systems", "06_amtp_ch4.pdf"),
    (6, "Lubrication & Cooling Systems", "08_amtp_ch6.pdf"),
    (7, "Propellers", "09_amtp_ch7.pdf"),
    (8, "Engine Removal & Replacement", "10_amtp_ch8.pdf"),
    (9, "Engine Fire Protection Systems", "11_amtp_ch9.pdf"),
    (10, "Engine Maintenance & Operation", "12_amtp_ch10_0.pdf"),
]
TARGET_WORDS = 130
MIN_WORDS = 25

CAPTION = re.compile(r"^Figure \d+-\d+\.")
PAGE_LABEL = re.compile(r"^\d{1,2}-\d{1,3}$")
LIST_MARK = re.compile(r"^(\d{1,2}\.|•)$")
SMALL_WORDS = {"a", "an", "and", "the", "of", "for", "in", "on", "to", "with", "or", "by", "&", "vs"}


def is_heading(line, previous):
    """A short title-case line that does not continue the sentence before it."""
    words = line.split()
    if not 1 <= len(words) <= 9 or line[-1] in ".,;:" or not line[0].isupper() or line.isupper():
        return False
    if previous and previous[-1] not in ".:])":
        return False
    main = [w for w in words if w.lower() not in SMALL_WORDS]
    return bool(main) and all(w[0].isupper() or w[0] in "(0123456789" for w in main) and len(line) > 3


def page_blocks(text):
    """Yield (heading or None, paragraph text) for one page."""
    heading, buffer, previous = None, [], ""
    in_caption = False
    for raw in text.splitlines():
        line = raw.strip()
        if not line:
            in_caption = False
            continue
        if PAGE_LABEL.match(line):
            continue
        if CAPTION.match(line):
            in_caption = not line.endswith(".")
            continue
        if in_caption:
            in_caption = not line.endswith(".")
            continue
        if is_heading(line, previous):
            if buffer:
                yield heading, " ".join(buffer)
            heading, buffer, previous = line, [], ""
            continue
        buffer.append(line)
        if not LIST_MARK.match(line):
            previous = line
    if buffer:
        yield heading, " ".join(buffer)


FUNCTION_WORDS = {"the", "a", "an", "is", "are", "of", "to", "in", "and", "or", "be", "by", "for", "on", "with", "that", "it", "as", "at", "from", "not", "if"}


def is_prose(text):
    """Reject label soup picked up from diagrams, which has almost no function words."""
    words = [w.lower().strip(".,;:()") for w in text.split()]
    return sum(w in FUNCTION_WORDS for w in words) / len(words) >= 0.18


def split_sentences(text):
    text = re.sub(r"\s+", " ", text).strip()
    parts = re.split(r"(?<=[.!?;])\s+(?=[A-Z\[(•]|\d{1,2}\. [A-Z])", text)
    merged = []
    for part in parts:
        # Keep a list number with the item it belongs to.
        if merged and re.fullmatch(r"(.*\s)?\d{1,2}\.", merged[-1]):
            merged[-1] += " " + part
        else:
            merged.append(part)
    return merged


def build_passages(folder):
    passages = []
    for number, title, filename in CHAPTERS:
        text = subprocess.run(
            ["pdftotext", str(Path(folder) / filename), "-"], capture_output=True, text=True, check=True
        ).stdout
        heading = title
        for page_index, page in enumerate(text.split("\f")[:-1], start=1):
            for found, block in page_blocks(page):
                heading = found or heading
                chunk = []
                sentences = split_sentences(block)
                for i, sentence in enumerate(sentences):
                    chunk.append(sentence)
                    words = sum(len(s.split()) for s in chunk)
                    if words >= TARGET_WORDS or i == len(sentences) - 1:
                        if words >= MIN_WORDS and is_prose(" ".join(chunk)):
                            passages.append({
                                "id": len(passages),
                                "chapter": number,
                                "pdf_page": page_index,
                                "page": f"{number}-{page_index}",
                                "heading": heading,
                                "sentences": chunk,
                            })
                        chunk = []
    return passages


def main():
    passages = build_passages(sys.argv[1])
    corpus = {
        "title": "Aviation Maintenance Technician Handbook-Powerplant",
        "document": "FAA-H-8083-32B",
        "publisher": "U.S. Department of Transportation, Federal Aviation Administration",
        "year": 2023,
        "chapters": {str(n): {"title": t, "url": BASE_URL + f} for n, t, f in CHAPTERS},
        "passages": passages,
    }
    out = Path(__file__).resolve().parent.parent / "data" / "corpus.json"
    out.write_text(json.dumps(corpus, ensure_ascii=False, separators=(",", ":")) + "\n")
    print(f"{len(passages)} passages written to {out}")


if __name__ == "__main__":
    main()
