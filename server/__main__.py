import json, os
import uvicorn
from .main import create_app

port = int(os.environ.get("PORT", "8000"))
app = create_app(os.environ.get("BABY_DATA", "data"), contact=os.environ.get("BABY_CONTACT", "mailto:tinyhold@example.com"), ice=json.loads(os.environ.get("BABY_ICE", "[]")))
code = app.state.store.new_code(30)
print(f"\n  Tinyhold is running.\n\n  Pair a device:  open the app, then type this code:  {code[:5]}-{code[5:]}\n  On this computer:  http://localhost:{port}/#pair={code}\n  The code works once, for 30 minutes. Restart to get a new one, or use \"Add a device\" on a parent's phone.\n", flush=True)
uvicorn.run(app, host="127.0.0.1", port=port, proxy_headers=True, log_level="warning", ws_max_size=70_000)
