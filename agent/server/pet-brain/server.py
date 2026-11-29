"""桌宠大脑的 HTTP 服务：一条 POST /turn 就是一条 SSE 流。

只监听 127.0.0.1。所有 agent 调用都投递到同一个 asyncio 事件循环上执行；
HTTP 处理线程只负责读写 socket，不碰循环内部状态。
"""

from __future__ import annotations

import argparse
import asyncio
import json
import queue
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from brain import Brain, TurnRequest, make_api_key

MAX_BODY = 256 * 1024
DONE = object()


def sse(event: str, payload: dict) -> str:
    return f"event: {event}\ndata: {json.dumps(payload, ensure_ascii=False)}\n\n"


class Loop:
    """把 asyncio 循环放到自己的线程上，供 HTTP 线程投递协程。"""

    def __init__(self) -> None:
        self._loop = asyncio.new_event_loop()
        self._thread = threading.Thread(target=self._run, name="brain-loop", daemon=True)
        self._thread.start()

    def _run(self) -> None:
        asyncio.set_event_loop(self._loop)
        self._loop.run_forever()

    def submit(self, coro):
        return asyncio.run_coroutine_threadsafe(coro, self._loop)

    def call_soon(self, fn, *args) -> None:
        self._loop.call_soon_threadsafe(fn, *args)

    def stop(self) -> None:
        self._loop.call_soon_threadsafe(self._loop.stop)


class Handler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.0"  # 流式响应靠连接关闭收尾
    brain: Brain
    loop: Loop
    quiet = True

    # ---------- 基础 ----------

    def log_message(self, fmt, *args):  # noqa: A003 — 覆盖基类签名
        if not self.quiet:
            super().log_message(fmt, *args)

    def _json(self, status: int, payload: dict) -> None:
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _body(self) -> dict | None:
        length = int(self.headers.get("Content-Length") or 0)
        if length <= 0 or length > MAX_BODY:
            return None
        raw = self.rfile.read(length)
        try:
            parsed = json.loads(raw.decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError):
            return None
        return parsed if isinstance(parsed, dict) else None

    # ---------- 路由 ----------

    def do_GET(self):  # noqa: N802 — BaseHTTPRequestHandler 约定
        if self.path == "/health":
            ready, reason = self.brain.ready()
            self._json(200, {"ok": True, "ready": ready, "reason": reason})
            return
        if self.path == "/thread":
            self._json(200, {"messages": self.brain.thread_messages()})
            return
        self._json(404, {"error": "not found"})

    def do_POST(self):  # noqa: N802
        if self.path == "/turn":
            self._turn()
            return
        if self.path == "/cancel":
            self.loop.call_soon(self.brain.request_cancel)
            self._json(200, {"ok": True})
            return
        if self.path == "/reset":
            self.loop.call_soon(self.brain.reset)
            self._json(200, {"ok": True})
            return
        if self.path == "/quit":
            self._json(200, {"ok": True, "closing": True})
            threading.Thread(target=self.server.shutdown, daemon=True).start()
            return
        self._json(404, {"error": "not found"})

    def _turn(self) -> None:
        payload = self._body()
        if payload is None or not isinstance(payload.get("text"), str) or not payload["text"].strip():
            self._json(400, {"error": "body must be {text, workspace?, sessions?}"})
            return

        request = TurnRequest(
            text=payload["text"].strip(),
            workspace=payload.get("workspace") if isinstance(payload.get("workspace"), str) else None,
            sessions=payload.get("sessions") if isinstance(payload.get("sessions"), list) else [],
        )

        print('[turn]', request.text[:40], flush=True)
        events: queue.Queue = queue.Queue()
        sink = lambda name, data: events.put(sse(name, data))  # noqa: E731
        future = self.loop.submit(self.brain.run_turn(request, sink))

        def close_stream(_fut) -> None:
            error = _fut.exception()
            if error is not None:
                import traceback
                print('[turn failed]', repr(error), flush=True)
                traceback.print_exception(type(error), error, error.__traceback__)
            events.put(DONE)

        future.add_done_callback(close_stream)

        self.send_response(200)
        self.send_header("Content-Type", "text/event-stream; charset=utf-8")
        self.send_header("Cache-Control", "no-cache")
        self.send_header("Connection", "close")
        self.end_headers()

        try:
            while True:
                item = events.get()
                if item is DONE:
                    break
                self.wfile.write(item.encode("utf-8"))
                self.wfile.flush()
        except (BrokenPipeError, ConnectionResetError):
            # 宠物的连接断了：这轮没意义了，停掉它。
            self.loop.call_soon(self.brain.request_cancel)


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="桌宠大脑服务")
    parser.add_argument("--port", type=int, default=47910)
    parser.add_argument("--workspace", default=str(Path.cwd()))
    parser.add_argument("--sessions", default=str(Path(__file__).resolve().parent / "sessions"))
    parser.add_argument("--verbose", action="store_true")
    return parser.parse_args()


def main() -> None:
    args = parse_args()
    loop = Loop()
    brain = Brain(Path(args.workspace), Path(args.sessions), api_key=make_api_key())

    Handler.brain = brain
    Handler.loop = loop
    Handler.quiet = not args.verbose

    server = ThreadingHTTPServer(("127.0.0.1", args.port), Handler)
    server.daemon_threads = True
    print(f"pet-brain listening on http://127.0.0.1:{args.port} workspace={brain.workspace}", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()
        loop.stop()


if __name__ == "__main__":
    main()
