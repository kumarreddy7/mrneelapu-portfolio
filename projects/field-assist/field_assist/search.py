"""BM25 search over the handbook passages. Standard library only."""

import json
import math
import re
from collections import Counter, defaultdict
from pathlib import Path

CORPUS_PATH = Path(__file__).resolve().parent.parent / "data" / "corpus.json"
STOPWORDS = set(
    "a an and are as at be been but by can could did do does doing for from had has have how i if in into is it its me "
    "my of on or our should so than that the their them then there these they this to up was we were what when where "
    "which who why will with would you your about after before during while get gets got happen happens mean means "
    "need tell much many use used someone anyone kind sort find look best way work ever any".split()
)
HEADING_WEIGHT = 2
K1, B = 1.2, 0.75


def stem(word):
    """Light suffix stripping, enough to match plurals and common verb forms."""
    for suffix, keep in (("ies", "y"), ("sses", "ss"), ("ing", ""), ("ed", ""), ("es", ""), ("s", "")):
        if word.endswith(suffix) and not word.endswith("ss") and len(word) - len(suffix) >= 3:
            word = word[: -len(suffix)] + keep
            break
    if len(word) > 3 and word[-1] == word[-2] and word[-1] not in "ls":
        word = word[:-1]
    return word[:-1] if word.endswith("e") and len(word) > 3 else word


def tokenize(text):
    words = re.findall(r"\d+(?:\.\d+)?|[a-z]+", text.lower().replace("’", "'").replace("'s", ""))
    return [stem(w) for w in words if w not in STOPWORDS]


class SearchIndex:
    def __init__(self, corpus, heading_weight=HEADING_WEIGHT):
        self.corpus = corpus
        self.passages = corpus["passages"]
        self.postings = defaultdict(list)
        self.lengths = []
        for i, passage in enumerate(self.passages):
            tokens = tokenize(" ".join(passage["sentences"])) + tokenize(passage["heading"]) * heading_weight
            self.lengths.append(len(tokens))
            for term, count in Counter(tokens).items():
                self.postings[term].append((i, count))
        self.average_length = sum(self.lengths) / len(self.lengths)
        self.terms = [set() for _ in self.passages]
        for term, entries in self.postings.items():
            for i, _ in entries:
                self.terms[i].add(term)

    @classmethod
    def load(cls, path=CORPUS_PATH, **options):
        return cls(json.loads(Path(path).read_text(encoding="utf-8")), **options)

    def idf(self, term):
        """Rare words count more. A word the handbook never uses counts most of all."""
        found = len(self.postings.get(term, ()))
        return math.log(1 + (len(self.passages) - found + 0.5) / (found + 0.5))

    def search(self, query, limit=5):
        """Return [(passage, score)] with the best match first."""
        scores = defaultdict(float)
        for term in set(tokenize(query)):
            weight = self.idf(term)
            for i, count in self.postings.get(term, ()):
                norm = K1 * (1 - B + B * self.lengths[i] / self.average_length)
                scores[i] += weight * count * (K1 + 1) / (count + norm)
        ranked = sorted(scores.items(), key=lambda item: (-item[1], item[0]))[:limit]
        return [(self.passages[i], score) for i, score in ranked]

    def coverage(self, query, passage):
        """Share of the question's weight that this passage accounts for, from 0 to 1."""
        terms = set(tokenize(query))
        total = sum(self.idf(t) for t in terms)
        return sum(self.idf(t) for t in terms if t in self.terms[passage["id"]]) / total if total else 0.0
