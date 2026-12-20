# WhatsApp ticks (draft script v1, 20 Dec 2026)

Original script on the same topic as a reference video the user liked (@bilalcodes.dev). Own scenario and wording: none of that video's script, scenario or shots are reused.

li-human: 73.3 PASS (burstiness 70.8, specificity 61.9, slop 100, fingerprint 100, voice 71.7). Local heuristics, not GPTZero.

If you've ever stared at a single grey tick and wondered whether your message arrived, here's what's happening behind it.

At 11:59, Adam sends his sister "Happy birthday" so it lands right on midnight. It sits on 1 grey tick.

That tick comes from WhatsApp's server, telling his phone the message got there safely.

His sister's phone is off for the night, so the server keeps the message, still encrypted, in a queue that's only for her. WhatsApp says it'll keep trying for up to 30 days before it gives up.

At 7am the next morning, she switches her phone on.

A notification wakes the app, the server hands over everything that's been waiting, and her phone fires a tiny receipt straight back.

That receipt becomes tick number 2. Once it arrives, the server deletes its copy.

She opens the chat, her app sends one last receipt, and both ticks turn blue.

Here's the bit Adam never saw. His Wi-Fi dropped right as he pressed send, so his phone sent the message twice, yet his sister still got just one "Happy birthday", because every message carries its own ID and a repeat with the same ID gets thrown away.

And the server carrying all of this never read a word. WhatsApp has encrypted chats end to end by default since 2016, using the Signal Protocol, so the server only knows who a message is for.

Next time you see those ticks, you'll know each one is a receipt, and together they tell you exactly how far your message has got.

## Sources

- One grey tick = sent to WhatsApp; two grey = delivered to the recipient's phone; two blue = read (read receipts on): WhatsApp Help Center (check marks, read receipts: whatsapp.com/faq/en/iphone/28041116), secondary guides
- Undelivered messages kept encrypted on WhatsApp's servers for up to 30 days, deleted once delivered: WhatsApp Privacy Policy, 'Undelivered Messages' (whatsapp.com/legal/privacy-policy)
- End-to-end encryption by default since April 2016, Signal Protocol: WhatsApp announcement, April 2016
- One ID per message so a resend is recognised: general idempotency practice in messaging systems; WhatsApp does not document its internal mechanism publicly
- The birthday, 11:59 and 7am are an illustrative scenario.

## On-screen material (episode build)

- Privacy-policy card quotes: "If a message cannot be delivered immediately (for example, if the recipient is offline),
  we keep it in encrypted form on our servers for up to 30 days as we try to deliver it." (WhatsApp Privacy Policy,
  "Undelivered Messages").
- The message ID on screen (7F3A·91C2) and the "seen IDs" list are illustrations, not WhatsApp's real ID format.
- Official WhatsApp logo from Wikimedia Commons, nominative use; closing card: "Not affiliated with or endorsed by
  WhatsApp or Meta."
- Timings are estimated at the China voice-over's pace (`scripts/whatsapp/est_timing.py`) until the recording arrives;
  then Whisper word timings replace `src/episodes/whatsapp/vo.ts` and everything re-times itself.
