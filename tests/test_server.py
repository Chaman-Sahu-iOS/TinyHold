import base64, http.server, json, os, threading, time
import http_ece, pytest
from cryptography.hazmat.primitives.asymmetric import ec
from cryptography.hazmat.primitives.serialization import Encoding, PublicFormat
from fastapi.testclient import TestClient
from starlette.websockets import WebSocketDisconnect
from server.main import create_app
from server.store import Store
from server.watch import Watch

H = {"origin": "http://testserver"}
pytestmark = pytest.mark.timeout(20)
class Clock:
    t = 1_000_000.0
    def __call__(self): return self.t
@pytest.fixture
def clock(): return Clock()
@pytest.fixture
def app(tmp_path, clock):
    a = create_app(tmp_path, now=clock, ticking=False, any_push=True)
    with TestClient(a) as c: a.state.client = c; yield a

class Device:
    """One paired device. All share one event loop, as on the real server; each sends only its own cookie."""
    def __init__(self, app, role, name):
        self.c = app.state.client; r = self.c.post("/api/pair", json={"code": app.state.store.new_code(), "name": name, "role": role}); assert r.status_code == 200
        self.token = r.cookies["baby_device"]; self.c.cookies.clear(); self.h = {"cookie": "baby_device=" + self.token}
    def __getattr__(self, m): return lambda url, headers={}, **k: getattr(self.c, m)(url, headers={**self.h, **headers}, **k)
def device(app, role, name="x"): return Device(app, role, name)
def until(ws, k):
    for _ in range(20):
        m = ws.receive_json()
        if m["k"] == k: return m["d"]
    raise AssertionError("no " + k)

# ---------- alarm rules, pretend clock
@pytest.fixture
def rules(tmp_path, clock):
    out = []; s = Store(tmp_path, clock); w = Watch(s, clock, lambda a: out.append((a["kind"], a["level"], clock.t)), lambda *a: None)
    def run(sec, beat=False):
        for _ in range(sec):
            clock.t += 1
            if beat and int(clock.t) % 3 == 0: w.on_beat("b", {"state": "quiet"})
            w.tick()
    return w, out, run, s

def test_lost_alarm_after_15_seconds_and_repeats_until_answered(rules, clock):
    w, out, run, s = rules; t = clock.t; w.on_beat("b", {}); run(15); assert out == []
    run(1); assert out[0][:2] == ("lost", "urgent"); run(60); assert len(out) == 4                # 16, 36, 56, 76 seconds
    assert w.close("Checking"); run(300); assert len(out) == 4 and s.events()[0]["answer"] == "Checking"
def test_steady_beats_never_alarm(rules): w, out, run, _ = rules; w.on_beat("b", {}); run(8 * 3600, beat=True); assert out == []
def test_return_of_device_closes_lost_alarm_and_arms_again(rules):
    w, out, run, _ = rules; w.on_beat("b", {}); run(20); w.on_beat("b", {}); assert w.alarm is None; run(20); assert [o[0] for o in out] == ["lost", "lost"]
def test_stopped_on_purpose_is_not_lost(rules):
    w, out, run, _ = rules; w.on_beat("b", {}); w.on_alert("stopped", "attention", "b"); run(600); assert out == [("stopped", "attention", out[0][2])]
def test_crying_becomes_urgent_after_2_minutes(rules):
    w, out, run, _ = rules; w.on_alert("sound", "attention", "b"); run(119); assert len(out) == 1; run(2); assert out[1][:2] == ("sound", "urgent")
def test_weaker_alert_does_not_replace_urgent(rules):
    w, out, run, s = rules; w.on_alert("danger", "urgent", "b"); w.on_alert("sound", "attention", "b"); assert w.alarm["kind"] == "danger" and len(s.events()) == 2
def test_old_answer_cannot_close_a_new_alarm(rules):
    w, *_ = rules; a = w.on_alert("sound", "attention", "b"); w.on_alert("danger", "urgent", "b"); assert not w.close("ok", a) and w.alarm
def test_gives_up_after_30_minutes(rules): w, out, run, _ = rules; w.on_alert("danger", "urgent", "b"); run(1900); assert w.alarm is None and 35 < len(out) < 45

