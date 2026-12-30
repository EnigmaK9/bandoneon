#!/usr/bin/env python3
"""Threaded local HTTP server + safe on-demand Razer BlackWidow V4 Volume Roller SSE bridge.

Safety guarantees for i3wm / Linux desktop:
- NEVER grabs the main typing keyboard (`*-event-kbd`).
- ONLY opens/grabs the dedicated Razer media/roller interfaces (`*-if01-event-kbd`, `*-if02-event-mouse`)
  while the user explicitly enables "Modo Teclado Razer" (active SSE `/api/razer-stream`).
- Immediately releases `EVIOCGRAB(0)` and closes all FDs on disconnect, tab switch, Escape,
  `/api/razer-release`, or server exit.
"""
import atexit
import fcntl
import glob
import http.server
import json
import os
import queue
import select
import signal
import socketserver
import struct
import sys
import threading
import time
import urllib.parse

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8090
WEB_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "web")

# Linux input_event (64-bit): timeval (16 bytes) + type (H) + code (H) + value (i) = 24 bytes
EVENT_FMT = "llHHi"
EVENT_SIZE = struct.calcsize(EVENT_FMT)
EV_KEY = 1
EV_REL = 2
REL_WHEEL = 8
EVIOCGRAB = 0x40044590

MEDIA_KEY_MAP = {
    115: "volume_up",
    114: "volume_down",
    113: "mute",
    164: "play_pause",
    163: "next",
    165: "prev",
    166: "stop",
}


