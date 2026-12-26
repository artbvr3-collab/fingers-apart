#!/usr/bin/env python3
"""fingers-apart: the file server of the game (stdlib only).

  python3 serve.py [--port 8819]     by hand
  serve.py --launchd --idle-exit 900 as the launchd job runs it (deploy/)

It also introduces two browsers that want to play together (`Rooms`, notes/together.md):
it passes on one offer and one answer, the game itself goes from browser to browser.

Only the files of the page are served (`SERVED`), read on every request, so a change
of the game needs a reload of the page and nothing else.
"""
from __future__ import annotations

import argparse
import ctypes
import hmac
import json
import mimetypes
import os
import re
import secrets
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
SERVED = {"index.html", "style.css", "cover.jpg", "icon.png", "app.webmanifest", "backs", "js", "people", "sounds", "stuffs", "tests"}   # tests: the bot plays inside the page
LAUNCHD_SOCKET = "Listeners"   # the key under Sockets in deploy/com.pr1ce.fingers-apart.plist
SHARE = ROOT / ".share"        # written by tools/share.py: its process and the address from outside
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


class Refused(Exception):
    """What a request to /net gets instead of an answer."""

    def __init__(self, status: HTTPStatus):
        super().__init__(status.phrase)
        self.status = status


class Rooms:
    """Where two browsers find each other. A room is a code the host has made up, a key only the host
    knows, a password of six digits, the last offer of a guest and the answer to it. Nothing is written
    down: the host asks all the time, and a room nobody has asked for is gone after LIFE seconds.
    The password is made here and told to the friend; whoever types it gets the code, and with that the
    password is spent and the room has a new one. More than TRIES wrong ones a minute, from everybody
    together, and nobody is let in for a while, so that it cannot be guessed.
    """

    CODE = re.compile(r"[a-z0-9]{8,16}")
    LIFE, MOST, WAITERS, WAIT, TEXT = 90.0, 20, 40, 20.0, 20_000
    TRIES, MINUTE = 10, 60.0

    def __init__(self, clock=time.monotonic):
        self.clock = clock
        self.rooms: dict[str, dict] = {}
        self.news = threading.Condition()
        self.waiting = 0
        self.wrong: list[float] = []   # when a wrong password was tried

    def _password(self) -> str:
        """Six digits no other room has."""
        while True:
            word = f"{secrets.randbelow(10 ** 6):06d}"
            if all(room["pass"] != word for room in self.rooms.values()):
                return word

    def enter(self, ask: dict) -> dict:
        """A friend with the password: gets the code of the room."""
        word = self._text(ask.get("pass"), 16)
        with self.news:
            now = self.clock()
            self.wrong = [t for t in self.wrong if now - t < self.MINUTE]
            if len(self.wrong) >= self.TRIES:
                raise Refused(HTTPStatus.TOO_MANY_REQUESTS)
            for code, room in self.rooms.items():
                if now - room["at"] <= self.LIFE and hmac.compare_digest(room["pass"].encode(), word.encode()):
                    room["pass"] = self._password()
                    self.news.notify_all()
                    return {"code": code}
            self.wrong.append(now)
            raise Refused(HTTPStatus.NOT_FOUND)

    def _text(self, value, most: int) -> str:
        if not isinstance(value, str) or not value.isascii() or not 0 < len(value) <= most:
            raise Refused(HTTPStatus.BAD_REQUEST)
        return value

    def _wait(self, found, wait):
        """`found()` as soon as it gives something, at the latest after `wait` seconds."""
        wait = min(self.WAIT, max(0.0, wait)) if isinstance(wait, (int, float)) and wait == wait else 0.0
        if found() is None and wait and self.waiting < self.WAITERS:
            self.waiting += 1
            try:
                self.news.wait_for(lambda: found() is not None, wait)
            finally:
                self.waiting -= 1
        return found()

    def host(self, code: str, ask: dict) -> dict:
        """The host: hands in the answer to an offer, then waits for an offer other than `seen`, or for a
        password other than the one it knows (`pass`, empty at first)."""
        key, known = self._text(ask.get("key"), 64), ask.get("pass")
        with self.news:
            now = self.clock()
            for old in [c for c, r in self.rooms.items() if now - r["at"] > self.LIFE]:
                del self.rooms[old]
            room = self.rooms.get(code)
            if room is None:
                if len(self.rooms) >= self.MOST:
                    raise Refused(HTTPStatus.SERVICE_UNAVAILABLE)
                room = self.rooms[code] = {"key": key, "pass": self._password(), "offer": None, "answer": None, "at": now}
            if not hmac.compare_digest(room["key"].encode(), key.encode()):
                raise Refused(HTTPStatus.FORBIDDEN)
            room["at"] = now
            if (answer := ask.get("answer")) is not None:
                if not isinstance(answer, dict):
                    raise Refused(HTTPStatus.BAD_REQUEST)
                room["answer"] = {"id": self._text(answer.get("id"), 32), "sdp": self._text(answer.get("sdp"), self.TEXT)}
                self.news.notify_all()

            def offer():
                return room["offer"] if room["offer"] and room["offer"]["id"] != ask.get("seen") else None

            self._wait(lambda: offer() or (known is not None and known != room["pass"]) or None, ask.get("wait"))
            room["at"] = self.clock()
            return {"offer": offer(), **({} if known is None else {"pass": room["pass"]})}

    def guest(self, code: str, ask: dict) -> dict:
        """A guest: hands in an offer once, then waits for the answer to it."""
        me = self._text(ask.get("id"), 32)
        with self.news:
            room = self.rooms.get(code)
            if room is None or self.clock() - room["at"] > self.LIFE:
                raise Refused(HTTPStatus.NOT_FOUND)
            if ask.get("sdp") is not None:
                room["offer"], room["answer"] = {"id": me, "sdp": self._text(ask["sdp"], self.TEXT)}, None
                self.news.notify_all()
            answer = self._wait(lambda: room["answer"] if room["answer"] and room["answer"]["id"] == me else None, ask.get("wait"))
            return {"answer": answer and answer["sdp"]}


