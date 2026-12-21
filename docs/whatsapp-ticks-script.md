# WhatsApp ticks (script v2: Adam's first car, 21 Dec 2026)

Original script on the same topic as a reference video the user liked (@bilalcodes.dev). Own scenario and wording: none
of that video's script, scenario or shots are reused. v2 replaces the birthday with Adam buying his first car (a BMW 1
Series) and telling the family group, with photos.

li-human (humanize.py, then detect.py; structural flags rewritten by hand): **71.9 PASS** (burstiness 57.0,
specificity 82.1, slop 100, fingerprint 100, voice 70.0). These are local heuristics, not GPTZero or similar.

Adam's just bought his first car, a BMW 1 Series, and his message to the family is stuck on one grey tick. Here's what that tick means.

He's still at the dealership when he sends the family group 3 photos and "Just got my first car!!" Mum and Dad reply in seconds, but his message stays on 1 grey tick.

That first tick comes from WhatsApp's server. It's the server telling his phone, "Got it."

Message info shows why. Mum and Dad have read it, but his sister hasn't, because she's on a plane with flight mode on.

So the server holds her copy, still encrypted, in a queue that's just for her. WhatsApp says it'll keep trying for up to 30 days.

4 hours later, she lands. She switches flight mode off and her phone reconnects. The server hands over everything that's been waiting, and her app sends a tiny receipt straight back.

Now everyone in the group has it, so the 2nd grey tick appears. Then the server deletes its copy.

She opens the photos. Her app sends one last receipt, and both ticks turn blue.

Here's the bit Adam never saw. The showroom Wi-Fi dropped just as he pressed send, so his phone sent the message twice. His family still only got it once. Every message carries its own ID, and a repeat with an ID the server's already seen gets thrown away.

And the server carrying all of this never saw the car. WhatsApp has encrypted chats end to end by default since April 2016, using the Signal Protocol, so the server only knows who each message is for.

So next time you're stuck on one grey tick, you'll know what you're looking at. Each tick is a receipt, and together they tell you how far your message has got.

## Sources

- One grey tick = sent to WhatsApp's server; in a group, two grey ticks = every participant has the message; two blue
  ticks = every participant has read it; Message info shows who has received and read it: WhatsApp Help Center, "About
  check marks" (whatsapp.com/faq), secondary guides.
- Undelivered messages kept encrypted on WhatsApp's servers for up to 30 days, deleted once delivered: WhatsApp Privacy
  Policy, "Undelivered Messages" (whatsapp.com/legal/privacy-policy).
- End-to-end encryption by default since April 2016, built on the Signal Protocol: WhatsApp blog, 5 April 2016;
  WhatsApp Encryption Overview (technical white paper).
- One ID per message so a resend is recognised and dropped: general idempotency practice in messaging systems, shown as
  an illustration. WhatsApp does not document its internal mechanism publicly; the IDs on screen are examples.
- BMW 1 Series: the photos show the current (F70, 2024-) BMW 120. The dealership, 14:32, the flight, "4 hours later",
  18:40 and the family's replies are an illustrative scenario.

## Car photos (Wikimedia Commons, CC BY-SA 4.0, cropped)

All by Alexander Migl (User:Alexander-93), licensed CC BY-SA 4.0, cropped for the chat (public/whatsapp/bmw/):

- front.jpg: "BMW 120 (F70) IMG 1166.jpg", commons.wikimedia.org/wiki/File:BMW_120_(F70)_IMG_1166.jpg
- rear.jpg: "BMW 120 (F70) IMG 2101.jpg", commons.wikimedia.org/wiki/File:BMW_120_(F70)_IMG_2101.jpg
- interior.jpg: "BMW 120 (F70) Leonberg 2024 IMG 1116.jpg", commons.wikimedia.org/wiki/File:BMW_120_(F70)_Leonberg_2024_IMG_1116.jpg

The BMW roundel appears only as it is on the real car. A photo showing a real number plate (DSC 8216) was not used.

## On-screen material (episode build)

- Privacy-policy card quotes: "If a message cannot be delivered immediately (for example, if the recipient is offline),
  we keep it in encrypted form on our servers for up to 30 days as we try to deliver it." (WhatsApp Privacy Policy,
  "Undelivered Messages").
- The message ID on screen (7F3A·91C2) and the "seen IDs" list are illustrations, labelled as such on screen.
- Official WhatsApp logo from Wikimedia Commons, nominative use. Closing card: "Not affiliated with or endorsed by
  WhatsApp, Meta or BMW. WhatsApp and its logo belong to Meta Platforms, Inc.; BMW is a trademark of BMW AG. Car photos:
  Alexander Migl, Wikimedia Commons, CC BY-SA 4.0, cropped. Showroom and phone scenes are illustrations. Emoji:
  Twemoji, CC BY 4.0."
- Showroom plate: vidIQ image generation (green screen keyed in public/whatsapp/glass_dealer.jpg), prompted with no
  logos or signage. Emoji: Twemoji graphics (CC BY 4.0), no yellow-faced emoji used.
- Timings are estimated (`scripts/whatsapp/est_timing.py`) until the voice-over arrives; then Whisper word timings
  replace `src/episodes/whatsapp/vo.ts` and everything re-times itself.

## Post caption (Instagram / TikTok)

What those ticks are really telling you.

#whatsapp #systemdesign #encryption #techexplained #softwareengineering #devwithnabil

Not affiliated with or endorsed by WhatsApp, Meta or BMW. Car photos: Alexander Migl, Wikimedia Commons, CC BY-SA 4.0.
Emoji: Twemoji, CC BY 4.0. Scenes are illustrations.
