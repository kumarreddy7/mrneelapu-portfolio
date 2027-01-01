"""Score search and answers against the question set.

Usage: python eval/evaluate.py            print and save test scores
       python eval/evaluate.py --tune     show dev scores for each threshold
       python eval/evaluate.py --failures also list the misses on the test split
"""

import json
import statistics
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from field_assist.answer import MIN_COVERAGE, answer  # noqa: E402
from field_assist.search import SearchIndex  # noqa: E402

QUESTIONS = json.loads((ROOT / "eval" / "questions.json").read_text())


def correct(item, result):
    """Right page, and the quoted text holds an expected phrase."""
    text = (result["answer"] or "").lower()
    return (
        result["found"]
        and result["sources"][0]["page"] in item["pages"]
        and any(phrase.lower() in text for phrase in item["expect_any"])
    )


def supported(item, result):
    """Any of the three sources shown has the right page and an expected phrase."""
    return any(
        source["page"] in item["pages"] and any(p.lower() in source["text"].lower() for p in item["expect_any"])
        for source in result["sources"]
    )


def score(index, split, threshold=MIN_COVERAGE):
    items = [q for q in QUESTIONS if q["split"] == split]
    known = [q for q in items if q["answerable"]]
    unknown = [q for q in items if not q["answerable"]]
    top1 = top3 = right = shown = refused_wrongly = refused_rightly = 0
    times, failures = [], []
    for item in items:
        started = time.perf_counter()
        result = answer(index, item["question"], threshold)
        times.append((time.perf_counter() - started) * 1000)
        if not item["answerable"]:
            refused_rightly += not result["found"]
            if result["found"]:
                failures.append(("answered without support", item["question"], result["sources"][0]))
            continue
        pages = [s["page"] for s in result["sources"]]
        top1 += pages[:1] != [] and pages[0] in item["pages"]
        top3 += any(p in item["pages"] for p in pages)
        shown += supported(item, result)
        ok = correct(item, result)
        right += ok
        refused_wrongly += not result["found"]
        if not ok:
            reason = "said not found" if not result["found"] else "wrong page or text"
            failures.append((reason, item["question"], result["sources"][0] if result["sources"] else None))
    return {
        "split": split,
        "answerable": len(known),
        "unanswerable": len(unknown),
        "right_page_first": top1,
        "right_page_in_top_3": top3,
        "answer_text_in_top_3": shown,
        "correct_answers": right,
        "wrongly_said_not_found": refused_wrongly,
        "correctly_said_not_found": refused_rightly,
        "median_ms": round(statistics.median(times), 2),
    }, failures


def main():
    index = SearchIndex.load()
    if "--tune" in sys.argv:
        for step in range(30, 85, 5):
            result, _ = score(index, "dev", step / 100)
            print(step / 100, result)
        return
    result, failures = score(index, "test")
    result["threshold"] = MIN_COVERAGE
    print(json.dumps(result, indent=2))
    if "--failures" in sys.argv:
        for reason, question, source in failures:
            print(f"\n[{reason}] {question}")
            if source:
                print(f"  page {source['page']}, coverage {source['coverage']}: {source['highlight'][:200]}")
        return
    (ROOT / "eval" / "results.json").write_text(json.dumps(result, indent=2) + "\n")


if __name__ == "__main__":
    main()
