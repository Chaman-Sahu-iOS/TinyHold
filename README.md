<img src="docs/logo.png" width="140" alt="A baby taking first steps, holding a parent's finger">

# Tinyhold

**Always within reach**

A camera and voice helper for parents, birth to 2 years. The first stage being built is 9–12 months.

**An adult must always be home and close by.** The app can miss things, and it does not check breathing or prevent SIDS.

## What is here

| Folder | What it is |
| --- | --- |
| `server/`, `web/` | The family app: alarms on a locked phone, live video, hold to talk |
| `tests/` | Tests for the family app |
| `monitor/` | Earlier version without a server |
| `prototype/` | 3D design demo with sample data, no camera |
| `docs/PLAN.md`, `docs/RESEARCH.md` | Full plan by phase and age, and the research behind it (copies from 27 Dec 2026) |
| `docs/PROGRESS.md` | What is done and what is next |

## Try it on the Mac first

Needs [uv](https://docs.astral.sh/uv/).

```bash
BABY_CONTACT=mailto:your@email.com uv run python -m server
```

Use your real email. It is sent only to Apple's or Google's notification service with each alarm, and Apple may refuse alarms without a valid one.

The window prints a link and a pairing code. Open the link and choose a role. For the second device, use **Add a device** on the parent's page, or restart the server for a new code.

## Use it on real phones

Phones allow the camera and alarms only on an `https://` address, so the Mac needs one. Tailscale gives it a private address that only your own devices can open.

1. Install Tailscale on the Mac, the baby's device and each parent's phone. Sign in to the same account on all of them. Use version 1.104.4 or newer; it fixes security bugs in `tailscale serve`. Turn on two-step sign-in for that account, and never use `tailscale funnel`, which makes the address public.
2. Start the server on the Mac, as above. Leave that window open.
3. In a second window, run `tailscale serve --bg 8000`. The first time, it gives a link to turn on https.
4. Open the `https://….ts.net` address it prints on each phone, and pair.
5. On the parent's phone, turn on **Alarms when locked**. On an iPhone, first use Share → **Add to Home Screen**, open the app from that icon, and pair there.
6. Press **Test in 6 seconds** and lock the phone at once. It should ring. Then put a toy in the danger zone and check that too, before relying on it.

Keep the Mac plugged in, awake and online. `caffeinate -s` in another window stops it sleeping while it is plugged in and the lid is open.

## Limits to know

- If the Mac, the server or the internet goes down, a **locked** phone gets no alarm. An open page does show "No connection".
- Silent mode, Focus or Do Not Disturb can hide or mute a locked-phone alarm. A web app cannot override them.
- The baby device must stay open, plugged in and on this page. Keep it and its cable at least 1 m from the cot.
- Live video goes directly between the two devices. It needs the same Wi-Fi or Tailscale on both.
- Alarm photos are kept for 7 days, unencrypted, in `data/` on this Mac. Never commit or share that folder.
- Movement by an adult or a pet also counts.

## Settings

| Variable | Default | Use |
| --- | --- | --- |
| `BABY_CONTACT` | a placeholder | Your email, as `mailto:…` |
| `PORT` | `8000` | Server port |
| `BABY_DATA` | `data` | Where pairings, keys, events and photos are kept |
| `BABY_ICE` | `[]` | Extra WebRTC servers, as JSON, for video over other networks |

## Test

```bash
uv run pytest
node --test tests/engine.test.cjs
```

`tests/e2e.py` runs two browser windows with a simulated camera. It also needs Playwright:

```bash
uv run --with playwright playwright install chromium
uv run --with playwright python tests/e2e.py
```

## How it works

- `web/engine.js`: detection rules, running on the baby device. Video is not analysed or stored by the server.
- `web/baby.js`, `web/parent.js`: the two screens. `web/sw.js`: receives locked-phone alarms.
- `server/watch.py`: when to alarm, repeat and give up. `server/push.py`: encrypted alarms. `server/store.py`: devices, events and photos.
