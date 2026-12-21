# WhatsApp ticks (script v2: Adam's first car, 21 Dec 2026)

Original script on the same topic as a reference video the user liked (@bilalcodes.dev). Own scenario and wording: none
of that video's script, scenario or shots are reused. v2 replaces the birthday with Adam buying his first car (a BMW 1
M4, G82) and telling the family group, with photos.

v3 (21 Dec, full cleanup): a first-person dealership scene added; the duplicate-ID section and the standalone
policy card cut; the story told in the past tense from a cold open on the stuck tick. About 72 s of voice at the
estimated pace.

li-human (humanize.py, then detect.py; the uniform-length flag rewritten by hand): **72.1 PASS** (burstiness 61.9,
specificity 62.9, slop 100, fingerprint 100, voice 69.9). These are local heuristics, not GPTZero or similar.

Adam just bought his first car, and the photos he sent his family sat on one grey tick for 4 hours.

It started at the BMW dealership. He picked the M4. He shook on the deal, then took 3 photos for the family group.

He sent them with "Just got my first car!!" Mum and Dad replied in seconds, but the ticks didn't budge.

That first tick means WhatsApp's server has it.

Message info showed why there wasn't a second one. His sister was on a plane with flight mode on.

So the server held her copy, still encrypted, in a queue that's just for her, and WhatsApp says it'll keep trying for up to 30 days.

She landed. Flight mode went off, her phone collected everything that was waiting, and it sent a receipt back.

Now the whole group had it, so the 2nd grey tick appeared.

She opened the pictures. One last receipt went back, and the ticks turned blue.

The server never saw the car. WhatsApp has encrypted chats end to end by default since April 2016, so all it knows is who each message is for.

So next time you're stuck on one grey tick, you'll know exactly where your message is.

## Final voice-over (recorded 21 Dec) - what's in the video

The user recorded their own script as originally written (including "So what's going on? Well," and "provided read
receipts are enabled"), so the captions use that script word for word, timed to the recording.
- Pass: `scripts/whatsapp/asr.py` (Whisper small.en word timings), then `scripts/whatsapp/build_vo.py`: VAD regions,
  lip-smack/inhale edge trims, breath detector (quiet, hissy, outside words) cutting 5 breaths, 2 more muted in place,
  gaps tightened to 0.10/0.20/0.30 s; polish (high-pass 80, light FFT denoise, de-esser, +1.5 dB presence at 4.5 kHz,
  -1.5 dB at 220 Hz, 2.5:1 compressor, de-click, loudnorm -16 LUFS / -1.5 dBTP). 101.5 s raw -> 80.7 s clean.
  Output: public/audio/whatsapp_vo.wav and src/episodes/whatsapp/vo.ts.
- Fact fix: in group chats read receipts can't be turned off (WhatsApp Help Center, "How to check read receipts"),
  so "and provided read receipts are enabled" is cut from the recording (from the pause after "blue" to the end of
  "enabled."); the sentence and its caption now end "those ticks turn blue." 77.3 s clean.
- Hall phones: one phone model drawn in code for everyone (rounded frame, bezel, camera island, soft glass sheen,
  slight 3D tilt), replacing the two mismatched Blender cut-outs.

## Script v4 (the user's own script, 21 Dec) - for the ElevenLabs voice-over

The user's wording, with three edits: numbers as digits (read the same aloud), the rhetorical "So what's going on?
Well," removed (house rule: no rhetorical Q&A), and the read-receipts line corrected. In a group chat, read receipts
can't be turned off (WhatsApp Help Center, "How to check read receipts"), so "provided read receipts are enabled"
was not accurate for the family group. One sentence pair merged for rhythm.

li-human: 46.5 FLAGGED as written; **71.5 PASS** after the edits (burstiness 60.9, specificity 61.1, slop 100,
fingerprint 100, voice 70.7). Local heuristics, not GPTZero or similar.

Adam's just bought his first car, a BMW M4. Before he even leaves the dealership, he takes a few pictures and sends them to the family WhatsApp group.

"Just got my first car!"

His mum and dad reply straight away. But 4 hours later, he notices something strange. His photos are still showing 1 grey tick.

1 grey tick means WhatsApp has received the message. But in a group chat, you won't see 2 grey ticks until everyone has received it.

And it turns out Adam's sister is on a plane, with flight mode switched on.

Since she's offline, WhatsApp keeps an encrypted copy of the message until she reconnects, and it can hold undelivered messages for up to 30 days.

A few hours later, she lands, turns off flight mode, and all the messages she's missed start coming through.

Her phone lets WhatsApp know they've arrived, and Adam finally sees 2 grey ticks.

Once everyone in the group has read it, those ticks turn blue. In a group chat, read receipts can't be switched off.

But here's the interesting part. WhatsApp can deliver those pictures without actually seeing what's in them. That's because your messages and photos are protected by end-to-end encryption.

So next time you're wondering why a WhatsApp message is stuck on 1 grey tick, it might be something as simple as someone being offline.

Your message hasn't disappeared. It's just waiting to be delivered.

## Dealership scene (v3)

Four original first-person frames in the same cel-shaded style as the car pictures, generated with Canva's image
generator (exported at 1080 x 1920; prompts asked for no logos or text and no yellow): walking up to the showroom,
a hand on the M4's bonnet, the handshake with the keys, and the phone raised to take the photos (green screen keyed,
camera app drawn live). Files: public/whatsapp/dealer/. The generator drew a fake BMW sign on the showroom wall in
the second frame; that part is cropped out. The only logo added is BMW's official 2020 roundel
("BMW logo (gray).svg", Wikimedia Commons, PD-textlogo, trademark of BMW AG), on the blank sign above the entrance,
with the ring and letters in white as BMW uses on dark backgrounds, and no square or white edges. Nominative use,
covered by "Not affiliated with BMW" on the closing card. The BMW roundels on the car bonnets are drawn as part of
the car, as on the real M4.

