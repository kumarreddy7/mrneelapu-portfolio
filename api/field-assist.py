"""HTTP endpoint for Field Assist: GET /api/field-assist?q=<question>"""

import json
import sys
from http.server import BaseHTTPRequestHandler
from pathlib import Path
from urllib.parse import parse_qs, urlparse

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "projects" / "field-assist"))

from field_assist.answer import answer  # noqa: E402
from field_assist.search import SearchIndex  # noqa: E402

MAX_QUESTION_LENGTH = 300
INDEX = SearchIndex.load()


def respond(path):
    """Return (status, body) for a request path."""
    question = parse_qs(urlparse(path).query).get("q", [""])[0].strip()
    if not question:
        return 400, {"error": "Add a question with ?q="}
    if len(question) > MAX_QUESTION_LENGTH:
        return 400, {"error": f"Keep the question under {MAX_QUESTION_LENGTH} characters."}
    return 200, answer(INDEX, question)


class handler(BaseHTTPRequestHandler):
    def do_GET(self):
        status, body = respond(self.path)
        data = json.dumps(body, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "public, max-age=3600" if status == 200 else "no-store")
        self.end_headers()
        self.wfile.write(data)

    def log_message(self, *args):
        """Questions are not written to the log."""


if __name__ == "__main__":
    from http.server import ThreadingHTTPServer

    print("Field Assist API on http://localhost:8000/api/field-assist?q=...")
    ThreadingHTTPServer(("127.0.0.1", 8000), handler).serve_forever()
