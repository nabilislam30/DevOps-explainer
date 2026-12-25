# Observability Deep Dive: style frames (exploration, 25 Dec 2026)

The series was renamed from "Monitoring Deep Dive" to "Observability Deep Dive" on 25 Dec 2026. "Monitoring" still appears inside frames where it names a concept (for example synthetic monitoring).

16 clips in four seasons, for Instagram and TikTok (1080x1920). Each clip opens on a real incident, then teaches the
monitoring idea behind it. This folder has six visual directions, with eleven still frames between them.
`contact_sheet.png` shows all eleven together.

None of these reuse an earlier look: no comic strip, no 1980s manual, no neon or glitch, no pixel art, no space, no
1950s console. No yellow, gold or pink anywhere. Red is the only alarm colour in every direction.

## How the frames were made

vidIQ had 23 credits after claiming the daily 20 (one image costs 12) and Higgsfield had 0, so no AI images were
generated and nothing was spent. Every frame is hand-built HTML/SVG (d3 contours and seeded noise), rendered with
Playwright. All text is real type, so it is legible and spelled exactly as written.

    node design/observability-series/src/render.js            # all frames -> frames/*.png
    node design/observability-series/src/render.js w1_weather_storm   # one frame

Fonts are in `fonts/`, woff2 from npm `@fontsource/*` (all SIL OFL): Inter Tight, IBM Plex Mono, IBM Plex Sans
Condensed, Fraunces, Instrument Serif, Archivo, JetBrains Mono. `src/d3.min.js` is d3 v7.9 (ISC licence).

No logos appear in these frames. Company names are used in text only, to say where an incident happened. If a chosen
direction adds official logos later, each cover needs the usual nominative-use disclaimer.

## The six directions

### 1. The Outage Forecast (weather desk): `w1_weather_storm`, `w2_weather_golden`
Infrastructure as a weather map. CPU or latency becomes a heat field, incidents become storm cells with a low-pressure
centre and fronts, and the four golden signals read as a forecast board.
- **Animates as:** isobars breathe and drift, the storm grows from a calm map, fronts sweep across, and readings tick
  up in temperature-style badges. The forecast board flips its icons from sun to storm.
- **Why it fits:** forecasting is what monitoring promises, which is to see the storm before it lands. Weather maps are
  universally readable and give a calm, broadcast-quality authority.

### 2. Vital Signs (intensive care ward): `i1_icu_monitor`, `i2_icu_flatline`
Services are patients. The golden signals are a bedside monitor, and an outage is a printed ECG strip that goes flat.
Matte clinical greys rather than glowing screens.
- **Animates as:** traces sweep left to right, the alarm bar pulses once, numbers climb. On the strip, a heartbeat
  prints out of a recorder and then runs flat, with the timestamp stamped in red.
- **Why it fits:** "is the patient OK" is the exact question monitoring asks, and alerting on symptoms (what users
  feel) rather than causes maps neatly onto treating the patient, not the machine.

### 3. Observatory (seismograph drum): `s1_seismo_quake`, `s2_seismo_silence`
A paper drum records every tremor in ink. Small tremors are noise; a quake fires an alert. Silence can be the worst
signal of all, which is the dead man's switch.
- **Animates as:** the drum turns slowly, the pen scratches, then a quake throws the needle across the paper and the
  alert card slides in. In the GitLab clip the heartbeat blips stop row by row, until only flat red lines are left.
- **Why it fits:** it is literally a monitoring instrument with a physical, tactile feel. It also explains thresholds
  and "for 5m" rules (tremor against quake), plus missing-signal alerts, without any jargon.

### 4. International Typographic (Swiss poster): `p1_swiss_budget`, `p2_swiss_fatigue`
Strict grid, heavy grotesque type, black, white and one red. The numbers are the image.
- **Animates as:** kinetic type. Digits slam into the grid, blocks fill day by day as the error budget burns, and a
  field of grey dots blinks until one red dot stays lit.
- **Why it fits:** SLOs, error budgets and alert counts are numbers, and this style makes a number the hero. It is the
  cleanest, fastest direction to produce and reads instantly on a phone.

### 5. Paper City (backlit paper-cut diorama): `d1_papercut_status`
Layered paper hills and a paper skyline, lit from behind. Server towers fold over while a paper sign still says
"All systems operational".
- **Animates as:** a slow camera push through the layers with parallax, towers tipping over one by one, and the sign
  staying rigidly upright. It suits a real Blender build (paper material, translucency, backlight) on the Mac mini.
- **Why it fits:** it makes status pages, synthetic checks and "who monitors the monitor" tangible and a little
  poignant. Of the six, this is the most cinematic, though the HTML frame is only a sketch of what Blender would give.