## Sources

- One grey tick = sent to WhatsApp's server; in a group, two grey ticks = every participant has the message; two blue
  ticks = every participant has read it; Message info shows who has received and read it: WhatsApp Help Center, "About
  check marks" (whatsapp.com/faq), secondary guides.
- Undelivered messages kept encrypted on WhatsApp's servers for up to 30 days, deleted once delivered: WhatsApp Privacy
  Policy, "Undelivered Messages" (whatsapp.com/legal/privacy-policy).
- End-to-end encryption by default since April 2016, built on the Signal Protocol: WhatsApp blog, 5 April 2016;
  WhatsApp Encryption Overview (technical white paper).
- BMW M4 (G82): the illustration shows the current M4's tall split kidney grille, roundel and angular headlights.
  The dealership, 14:32, the flight, "4 hours later", 18:40 and the family's replies are an illustrative scenario.

## Car pictures (user's style brief, 21 Dec)

The user asked for illustrated, cel-shaded, anime-style car pictures of a BMW M4 (G82), from two Pinterest references
(one credited to "toonclicks"). The references were not copied or traced. One original illustration was generated with
vidIQ image generation (GPT Image 2.6): a dark grey M4 outside a glass showroom, icy-blue headlights (no yellow), wet
ground and a cumulus sky. It is cropped three ways for the chat: public/whatsapp/bmw/m4_front.jpg, m4_grille.jpg and
m4_wheel.jpg. The BMW roundel appears only as it is on the car. vidIQ credits ran out after this one image, so there is
no second angle yet. The earlier Wikimedia Commons photos (Alexander Migl, CC BY-SA 4.0) are no longer used.

## Landing map (fixed 21 Dec after review)

The first landing card (a cartoon plane on a falling arc over an abstract "runway") read as a crash. It is replaced by a
real map: OpenStreetMap tiles (© OpenStreetMap contributors, ODbL), cached in public/whatsapp/map/ and credited on
screen and on the closing card. The plane flies level and turns onto the final approach for London Heathrow runway
27L, then lands on the runway as drawn in the OSM data. The runway centreline (51.46476 N) and its ends were measured
from those tiles. The measured lengths (about 3.9 km for 09L/27R and 3.7 km for 09R/27L) match Heathrow's published
3,902 m and 3,660 m to within about 1%. Westbound landings use 27L/27R. The flight itself, LHR and 18:40 are part of the
illustrative scenario. The map is desaturated and tinted blue, so there is no yellow or pink.

## On-screen material (episode build)

- Privacy-policy chip (in the queue shot) paraphrases "Kept encrypted for up to 30 days while it tries to deliver", from: "If a message cannot be delivered immediately (for example, if the recipient is offline),
  we keep it in encrypted form on our servers for up to 30 days as we try to deliver it." (WhatsApp Privacy Policy,
  "Undelivered Messages").
- Official WhatsApp logo from Wikimedia Commons, nominative use. Closing card: "Not affiliated with or endorsed by
  WhatsApp, Meta or BMW. WhatsApp and its logo belong to Meta Platforms, Inc.; BMW is a trademark of BMW AG. Car pictures
  are original AI-generated illustrations. Showroom and phone scenes are illustrations. Map data ©
  OpenStreetMap contributors. Emoji: Twemoji, CC BY 4.0."
- Showroom plate: vidIQ image generation (green screen keyed in public/whatsapp/glass_dealer.jpg), prompted with no
  logos or signage. Emoji: Twemoji graphics (CC BY 4.0), no yellow-faced emoji used.
- Timings are estimated (`scripts/whatsapp/est_timing.py`) until the voice-over arrives; then Whisper word timings
  replace `src/episodes/whatsapp/vo.ts` and everything re-times itself.

## Post caption (Instagram / TikTok)

What those ticks are really telling you.

#whatsapp #systemdesign #encryption #techexplained #softwareengineering #devwithnabil

Not affiliated with or endorsed by WhatsApp, Meta or BMW. Car pictures are AI-generated illustrations.
Emoji: Twemoji, CC BY 4.0. Scenes are illustrations.
