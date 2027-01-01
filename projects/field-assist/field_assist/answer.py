"""Answer a question using only sentences that appear in the handbook."""

from .search import SearchIndex, tokenize

# Chosen on the "dev" questions only. See eval/evaluate.py.
MIN_COVERAGE = 0.6
SOURCE_LIMIT = 3
HIGHLIGHT_SENTENCES = 2


def best_sentences(index, question, passage, count=HIGHLIGHT_SENTENCES):
    """Pick the run of sentences that covers the most of the question, to highlight it."""
    terms = set(tokenize(question))
    sentences = passage["sentences"]
    best, best_score = 0, -1.0
    for start in range(max(1, len(sentences) - count + 1)):
        found = set()
        score = 0.0
        for offset, sentence in enumerate(sentences[start : start + count]):
            new = (terms & set(tokenize(sentence))) - found
            found |= new
            score += sum(index.idf(t) for t in new) * (1 - 0.1 * offset)
        if score > best_score:
            best, best_score = start, score
    return " ".join(sentences[best : best + count])


def answer(index: SearchIndex, question, min_coverage=MIN_COVERAGE):
    results = index.search(question, limit=10)
    # Of the ten closest passages, prefer those that cover more of the question.
    ranked = sorted(
        ((passage, score, index.coverage(question, passage)) for passage, score in results),
        key=lambda item: -item[1] * (0.5 + item[2]),
    )[:SOURCE_LIMIT]
    sources = [
        {
            "page": passage["page"],
            "heading": passage["heading"],
            "chapter": index.corpus["chapters"][str(passage["chapter"])]["title"],
            "url": f'{index.corpus["chapters"][str(passage["chapter"])]["url"]}#page={passage["pdf_page"]}',
            "text": " ".join(passage["sentences"]),
            "highlight": best_sentences(index, question, passage),
            "coverage": round(coverage, 2),
        }
        for passage, _, coverage in ranked
    ]
    found = bool(sources) and sources[0]["coverage"] >= min_coverage
    return {"found": found, "answer": sources[0]["text"] if found else None, "sources": sources}
