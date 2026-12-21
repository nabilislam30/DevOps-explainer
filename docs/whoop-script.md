# WHOOP: how it learns your normal (script v1, 21 Dec 2026)

For Instagram / TikTok only. Composition: `CaseFile-Whoop-InstagramTikTok` (number it when posted).
Code: `src/episodes/whoop/`, Blender scene: `blender/whoop_swarm.py`, timing estimate: `scripts/whoop/est_timing.py`.

li-human (humanize.py, then detect.py; burstiness rewritten by hand): **75.1 PASS** (burstiness 71.5, specificity
72.7, slop 100, fingerprint 100, voice 65.0). These are local heuristics, not GPTZero or similar.
205 words, about 73 s of voice-over at 2.8 words a second, about 81 s with the closing card.

Adam's WHOOP says his stress is high today. It can tell because it spent his first nights with the strap learning what normal looks like for him.

WHOOP says Recovery calibrates to your body after your first 4 Recoveries.

Each night while he sleeps, the strap reads his heart rate variability and resting heart rate, because his body is quiet then and the signal is cleaner.

Those nights become his baseline. Every morning the app compares the new readings with it and gives him a Recovery score from 0 to 100%.

Then he moves house. Late nights, a deadline and an inbox that won't stop.

Stress Monitor watches through the day, checking his heart rate and HRV against his HRV baseline from the last 14 days and his usual resting heart rate. It reads his movement too, so a run doesn't count.

His heart rate creeps up and his HRV drops, so the score climbs towards 3, the top of the scale.

Next morning his Recovery is red. Health Monitor marks his resting heart rate with an exclamation mark, because it's outside his typical range.

He isn't ill. Today just doesn't look like Adam, and the strap only knows that because it learned him first.

## Sources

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
rims in teal, white, cool grey and red, heavy motion blur. Clips: swarm (teal/white, clears to an empty centre),
whip (red, sideways), calm (cool-grey drift with depth of field), heart (pulsing hero), alert (hero "!", red).
Overlays are glass panels in Remotion. No yellow, gold or pink (Recovery's middle band is never shown).

No WHOOP logo is used: the official artwork couldn't be fetched (whoop.com blocked, Wikimedia rate-limited), so the
name appears only in the captions, in plain type. If a logo is added later, use the official file with real rounded
geometry and no square or white edges.

Closing card: "Not affiliated with or endorsed by WHOOP, Inc. WHOOP, Recovery, Stress Monitor and Health Monitor are
WHOOP's names, used only to describe its features. 3D objects, charts and readings are original illustrations, not
real data. Not medical advice."

## Post caption (Instagram / TikTok)

Your normal is the only number that matters here.

#whoop #wearables #hrv #systemdesign #techexplained #devwithnabil

Not affiliated with or endorsed by WHOOP, Inc. Illustrations, not real data. Not medical advice.
Animation and 3D: @devwithnabil.
