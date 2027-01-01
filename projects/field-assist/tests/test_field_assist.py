import importlib.util
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from field_assist.answer import answer  # noqa: E402
from field_assist.ingest import is_heading, page_blocks, split_sentences  # noqa: E402
from field_assist.search import SearchIndex, tokenize  # noqa: E402


@pytest.fixture(scope="module")
def index():
    return SearchIndex.load()


@pytest.fixture(scope="module")
def api():
    spec = importlib.util.spec_from_file_location("api", ROOT.parent.parent / "api" / "field-assist.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def test_word_forms_match():
    assert tokenize("cracks cracked cracking") == ["crack"] * 3
    assert tokenize("propellers") == tokenize("propeller")
    assert tokenize("What is the") == []


def test_headings():
    assert is_heading("Oil Temperature Bulbs", "")
    assert is_heading("Pressure & Scavenge Oil Screens", "is used.")
    assert not is_heading("Filter is clean.", "")
    assert not is_heading("Aircraft Engines", "used in most")
    assert not is_heading("TAKEOFF", "")


def test_captions_and_page_labels_are_dropped():
    page = "Oil Filters\nFilters remove dirt.\n\nFigure 6-20. Disconnect oil lines.\n\n6-15\n"
    assert list(page_blocks(page)) == [("Oil Filters", "Filters remove dirt.")]


def test_list_numbers_stay_with_their_item():
    assert split_sentences("Do this: 1. Stop the engine. 2. Drain the oil.")[-1] == "2. Drain the oil."


def test_answer_cites_the_page(index):
    result = answer(index, "What protects the oil pump drive if the gears seize?")
    assert result["found"]
    assert result["sources"][0]["page"] == "6-23"
    assert result["sources"][0]["url"].endswith("#page=23")


def test_answers_only_quote_the_handbook(index):
    handbook = {" ".join(p["sentences"]) for p in index.passages}
    result = answer(index, "What causes pre-ignition?")
    assert result["answer"] in handbook
    assert all(s["text"] in handbook and s["highlight"] in s["text"] for s in result["sources"])


@pytest.mark.parametrize("question", ["How do I update the GPS database?", "zzz qqq", "the of and", "?"])
def test_says_not_found(index, question):
    result = answer(index, question)
    assert not result["found"]
    assert result["answer"] is None


def test_api_rejects_bad_requests(api):
    assert api.respond("/api/field-assist")[0] == 400
    assert api.respond("/api/field-assist?q=%20")[0] == 400
    assert api.respond("/api/field-assist?q=" + "a" * 301)[0] == 400


def test_api_answers(api):
    status, body = api.respond("/api/field-assist?q=What+causes+pre-ignition%3F")
    assert status == 200
    assert body["found"]
