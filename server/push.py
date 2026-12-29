"""Web Push: reaches a locked phone. The message is encrypted for that phone, so Apple or Google cannot read it."""
import base64, json, logging, os
from pathlib import Path
from urllib.parse import urlparse
from cryptography.hazmat.primitives.asymmetric import ec
from cryptography.hazmat.primitives.serialization import Encoding, PublicFormat
from pywebpush import webpush, WebPushException

log = logging.getLogger("baby.push")
HOSTS = ("fcm.googleapis.com", ".push.apple.com", ".push.services.mozilla.com", ".notify.windows.com")
b64 = lambda b: base64.urlsafe_b64encode(b).rstrip(b"=").decode()


class Push:
    def __init__(self, folder, contact, allow_any=False):
        self.contact, self.allow_any = contact, allow_any
        f = Path(folder) / "push-key.txt"
        if not f.exists():
            fd = os.open(f, os.O_WRONLY | os.O_CREAT, 0o600)
            with os.fdopen(fd, "w") as h: h.write(b64(ec.generate_private_key(ec.SECP256R1()).private_numbers().private_value.to_bytes(32, "big")))
        self.private = f.read_text().strip()
        n = int.from_bytes(base64.urlsafe_b64decode(self.private + "=" * (-len(self.private) % 4)), "big")
        self.public = b64(ec.derive_private_key(n, ec.SECP256R1()).public_key().public_bytes(Encoding.X962, PublicFormat.UncompressedPoint))

    def ok(self, sub):
        """Only real push services, so a paired device cannot make this server call other addresses."""
        try:
            u = urlparse(sub["endpoint"]); k = sub["keys"]; h = u.hostname or ""
            good = u.scheme == "https" and any(h == d or (d[0] == "." and h.endswith(d)) for d in HOSTS)
            return isinstance(k["p256dh"], str) and isinstance(k["auth"], str) and (good or self.allow_any)
        except (KeyError, TypeError, ValueError): return False

    def send(self, sub, message):
        """True: accepted. None: this phone's address is gone. False: failed, worth trying again."""
        try:
            webpush(sub, json.dumps(message), vapid_private_key=self.private, vapid_claims={"sub": self.contact}, ttl=60, timeout=8,
                    headers={"Urgency": "high", "Topic": "baby-alarm"})
            return True
        except WebPushException as e:
            code = getattr(e.response, "status_code", None); log.warning("push refused: %s", code)
            return None if code in (404, 410) else False
        except Exception as e:
            log.warning("push failed: %s", type(e).__name__); return False