def _has_typing_keys(fd):
    """Returns True if an evdev device advertises normal typing keys (ESC/Q/A/SPACE).
    We NEVER grab devices that have typing keys so normal keyboard input & i3 never get blocked."""
    try:
        keybits = bytearray(96)
        fcntl.ioctl(fd, (2 << 30) | (96 << 16) | (ord("E") << 8) | (0x20 + 1), keybits)
        for code in (1, 16, 30, 57):  # ESC, Q, A, SPACE
            if keybits[code // 8] & (1 << (code % 8)):
                return True
        return False
    except OSError:
        return True


def find_razer_media_devices():
    """Finds Razer keyboard roller/media evdev interfaces.
    Returns list of (basename, real_path, safe_to_grab):
    - `if02-event-mouse` (pure volume roller, 0 typing keys) -> safe_to_grab=True
    - `if01-event-kbd` (NKRO keyboard + media keys) -> safe_to_grab=False (passive listen ONLY!)
    """
    candidates = []
    seen = set()
    for pattern in (
        "/dev/input/by-id/*Razer*BlackWidow*-if02-event-mouse",
        "/dev/input/by-id/*Razer*Huntsman*-if02-event-mouse",
        "/dev/input/by-id/*Razer*Ornata*-if02-event-mouse",
        "/dev/input/by-id/*Razer*BlackWidow*-if01-event-kbd",
        "/dev/input/by-id/*Razer*Huntsman*-if01-event-kbd",
        "/dev/input/by-id/*Razer*Ornata*-if01-event-kbd",
    ):
        for p in sorted(glob.glob(pattern)):
            real = os.path.realpath(p)
            if real in seen or not os.access(real, os.R_OK):
                continue
            seen.add(real)
            try:
                fd = os.open(real, os.O_RDONLY | os.O_NONBLOCK)
                safe_to_grab = not _has_typing_keys(fd)
                os.close(fd)
                candidates.append((os.path.basename(p), real, safe_to_grab))
            except OSError:
                continue
    return candidates


class RazerBridgeManager:
    """Tracks active evdev grabs so they can always be released instantaneously."""

    def __init__(self):
        self._lock = threading.Lock()
        self._active_fds = []
        self._grabbed_fds = set()
        self._stop_event = threading.Event()

    def release_all(self):
        self._stop_event.set()
        with self._lock:
            for fd in self._active_fds:
                if fd in self._grabbed_fds:
                    try:
                        fcntl.ioctl(fd, EVIOCGRAB, 0)
                    except OSError:
                        pass
                try:
                    os.close(fd)
                except OSError:
                    pass
            self._active_fds.clear()
            self._grabbed_fds.clear()

    def open_session(self, grab=True):
        self.release_all()
        self._stop_event.clear()
        devices = find_razer_media_devices()
        fds = []
        grabbed_info = []
        with self._lock:
            for label, real, safe_to_grab in devices:
                try:
                    fd = os.open(real, os.O_RDONLY | os.O_NONBLOCK)
                    is_grabbed = False
                    # STRICT SAFETY: ONLY grab pure roller devices with ZERO typing keys!
                    if grab and safe_to_grab:
                        try:
                            fcntl.ioctl(fd, EVIOCGRAB, 1)
                            is_grabbed = True
                            self._grabbed_fds.add(fd)
                        except OSError:
                            is_grabbed = False
                    fds.append(fd)
                    grabbed_info.append({
                        "device": label,
                        "path": real,
                        "grabbed": is_grabbed,
                        "passive": not is_grabbed,
                    })
                except OSError:
                    continue
            self._active_fds = list(fds)
        return fds, grabbed_info, self._stop_event


RAZER_MGR = RazerBridgeManager()
atexit.register(RAZER_MGR.release_all)


class RemoteHub:
    """Thread-safe low-latency SSE pub/sub hub connecting Android Tablet <-> PC Simulator over USB."""

    def __init__(self):
        self._lock = threading.Lock()
        self._clients = {"pc": set(), "tablet": set()}
        self._last_pc_state = None

    def subscribe(self, role):
        q = queue.Queue(maxsize=256)
        with self._lock:
            self._clients.setdefault(role, set()).add(q)
            pc_cnt = len(self._clients["pc"])
            tab_cnt = len(self._clients["tablet"])
            last_state = self._last_pc_state
        self.broadcast("pc", {"type": "peers", "pc": pc_cnt, "tablet": tab_cnt})
        self.broadcast("tablet", {"type": "peers", "pc": pc_cnt, "tablet": tab_cnt})
        if role == "tablet" and last_state is not None:
            try:
                q.put_nowait(last_state)
            except queue.Full:
                pass
        return q

    def unsubscribe(self, role, q):
        with self._lock:
            self._clients.get(role, set()).discard(q)
            pc_cnt = len(self._clients["pc"])
            tab_cnt = len(self._clients["tablet"])
        self.broadcast("pc", {"type": "peers", "pc": pc_cnt, "tablet": tab_cnt})
        self.broadcast("tablet", {"type": "peers", "pc": pc_cnt, "tablet": tab_cnt})

    def broadcast(self, target_role, payload):
        with self._lock:
            if target_role == "tablet" and payload.get("type") == "state":
                self._last_pc_state = payload
            targets = list(self._clients.get(target_role, ()))
        for q in targets:
            try:
                q.put_nowait(payload)
            except queue.Full:
                try:
                    q.get_nowait()
                    q.put_nowait(payload)
                except queue.Empty:
                    pass

    def counts(self):
        with self._lock:
            return {"pc": len(self._clients["pc"]), "tablet": len(self._clients["tablet"])}


REMOTE_HUB = RemoteHub()


class WasmHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=WEB_DIR, **kwargs)

    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        ".wasm": "application/wasm",
        ".js": "application/javascript; charset=utf-8",
        ".mjs": "application/javascript; charset=utf-8",
        ".css": "text/css; charset=utf-8",
        ".html": "text/html; charset=utf-8",
        ".sf2": "application/octet-stream",
        ".wav": "audio/wav",
        ".glb": "model/gltf-binary",
    }

    def log_message(self, format, *args):
        # Keep daemon logs tidy while still showing API actions
        if args and "/api/" in str(args[0]):
            super().log_message(format, *args)

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def _send_json(self, payload, status=200):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _read_json_body(self):
        length = int(self.headers.get("Content-Length", "0") or "0")
        if length <= 0 or length > 65536:
            return {}
        raw = self.rfile.read(length)
        return json.loads(raw.decode("utf-8"))

    def do_POST(self):
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path == "/api/razer-release":
            RAZER_MGR.release_all()
            self._send_json({"ok": True, "released": True})
            return
        if parsed.path == "/api/remote-event":
            try:
                payload = self._read_json_body()
                REMOTE_HUB.broadcast("pc", payload)
                self._send_json({"ok": True})
            except Exception as exc:
                self._send_json({"ok": False, "error": str(exc)}, status=400)
            return
        if parsed.path == "/api/remote-state":
            try:
                payload = self._read_json_body()
                payload["type"] = "state"
                REMOTE_HUB.broadcast("tablet", payload)
                self._send_json({"ok": True})
            except Exception as exc:
                self._send_json({"ok": False, "error": str(exc)}, status=400)
            return
        self.send_error(404)

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path == "/api/razer-status":
            devs = find_razer_media_devices()
            self._send_json({
                "found": len(devs) > 0,
                "devices": [{"name": d[0], "path": d[1], "safe_to_grab": d[2]} for d in devs],
                "active": len(RAZER_MGR._active_fds) > 0,
                "grabbed_count": len(RAZER_MGR._grabbed_fds),
            })
            return

        if parsed.path == "/api/remote-status":
            self._send_json(REMOTE_HUB.counts())
            return

        if parsed.path == "/api/remote-stream":
            qs = urllib.parse.parse_qs(parsed.query)
            role = qs.get("role", ["pc"])[0]
            if role not in ("pc", "tablet"):
                role = "pc"
            self._handle_remote_sse(role)
            return

        if parsed.path == "/api/razer-stream":
            qs = urllib.parse.parse_qs(parsed.query)
            grab = qs.get("grab", ["1"])[0] != "0"
            self._handle_razer_sse(grab=grab)
            return

        super().do_GET()

    def _handle_remote_sse(self, role):
        import socket
        try:
            self.connection.setsockopt(socket.IPPROTO_TCP, socket.TCP_NODELAY, 1)
        except OSError:
            pass
        q = REMOTE_HUB.subscribe(role)
        self.send_response(200)
        self.send_header("Content-Type", "text/event-stream; charset=utf-8")
        self.send_header("Cache-Control", "no-cache, no-store")
        self.send_header("Connection", "keep-alive")
        self.end_headers()
        try:
            self.wfile.write(f"data: {json.dumps({'type': 'hello', 'role': role, **REMOTE_HUB.counts()})}\n\n".encode("utf-8"))
            self.wfile.flush()
            while True:
                try:
                    msg = q.get(timeout=5.0)
                    self.wfile.write(f"data: {json.dumps(msg)}\n\n".encode("utf-8"))
                    self.wfile.flush()
                except queue.Empty:
                    self.wfile.write(b": ping\n\n")
                    self.wfile.flush()
        except (BrokenPipeError, ConnectionResetError, OSError):
            pass
        finally:
            REMOTE_HUB.unsubscribe(role, q)

    def _handle_razer_sse(self, grab=True):
        fds, info, stop_event = RAZER_MGR.open_session(grab=grab)

        self.send_response(200)
        self.send_header("Content-Type", "text/event-stream; charset=utf-8")
        self.send_header("Cache-Control", "no-cache, no-store")
        self.send_header("Connection", "keep-alive")
        self.end_headers()

        def emit(obj):
            msg = f"data: {json.dumps(obj)}\n\n".encode("utf-8")
            self.wfile.write(msg)
            self.wfile.flush()

        try:
            emit({"type": "connected", "devices": info, "grab": grab})
            last_ping = time.monotonic()

            while not stop_event.is_set():
                if fds:
                    rlist, _, _ = select.select(fds, [], [], 0.15)
                else:
                    time.sleep(0.2)
                    rlist = []

                for fd in rlist:
                    try:
                        chunk = os.read(fd, EVENT_SIZE * 16)
                    except BlockingIOError:
                        continue
                    except OSError:
                        continue

                    offset = 0
                    while offset + EVENT_SIZE <= len(chunk):
                        _, _, ev_type, code, value = struct.unpack_from(EVENT_FMT, chunk, offset)
                        offset += EVENT_SIZE
                        if ev_type == EV_KEY and code in MEDIA_KEY_MAP and value in (1, 2):
                            emit({"type": "razer", "action": MEDIA_KEY_MAP[code], "repeat": value == 2})
                        elif ev_type == EV_REL and code == REL_WHEEL and value != 0:
                            emit({"type": "razer", "action": "volume_up" if value > 0 else "volume_down", "repeat": False})

                now = time.monotonic()
                if now - last_ping >= 2.0:
                    self.wfile.write(b": ping\n\n")
                    self.wfile.flush()
                    last_ping = now
        except (BrokenPipeError, ConnectionResetError, OSError):
            pass
        finally:
            RAZER_MGR.release_all()


class ThreadedServer(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True


def _sig_handler(_signum, _frame):
    RAZER_MGR.release_all()
    sys.exit(0)


if __name__ == "__main__":
    signal.signal(signal.SIGTERM, _sig_handler)
    signal.signal(signal.SIGINT, _sig_handler)
    with ThreadedServer(("127.0.0.1", PORT), WasmHandler) as httpd:
        print(f"Doble A Bandoneon WASM disponible en: http://127.0.0.1:{PORT}/", flush=True)
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            pass
        finally:
            RAZER_MGR.release_all()
