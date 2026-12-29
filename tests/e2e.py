"""Two real browser windows with a pretend camera, against the real server. Run: python tests/e2e.py [folder for pictures]"""
import asyncio, os, re, subprocess, sys, tempfile, time, urllib.request
from playwright.async_api import async_playwright
OUT = sys.argv[1] if len(sys.argv) > 1 else tempfile.mkdtemp(); PORT = 8123; U = f"http://localhost:{PORT}"
RUNNING = []
def start(data):
    p = subprocess.Popen([sys.executable, "-m", "server"], env={**os.environ, "PORT": str(PORT), "BABY_DATA": data}, stdout=subprocess.PIPE, text=True); code = ""
    RUNNING.append(p)
    for line in p.stdout:
        m = re.search(r"code:\s+(\w+-\w+)", line); code = m[1] if m else code
        if "Restart" in line: break
    for _ in range(50):
        try: urllib.request.urlopen(U); break
        except OSError: time.sleep(.1)
    return p, code
async def until(page, js, ms):
    """Poll from outside: the app's security policy rightly blocks code that is injected as text."""
    end = time.time() + ms / 1000
    while time.time() < end:
        if await page.evaluate("()=>!!(" + js + ")"): return
        await asyncio.sleep(.1)
    raise TimeoutError(js)
async def main():
    data = tempfile.mkdtemp(); srv, code = start(data); bad = []
    def check(n, ok, extra=""): print("PASS" if ok else "FAIL", n, extra); bad.append(n) if not ok else None
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--autoplay-policy=no-user-gesture-required", "--disable-features=WebRtcHideLocalIpsWithMdns"])
        async def phone(n, **k):
            c = await b.new_context(viewport={"width": 390, "height": 844}, permissions=["camera", "microphone"], **k); g = await c.new_page(); g.on("pageerror", lambda e: check(f"no page error on {n}", False, str(e))); g.on("console", lambda m: check(f"no console error on {n}", False, m.text[:200]) if m.type == "error" and "Failed to load resource" not in m.text and "WebSocket" not in m.text else None); return g
        P, B = await phone("parent"), await phone("baby")
        await P.goto(U); await P.fill("#k-code", "WRONG-CODE1"); await P.click("button[value=parent]"); await P.wait_for_selector("#k-err:not([hidden])"); await P.screenshot(path=f"{OUT}/1-pair.png")
        await P.fill("#k-code", code.lower()); await P.fill("#k-name", "Papa"); await P.click("button[value=parent]"); await P.click("#p-go"); check("parent paired", await P.is_visible("#p-face"))
        await P.click("#d-add"); await P.wait_for_selector("#d-new:not([hidden])"); second = await P.inner_text("#d-code"); check("QR shown", await P.evaluate("document.querySelector('#d-qr').naturalWidth>100"))
        await B.goto(f"{U}/#pair={second}"); await B.fill("#k-name", "Tablet"); await B.click("button[value=baby]"); await B.click("#cam"); await B.wait_for_selector("#setup:not([hidden])")
        await B.fill("#c-name", "Mama lori"); await B.click("#c-rec"); await B.wait_for_timeout(1200); await B.click("#c-rec"); await B.wait_for_timeout(500)
        await B.check("#use-d"); [await B.check(f"#k{i}") for i in (1, 2, 3)]; await B.click("#start"); t0 = time.time()
        await P.wait_for_selector("#alarm:not([hidden])", timeout=20000); check("danger alarm on parent", await P.inner_text("#a-h") == "Danger zone", f"{time.time()-t0:.1f}s")
        await until(P, "document.querySelector('#a-img').naturalWidth>300", 5000); await P.screenshot(path=f"{OUT}/2-alarm.png"); check("photo in alarm", True)
        await P.click("#a-ok"); t0 = time.time(); await until(P, "document.querySelector('#l-v').videoWidth>300 && document.querySelector('#l-v').currentTime>.5", 15000); check("live video opens after 'I'm checking'", True, f"{time.time()-t0:.1f}s")
        check("baby device says who is watching", "Papa is watching" in await B.inner_text("#b-view"))
        await P.wait_for_timeout(900); box = await P.locator("#l-talk").bounding_box(); check("live card scrolls into view", 0 < box["y"] < 800)
        box = await P.locator("#l-talk").bounding_box(); await P.mouse.move(box["x"] + 20, box["y"] + 20); await P.mouse.down(); await P.wait_for_timeout(1800)
        got = await B.evaluate("""async()=>{const v=[...viewers.values()][0],s=await v.pc.getStats();let r=0,e=0;s.forEach(x=>{if(x.type==='inbound-rtp'&&x.kind==='audio'){r=x.packetsReceived;e=x.totalAudioEnergy}});return{r,e,playing:!v.au.paused,talkers:talkers.size}}"""); check("parent's voice reaches the baby device", got["r"] > 20 and got["e"] > 0 and got["playing"] and got["talkers"] == 1, str(got)); await P.screenshot(path=f"{OUT}/3-live.png"); await P.mouse.up(); await P.wait_for_timeout(300); check("talk ends on release", await B.evaluate("talkers.size") == 0)
        await P.click("#p-clips button:last-child"); await until(P, "document.querySelector('#p-clips').innerText.includes('Stop Mama lori')", 4000); check("recorded lori plays from the phone", True)
        await P.evaluate("scrollTo(0,99999)"); await P.wait_for_timeout(400); await P.screenshot(path=f"{OUT}/4-more.png"); await B.evaluate("scrollTo(0,0)"); await B.screenshot(path=f"{OUT}/5-baby.png")
        await P.click("#l-go"); await B.wait_for_timeout(400); check("viewer leaves", await B.is_hidden("#b-view"))
        await B.context.set_offline(True); await B.evaluate("link.sock.close=()=>{}; link.open=()=>{}; link.send=()=>false"); t0 = time.time(); await until(P, "document.querySelector('#a-h').textContent==='Baby device lost' && !document.querySelector('#alarm').hidden", 30000); check("lost alarm", 14 < time.time() - t0 < 21, f"{time.time()-t0:.1f}s")
        await B.context.set_offline(False); await B.reload(); await P.click("#a-ok"); await B.click("#cam"); await B.wait_for_selector("#setup:not([hidden])"); [await B.check(f"#k{i}") for i in (1, 2, 3)]; await B.click("#start"); await until(P, "document.querySelector('#p-st').textContent!=='Lost'", 8000); check("comes back after a reload", True)
        await B.wait_for_timeout(2500)
        if await P.is_visible("#alarm"): await P.click("#a-no")
        srv.kill(); srv.wait(); t0 = time.time(); await until(P, "document.querySelector('#a-h').textContent==='No connection' && !document.querySelector('#alarm').hidden", 30000); check("alarm when the server dies", True, f"{time.time()-t0:.1f}s")
        srv, _ = start(data); await until(P, "link.ok && document.querySelector('#a-h').textContent!=='No connection' || document.querySelector('#alarm').hidden", 20000); await until(P, "beat", 12000); check("both reconnect after a restart, still paired", True)
        check("nothing wider than the phone", await P.evaluate("document.documentElement.scrollWidth") <= 390 and await B.evaluate("document.documentElement.scrollWidth") <= 390)
        await b.close()
    srv.kill(); print("\nALL PASS" if not bad else f"\n{len(bad)} FAILED: {bad}"); sys.exit(bool(bad))
try: asyncio.run(main())
finally: [p.kill() for p in RUNNING]