# ---------- access
def test_nothing_without_pairing(app):
    c = TestClient(app)
    for m, u in [("get", "/api/me"), ("get", "/api/events"), ("get", "/api/devices"), ("post", "/api/code"), ("get", "/api/photo/abc"), ("post", "/api/push/test")]: assert getattr(c, m)(u).status_code == 401, u
    with pytest.raises(WebSocketDisconnect):
        with c.websocket_connect("/ws", headers=H) as w: w.receive_json()
def test_code_works_once_and_expires(app, clock):
    s = app.state.store; c = s.new_code(); assert s.pair(c[:5].lower() + "-" + c[5:], "a", "baby"); assert s.pair(c, "b", "baby") is None
    d = s.new_code(10); clock.t += 601; assert s.pair(d, "c", "baby") is None
def test_guessing_codes_is_limited(app):
    c = TestClient(app); r = [c.post("/api/pair", json={"code": "WRONG", "name": "x", "role": "parent"}).status_code for _ in range(12)]; assert r[:10] == [400] * 10 and r[10:] == [429] * 2
def test_other_sites_are_refused(app):
    p = device(app, "parent"); assert p.post("/api/code", headers={"origin": "https://evil.example"}).status_code == 403
    with pytest.raises(WebSocketDisconnect):
        with p.websocket_connect("/ws", headers={"origin": "https://evil.example"}) as w: w.receive_json()
def test_baby_device_cannot_do_parent_things(app):
    b = device(app, "baby"); assert b.post("/api/code").status_code == b.get("/api/devices").status_code == 403
def test_cookie_is_protected(app):
    r = TestClient(app, base_url="https://testserver").post("/api/pair", json={"code": app.state.store.new_code(), "name": "x", "role": "parent"}); c = r.headers["set-cookie"].lower(); assert "httponly" in c and "samesite=strict" in c and "secure" in c
def test_tokens_and_codes_are_stored_hashed(app, tmp_path):
    p = device(app, "parent"); token = p.token; code = app.state.store.new_code(); raw = b"".join(f.read_bytes() for f in tmp_path.glob("baby.db*")); assert token.encode() not in raw and code.encode() not in raw

# ---------- both devices together
def test_alert_photo_and_answer(app):
    b, p = device(app, "baby", "Tablet"), device(app, "parent", "Papa")
    with p.websocket_connect("/ws", headers=H) as wp, b.websocket_connect("/ws", headers=H) as wb:
        until(wp, "hello"); until(wb, "hello"); wb.send_json({"k": "beat", "d": {"state": "quiet"}}); assert until(wp, "beat")["state"] == "quiet"
        wb.send_json({"k": "alert", "d": {"id": 7, "kind": "danger", "level": "urgent"}}); a = until(wp, "alarm"); assert a["kind"] == "danger"; s = until(wb, "saved"); assert s["ref"] == 7
        assert b.put(f"/api/photo/{s['id']}", content=b"not a photo").status_code == 400; assert p.put(f"/api/photo/{s['id']}", content=b"\xff\xd8\xffabc").status_code == 403
        assert b.put(f"/api/photo/{s['id']}", content=b"\xff\xd8\xffabc").status_code == 200; assert until(wp, "photo")["id"] == s["id"]
        assert p.get(f"/api/photo/{s['id']}").content == b"\xff\xd8\xffabc" and TestClient(app).get(f"/api/photo/{s['id']}").status_code == 401
        wp.send_json({"k": "ack", "d": {"id": a["id"], "text": "Checking"}}); assert until(wp, "closed")["text"] == "Checking · Papa"
def test_roles_are_enforced_on_the_live_link(app):
    b, p = device(app, "baby"), device(app, "parent")
    with p.websocket_connect("/ws", headers=H) as wp, b.websocket_connect("/ws", headers=H) as wb:
        until(wp, "hello"); until(wb, "hello"); wp.send_json({"k": "beat", "d": {"fake": 1}}); wb.send_json({"k": "cmd", "d": {"do": "x"}}); wp.send_json({"k": "cmd", "d": {"do": "hush"}}); m = wb.receive_json(); assert m["k"] == "cmd" and m["d"]["do"] == "hush" and app.state.watch.beat is None
        for bad in ("nope", "[]", '{"k":"rtc"}', '{"k":"rtc","d":5}'): wp.send_text(bad)
        wp.send_json({"k": "rtc", "d": {"type": "want"}}); m = wb.receive_json(); assert m["d"]["type"] == "want"; wb.send_json({"k": "rtc", "d": {"type": "offer"}, "to": m["from"]["conn"]}); assert until(wp, "rtc")["type"] == "offer"
