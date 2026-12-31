"""Local page for reviewing the phrases of content/story-graph.json: python review.py"""

import json
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Lock

import graph_file

PORT = 8765
ORIGIN = f"http://127.0.0.1:{PORT}"
PAGE = Path(__file__).parent / "review.html"

lock = Lock()


def phrases_to_review() -> list[dict]:
    review = graph_file.load_review()
    status = {phrase: status for status, phrases in review.items() for phrase in phrases}
    return [
        {"text": phrase, "status": status.get(phrase, "unread")}
        for phrase in graph_file.phrases(graph_file.load())
    ]


class Handler(BaseHTTPRequestHandler):
    def do_GET(self) -> None:
        if self.path == "/":
            self._send(200, "text/html; charset=utf-8", PAGE.read_bytes())
        elif self.path == "/phrases":
            self._send_json(200, phrases_to_review())
        else:
            self._send_json(404, {"error": "not found"})

    def do_POST(self) -> None:
        # Another website open in the same browser must not be able to review anything.
        if self.path != "/review" or self.headers.get("Origin") != ORIGIN:
            self._send_json(403, {"error": "forbidden"})
            return
        body = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        with lock:
            review = graph_file.decide(graph_file.load_review(), body["phrases"], body["keep"])
            graph_file.save(review, graph_file.REVIEW_FILE)
        self._send_json(200, {})

    def _send_json(self, status: int, data: object) -> None:
        text = json.dumps(data, ensure_ascii=False)
        self._send(status, "application/json; charset=utf-8", text.encode())

    def _send(self, status: int, content_type: str, body: bytes) -> None:
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, *args: object) -> None:
        pass


if __name__ == "__main__":
    print(f"Review page: {ORIGIN}  (Ctrl+C to stop)")
    try:
        ThreadingHTTPServer(("127.0.0.1", PORT), Handler).serve_forever()
    except KeyboardInterrupt:
        pass
