# WHOOP: how it learns your normal (v4, the user's own script and recording, 23 Dec 2026). The final Case Files episode.

For Instagram / TikTok only. Composition: `CaseFile-Whoop-InstagramTikTok` (number it when posted).
Code: `src/episodes/whoop/`, Blender scene: `blender/whoop_swarm.py`, timing estimate: `scripts/whoop/est_timing.py`.

This is the user's own script, recorded by the user (23 Dec). Captions show it word for word; where the delivery
differs slightly ("while he's asleep", "approaches 3", "one beat per second"), the caption shows the script's words. The
script's "his Recovery's goes red" is shown as "his Recovery goes red", which is what was said.

li-human (humanize.py, then detect.py) on this script: **44.4 FLAGGED** (burstiness 49.2, specificity 15.4, slop 100,
fingerprint 87.4, voice 66.7). Specificity is low because the numbers are spelled out (sixty, fourteen, three). The
recording was already made, so nothing was changed for the score; flow comes first. These are local heuristics, not
GPTZero or similar. (The earlier v3 script scored 73.6 PASS; it is kept in git history.)

Voice-over: 95.8 s raw, 79.9 s cleaned (scripts/whoop/vo/: denoise.py, cut.py, build_vo.py; word timing with
faster-whisper small.en, run on the Mac mini because huggingface.co is blocked in the cloud container). Noise floor
-72 dB to -94 dB; breaths, mouth clicks and long pauses cut, gaps 0.36 s after sentences and 0.2 s after commas;
polish chain (high-pass, EQ, gentle compression, de-click, de-ess), -16.5 LUFS, true peak -1.7 dBTP.

Adam's WHOOP is telling him his stress levels are high.

He's moving house tomorrow, he was up at 2am in the morning packing everything, and his manager's just brought his deadline forward.

I mean, I can understand why.

But how does a strap around his wrist know? See those little green lights underneath?

Every time his heart beats, more blood flows through his wrist, absorbing some of that light. By measuring how much bounces back, WHOOP picks up his heartbeat.

Now, sixty beats a minute means one beat every second, right?

Well… not quite. The gap between beats changes slightly. That's called heart rate variability, or HRV.

Every night, WHOOP tracks Adam's HRV and resting heart rate while he sleeps, gradually learning what's normal for him.

Throughout the day, it compares his readings with his fourteen-day baseline, taking movement into account.

After all, you'd expect his heart rate to go up if he was carrying boxes upstairs.

Except Adam's been sitting at his desk for the past hour. His heart rate's up, his HRV's down, and his stress score's approaching three, the highest it can go.

The next morning, his Recovery goes red, and WHOOP flags his resting heart rate because it's higher than usual.

WHOOP doesn't know Adam's moving house. It just knows what's normal for him… And this isn't it.

## Sources

- 60 beats a minute is one a second on average, but the time between beats varies slightly; that variation is heart
  rate variability (HRV): WHOOP Locker, "Heart rate variability"; standard physiology.
- WHOOP tracks HRV and resting heart rate during sleep and learns the wearer's normal: WHOOP Support, "How is Recovery
  calculated?"; WHOOP developer docs (Recovery).
- Through the day, Stress Monitor compares heart rate and HRV with a personal 14-day baseline and uses motion data so
  exercise doesn't read as stress; scale 0-3 (3 = highest): WHOOP Support, "Get to Know the Stress Monitor".
- Recovery shown in red when low; Health Monitor flags a metric outside the wearer's typical range: WHOOP Support /
  The Locker, "Health Monitor feature".
- Scenario (moving house tomorrow, up at 2am packing, deadline brought forward, sitting at his desk) is illustrative.

- Sensor: WHOOP 4.0 measures with photoplethysmography (PPG). Its sensor has 5 LEDs (3 green, 1 red, 1 infrared) and
  4 photodiodes; green light is used for heart rate, red and infrared for blood oxygen. Light goes into the skin, each
  heartbeat pushes blood through the vessels, blood absorbs some of the light, and the photodiodes read what returns:
  WHOOP, "A look behind the data: how WHOOP measures heart rate" (whoop.com/us/en/thelocker/a-look-behind-the-data-how-whoop-measures-heart-rate/);
  WHOOP podcast 139, "Introducing the WHOOP 4.0" (whoop.com/us/en/thelocker/podcast-139-introducing-the-whoop-4-0/);
  WHOOP press release, "Introducing WHOOP 4.0 with Any-Wear Technology". *verify on the live pages.* Newer straps
  (5.0/MG) may differ; the line describes 4.0's published sensor.
- HRV is the variation in time between heartbeats (WHOOP Locker, "Heart rate variability").

whoop.com and support.whoop.com are blocked from the cloud container, so the facts below were checked through web
search results that quote WHOOP's own pages. Re-read the pages themselves before posting (marked *verify*).

