"""The alarm rules on the server side. No network code here, so every rule can be tested with a pretend clock."""

LOST_AFTER, URGENT_EVERY, ATTENTION_TO_URGENT, GIVE_UP = 15, 20, 120, 1800
RANK = {"attention": 1, "urgent": 2}


class Watch:
    """now() -> seconds. notify(alarm) sends pushes. tell(kind, data) reaches open pages."""
    def __init__(self, store, now, notify, tell):
        self.store, self.now, self.notify, self.tell = store, now, notify, tell
        self.watching, self.beat, self.beat_at, self.alarm = None, None, 0.0, None

    def on_beat(self, device, data):
        back = self.watching != device or self.beat is None
        self.watching, self.beat, self.beat_at = device, data, self.now()
        if self.alarm and self.alarm["kind"] == "lost" and back: self.close("Baby device is back")

    def on_alert(self, kind, level, device):
        if kind == "stopped": self.watching = self.beat = None
        return self.raise_(kind, level, device)

    def raise_(self, kind, level, device=""):
        t = self.now(); eid = self.store.event(kind, level, device); a = self.alarm
        if not a or RANK[level] >= RANK[a["level"]]:
            if a: self.store.answer(a["id"], "Replaced by a newer alarm")
            self.alarm = {"id": eid, "kind": kind, "level": level, "t": t, "sent": t, "count": 1}
            self.notify(self.alarm); self.tell("alarm", self.alarm)
        else: self.tell("event", {"id": eid})
        return eid

    def close(self, text, eid=None):
        a = self.alarm
        if not a or (eid and eid != a["id"]): return False
        self.store.answer(a["id"], text); self.alarm = None; self.tell("closed", {"id": a["id"], "text": text}); return True

    def tick(self):
        t = self.now()
        if self.watching and self.beat is not None and t - self.beat_at > LOST_AFTER:
            self.beat = None; self.raise_("lost", "urgent", self.watching)             # once per loss; a new beat arms it again
        a = self.alarm
        if not a: return
        age = t - a["t"]
        if age > GIVE_UP: self.close("Nobody answered for 30 minutes"); return
        if a["level"] == "attention":
            if a["kind"] in ("stopped", "test") or age < ATTENTION_TO_URGENT: return
            a["level"] = "urgent"; a["sent"] = 0
        if t - a["sent"] >= (URGENT_EVERY if age < 300 else 60):
            a["sent"] = t; a["count"] += 1; self.notify(a); self.tell("alarm", a)

    def status(self):
        return {"watching": bool(self.watching), "lost": bool(self.watching and self.beat is None), "beat": self.beat, "alarm": self.alarm}
