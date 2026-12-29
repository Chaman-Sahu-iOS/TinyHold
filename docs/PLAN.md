# Tinyhold: full project plan

Dec 27, 2026

A spare phone near the baby becomes a camera and a voice. It watches, soothes with the parents’ own voices and alerts their phones, and it changes with the baby through five stages from birth to 2 years. Phase 1 works fully without AI models. Under 2 the baby’s screen stays dark unless a parent switches it on. AI conversation and the AI mom face wait until after age 2, because child-safety groups advise against them earlier.

## Safety rules

The app is a second pair of eyes, never a replacement for an adult. An adult must be home and able to reach the baby whenever it runs.

- **No medical claims.** It does not detect breathing problems or prevent SIDS. The AAP finds [no evidence that commercial devices reduce sleep deaths](https://www.healthychildren.org/English/news/Pages/safe-sleep-back-is-best-avoid-soft-bedding-inclined-surfaces-and-bedsharing.aspx) and warns they can create false security.
- **Silence is never “all OK”.** If the camera, battery, internet or app stops, the parent gets an alert.
- **Alert the parent first, soothe second.** A song or a recorded voice must never delay or hide an alert.
- **Never call the baby towards a danger.** If the baby is near stairs, a bed edge or a door, the app alerts the parent and does not try to steer the baby.
- **No screen for the baby under 2 years.** The Indian Academy of Pediatrics advises none at this age, apart from occasional video calls with close family far away. The AAP is a little looser under 18 months and accepts [occasional brief, high-quality videos](https://www.aap.org/en/patient-care/media-and-children/center-of-excellence-on-social-media-and-youth-mental-health/qa-portal/qa-portal-library/qa-portal-library-questions/discussing-screen-time-with-parents/) and video chat. So the baby device plays sound on a dark screen unless a parent turns the screen switch on, and live video of a parent is rare.
- **Device out of reach.** Setup makes the parent confirm that the phone and its cable are fixed at least 1 metre (3 feet) from the cot, because babies have strangled in monitor cords.

## Five age stages

The app changes with the baby from birth to 2 years. The parent enters the birth date, and the app picks the stage.

*Diagram: Safety follows new skills, and play stays voice first until age 2 (what turns on at each stage · 5 stages)*

0 to 3 m\
3 to 6 m\
6 to 9 m\
9 to 12 m\
1 to 2 y\
Watch\
Soothe and play\
Crying and loud sound\
Camera or device lost\
Face hidden, please check\
Rolled over, bed edge\
Out of view, danger zones\
Standing or climbing in cot\
Lori, parent recordings\
Live talk from a parent\
Sounds back and forth\
Peekaboo by voice\
Calling the baby by name\
Action songs, find-it games\
Screen: off unless a parent switches it on. AI chat, AI face: off

- **Safety turns on early.** When a parent taps “She rolled over”, rolling alerts start that day, whatever her age.
- **Entertainment never turns on early.** Play features wait for the stage.
- **Babies born early** use corrected age, counted from the due date.
- **Stages guide the app, not the parent.** They are not a development test. The app never says a baby is behind; it suggests asking the doctor if a parent is worried.

| Stage | What babies start doing | Biggest risks | What the app does most |
| --- | --- | --- | --- |
| 0–3 months | Look at faces, calm to a voice, lift head on tummy | Unsafe sleep, loud sound, exhausted parents | Cry alert, quiet lori, tummy time timer, calm-down help for parents |
| 3–6 months | Laugh, coo back, reach, start to roll | Rolling off a bed, cords within reach | Roll and bed-edge alerts, “stop swaddling” reminder, sound copying |
| 6–9 months | Sit, begin to move, put things in the mouth | Falls from a bed, choking | Out-of-view alert, floor check, peekaboo by voice |
| 9–12 months | Know their name, pull up, walk along furniture | Climbing, cords, stairs | Standing-in-cot alert, danger zones, calling by name |
| 1–2 years | Walk, climb, follow simple requests, join two words | Hot drinks, medicines, doors | Kitchen and door zones, action songs, find-it games |

The skills come from the [CDC milestones](https://www.cdc.gov/autism/media/pdfs/milestone-moments-booklet21_eng_sng_fnl-508.pdf). They list what most babies can do by an age, so many start earlier.

The evidence for every stage is in the Research tab.

### Parent screen switch

A parent can turn on the baby device’s screen before age 2. The switch is off by default and works like this:

- It first shows the advice: Indian paediatricians recommend no screens under 2, apart from occasional video calls with close family.
- It runs for 10 minutes with a parent beside the baby, then turns itself off. The 10 minutes is our choice, not a medical limit.
- It opens the 3D meadow and, later, cartoons a parent has approved.
- It never comes on for crying, feeding or sleep, and alerts keep working while it is on.
- AI conversation and the AI face stay off until after age 2, whatever the switch says.

## First stage to build: 9–12 months

This stage comes first because it is the one we can test at home now. The 1–2 year stage follows straight after, so it is ready when the baby grows into it.

### Alerts for this stage

The times are starting values to tune at home.

| Alert | Without AI (Phase 1) | With AI (Phase 2) | Level |
| --- | --- | --- | --- |
| Standing or climbing in the cot | Movement in a strip drawn along the top rail for 3 seconds | Body seen upright at the rail | Urgent |
| Near stairs, door or bed edge | Movement inside the drawn zone | Baby inside the zone, adults ignored | Urgent |
| Left the play area | Movement at the edge, then none inside for 10 seconds | No baby seen for 8 seconds | Urgent |
| Crying | Loud for 10 seconds | Labelled “crying” | Attention, then Urgent after 2 minutes |
| Camera or phone lost | No heartbeat for 15 seconds | Same | Urgent |

### Sounds to record

- [ ] Two loris, one from each parent
- [ ] The baby’s name, said three ways: happy, calm and “look here”
- [ ] “Where is mama? Here I am!” with a pause in the middle
- [ ] “Bye bye, wave your hand”
- [ ] “Mama is coming” for when the baby cries
- [ ] A clapping rhyme you already sing at home

Calling the name plays only after the parent has been alerted, and never when the baby is near a danger zone.

### A week of play cards

| Day | Play together |
| --- | --- |
| 1 | Hide a toy under a cloth and let the baby find it |
| 2 | Wave bye-bye, then wait for a wave back |
| 3 | Put blocks in a box and tip them out |
| 4 | Clap a rhyme, stop, and see if the baby claps |
| 5 | Name each thing the baby points at or reaches for |
| 6 | Drum on a pot with a wooden spoon |
| 7 | Roll a soft ball back and forth |

### Set up the room

- [ ] Baby device and its cable at least 1 metre (3 feet) from the cot and out of climbing reach
- [ ] Cot base at its lowest setting, with nothing inside to climb on
- [ ] Stairs gated, and heavy furniture fixed to the wall
- [ ] Small objects off the floor; medicines and cleaners locked away
- [ ] Device angled to see the whole cot or play area from above

### Test before trusting it

Use a doll or a moving toy for every danger test, never the baby.

| Test | Pass |
| --- | --- |
| Doll raised at the cot rail, 20 tries by day and 20 in dim light | At least 38 of 40 alerts |
| Toy pulled into the danger zone, 20 tries | At least 19 alerts |
| Recorded crying with the TV on, 20 tries | All 20 alerts |
| Adult walks through the room, 20 times | Count false alerts and tune the zones |
| Wi-Fi switched off | Parent alerted within 30 seconds, every time |

## Roadmap

*Diagram: Each phase starts only when the one before passes its gate (roadmap · 6 phases, 5 gates)*

Phase 0: Tests and style board · Overnight camera run, alert speed to a locked phone, AI models on · your own baby clips, companion sketch and clickable prototype\
Gate: camera survives 8 hours and alerts reach both phones\
Phase 1: Web app without AI · Five age stages, live view, motion and sound alerts, snapshots, status, · hold-to-talk, lori and recorded parent voice, health check, companion\
Gate: 7 days at home with no silent failure\
Phase 2: AI that understands · Cry recognition, out of view, danger zones, posture checks, · photo captions, daily summary, live video of mom or dad\
Gate: fewer false alerts than Phase 1, none missed that Phase 1 caught\
Phase 3: Voice and play · Cloned voice for approved lines, voice games that react to the baby, · and the 3D world and approved cartoons behind the parent screen switch\
Gate: parents approve every voice and all content\
Phase 4: iPhone and Android apps · Stronger notifications, better camera control, faster AI, · widgets and watch alerts, then other families if you want\
Gate: the child is over 2, experts have reviewed it, both parents agree\
Phase 5: After age 2 · The 3D world opens for the child with a daily time limit, · then conversation and the AI mom or dad face

Safety and reliability come before entertainment. The mobile apps can move ahead of Phase 3 if Phase 0 shows that a browser is not reliable enough overnight.

## Phase 1: what gets built first

Phase 1 is a private web app for one family: one baby device, two parent phones, no AI models. It is useful on its own even if later phases never happen.

1. **Pair devices.** A parent logs in, picks “Baby device” or “Parent phone”, and links them with a QR code.
2. **Live view.** See and hear the baby from a parent phone.
3. **Motion and sound detection.** Compare video frames and measure loudness, with a sensitivity slider.
4. **Watch zone.** The parent draws a box, such as the cot or play mat. Movement at its edge followed by stillness inside raises “check baby”.
5. **Alerts with a snapshot.** A push notification carries the reason, the time and a photo.
6. **Current status.** Quiet, moving, loud or not connected, with the time of the last change.
7. **Talk to baby.** Hold to speak live through the baby device.
8. **Lori and real parent voice.** Mom and dad record loris, songs and phrases such as the baby’s name. The parent plays them remotely.
9. **Auto-soothe.** If the sound stays loud, alert the parent and then play a chosen recording. Stop after a set time.
10. **Health check.** The baby device sends a heartbeat every few seconds. If beats are missed, the parent phone is alerted.
11. **Event timeline.** Today’s sounds, movements, alerts and snapshots, deleted automatically after 7 days.
12. Age stages. The birth date and “new skill” buttons choose the alerts, sounds, play cards and volume limit for the baby’s stage.

**Not in Phase 1:** cry recognition, pose detection, cartoons, cloned voice, conversation, AI face, app store apps and accounts for other families.

### Order of work

- [ ] Phase 0 tests (below), run before any product code
- [ ] Login, pairing and heartbeat
- [ ] Live video, audio and hold-to-talk
- [ ] Motion, sound and watch zone
- [ ] Push alerts with snapshots
- [ ] Recordings, lori player, auto-soothe and the five age stages
- [ ] Timeline, auto-delete and settings, then UI polish: companion, living sky and lori scene
- [ ] One week of home use with an adult always present

### Phase 0: three tests that can change the plan

- **Overnight run.** Does a browser keep the camera running for 8 hours on your spare device, plugged in with the screen on?
- **Alert speed.** How long does a push take to reach a locked iPhone and an Android phone?
- **Does AI see a baby?** Run ready-made pose and person models on your own clips. Many are built mainly around adults, so babies lying down or under a sheet may be missed.

## All features, without AI and with AI

Every feature has a basic version that keeps working when AI is off, unsure or offline. The Phase column shows when each version arrives: basic / AI.

### Watch

| Feature | Without AI | With AI | Phase |
| --- | --- | --- | --- |
| Crying | Loud sound for several seconds | Recognises crying versus TV, talking or a dog | 1 / 2 |
| Movement, awake or asleep | Amount of change between frames | Body position and eyes, shown as “likely awake” | 1 / 2 |
| Baby out of view | Movement at the zone edge, then none inside | Person detection: no baby seen for N seconds | 1 / 2 |
| Danger zone (bed edge, door, stairs) | Movement inside a drawn area | Baby’s body inside the area, ignoring pets and adults | 1 / 2 |
| Rolled on tummy, standing in cot | Not possible | Pose model tuned on babies, sent as “please check” | – / 2 |
| Face may be covered | Not possible | Face not visible for N seconds; expect false alerts | – / 2 |
| Someone else in the room | Not possible | More than one person seen | – / 2 |
| Object near the mouth | Not possible | Experimental only; small objects are easily missed | – / later |
| Room too dark or camera blocked | Average brightness | Same | 1 |

### Alert and inform parents

| Feature | Without AI | With AI | Phase |
| --- | --- | --- | --- |
| Push alert with snapshot | Reason, time and photo | One-line description of the photo | 1 / 2 |
| Current status | Quiet, moving, loud, disconnected | “Lying on back, playing with a toy” | 1 / 2 |
| Escalation | Repeat, then alert the second parent | Same rules | 1 |
| Scheduled snaps | Every 15, 30 or 60 minutes | Picks the clearest or happiest moment | 1 / 2 |
| Daily summary | Counts of naps, loud periods and alerts | Short written summary and patterns | 2 / 2 |
| Feed, nappy and sleep log | Buttons | Voice entry: “fed at 4” | 2 / 3 |
| Grandparents’ view | Invite with view-only access | Same | 2 |

### Soothe, talk and play

| Feature | Without AI | With AI | From age | Phase |
| --- | --- | --- | --- | --- |
| Lori and songs | Parent recordings and white noise, with a volume limit | Suggests what calmed the baby before | Birth | 1 / 3 |
| Parent’s voice | Real recordings and live talk | Cloned voice says parent-approved lines | Birth | 1 / 3 |
| Sound copying | Plays a recorded coo after the baby’s sound stops | Answers only real baby sounds, not the TV | 3 months | 1 / 2 |
| Peekaboo | Recorded “Where is mama? Here I am!” | Waits for the baby to look | 6 months | 1 / 3 |
| Call baby back | Recording of mom calling the name, after the parent is alerted | Never plays when a danger zone is near | 9 months | 1 / 2 |
| Action songs, find-it games | Recorded songs and simple requests | Hears a reply and praises it with a recording | 1 year | 1 / 3 |
| Live video of mom or dad | Short video call | Same | Rare use | 2 |
| Play cards for parents | One idea a day for the stage | Chosen from what the baby enjoyed | Birth | 1 / 3 |
| Calm help for parents | “I need a minute” timer and a call to the other parent | Same | Birth | 1 |
| Cartoons | Approved list with a timer | Stops when the limit is reached | 2 years, or parent switch | 3 |
| Conversation with the child | Fixed phrases | Only after expert review | After 2 | 5 |
| AI mom or dad face, cuddle, play | Recorded clips of the real parent | Animated face, only after expert review | After 2 | 5 |

## UI and animation

The UI is a main feature, with its own design time in every phase. The look is a soft, living 3D storybook world with realistic light, fur, water and movement.

Until age 2 the baby hears the app and does not watch it, so the 3D world lives in the **parent app**, where the companion mirrors the baby. The **baby device** shows a dark screen and plays sound. From age 2, or when a parent turns the screen switch on, the same world opens for the child to touch.

See it: [playable prototype](https://claude.ai/artifact/9vtY96CrufhH5PC7pfcboF) and [roadmap board](https://claude.ai/artifact/KAZ1Dwhhb2dkSQaN4x7LVR).

### The living world

| Item | What it does | Who sees it | Phase |
| --- | --- | --- | --- |
| Companion character | A choice of original soft 3D animals, starting with a ginger cat and a bear, that breathes, blinks, yawns, sways to the lori and falls asleep | Parents | 1 |
| Living sky | Real time of day: sunrise, drifting clouds, moon and slow stars | Parents | 1 |
| Companion grows | It learns with the baby: rolls, sits, stands, then walks | Parents | 2 |
| Bubbles | Float with real reflections; pop with a soft sound when touched | Child from 2, or parent switch | 3 |
| Water pond | Ripples follow the finger and fish swim towards it | Child from 2, or parent switch | 3 |
| Animal friends | Tap for a sound and a reaction | Child from 2, or parent switch | 3 |
| Musical garden | Each flower plays a note, and no combination sounds wrong | Child from 2, or parent switch | 3 |

### Parent app: moments that feel special

| Screen | Idea | Phase |
| --- | --- | --- |
| Home | The companion mirrors the baby’s status: asleep, playing or upset | 1 |
| Status ring | Glows and breathes slowly when quiet, ripples with live sound | 1 |
| Pairing | Two phones meet and the companion jumps from one to the other | 1 |
| Watch zone | Drag soft, elastic corners over the live picture | 1 |
| Hold to talk | Your voice becomes a wave that travels to the baby | 1 |
| Timeline | The day as a sky from morning to night, with snapshots along it | 1 |
| Memory reel | The week’s best saved snapshots, animated as a storybook | 2 |
| Alert | No decoration: large photo, reason, time and one big button | 1 |

### Design rules

- **Calm for babies.** Slow movement, soft colours and gentle sounds. No flashing, sudden zooms or loud effects.
- **Dark at night.** While the baby sleeps the baby screen is nearly black, with no animation.
- **Interactive play follows the age settings.** Under 2 years the baby device stays dark and uses sound only, unless a parent turns the screen switch on.
- **Big, forgiving touch.** Every tap does something nice, nothing can be failed, and leaving needs a parent gesture.
- **Detection always wins.** If the device gets hot or slow, animation quality drops before the camera checks do.
- **Reduced motion.** Parents can switch animations off.

### How to build it

| Need | Tool |
| --- | --- |
| Realistic 3D world and companion | Three.js with React Three Fiber; models made in Blender |
| Interactive character states | Rive for 2D, or blended 3D animation clips |
| Smooth screen changes and gestures | Motion for React |
| Touch and sound response | Web Audio, plus vibration where the phone supports it |
| Native apps in Phase 4 | SwiftUI with RealityKit; Jetpack Compose with Filament |

**Order:** style board and companion sketch, then a clickable prototype of five screens, then one finished 3D scene tested on the actual baby device. Only then build the rest. The target is 60 frames per second on parent phones, and 30 on the baby device with detection running.

## Alert levels

Three levels keep parents from ignoring the app. The delays are starting values to tune at home.

| Level | Triggers | What happens |
| --- | --- | --- |
| **Urgent** | Danger zone entered, baby out of view, tummy or face-covered check, baby device offline | Push at once to both parents, with a photo if the camera works; repeats every 20 seconds until someone taps “I’m checking” |
| **Attention** | Crying or loud sound over 10 seconds, camera blocked, battery under 20% | Push to the main parent, then auto-soothe; becomes Urgent after 2 minutes |
| **Info** | Woke up, fell asleep, scheduled snap | Timeline only, or a silent notification |

- AI can raise an alert but can never cancel one raised by the basic rules.
- When AI is unsure, the message says “please check”, not what happened.
- Each alert has a “False alarm” button, which is used to tune the settings.

## How it works

*Diagram: Watching happens on the baby device, not in the cloud (architecture · baby device, server, parent phones)*

Baby device: browser on a spare phone, tablet or laptop\
Camera and mic\
Frames and sound\
are read here\
Detectors\
Basic: motion, sound\
AI: cry, pose, body\
Rules engine\
Zones, timers,\
alert levels, age\
Baby screen\
Lori, parent voice,\
3D companion, play\
events, snapshots, heartbeat\
live video and talk, encrypted\
push alerts and status\
Server · Login, pairing, events, snapshot storage · Alerts parents if heartbeats stop\
Cloud AI, off by default · Captions, summaries, cloned voice, · conversation, AI face\
Parent phones · Alerts, live view, snapshots, current status, hold-to-talk, play lori, settings

Basic and AI detectors send the same kind of event to one rules engine, so either can be switched on or off without changing the rest. A setting offers three modes: **Basic**, **On-device AI** and **On-device + cloud AI**.

## Tech stack

| Part | Choice | Why |
| --- | --- | --- |
| Web app | TypeScript, React, installable web app | One codebase for the baby device and the parent phone |
| Live video and talk | WebRTC with a TURN relay | Low delay; works when the parent is outside home Wi-Fi |
| Basic detection | Canvas frame comparison, Web Audio loudness | No model, runs offline |
| On-device AI | MediaPipe in the browser: pose, objects and [audio classification with YAMNet](https://developers.google.com/edge/mediapipe/solutions/audio/audio_classifier/web_js) | Images and sound stay on the device |
| Backend | Python with FastAPI, PostgreSQL, WebSocket | Builds on your Python learning |
| Snapshots | Encrypted object storage with auto-delete | Keeps photos out of the database |
| Alerts | Web Push, plus a repeating in-app alarm | Native push replaces it in Phase 4 |
| Cloud AI | Claude for captions, summaries and conversation | You already work with it |
| Mobile | Swift and Kotlin, reusing the backend and rules | Same approach as KuberLekh |

### Browser limits to design around

- On iPhone, [web push works only after the app is added to the Home Screen](https://firt.dev/notes/pwa-ios/), on iOS 16.4 or later.
- Keeping the screen awake in an installed iPhone web app needs [iOS 18.4 or later](https://firt.dev/notes/pwa-ios/).
- The baby device must stay plugged in, with the page open in front. Locking the phone or switching apps can stop the camera, which is why the health check is in Phase 1.
- A normal phone camera sees little in the dark. Use a dim night light, or an infrared camera later.

## Parent voice and AI face

The real parent comes first, a recording second and AI last. Each step is useful before the next one exists.

1. **Recordings (Phase 1).** Mom and dad record a small set for each stage: comfort phrases and loris first, then peekaboo, the baby’s name and action songs.
2. **Live voice and video (Phases 1 and 2).** The parent talks from their phone; video stays rare under 2 years.
3. **Cloned voice (Phase 3).** The app says new lines in a parent’s voice, and only lines a parent has approved. We found no research on how babies respond to cloned voices, so it is optional.
4. **AI face (Phase 5).** It waits until the child is over 2, and a child-development expert should review it first. Common Sense Media advises no AI toy companions at age 5 and under.

### Limits

- Only a parent’s own voice and face, recorded in the app with their spoken consent, and deletable at any time.
- Sessions are started by a parent and stop on a timer. The face never appears by itself at night.
- The app shows parents clearly when a voice or face is AI.
- There is no AI conversation under 2 years. Later it uses a closed list of topics, with no internet search and no answers about medicine or danger. Any distress goes to the parent.
- An on-screen hug is play. When the baby is crying, the app calls a real person.

## Privacy and security

Video of a baby at home is among the most sensitive data an app can hold, so the default is to store almost nothing.

- Video is processed on the baby device and never recorded on the server. Only alert snapshots are uploaded.
- Snapshots are encrypted and deleted after 7 days unless a parent saves one.
- Login uses passkeys or two-step verification. Each paired device can be removed at once.
- The baby device shows when someone is watching, and parents can see a viewing history.
- Cloud AI is off until a parent turns it on, feature by feature. Photos are not used to train models.
- Lock-screen notifications can hide the photo.
- There are no ads and no third-party trackers.

> ⚠️ Before offering this to other families in India, get legal advice. The DPDP Act bars [tracking and behavioural monitoring of children even with parental consent](https://www.taxmann.com/post/blog/childrens-data-verifiable-parental-consent-dpdp), apart from listed exemptions. One exemption covers real-time location for safety; whether a baby monitor fits any of them is not clear.

Songs and cartoons need care too. Use your own recordings, traditional loris you sing yourselves, or licensed content.

## Testing

Missed alerts matter most, then false alarms. Test with a doll and recorded sounds first, and never stage a risky situation with the baby. These are proposed targets.

| Check | Target | Phase |
| --- | --- | --- |
| Event to alert on a locked phone | Under 5 seconds in 95 of 100 tries | 1 |
| Baby device dies or loses internet | Parent alerted within 30 seconds, every time | 1 |
| Overnight run | 8 hours with no unnoticed gap, 7 nights in a row | 1 |
| Loud crying, played from recordings | 100 of 100 raise an alert | 1 |
| False alerts at night | 2 or fewer | 1 |
| Cry recognition against TV and talking | Half the false alerts of Phase 1, no extra misses | 2 |
| Out-of-view alert with a doll | 95 of 100, in daylight and dim light | 2 |
| Live view delay | Under 1 second on home Wi-Fi | 1 |

## Decisions needed before coding

- [ ] **Baby device:** which spare phone, tablet or laptop, and which OS version?
- [x] **Age range:** decided. Birth to 2 years in five stages, with 9–12 months built and tested first.
- [ ] **Audience:** only your family, or other families later? Other families add the legal work above.
- [ ] **Away from home:** should parents watch from outside the house in Phase 1? This needs the TURN relay and a hosted server.
- [ ] **Languages:** Hindi and English first, or another?
- [ ] **Name:** what will the app be called?

## Sources

- [AAP: safe sleep recommendations](https://www.healthychildren.org/English/news/Pages/safe-sleep-back-is-best-avoid-soft-bedding-inclined-surfaces-and-bedsharing.aspx)
- [AAP: screen time for infants and toddlers](https://www.aap.org/en/patient-care/media-and-children/center-of-excellence-on-social-media-and-youth-mental-health/qa-portal/qa-portal-library/qa-portal-library-questions/discussing-screen-time-with-parents/)
- [Google: MediaPipe audio classifier for web](https://developers.google.com/edge/mediapipe/solutions/audio/audio_classifier/web_js)
- [Firtman: iOS web app compatibility](https://firt.dev/notes/pwa-ios/)
- [Taxmann: children’s data under the DPDP Act](https://www.taxmann.com/post/blog/childrens-data-verifiable-parental-consent-dpdp)
