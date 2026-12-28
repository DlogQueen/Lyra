#!/usr/bin/env python3
"""Launch Relay on this device only. No dependencies beyond Python 3.9+."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import json
import sys
import webbrowser

BASE = Path(__file__).resolve().parent
HOST = "127.0.0.1"
PORT = 8642
URL = f"http://{HOST}:{PORT}/"
HEADERS = json.loads((BASE / "vercel.json").read_text())["headers"][0]["headers"]
TYPES = {"index.html": "text/html; charset=utf-8",
         "relay.js": "text/javascript; charset=utf-8",
         "sw.js": "text/javascript; charset=utf-8",
         "manifest.webmanifest": "application/manifest+json",
         "icon-192.png": "image/png", "icon-512.png": "image/png"}


class App(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.headers.get('Host') != f"{HOST}:{PORT}":
            self.send_error(403)
            return
        name = "index.html" if self.path == "/" else self.path[1:]
        if name not in TYPES:
            self.send_error(404)
            return
        body = (BASE / name).read_bytes()
        self.send_response(200)
        for h in HEADERS:
            self.send_header(h["key"], h["value"])
        self.send_header("Content-Type", TYPES[name])
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, *args):
        pass


if __name__ == "__main__":
    try:
        with ThreadingHTTPServer((HOST, PORT), App) as server:
            print(f"Open {URL} in Chrome. Press Ctrl+C here to stop Relay.", flush=True)
            if "--no-open" not in sys.argv:
                webbrowser.open(URL)
            server.serve_forever()
    except KeyboardInterrupt:
        print("Stopped.")
    except OSError as exc:
        sys.exit(f"Could not start Relay: {exc}")