def shared_address() -> str | None:
    """The address tools/share.py has opened to the outside, as long as it runs."""
    try:
        pid, url = SHARE.read_text().split()
        os.kill(int(pid), 0)
        return url if re.fullmatch(r"https://[a-z0-9.-]+", url) else None
    except (OSError, ValueError):
        return None


class Handler(BaseHTTPRequestHandler):
    server_version = "fingers-apart"
    protocol_version = "HTTP/1.1"
    timeout = 60   # a connection that says nothing does not keep its thread
    activity = Activity()
    rooms = Rooms()

    def do_GET(self):
        try:
            path = unquote(urlsplit(self.path).path)
            if path == "/healthz":
                return self._send(b'{"ok": true}', "application/json; charset=utf-8")
            self.activity.touch()
            if path == "/net":
                return self._json({"url": shared_address()})
            self._file(path)
        except (BrokenPipeError, ConnectionResetError):
            pass

    do_HEAD = do_GET

    def do_POST(self):
        """/net/enter, /net/CODE/host and /net/CODE/guest"""
        try:
            self.activity.touch()
            try:
                self._json(self._net())
            except Refused as no:
                self.close_connection = True   # the body may not have been read
                self._json({"error": no.status.phrase}, no.status)
        except (BrokenPipeError, ConnectionResetError, TimeoutError):
            self.close_connection = True

    def _net(self) -> dict:
        parts = urlsplit(self.path).path.split("/")
        enter = parts == ["", "net", "enter"]
        if not enter and (len(parts) != 4 or parts[1] != "net" or parts[3] not in ("host", "guest") or not Rooms.CODE.fullmatch(parts[2])):
            raise Refused(HTTPStatus.NOT_FOUND)
        size = self.headers.get("Content-Length", "")
        if self.headers.get_content_type() != "application/json" or not size.isascii() or not size.isdigit():
            raise Refused(HTTPStatus.BAD_REQUEST)   # another site cannot send this type without being asked first
        if int(size) > 2 * Rooms.TEXT:
            raise Refused(HTTPStatus.REQUEST_ENTITY_TOO_LARGE)
        try:
            ask = json.loads(self.rfile.read(int(size)))
        except (ValueError, RecursionError):
            raise Refused(HTTPStatus.BAD_REQUEST) from None
        if not isinstance(ask, dict):
            raise Refused(HTTPStatus.BAD_REQUEST)
        return self.rooms.enter(ask) if enter else getattr(self.rooms, parts[3])(parts[2], ask)

    def _json(self, data: dict, status: HTTPStatus = HTTPStatus.OK):
        self._send(json.dumps(data).encode(), "application/json; charset=utf-8", status)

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
    handler = type("GameHandler", (Handler,), {"activity": Activity(), "rooms": Rooms()})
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