- Recovery is "considered to be calibrated to your own physiology after 4 Recoveries"; it's a 0-100% score; HRV and
  resting heart rate are captured during sleep: WHOOP Support, "How is Recovery calculated?"
  (support.whoop.com/hc/en-us/articles/360019453654-How-is-Recovery-Calculated-); WHOOP developer docs, "Recovery"
  (developer.whoop.com/docs/developing/user-data/recovery/). WHOOP podcast material also describes the first days of
  wear as a calibration period. *verify the exact "4 Recoveries" wording on the live page.*
- Recovery colours: green high, red low (red 0-33% per WHOOP podcast material). The script only says "red".
- Stress Monitor scale 0 (low) to 3 (peak); compares heart rate and HRV in the moment against a personalised HRV
  baseline from the last 14 days and typical resting heart rate; motion data keeps exercise from reading as stress:
  WHOOP Support, "Get to Know the Stress Monitor"
  (support.whoop.com/APP_FEATURES__COACHING/Understanding_Your_WHOOP_Features/Get_to_Know_the_Stress_Monitor);
  WHOOP, "Introducing Stress Monitor" (whoop.com/us/en/thelocker/introducing-stress-monitor-a-new-way-to-monitor-manage-stress/);
  WHOOP press release on the Stress Monitor launch. Some WHOOP pages word the baseline slightly differently; the
  script follows the support page.
- Health Monitor: a green check means a metric is within or near its typical range; an orange or red exclamation point
  means it's outside it. Metrics shown: resting heart rate, HRV, respiratory rate, skin temperature (SpO2 on some
  pages): WHOOP The Locker, "Health Monitor feature" (whoop.com/us/en/thelocker/health-monitor-feature/).
- "Quiet then, so the signal is cleaner": WHOOP describes measuring HRV and resting heart rate during sleep, when
  movement and daytime noise are lowest (WHOOP Recovery podcast and Locker material).
- "He isn't ill": WHOOP presents these flags as awareness, not diagnosis, and lists ordinary causes (alcohol, sleep
  loss, travel, heavy training, illness). The closing card says "Not medical advice".
- Scenario: Adam, the house move, the deadline and the inbox are illustrative. Every chart, dot, heartbeat trace and
  gauge reading on screen is an illustration, not real data, and is labelled as such.

## Look

Our own version of a "glossy alert swarm" language (from WHOOP social clips the user found; none of their footage,
layouts or text is used). Blender, Cycles on the Mac mini (Metal): dark glossy icons we modelled ourselves
(exclamation mark, warning triangle, envelope, map pins with calendar, search and thumbs-down icons, a heart), thin
rims in teal, white, cool grey and red, heavy motion blur. Blood: red blood cells modelled as biconcave discs (Evans-Fung profile), deep red, a fly-through down an artery that
surges on each beat, and a stylised wrist cutaway with the sensor pod, green beams in, dimmer light back and a pulsing
vessel. Clips: swarm (teal/white, clears to an empty centre),
whip (red, sideways), calm (cool-grey drift with depth of field), heart (pulsing hero), alert (hero "!", red).
Overlays are glass panels in Remotion. No yellow, gold or pink (Recovery's middle band is never shown).

No WHOOP logo is used: the official artwork couldn't be fetched (whoop.com blocked, Wikimedia rate-limited), so the
name appears only in the captions, in plain type. If a logo is added later, use the official file with real rounded
geometry and no square or white edges.

Closing card: "Not affiliated with or endorsed by WHOOP, Inc. WHOOP, Recovery, Stress Monitor and Health Monitor are
WHOOP's names, used only to describe its features. 3D objects, charts and readings are original illustrations, not
real data. Not medical advice."

## Post caption (Instagram / TikTok)

It doesn't know your week. Just your normal.

#whoop #wearables #hrv #heartratevariability #systemdesign #techexplained #devwithnabil

Not affiliated with or endorsed by WHOOP, Inc. WHOOP, Recovery, Stress Monitor and Health Monitor are WHOOP's names, used only to describe its features. Illustrations, not real data. Not medical advice. Terraform and the Terraform logo are trademarks of HashiCorp; not affiliated with or endorsed by HashiCorp.
Voice, animation and 3D: @devwithnabil

## Cover

`CaseFile-Whoop-Thumbnail-Social` (src/episodes/whoop/WhoopThumbs.tsx), rendered to out/CaseFile-Whoop-Thumbnail-Social.png.
Background: our own Blender render (the wrist cutaway, frame 75 of whoop_ppg.mp4); no logos or photos. Text between
y 460 and 1440 for the Instagram grid crop: "THE FINAL CASE FILE / HOW WHOOP KNOWS YOU'RE STRESSED / IT LEARNS YOUR NORMAL".
