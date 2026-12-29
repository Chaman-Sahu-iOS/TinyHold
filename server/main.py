"""Tinyhold server for one family. Run: uv run python -m server"""
import asyncio, contextlib, io, json, logging, os, time
from collections import deque
from pathlib import Path
from urllib.parse import urlparse
import segno
from fastapi import Depends, FastAPI, HTTPException, Request, Response, WebSocket, WebSocketDisconnect
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field
from .push import Push
from .store import Store
from .watch import Watch

WEB = Path(__file__).parent.parent / "web"
TEXT = {
    "sound": ("Loud sound", "The baby may be crying."), "danger": ("Danger zone", "Something moved in the danger zone."),
    "left": ("Check baby", "Movement at the edge of the zone, then nothing inside."), "dark": ("Camera is dark", "The camera is covered or the room is too dark."),
    "camera": ("Camera stopped", "The picture stopped on the baby's device."), "lost": ("Baby device lost", "No signal for 15 seconds. Please check."),
    "stopped": ("Watching stopped", "The baby's device is no longer watching."), "test": ("Test alarm", "This is only a test. It reached this phone."),
}
FROM_BABY, FROM_PARENT = {"beat", "alert", "rtc"}, {"cmd", "rtc", "ack", "test"}
COOKIE, YEAR = "baby_device", 365 * 86400
log = logging.getLogger("baby")


class PairIn(BaseModel):
    code: str = Field(max_length=40); name: str = Field(min_length=1, max_length=40); role: str = Field(pattern="^(baby|parent)$")
class RoleIn(BaseModel): role: str = Field(pattern="^(baby|parent)$")
class AckIn(BaseModel): id: str = Field(max_length=40); text: str = Field(default="Checking", max_length=40)


