"""Serve the Tempo React build and the DevOps lab endpoints."""

import json
import os
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

WEB_DIR = Path(__file__).resolve().parent / "web" / "dist"
CONTENT_TYPES = {
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".svg": "image/svg+xml",
    ".webp": "image/webp",
    ".woff2": "font/woff2",
    ".txt": "text/plain; charset=utf-8",
}


class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        path = urlsplit(self.path).path
        if path == "/health":
            self.respond(200, {"status": "ok"})
        elif path == "/info":
            self.respond(200, {"environment": os.getenv("APP_ENV", "local")})
        else:
            self.serve_asset("index.html" if path == "/" else path[1:])

    def serve_asset(self, name):
        # The build contains only top-level files. Never expose the project tree.
        asset = WEB_DIR / name
        if name != asset.name or asset.suffix not in CONTENT_TYPES:
            self.respond(404, {"error": "not found"})
            return
        try:
            body = asset.read_bytes()
        except FileNotFoundError:
            if name == "index.html":
                self.respond(503, {"error": "Run npm ci and npm run build in web/"})
            else:
                self.respond(404, {"error": "not found"})
            return
        self.send_body(200, CONTENT_TYPES[asset.suffix], body)

    def respond(self, status, payload):
        self.send_body(status, "application/json; charset=utf-8", json.dumps(payload).encode())

    def send_body(self, status, content_type, body):
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-cache")
        self.end_headers()
        self.wfile.write(body)


if __name__ == "__main__":
    port = int(os.getenv("PORT", "8080"))
    server = ThreadingHTTPServer(("0.0.0.0", port), Handler)
    print(f"Listening on http://localhost:{port}", flush=True)
    server.serve_forever()
