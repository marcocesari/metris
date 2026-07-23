"""Tiny local server for annotate.html.

Serves the project folder over http:// (needed so the canvas can export — file:// images
taint it) and accepts POST /save to drop annotated PNGs into annotations/.

    python3 annotate_server.py     ->  http://localhost:8123/annotate.html
"""

import base64
import json
import re
from datetime import datetime
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

PORT = 8123
ROOT = Path(__file__).parent
OUTDIR = ROOT / "annotations"


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=str(ROOT), **kw)

    def do_POST(self):
        if self.path != "/save":
            return self.send_error(404)

        body = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        label = re.sub(r"[^A-Za-z0-9_-]+", "-", body.get("label", "note")).strip("-") or "note"
        name = f"{datetime.now():%H%M%S}-{label}.png"

        OUTDIR.mkdir(exist_ok=True)
        data = body["png"].split(",", 1)[1]
        (OUTDIR / name).write_bytes(base64.b64decode(data))
        print(f"saved annotations/{name}")

        payload = json.dumps({"saved": f"annotations/{name}"}).encode()
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(payload)))
        self.end_headers()
        self.wfile.write(payload)

    def log_message(self, *a):
        pass  # keep the console to just the save lines


if __name__ == "__main__":
    print(f"Metris annotator: http://localhost:{PORT}/annotate.html   (ctrl-c to stop)")
    ThreadingHTTPServer(("127.0.0.1", PORT), Handler).serve_forever()