def create_app(folder="data", now=time.time, contact="mailto:tinyhold@example.com", any_push=False, ticking=True, ice=None):
    store = Store(folder, now); push = Push(folder, contact, any_push); open_pages: dict[WebSocket, dict] = {}; tries = deque(); tasks = set()

    def later(co): t = asyncio.get_running_loop().create_task(co); tasks.add(t); t.add_done_callback(tasks.discard); return t

    async def say(ws, k, d, who=None):
        try: await asyncio.wait_for(ws.send_text(json.dumps({"k": k, "d": d, "from": who})), 5)
        except Exception: open_pages.pop(ws, None)
    def tell(k, d, role="parent", who=None, to=None):
        for ws, dev in list(open_pages.items()):
            if (dev["conn"] == to) if to else dev["role"] == role: later(say(ws, k, dict(d), who))

    async def push_all(kind, level, eid, only=None):
        title, body = TEXT[kind]; msg = {"id": eid, "kind": kind, "level": level, "title": title, "body": body}; sent = 0
        async def one(did, sub):
            ok = await asyncio.to_thread(push.send, sub, msg)
            if ok is None: store.set_push(did, None)
            return bool(ok)
        got = await asyncio.gather(*(one(d, s) for d, s in store.pushes() if only in (None, d))); sent = sum(got); return sent
    watch = Watch(store, now, lambda a: later(push_all(a["kind"], a["level"], a["id"])), tell)

    async def ticker():
        last = 0
        while True:
            await asyncio.sleep(1)
            try:
                watch.tick()
                if now() - last > 3600: last = now(); store.clean()
            except Exception: log.exception("tick")

    @contextlib.asynccontextmanager
    async def life(_):
        t = asyncio.create_task(ticker()) if ticking else None
        yield
        if t: t.cancel()

    app = FastAPI(lifespan=life, docs_url=None, redoc_url=None, openapi_url=None); app.state.store, app.state.watch, app.state.push, app.state.open = store, watch, push, open_pages

    def same_site(headers):
        o = headers.get("origin"); return not o or urlparse(o).netloc == headers.get("host")
    @app.middleware("http")
    async def guard(req: Request, go):
        if req.method not in ("GET", "HEAD") and not same_site(req.headers): return Response("Wrong origin", 403)
        r = await go(req); h = r.headers
        h["Content-Security-Policy"] = "default-src 'self'; img-src 'self' blob: data:; media-src 'self' blob:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"
        h["X-Content-Type-Options"] = "nosniff"; h["Referrer-Policy"] = "no-referrer"; h["Permissions-Policy"] = "camera=(self), microphone=(self), screen-wake-lock=(self)"
        h.setdefault("Cache-Control", "no-store" if req.url.path.startswith("/api") else "no-cache"); return r

    def me(req: Request):
        d = store.by_token(req.cookies.get(COOKIE))
        if not d: raise HTTPException(401, "This device is not paired")
        return d
    def parent(d=Depends(me)):
        if d["role"] != "parent": raise HTTPException(403, "Only a parent's phone can do this")
        return d

    @app.post("/api/pair")
    def pair(p: PairIn, req: Request, res: Response):
        t = now()
        while tries and t - tries[0] > 60: tries.popleft()
        if len(tries) >= 10: raise HTTPException(429, "Too many tries. Wait a minute.")
        got = store.pair(p.code, p.name.strip() or "Device", p.role)
        if not got: tries.append(t); raise HTTPException(400, "That code is wrong or has expired")
        res.set_cookie(COOKIE, got[1], max_age=YEAR, httponly=True, samesite="strict", secure=req.url.scheme == "https"); return {"id": got[0], "role": p.role, "name": p.name}

    @app.get("/api/me")
    def who(d=Depends(me)): return d | {"push_key": push.public, "ice": ice or [], "status": watch.status() if d["role"] == "parent" else None}
    @app.post("/api/role")
    def role(p: RoleIn, d=Depends(me)): store.set_role(d["id"], p.role); return {"role": p.role}

    @app.post("/api/code")
    def code(req: Request, d=Depends(parent)):
        c = store.new_code(); url = f"{req.url.scheme}://{req.headers.get('host')}/#pair={c}"; f = io.BytesIO(); segno.make(url, error="m").save(f, kind="svg", scale=6, border=3, dark="#0f2b33", light="#fff6e9")
        return {"code": c, "url": url, "svg": f.getvalue().decode(), "minutes": 10}

    @app.get("/api/devices")
    def devices(d=Depends(parent)):
        live = {x["id"] for x in open_pages.values()}; return [x | {"open": x["id"] in live, "me": x["id"] == d["id"], "push": bool(x["push"])} for x in store.devices()]
    @app.delete("/api/devices/{did}")
    async def remove(did: str, d=Depends(parent)):
        store.remove(did)
        for ws, x in list(open_pages.items()):
            if x["id"] == did: open_pages.pop(ws, None); await ws.close(4401)
        if watch.watching == did: watch.watching = watch.beat = None
        return {"ok": True}

    @app.post("/api/push")
    async def set_push(req: Request, d=Depends(parent)):
        try: sub = json.loads(await body(req, 4096))
        except ValueError: raise HTTPException(400, "Bad address")
        if not push.ok(sub): raise HTTPException(400, "That is not a known push service")
        store.set_push(d["id"], {"endpoint": sub["endpoint"], "keys": {"p256dh": sub["keys"]["p256dh"], "auth": sub["keys"]["auth"]}}); return {"ok": True}
    @app.delete("/api/push")
    def no_push(d=Depends(me)): store.set_push(d["id"], None); return {"ok": True}
    tests = set()

    @app.post("/api/push/test")
    async def test_push(wait: int = 0, d=Depends(parent)):
        """The wait is here, not on the phone: a locked phone freezes the page and its timers."""
        async def job():
            await asyncio.sleep(min(max(wait, 0), 15)); return await push_all("test", "attention", "test", only=d["id"])
        t = asyncio.create_task(job()); tests.add(t); t.add_done_callback(tests.discard)
        return {"sent": await asyncio.shield(t)}

    @app.post("/api/ack")
    async def ack(p: AckIn, d=Depends(parent)): return {"ok": watch.close(p.text + " · " + d["name"], p.id)}
    @app.get("/api/events")
    def events(d=Depends(me)): return store.events()

    async def body(req, limit):
        data = b""
        async for part in req.stream():
            data += part
            if len(data) > limit: raise HTTPException(413, "Too large")
        return data
    @app.put("/api/photo/{eid}")
    async def put_photo(eid: str, req: Request, d=Depends(me)):
        if d["role"] != "baby": raise HTTPException(403)
        data = await body(req, 400_000)
        if data[:3] != b"\xff\xd8\xff" or not eid.isalnum() or not store.save_photo(eid, data): raise HTTPException(400)
        tell("photo", {"id": eid}); return {"ok": True}
    @app.get("/api/photo/{eid}")
    def photo(eid: str, d=Depends(me)):
        p = store.photo_path(eid)
        if not eid.isalnum() or not p.exists(): raise HTTPException(404)
        return FileResponse(p, media_type="image/jpeg", headers={"Cache-Control": "private, no-store"})

    @app.websocket("/ws")
    async def ws(sock: WebSocket):
        d = store.by_token(sock.cookies.get(COOKIE))
        if not d or not sock.headers.get("origin") or not same_site(sock.headers): await sock.close(4401); return
        await sock.accept(); conn = os.urandom(6).hex(); d = d | {"conn": conn}; open_pages[sock] = d; store.seen(d["id"])
        await say(sock, "hello", {"conn": conn, **(watch.status() if d["role"] == "parent" else {})}); budget, mark = 60.0, time.monotonic()
        try:
            while True:
                raw = await sock.receive_text(); m = time.monotonic(); budget = min(60.0, budget + (m - mark) * 20) - 1; mark = m
                if budget < 0 or len(raw) > 64_000: continue
                try: x = json.loads(raw); k, data, to = x["k"], x["d"], x.get("to")
                except (ValueError, KeyError, TypeError, AttributeError): continue
                if not isinstance(data, dict) or k not in (FROM_BABY if d["role"] == "baby" else FROM_PARENT): continue
                who = {"conn": conn, "name": d["name"]}
                if k == "beat": watch.on_beat(d["id"], data); tell("beat", data); await say(sock, "ok", {})
                elif k == "alert" and data.get("kind") in TEXT and data.get("level") in ("attention", "urgent"):
                    eid = watch.on_alert(data["kind"], data["level"], d["id"]); await say(sock, "saved", {"id": eid, "ref": data.get("id")})
                elif k == "cmd": tell("cmd", data, role="baby", who=who)
                elif k == "rtc": tell("rtc", data, role="baby" if d["role"] == "parent" else "parent", who=who, to=to if isinstance(to, str) else None)
                elif k == "ack": watch.close(str(data.get("text", "Checking"))[:40] + " · " + d["name"], str(data.get("id")))
                elif k == "test": watch.raise_("test", "attention", d["id"])
        except (WebSocketDisconnect, RuntimeError): pass
        finally:
            open_pages.pop(sock, None); store.seen(d["id"])
            if d["role"] == "parent": tell("rtc", {"type": "bye"}, role="baby", who={"conn": conn, "name": d["name"]})

    app.mount("/", StaticFiles(directory=WEB, html=True)); return app
