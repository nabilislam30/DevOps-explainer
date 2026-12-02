# CASE FILES: series plan

Real-world tech case studies, each told in a **60-second vertical animation** (1080×1920, 30fps) for TikTok, Reels and Shorts.
Every episode is a "case file". It opens with a question and closes with a verdict, then teases the next case so viewers loop and follow.

---

## 1. The 60-second formula (every episode uses it)

| Time | Beat | Job | Example (#001 Telegram) |
|---|---|---|---|
| 0–5s | **HOOK** | A big number plus a provocative question | "1,000,000,000 people use Telegram. But is it actually SECURE?" |
| 5–11s | **MYTH / STAKES** | What people believe, then a stamp that breaks it | "My chats are E2E encrypted" → **NOT BY DEFAULT** |
| 11–32s | **MECHANISM** | 1–2 animated diagrams that show *how it works* | Cloud Chat vs Secret Chat message flow |
| 32–46s | **CONTEXT** | A comparison, numbers or a timeline | Telegram vs WhatsApp vs Signal + 2 red flags |
| 46–56s | **VERDICT** | ✓ / ✗ summary + one-line takeaway + a tip | "A cloud messenger, not a private one." |
| 56–60s | **OUTRO** | "CASE CLOSED" stamp + next-case teaser | "Next: How Netflix streams to 300M+ subscribers" |
| 60–63s | **FOLLOW CARD** | Headshot + @nabilislam, cursor clicks the name → "Following ✓" | Same on every episode |

Rules that keep it watchable:
- **One idea per scene.** If a scene needs two captions at once, split it.
- **About 4 words per second of on-screen time.** Cut copy until it fits.
- **Keep key content between y = 200 and y = 1600.** TikTok and Reels UI cover the bottom ~320px and the right edge.
- **A sound on every reveal**: whoosh for movement, stamp for myth-busting, ding for ✓, buzz for ✗.
- **End on the teaser.** It tells viewers what comes next and makes them want to follow.

---

## 2. Episode slate

Four content pillars, alternated so the feed doesn't feel repetitive:

- 🔐 **Is it secure?** Security and privacy myths
- ⚙️ **How does it scale?** System design behind apps people use daily
- 💥 **Post-mortems.** Famous outages and breaches, and what broke
- 🧠 **Algorithms.** The clever idea inside a product

> ⚠️ **Fact-check every number against the primary source before publishing.** The figures below are from my knowledge and point to where to verify them. Companies update numbers often.

### #001 🔐 Is Telegram actually secure? ✅ BUILT
- **Hook:** 1B monthly users… but is it actually secure?
- **Mechanism:** Cloud Chats (client-server encryption; Telegram holds the keys) vs Secret Chats (end-to-end, opt-in, 1-on-1, single device).
- **Context:** No E2EE by default and no E2EE groups, unlike WhatsApp and Signal. Custom MTProto protocol (4 flaws found by Royal Holloway and ETH Zurich researchers in 2021, since patched). Since Sept 2024 it may share IP and phone number with authorities on valid legal requests.
- **Verdict:** "A cloud messenger, not a private one."
- **Sources:** telegram.org/faq (Secret Chats), core.telegram.org/mtproto, "Four Attacks and a Proof for Telegram" (IEEE S&P 2022), Telegram privacy policy update (Sept 2024), TechCrunch (1B MAU, Mar 2025).

### #002 ⚙️ How PlayStation Network keeps up ✅ BUILT
- **Hook:** "Christmas morning. Millions of PS5s switch on at once. How does PlayStation Network keep up?"
- **Scale:** 123M monthly active players (Dec 2023), 2–3× traffic spikes on launches and holidays, hundreds of thousands of requests per second.
- **Mechanism:** PS3/PS4 workloads moved from EC2 virtual servers to containers on Amazon ECS. The PS5 submission system was built on managed AWS services (DynamoDB, ElastiCache for Redis, SQS, SNS, Kinesis, Step Functions).
- **Result:** ~4× more deployments per year; deployment lead time cut to one-tenth; next step Kubernetes on Amazon EKS.
- **Lesson:** "Don't scale the whole machine. Scale the piece that's busy."
- **Sources:** AWS case study: aws.amazon.com/solutions/case-studies/sony-interactive-ent-case-study/ (the deployment figures come from here); Sony at CES 2024 (123M MAU in Dec 2023).
- **To check:** what "PS5 submission system" means exactly on the AWS page. If it's a developer-facing system (game/patch submission), tweak the PS5 scene sub-label and VO line.

### #003 📡 Live streaming, explained ✅ BUILT
- **Story device:** Yusuf goes live for the first time. We follow one frame of his video from webcam to 10,000 screens.
- **Beats:** live vs. regular streaming (sent in real time, latency of a few seconds; used by YouTube Live, TikTok Live, Twitch) → **encoder** compresses, sends over **RTMP** to the nearest **point of presence** → **transcoded** into 1080p/720p/480p/360p and **chopped into segments** a few seconds long → **packaged as HLS** (playlist .m3u8 + .ts chunks) → **the protocols**: RTMP (Macromedia/Flash origin, carries the stream in; video calls like Skype use RTC for lower latency), HLS (H.264/H.265; Apple devices), DASH (alternative, no native Apple support); HLS + DASH both support adaptive bitrate → **CDN** caches chunks worldwide; a copy goes to storage (e.g. S3) for replays → the **player** drops quality instead of freezing (adaptive bitrate).
- **Twist / lesson:** "Live" is always a few seconds behind, because it's chunks shipped fast, not one stream.
- **Sources:** ByteByteGo "Live Streaming Explained" (guide + EP19/EP139 newsletters); segment/latency context from Apple HLS guidance, YouTube HLS ingest docs, AWS Media blog.
- **Wording note:** ByteByteGo says "Apple devices accept only HLS" and "DASH does not support Apple devices". The video says *native* support, because DASH can run on recent iPhones through JavaScript players.
- **Palette:** `liveRed`. **Character:** Yusuf, a Muslim streamer (kufi + beard).

### #004 🧠 How Google Maps picks your route ✅ BUILT
- **Story device:** Maya is late for a flight. Every step of her trip reveals one part of the system.
- **Beats:** tiles (pre-made per zoom level, served from a CDN; zoom 21 ≈ 4.4 trillion tiles = 4²¹) → location pings sent in batches, which become live traffic → routing tiles in layers (local → main roads → highways) → ETA service + ranker (filters "avoid tolls") → crash on the highway, ETA jumps, faster route pushed to her phone → she makes her flight.
- **Lesson:** "Every phone on the road is also a traffic sensor."
- **Sources:** ByteByteGo "Design Google Maps" (guide + Alex Xu's System Design Interview Vol. 2). This is an interview-style design, not Google's published internals; say "system design" rather than "how Google built it". Maya's times are fictional.

### #005 🛒 Black Friday vs. Kubernetes: HPA + Cluster Autoscaler ✅ BUILT
- **Story device:** Nova Kicks (fictional) on Black Friday at 12:01 PM. Real stats as backdrop: $13.1B US online spend (Adobe), $6.8M/min Shopify merchant peak at 12:01 PM EST (Shopify press release).
- **Beats:** 2 Pods / 2 nodes → HPA scales 2 → 4 → 8 using the real formula (`ceil(2 × 90% ÷ 50%) = 4`) every 15s → 2 Pods stuck **Pending** (`0/2 nodes available: insufficient cpu`) → Cluster Autoscaler sees them (every 10s), adds a node from the node group (3–4 min on GCE) → real `kubectl` commands and output → midnight: HPA waits 5 min, scales back; CA removes the under-50% node after 10 min → lesson: autoscaling takes minutes, so Shopify starts BFCM prep in March.
- **Fact sheet:** `FACTS-005-autoscaling.md` maps every on-screen claim, command and output to its source.
- **Palette:** `royalIndigo` (deep indigo + periwinkle; chosen from 10 options, no yellow/gold).

### #006 ⚙️ How Netflix streams to 300M+ subscribers
- **Hook:** "When you press play, the video doesn't come from the cloud."
- **Myth:** "Netflix streams everything from AWS." Stamp: **ONLY THE BRAINS**.
- **Mechanism:** Two planes. The *control plane* (AWS) handles login, browsing, recommendations and choosing a server. The *data plane* is **Open Connect**: Netflix's own cache boxes installed inside ISPs, pre-filled overnight with what your region will watch.
- **Visual centrepiece:** Zoom from the globe into an ISP building, showing a red Netflix box on the rack, then a short hop to your TV.
- **Context:** Adaptive bitrate (the video switches quality chunk by chunk as your bandwidth changes); per-title encoding; Chaos Monkey randomly kills servers in production.
- **Verdict:** "Netflix doesn't beat the internet. It moves next door to you."
- **Sources:** openconnect.netflix.com, netflixtechblog.com (per-title encoding, Chaos Monkey), Netflix Q4 2024 letter (301.6M paid memberships).

### #007 🧠 How TikTok knows what you want before you do
- **Hook:** "You never told TikTok what you like. It watched you instead."
- **Mechanism:** Candidate generation (thousands of videos), then ranking (predict watch time, rewatch, share, follow), then the For You feed. Every swipe is a training signal.
- **Visual centrepiece:** A video card with live signal meters (watch-time %, rewatch, like, share) that feed into a funnel.
- **Context:** Watch time is the strongest signal (WSJ 2021 investigation). ByteDance's *Monolith* paper (2022) describes real-time training that updates the model within minutes.
- **Verdict:** "Your thumb is the algorithm's teacher."
- **Sources:** TikTok newsroom "How TikTok recommends videos #ForYou" (2020), WSJ "Inside TikTok's Algorithm" (2021), arXiv 2209.07663 (Monolith).

### #008 💥 The day CrowdStrike crashed 8.5 million PCs
- **Hook:** "One file. 8.5 million blue screens. Planes grounded worldwide."
- **Mechanism:** On July 19, 2024 a content update (Channel File 291) was pushed to every Falcon sensor. The kernel driver read memory out of bounds, so Windows crashed on boot and kept crashing.
- **Visual centrepiece:** One file fanning out to a wall of PCs that turn blue in a wave.
- **Context:** The fix needed hands on each machine (boot to Safe Mode and delete the file). The lesson is staged or canary rollouts.
- **Verdict:** "Ship to 1% first. Always."
- **Sources:** CrowdStrike Preliminary Post-Incident Review & RCA (Aug 2024); Microsoft blog (8.5M devices).

### #009 ⚙️ How WhatsApp served 450M users with 32 engineers
- **Hook:** "450 million users. 32 engineers. How?"
- **Mechanism:** Erlang (built for telecom switches; millions of lightweight processes) on FreeBSD; 2M+ connections on a single server (2012).
- **Visual centrepiece:** One server box filling up with millions of tiny connection dots.
- **Context:** A $19B acquisition by Facebook in 2014. Boring, proven tech chosen deliberately.
- **Verdict:** "Choose boring tech and do one thing well."
- **Sources:** blog.whatsapp.com "1 million is so 2011" (2012); Wired (2015) on 900M users / 50 engineers.

### #010 ⚙️ How Discord stores trillions of messages
- **Hook:** "Trillions of messages, and one search still takes milliseconds."
- **Mechanism:** MongoDB → Cassandra (2017) → ScyllaDB (2022). Rust "data services" combine duplicate requests (request coalescing), so a hot channel hits the DB once, not 10,000 times.
- **Visual centrepiece:** 10,000 identical arrows merge into one arrow before reaching the database.
- **Context:** 177 Cassandra nodes became 72 ScyllaDB nodes; p99 read latency dropped from 40–125ms to 15ms.
- **Sources:** discord.com/blog "How Discord Stores Trillions of Messages" (2023).

### #011 🧠 How Shazam names a song in 3 seconds
- **Hook:** "Noisy bar, 3 seconds of audio, exact song. How?"
- **Mechanism:** Audio → spectrogram → keep only the loudest peaks (a "constellation map") → hash pairs of peaks → look up the hashes and find the song whose hashes line up in time.
- **Visual centrepiece:** A spectrogram dissolves into stars, the stars connect into constellations, and a match lights up. Very visual.
- **Sources:** Avery Wang, "An Industrial-Strength Audio Search Algorithm" (ISMIR 2003).

### #012 💥 How Facebook disappeared from the internet for 6 hours
- **Hook:** "Oct 4, 2021: Facebook, Instagram and WhatsApp vanished. Even employees' badges stopped working."
- **Mechanism:** A maintenance command accidentally took down the backbone. Facebook's DNS servers then withdrew their BGP routes, so the rest of the internet "forgot" how to reach Facebook.
- **Visual centrepiece:** An internet map where the routes to Facebook get erased one by one, leaving an island.
- **Sources:** engineering.fb.com "More details about the October 4 outage" (2021), Cloudflare blog on the same outage.

### #013 🔐 How your password is (supposed to be) stored
- **Hook:** "In 2012, 6.5 million LinkedIn passwords leaked. Most were cracked within days."
- **Mechanism:** Plaintext (terrible) → hash (SHA-1, unsalted: rainbow tables) → hash + salt → slow hash (bcrypt / Argon2).
- **Visual centrepiece:** The same password going through each machine. The attacker's speed meter drops from billions per second to a handful.
- **Sources:** OWASP Password Storage Cheat Sheet; LinkedIn breach reports (2012, re-surfaced 2016 as 117M).

### #014 ⚙️ How Uber finds you a driver in seconds
- **Mechanism:** The world is tiled into hexagons (H3). You and nearby drivers fall into cells, so the search only checks neighbouring cells, not the whole city. Then supply and demand matching.
- **Visual centrepiece:** A city map snapping into a glowing hex grid.
- **Sources:** uber.com/blog "H3: Uber's Hexagonal Hierarchical Spatial Index" (2018).

### #015 ⚙️ How Stripe never charges you twice
- **Hook:** "You hit Pay. The Wi-Fi drops. You hit Pay again. Why aren't you charged twice?"
- **Mechanism:** Idempotency keys. Each request carries a unique key, and the server remembers the result per key, so a retry gets the same answer.
- **Sources:** stripe.com/blog "Designing robust and predictable APIs with idempotency" (2017).

### #016 💥 The Equifax breach: 147M people, one missed patch
- **Mechanism:** An Apache Struts vulnerability (CVE-2017-5638) was patched in March 2017, but Equifax didn't apply the patch. Attackers got in in May and stayed for ~76 days.
- **Sources:** US GAO report GAO-18-559 (2018); US House Oversight Committee report (2018).

**More "Is it secure?" spin-offs** (the format is easy to repeat): Is WhatsApp *really* private? (metadata), Is iMessage secure? (PQ3), Is Zoom end-to-end encrypted? (2020 FTC case), Is public Wi-Fi dangerous? (HTTPS/TLS), Are passkeys better than passwords?

---

## 2b. Backlog (built, not in the current run)

### 🗄 The 73-hour outage that rebuilt Roblox (built, shelved: replaced by Live Streaming)
- **Hook:** "October 2021. Roblox goes dark. Not for an hour. For 73 hours."
- **Story:** Super efficient on paper (one deploy tool, HashiCorp Nomad, $10M+ saved on Windows licences) → one shared directory (Consul) chokes under load (new streaming feature + BoltDB bug) and takes everything down. The monitoring ran on Consul too: "the smoke alarms were wired into the burning building." → the rebuild: **cells** behind "blast walls" (≤1,400 servers each, self-contained, defined as code) → the test: one cell fails, the walls hold, the cell is rebuilt.
- **Result:** MTTM cut 50% two years in a row; ~145,000 servers (3× in two years); goal 99.99% monthly uptime.
- **Lesson:** "You can't stop every fire. You can stop it spreading."
- **Sources:** Roblox post-mortem "Roblox Return to Service 10/28–10/31 2021" (about.roblox.com, Jan 2022); InfoQ "Roblox Builds New Cellular Infrastructure" (Jan 2024); Roblox engineering blog (Dec 2023, Feb 2025); HashiCorp/Roblox Nomad case study.
- **Dropped from the original notes:** "8 weeks → 8 minutes" deploys (no source found). "99.995% uptime achieved" was changed to the sourced *goal* of 99.99%.

Video: `out/backlog/Roblox.mp4` · composition `Backlog-Roblox` (not rendered by `npm run render`).

---

## 3. Suggested release order
1. #001 Telegram ✅ → teases PlayStation
2. #002 PlayStation ✅ → teases Live Streaming
3. #003 Live Streaming ✅ → teases Google Maps
4. #004 Google Maps ✅ → teases Black Friday vs. Kubernetes
5. #005 Black Friday vs. Kubernetes ✅ → teases Netflix
6. #006 Netflix
7. #008 CrowdStrike → #007 TikTok → #011 Shazam → #009 WhatsApp → #010 Discord → …

Each outro teases the next episode in this list.

---

## 4. Voice-over scripts

Read these like you're telling a friend, not presenting. The timestamps match the scenes in each video. Drop the recording in `public/audio/` and the scenes can be retimed to your pace.

### #001 Is Telegram actually secure? (~170 words)

**HOOK** *(0:00–0:05)*
A billion people use Telegram every month.
So… is it actually secure?

**BEGINNING** *(0:05–0:21)*
Most people assume their Telegram chats are end-to-end encrypted.
They're not. *(beat)* Well, not by default.
Your normal chats are what Telegram calls cloud chats. Your message is locked on the way to Telegram, then unlocked on their servers.
So Telegram holds the keys.

**MIDDLE** *(0:21–0:48)*
Want the real thing? That's a Secret Chat. Locked on your phone, unlocked only on your friend's.
Catch is, you have to turn it on yourself, it's one-on-one only, and it lives on one device.
WhatsApp and Signal do that for every chat. Groups too.
Two more things. Telegram built its own encryption, and researchers found four flaws in it. Patched now, but still.
And since 2024, it'll share your IP and phone number with authorities who come with a valid legal request.

**END** *(0:48–1:00)*
So, is it secure? From a hacker on café Wi-Fi, yeah.
From Telegram itself? *(beat)* Not really.
If that matters to you, use Secret Chats. Or just use Signal.
Case closed. Next one's PlayStation.

### #002 How PlayStation Network keeps up (~160 words)

**HOOK** *(0:00–0:05)*
Christmas morning. Millions of PS5s switch on at the same time.
So how does PlayStation Network keep up?

**BEGINNING** *(0:05–0:20)*
December 2023: 123 million monthly players. On launch days and holidays, traffic jumps two or three times. Hundreds of thousands of requests, every second.
Back in the PS3 and PS4 days, those services ran on virtual servers, Amazon EC2. Each one's a whole computer you have to look after.

**MIDDLE** *(0:20–0:50)*
So they moved them into containers, on Amazon ECS. A container is just the app, in a box that runs anywhere.
Traffic spikes? Run more copies. Traffic drops? Shut some down.
For PS5, they built the new submission system out of managed AWS services. Database, cache, queues, notifications, streams, workflows.
Less stuff to patch. Less to babysit.
The result? Almost four times more deployments a year. And shipping a change takes a tenth of the time.
Next stop for them: Kubernetes.

**END** *(0:50–1:00)*
So here's the lesson. *(beat)* Don't scale the whole machine. Scale the piece that's busy.
That's how you survive Christmas morning.
Case closed. Next up: live streaming.

### #003 Live streaming, explained (~165 words)

**HOOK** *(0:00–0:05)*
Yusuf hits Go Live. Seconds later, ten thousand people are watching him.
How?

**BEGINNING** *(0:05–0:18)*
This is live streaming, like on YouTube, TikTok or Twitch. Unlike normal video, it's sent in real time.
His encoder compresses the video and sends it over RTMP to the nearest entry server.

**MIDDLE** *(0:18–0:52)*
There it's transcoded into several qualities and chopped into segments a few seconds long.
Then it's packaged as HLS: a playlist, plus the chunks it points to.
Quick protocol check. RTMP carries video in. It started at Macromedia, for Flash. HLS and DASH carry it out, and Apple devices go with HLS.
The chunks get cached on servers worldwide, so viewers download from one near them, not from Yusuf.
Wi-Fi drops? The player switches to a lower quality instead of freezing. That's adaptive bitrate, and both HLS and DASH support it.

**END** *(0:52–1:00)*
That's why live is always a few seconds behind. *(beat)* It's chunks, shipped fast.
Case closed. Next up, Google Maps.

### #004 How Google Maps picks your route (~165 words)

**HOOK** *(0:00–0:05)*
Maya's flight leaves in an hour. She opens Maps, types "airport"…
So what happens next?

**BEGINNING** *(0:05–0:22)*
First, the map. It's not one giant picture. It's tiles, tiny squares, pre-made for every zoom level and served from a CDN close to her.
Meanwhile, her phone keeps track of where she is and sends it in batches. Millions of phones doing that? That's live traffic.

**MIDDLE** *(0:22–0:51)*
She taps Go. The roads are stored as routing tiles, in layers: local streets, main roads, highways. Start local, jump to the highway layer, drop back down at the airport.
An ETA service times each route using live and past traffic. A ranker drops the toll road she said to avoid and picks the best. Thirty-eight minutes. She's fine.
Then, a crash on the highway. Her ETA jumps to 7:41. She'd miss it.
But a faster route gets pushed straight to her phone.

**END** *(0:51–1:00)*
She makes her flight. Because every phone on the road is also a traffic sensor.
Case closed. Next up: Black Friday versus Kubernetes.

### #005 Black Friday vs. Kubernetes (~165 words)

**HOOK** *(0:00–0:05)*
Black Friday 2026. Thirteen point one billion dollars spent online in the US. In one day.

**BEGINNING** *(0:05–0:19)*
Meet Nova Kicks. Two Pods, two nodes, all calm. Then it's 12:01.
Traffic explodes. CPU blows past the fifty percent target. Every fifteen seconds, the Horizontal Pod Autoscaler does the maths and adds Pods. Two, four, eight.

**MIDDLE** *(0:19–0:44)*
But two of them get stuck. Pending. There's no room left on the nodes. HPA can add Pods. It can't add room.
That's the Cluster Autoscaler's cue. Every ten seconds it looks for Pending Pods, then asks the cloud for another node. A few minutes later, they're running.
In your terminal, it's one command. kubectl autoscale, CPU fifty percent, min two, max twenty. Then watch it work.

**END** *(0:44–1:00)*
At midnight it runs in reverse. HPA waits five minutes, scales back to two. The spare node goes ten minutes later.
HPA adds Pods. Cluster Autoscaler adds machines. *(beat)* But it takes minutes. So Shopify starts preparing in March.
Case closed. Next up, Netflix.

*(Say "kubectl" as "cube control" or "cube C-T-L", whichever your audience uses.)*

### 🗄 Backlog: The 73-hour outage that rebuilt Roblox (~150 words)

**HOOK** *(0:00–0:05)*
October 2021. Roblox goes dark.
Not for an hour. *(beat)* For seventy-three hours.

**BEGINNING** *(0:05–0:13)*
On paper, Roblox was super efficient. One tool deployed every server, saving over ten million dollars. One directory, Consul, connected everything.

**MIDDLE** *(0:13–0:43)*
Then a new feature and a database bug hit Consul under heavy load. It choked, and everything fell with it.
Worse, their monitoring ran on Consul too. The smoke alarms were wired into the burning building.
So Roblox rebuilt. Not one giant backend, but cells. Small, self-contained, up to fourteen hundred servers each, all defined in code.
Now when a bad deploy takes out a cell, the walls hold. That cell gets rebuilt. Everyone else keeps playing.

**END** *(0:43–1:00)*
Their time to fix incidents? Cut in half, two years in a row. Across nearly a hundred and forty-five thousand servers.
Because you can't stop every fire. *(beat)* But you can stop it spreading.
Case closed. Next up, Google Maps.