def test_removed_device_is_cut_off(app):
    b, p = device(app, "baby"), device(app, "parent"); did = b.get("/api/me").json()["id"]
    with b.websocket_connect("/ws", headers=H) as w:
        until(w, "hello"); assert p.delete(f"/api/devices/{did}").status_code == 200
        with pytest.raises(WebSocketDisconnect): w.receive_json()
    assert b.get("/api/me").status_code == 401
def test_events_and_photos_are_deleted_after_7_days(app, clock):
    s = app.state.store; e = s.event("danger", "urgent"); s.save_photo(e, b"\xff\xd8\xff"); clock.t += 6 * 86400; f = s.event("sound", "attention"); s.clean(); assert s.photo_path(e).exists()
    clock.t += 2 * 86400; s.clean(); assert not s.photo_path(e).exists() and [x["id"] for x in s.events()] == [f]

# ---------- push, against a pretend phone that really decrypts
def test_push_is_encrypted_signed_and_dead_phones_are_forgotten(app):
    got = []; code = [201]
    class Srv(http.server.BaseHTTPRequestHandler):
        def do_POST(self): got.append((dict(self.headers), self.rfile.read(int(self.headers["content-length"])))); self.send_response(code[0]); self.end_headers()
        def log_message(self, *a): pass
    srv = http.server.HTTPServer(("127.0.0.1", 0), Srv); threading.Thread(target=srv.serve_forever, daemon=True).start()
    key = ec.generate_private_key(ec.SECP256R1()); auth = os.urandom(16); e = lambda b: base64.urlsafe_b64encode(b).decode().rstrip("=")
    sub = {"endpoint": f"http://127.0.0.1:{srv.server_port}/phone", "keys": {"p256dh": e(key.public_key().public_bytes(Encoding.X962, PublicFormat.UncompressedPoint)), "auth": e(auth)}}
    p = device(app, "parent"); assert p.post("/api/push", json=sub).status_code == 200; assert p.post("/api/push/test").json() == {"sent": 1}
    h, body = got[0]; assert b"Test alarm" not in body; msg = json.loads(http_ece.decrypt(body, private_key=key, auth_secret=auth, version="aes128gcm")); assert msg["title"] == "Test alarm"
    low = {k.lower(): v for k, v in h.items()}; assert low["urgency"] == "high" and low["authorization"].startswith("vapid")
    code[0] = 410; assert p.post("/api/push/test").json() == {"sent": 0}; assert app.state.store.pushes() == []
def test_push_only_to_known_services(tmp_path):
    p = create_app(tmp_path, ticking=False).state.push; k = {"p256dh": "a", "auth": "b"}
    assert p.ok({"endpoint": "https://web.push.apple.com/x", "keys": k}) and p.ok({"endpoint": "https://fcm.googleapis.com/fcm/send/x", "keys": k})
    for bad in ("http://fcm.googleapis.com/x", "https://192.168.1.1/x", "https://evil.com/fcm.googleapis.com", "https://evilpush.apple.com.example/x"): assert not p.ok({"endpoint": bad, "keys": k}), bad
def test_test_alarm_survives_the_phone_locking(tmp_path):
    """A phone that locks drops its request; the alarm must still go out."""
    import socket, http.client, uvicorn
    app = create_app(tmp_path, ticking=False); sent = []; app.state.push.send = lambda *a, **k: sent.append(a) or True
    d, tok = app.state.store.pair(app.state.store.new_code(), "p", "parent"); app.state.store.set_push(d, {"endpoint": "https://web.push.apple.com/x", "keys": {"p256dh": "a", "auth": "b"}})
    with socket.socket() as s: s.bind(("127.0.0.1", 0)); port = s.getsockname()[1]
    srv = uvicorn.Server(uvicorn.Config(app, host="127.0.0.1", port=port, log_level="error")); t = threading.Thread(target=srv.run, daemon=True); t.start()
    while not srv.started: time.sleep(.02)
    c = http.client.HTTPConnection("127.0.0.1", port); c.request("POST", "/api/push/test?wait=1", headers={"Cookie": f"baby_device={tok}"}); time.sleep(.3); c.close(); assert not sent
    time.sleep(1.3); srv.should_exit = True; t.join(5); assert len(sent) == 1
