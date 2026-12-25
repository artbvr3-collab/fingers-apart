#!/usr/bin/env python3
"""Lets somebody outside play: opens the game of this Mac under an address of its own, as long as this runs.

  python3 tools/share.py [--port 8819]     Ctrl+C closes it again

It starts a quick tunnel of Cloudflare (`cloudflared`, no account, a new random address every time) to the
server of the game, which gives out only the files of the page (`SERVED` in serve.py). While it runs, the
lobby shows that address with its password: the friend opens it and types the password, as often as you like
with the same address. The game itself goes from browser to browser.
"""
from __future__ import annotations

import argparse
import os
import re
import signal
import subprocess
import sys
import urllib.request
from pathlib import Path

SHARE = Path(__file__).resolve().parent.parent / ".share"
ADDRESS = re.compile(r"https://(?!api\.)[a-z0-9-]+\.trycloudflare\.com")


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(description="Open the game to a friend for a while.")
    parser.add_argument("--port", type=int, default=8819)
    port = parser.parse_args(argv).port
    try:
        urllib.request.urlopen(f"http://127.0.0.1:{port}/healthz", timeout=10).close()
    except OSError as no:
        print(f"The game does not answer on port {port}: {no}", file=sys.stderr)
        return 1
    # an empty config: the one in ~/.cloudflared belongs to other tunnels, and with it there are no quick ones
    command = ["cloudflared", "--config", os.devnull, "tunnel", "--no-autoupdate", "--url", f"http://127.0.0.1:{port}"]
    try:
        tunnel = subprocess.Popen(command, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, text=True)
    except FileNotFoundError:
        print("cloudflared is not installed", file=sys.stderr)
        return 1
    for end in (signal.SIGTERM, signal.SIGHUP):   # the window of the terminal closed counts as Ctrl+C
        signal.signal(end, lambda *_: sys.exit(0))
    open_now, last = False, ""
    try:
        for line in tunnel.stderr:
            last = line.strip() or last
            if not open_now and (found := ADDRESS.search(line)):
                open_now = True
                SHARE.write_text(f"{os.getpid()} {found[0]}\n")
                print(f"Open to the outside: {found[0]}\nSend this address to your friend once. Then, in the game: Play with a friend, and tell them the password. Ctrl+C closes it.", flush=True)
        print(f"cloudflared has stopped: {last}", file=sys.stderr)
        return 1
    except KeyboardInterrupt:
        return 0
    finally:
        SHARE.unlink(missing_ok=True)
        tunnel.terminate()
        tunnel.wait()


if __name__ == "__main__":
    sys.exit(main())