### 6. Survey Sheet (topographic cartography): `t1_topo_summit`, `t2_topo_trace`
Metrics as terrain. Contour lines are latency, the P99 is a summit, the SLO is a red contour with hachures above it,
and a distributed trace is a trail with an elevation profile that doubles as the span waterfall.
- **Animates as:** contours draw themselves in, terrain rises as load grows, the SLO line floods red where the ground
  crosses it, and a dotted route walks from service to service while the profile bars grow beneath.
- **Why it fits:** percentiles, distributions and traces are hard to picture, and maps make them obvious: the average
  sits in the valley while users feel the summit. It also carries well across 16 clips (one sheet per clip).

### Considered, not drawn
Air-traffic-control radar room. A radar sweep with blips on dark glass sits too close to the rejected neon and
control-console looks. Paper flight strips could work as a secondary device inside another direction (for example
for on-call handovers).

## Incident facts used in the frames (fact-checked)

| Frame | Claim | Source |
|---|---|---|
| w1 | Cloudflare, 2 July 2019, 13:42 UTC: a WAF rule with a badly written regular expression pushed CPUs to nearly 100% across the network | Cloudflare blog, "Details of the Cloudflare outage on July 2, 2019" (blog.cloudflare.com/details-of-the-cloudflare-outage-on-july-2-2019) |
| w2 | The four golden signals are latency, traffic, errors and saturation | Google SRE book, ch. 6 "Monitoring Distributed Systems" (sre.google/sre-book/monitoring-distributed-systems) |
| i2 | Facebook, 4 October 2021: a backbone command disconnected its data centres, DNS servers withdrew their BGP routes, about six hours down, and the outage also cut off the internal tools needed to fix it | engineering.fb.com, "More details about the October 4 outage" (5 Oct 2021); Cloudflare blog, "Understanding how Facebook disappeared from the Internet" (4 Oct 2021), which shows the burst of BGP updates at about 15:40 UTC |
| s2 | GitLab, 31 January 2017: backups had been failing silently; the failure emails were rejected (DMARC), so nobody saw them | GitLab, "Postmortem of database outage of January 31" (about.gitlab.com/blog/2017/02/10/postmortem-of-database-outage-of-january-31) |
| p1 | 99.9% over 30 days leaves 0.1% = 43 min 12 s of allowed failure | Arithmetic: 30 x 24 x 60 x 0.001 = 43.2 min |
| d1 | AWS S3, 28 February 2017, us-east-1: down for several hours; the Service Health Dashboard could not be updated because its admin console depended on S3 | AWS, "Summary of the Amazon S3 Service Disruption in the Northern Virginia (US-EAST-1) Region" (aws.amazon.com/message/41926) |

Every reading not in this table (latencies, request rates, the budget left, alert counts, the trace durations) is
illustrative, and the frames say so on the sheet. Any number that goes into a voice-over script still needs its own
fact check.

## Next steps
1. Pick one or two directions. Directions 3 (Observatory) and 6 (Survey Sheet) give the most original look and teach
   the concepts best. Direction 4 (Swiss) is the cheapest to produce and could be the house style for title and
   number cards inside either one.
2. Build a 10-second motion test of the chosen direction in Remotion, using the same SVG approach as these frames.
3. If Paper City is chosen, build it in Blender on the Mac mini (one shot at a time) rather than in HTML.

## Motion test: Observatory (25 Dec 2026)

`videos/observability-deep-dive/style-tests/Observatory-StyleTest-InstagramTikTok.mp4` (10 s, 1080x1920, 30 fps).
Composition `Observatory-StyleTest` in `src/episodes/observability/ObservatoryTest.tsx`.

- **0 to 1 s:** the drum fades in on a slow push-in. The series line, station and "Every tremor is recorded." reveal word by word.
- **1 to 5 s:** the paper slides left under a fixed pen and the red row records small tremors. A bolt on the end cap shows the drum turning.
- **5 to 6 s:** the quake reaches the pen (frame 168). The needle swings and the camera shakes slightly.
- **6 s:** the alert card springs in (frame 182) and its rule lines type on.
- **7 to 10 s:** "Only a quake wakes someone." reveals in red, then the channel plate appears. The paper keeps moving to the end.

Sound: `scripts/observatory_test_score.py` (numpy), with a low drone, the drum clock ticking, the pen scratching (louder
in the quake), a sub rumble on the quake and a soft two-note chime on the alert. Measured on the MP4: -16.0 LUFS,
-2.6 dBTP. No voice-over, so there are no captions in this test. The alert rule and readings are illustrative.
