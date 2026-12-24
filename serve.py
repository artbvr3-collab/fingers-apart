#!/usr/bin/env python3
"""fingers-apart: the file server of the game (stdlib only).

  python3 serve.py [--port 8819]     by hand
  serve.py --launchd --idle-exit 900 as the launchd job runs it (deploy/)

Only the files of the page are served (`SERVED`), read on every request, so a change
of the game needs a reload of the page and nothing else.
"""
from __future__ import annotations

import argparse
import ctypes
import mimetypes
import os
import socket
import sys
import threading
import time
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parent
HOST = "127.0.0.1"
PORT = 8819
SERVED = {"index.html", "style.css", "cover.jpg", "icon.png", "app.webmanifest", "backs", "js", "people", "sounds", "tests"}   # tests: the bot plays inside the page
LAUNCHD_SOCKET = "Listeners"   # the key under Sockets in deploy/com.pr1ce.fingers-apart.plist
PROBE_ONLY_IDLE = 60.0         # woken by a health probe alone: go back to sleep quickly

for ext, kind in ((".js", "text/javascript"), (".mjs", "text/javascript"), (".flac", "audio/flac"), (".webmanifest", "application/manifest+json")):
    mimetypes.add_type(kind, ext)


class Activity:
    """When the last real request came in. Health probes do not count as use."""

    def __init__(self, clock=time.monotonic):
        self.clock = clock
        self.started = clock()
        self.last: float | None = None

    def touch(self):
        self.last = self.clock()

    def expired(self, limit: float) -> bool:
        if self.last is None:
            return self.clock() - self.started >= min(limit, PROBE_ONLY_IDLE)
        return self.clock() - self.last >= limit


class Handler(BaseHTTPRequestHandler):
    server_version = "fingers-apart"
    protocol_version = "HTTP/1.1"
    activity = Activity()

    def do_GET(self):
        try:
            path = unquote(urlsplit(self.path).path)
            if path == "/healthz":
                return self._send(b'{"ok": true}', "application/json; charset=utf-8")
            self.activity.touch()
            self._file(path)
        except (BrokenPipeError, ConnectionResetError):
            pass

    do_HEAD = do_GET

    def _file(self, path: str):
        parts = [p for p in path.split("/") if p] or ["index.html"]
        try:
            file = ROOT.joinpath(*parts).resolve()
            file.relative_to(ROOT / parts[0])
        except (ValueError, OSError):
            return self._missing()
        if parts[0] not in SERVED or not file.is_file():
            return self._missing()
        kind = mimetypes.guess_type(file.name)[0] or "application/octet-stream"
        self._send(file.read_bytes(), kind + ("; charset=utf-8" if kind.startswith("text/") else ""))

    def _missing(self):
        self._send(b"404 Not Found\n", "text/plain; charset=utf-8", HTTPStatus.NOT_FOUND)

    def _send(self, body: bytes, kind: str, status: HTTPStatus = HTTPStatus.OK):
        self.send_response(status)
        self.send_header("Content-Type", kind)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-cache")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(body)

    def log_request(self, code="-", size="-"):
        if int(code) >= 400:   # only problems are worth a line
            super().log_request(int(code), size)


def launchd_socket(name: str = LAUNCHD_SOCKET) -> socket.socket:
    """The listening socket launchd holds for this job (it starts us on the first connection)."""
    lib = ctypes.CDLL(None)
    fds = ctypes.POINTER(ctypes.c_int)()
    count = ctypes.c_size_t()
    err = lib.launch_activate_socket(name.encode(), ctypes.byref(fds), ctypes.byref(count))
    if err:
        raise OSError(err, f"launchd gave no socket {name!r}: {os.strerror(err)}")
    socks = [socket.socket(fileno=fds[i]) for i in range(count.value)]
    lib.free.argtypes = [ctypes.c_void_p]
    lib.free(fds)
    if not socks:
        raise OSError(f"launchd gave no socket {name!r}")
    for extra in socks[1:]:
        extra.close()
    socks[0].setblocking(True)
    return socks[0]


def make_server(host: str = HOST, port: int = PORT, sock: socket.socket | None = None) -> ThreadingHTTPServer:
    """`sock` is an already listening socket (from launchd); without it the server binds itself."""
    handler = type("GameHandler", (Handler,), {"activity": Activity()})
    server = ThreadingHTTPServer((host, port), handler, bind_and_activate=sock is None)
    if sock is not None:
        server.socket.close()
        server.socket = sock
        server.server_address = sock.getsockname()[:2]
    server.daemon_threads = True
    return server


def sleep_when_idle(server: ThreadingHTTPServer, limit: float):
    """Stop the server after `limit` seconds without a real request (launchd wakes it again)."""
    activity = server.RequestHandlerClass.activity

    def watch():
        while not activity.expired(limit):
            time.sleep(max(0.05, min(15.0, limit / 4)))
        server.shutdown()

    threading.Thread(target=watch, name="idle", daemon=True).start()


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(description="Serve the game.")
    parser.add_argument("--port", type=int, default=PORT, help="0 takes a free one")
    parser.add_argument("--launchd", action="store_true", help="serve on the socket launchd holds for this job")
    parser.add_argument("--idle-exit", type=float, default=0, metavar="SECONDS", help="exit after this long without requests (0 = never)")
    args = parser.parse_args(argv)
    server = make_server(port=args.port, sock=launchd_socket() if args.launchd else None)
    print(f"http://{HOST}:{server.server_address[1]}/", flush=True)   # tools/chrome.mjs reads this line
    if args.idle_exit > 0:
        sleep_when_idle(server, args.idle_exit)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()
    return 0


if __name__ == "__main__":
    sys.exit(main())
