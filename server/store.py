"""Everything that is kept: devices, one-time pairing codes, events, push addresses and alert photos."""
import hashlib, json, os, secrets, sqlite3, threading
from pathlib import Path

DAY = 86400
SCHEMA = """
create table if not exists device(id text primary key, name text, role text, token text unique, created real, seen real, push text);
create table if not exists pair(code text primary key, expires real);
create table if not exists event(id text primary key, t real, kind text, level text, device text, photo integer default 0, answer text, answered real);
create index if not exists event_t on event(t);
"""
digest = lambda s: hashlib.sha256(s.encode()).hexdigest()


class Store:
    def __init__(self, folder, now):
        self.dir = Path(folder); self.photos = self.dir / "photos"; self.photos.mkdir(parents=True, exist_ok=True)
        for p in (self.dir, self.photos): os.chmod(p, 0o700)
        self.now, self.lock = now, threading.RLock()
        self.db = sqlite3.connect(self.dir / "baby.db", check_same_thread=False, isolation_level=None)
        self.db.row_factory = sqlite3.Row; self.db.executescript("pragma journal_mode=wal;" + SCHEMA); os.chmod(self.dir / "baby.db", 0o600)

    def q(self, sql, *a):
        with self.lock: return [dict(r) for r in self.db.execute(sql, a).fetchall()]

    # -- pairing: a code works once, for a few minutes; the database holds only hashes
    def new_code(self, minutes=10):
        code = "".join(secrets.choice("ABCDEFGHJKLMNPQRSTUVWXYZ23456789") for _ in range(10))
        self.q("delete from pair where expires < ?", self.now()); self.q("insert into pair values(?,?)", digest(code), self.now() + minutes * 60)
        return code

    def pair(self, code, name, role):
        with self.lock:
            clean = "".join(c for c in code.upper() if c.isalnum())
            if not self.q("delete from pair where code=? and expires>=? returning code", digest(clean), self.now()): return None
            token, did, t = secrets.token_urlsafe(32), secrets.token_hex(6), self.now()
            self.q("insert into device values(?,?,?,?,?,?,null)", did, name, role, digest(token), t, t)
            return did, token

    def by_token(self, token): return next(iter(self.q("select id,name,role from device where token=?", digest(token))), None) if token else None
    def devices(self): return self.q("select id,name,role,seen,push is not null as push from device order by created")
    def seen(self, did): self.q("update device set seen=? where id=?", self.now(), did)
    def set_role(self, did, role): self.q("update device set role=? where id=?", role, did)
    def remove(self, did): self.q("delete from device where id=?", did)

    # -- push addresses
    def set_push(self, did, sub): self.q("update device set push=? where id=?", json.dumps(sub) if sub else None, did)
    def pushes(self): return [(r["id"], json.loads(r["push"])) for r in self.q("select id,push from device where role='parent' and push is not null")]

    # -- events and photos
    def event(self, kind, level, device=""):
        eid = secrets.token_hex(8); self.q("insert into event(id,t,kind,level,device) values(?,?,?,?,?)", eid, self.now(), kind, level, device); return eid
    def answer(self, eid, text): self.q("update event set answer=?, answered=? where id=? and answer is null", text, self.now(), eid)
    def events(self, n=60): return self.q("select id,t,kind,level,photo,answer from event order by t desc, rowid desc limit ?", n)
    def photo_path(self, eid): return self.photos / f"{eid}.jpg"
    def save_photo(self, eid, data):
        if not self.q("select 1 from event where id=?", eid): return False
        p = self.photo_path(eid); fd = os.open(p, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
        with os.fdopen(fd, "wb") as f: f.write(data)
        self.q("update event set photo=1 where id=?", eid); return True
    def clean(self, days=7):
        cut = self.now() - days * DAY
        for r in self.q("delete from event where t<? returning id", cut): self.photo_path(r["id"]).unlink(missing_ok=True)
        keep = {r["id"] for r in self.q("select id from event")}
        for p in self.photos.glob("*.jpg"):
            if p.stem not in keep: p.unlink(missing_ok=True)
