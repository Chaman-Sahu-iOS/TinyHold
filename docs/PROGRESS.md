# Progress log (newest first)

## 29 Dec 2026: own repository

- Moved to the `TinyHold` repository. The old `baby-assistant` folder is no longer updated.

## 28 Dec 2026: name and logo

- The app is now **Tinyhold**, "Always within reach".
- Logo: the picture Chaman chose, `docs/logo.png`. `web/` has the app icons, the baby's face for alarms and a white heart for Android's status bar.

## 28 Dec 2026: family server

- Added `server/` and `web/`: pairing by one-time code or QR, alarms to a locked phone, repeat until someone answers, live video, hold to talk, sounds played from the parent's phone, 7-day history with photos, removing a device.
- An alarm also goes out when the baby device stops answering for 15 seconds.
- Passing: 22 server tests, 13 engine tests, and a two-browser run with a simulated camera and microphone.
- Not tested yet: real phones, a real alarm through Apple or Google, Tailscale, a real room, an overnight run, low light.
- `prototype/`: back to the earlier soft cat meows; purr removed.

## 27 Dec 2026: characters and controls

- `prototype/`: character picker with a ginger cat and the bear. Add a new one in `LOOKS` and `makePet` (shape) and `PETS` (name and icon).
- `monitor/`: pause, resume and stop for sounds; choice of photo timing, 2 seconds to 15 minutes.
- Saved for later: on-device AI sound labels (baby, speech, TV, dog). Loudness stays the base alarm; AI only adds a label or an extra alarm, never silences one.

## 27 Dec 2026: monitor v1

- Added `monitor/`: baby device and parent phone roles, watch and danger zones, movement and sound alerts, photos (off by default), recorded sounds, auto-soothe, pause, dark screen, run log with gaps.
- 13 engine tests pass. Two-tab test passes with a simulated camera: alarm, photo, play recording, device closed.
- Not tested yet: a real phone, a real room, an overnight run, low light.

## Known limits

See "Limits to know" in the README.

## Next

1. Pair the real devices and check that the alarm reaches a locked phone.
2. Toy test for 30 minutes, then an 8-hour run and low light, with an adult close by.
3. Tune sensitivity from what those runs show.
4. Later: on-device AI sound labels.
