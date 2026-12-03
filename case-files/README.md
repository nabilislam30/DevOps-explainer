# CASE FILES (real-life tech case studies)

60-second vertical shorts about how real tech works, or how it broke. They're separate from the **Kubernetes Explained** teaching series ([`../kubernetes-explained/`](../kubernetes-explained/README.md)).

**Plan, episode slate, the 60-second formula and every voice-over script:** [`../CASE_STUDIES.md`](../CASE_STUDIES.md)

---

## Episodes

| # | Case | Palette | Length | Status | Code | Teases |
|---|---|---|---|---|---|---|
| 001 | **Is Telegram actually secure?** | default | 1:03 | ✅ Built | `src/episodes/telegram/` | PlayStation |
| 002 | **How PlayStation Network keeps up** (AWS case study) | midnight | 1:03 | ✅ Built | `src/episodes/playstation/` | Live Streaming |
| 003 | **Live streaming, explained** (ByteByteGo guide) | liveRed | 1:03 | ✅ Built | `src/episodes/live/` | Google Maps |
| 004 | **How Google Maps picks your route** (ByteByteGo guide) | mapsNight | 1:03 | ✅ Built | `src/episodes/maps/` | Netflix |
| 005 | **How Netflix streams to 300M+ subscribers** | — | — | ⏭ Next | — | — |
| 🗄 | **The 73-hour outage that rebuilt Roblox** | graphite | 1:03 | Built, shelved (replaced by Live Streaming) | `src/episodes/roblox/` | — |

#006–#015 are planned in `CASE_STUDIES.md`: TikTok, CrowdStrike, WhatsApp, Discord, Shazam, Facebook outage, password storage, Uber, Stripe, Equifax.

**Remotion Studio:** compositions `CaseFile001-Telegram` … `CaseFile004-GoogleMaps` and `Backlog-Roblox`, each with a `…-Scenes` folder for previewing scenes one at a time.
**Videos:** the finished videos are stored in the repo under `videos/case-files/` (Roblox is in `backlog/`). Fresh renders go to `out/`.

Render every case file:
```bash
node scripts/render.mjs
```
Render one:
```bash
node scripts/render.mjs CaseFile004-GoogleMaps
```

---

## Series rules (from your feedback)

**Structure**
- **The 60-second formula:**
  - **Hook:** a big number plus a question.
  - **Myth / stakes**, then the **mechanism** shown in animated diagrams.
  - **Context**, then the **verdict**.
  - **Outro:** a CASE CLOSED stamp plus a teaser for the next case.
  - **Follow card**, which brings it to 63 seconds.
- **Every episode tells a story**, with a real company and a real problem. Facts, numbers and terms are checked against the original case study, engineering blog or official docs. Nothing is AI-made, and unverified numbers are left out.
- **Chain the series:** each outro teases the next case (Telegram → PlayStation → Live Streaming → Google Maps → Netflix).

**Voice-over**
- **Human-sounding:** hook, beginning, middle and end, like telling a friend rather than presenting.

**Visuals**
- **Characters:** where a person appears (for example the streamer in Live Streaming), he is a **Muslim man**.
- **Palette:** each episode gets a palette that suits the brand (see `out/palettes/` and `src/palettes.ts`). No yellow or gold.
- **End card:** every episode finishes with the follow card (headshot, @nabilislam, cursor click, "FOLLOW FOR MORE CASE FILES").
- **Readability:** about 4 words per second on screen. Keep key content between y = 200 and y = 1600, clear of the TikTok and Reels UI.
