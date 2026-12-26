"""Local server for development.

python3 tools/serve.py              the real text, needs the password in the browser
python3 tools/serve.py --sample     made-up text, the password is: test
python3 tools/serve.py --port 9000

The service worker is switched off, so a change of a file is visible right after a reload.
"""

import argparse
import functools
import http.server

import sample_text
import vault

NO_SERVICE_WORKER = b"self.addEventListener('install', () => self.skipWaiting());\n"


class Handler(http.server.SimpleHTTPRequestHandler):
    """Serves the repository; `replaced` maps paths to other content."""

    def __init__(self, *args, replaced: dict[str, bytes], **kwargs):
        self.replaced = replaced
        super().__init__(*args, directory=str(vault.ROOT), **kwargs)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def do_GET(self):
        path = self.path.split("?")[0]
        if path.startswith("/private"):
            return self.send_error(404)
        content = self.replaced.get(path)
        if content is None:
            return super().do_GET()
        self.send_response(200)
        self.send_header("Content-Type", self.guess_type(path))
        self.send_header("Content-Length", str(len(content)))
        self.end_headers()
        self.wfile.write(content)

    def log_message(self, *args):
        pass


def create_server(port: int = 0, sample: bool = False, service_worker: bool = False):
    """Port 0 picks a free one. Also used by the tests."""
    replaced = {}
    if sample:
        replaced["/data.enc"] = sample_text.encrypt_sample()
    if not service_worker:
        replaced["/sw.js"] = NO_SERVICE_WORKER
    return http.server.ThreadingHTTPServer(("127.0.0.1", port), functools.partial(Handler, replaced=replaced))


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--sample", action="store_true")
    parser.add_argument("--port", type=int, default=8000)
    options = parser.parse_args()
    server = create_server(options.port, options.sample)
    hint = f" (heslo: {sample_text.SAMPLE_PASSWORD})" if options.sample else ""
    print(f"http://localhost:{options.port}{hint}")
    server.serve_forever()


if __name__ == "__main__":
    main()
