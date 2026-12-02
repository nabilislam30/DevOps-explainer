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

### #003 ⚙️ How Netflix streams to 300M+ subscribers
- **Hook:** "When you press play, the video doesn't come from the cloud."
- **Myth:** "Netflix streams everything from AWS." Stamp: **ONLY THE BRAINS**.
- **Mechanism:** Two planes. The *control plane* (AWS) handles login, browsing, recommendations and choosing a server. The *data plane* is **Open Connect**: Netflix's own cache boxes installed inside ISPs, pre-filled overnight with what your region will watch.
- **Visual centrepiece:** Zoom from the globe into an ISP building, showing a red Netflix box on the rack, then a short hop to your TV.
- **Context:** Adaptive bitrate (the video switches quality chunk by chunk as your bandwidth changes); per-title encoding; Chaos Monkey randomly kills servers in production.
- **Verdict:** "Netflix doesn't beat the internet. It moves next door to you."
- **Sources:** openconnect.netflix.com, netflixtechblog.com (per-title encoding, Chaos Monkey), Netflix Q4 2024 letter (301.6M paid memberships).

### #004 🧠 How TikTok knows what you want before you do
- **Hook:** "You never told TikTok what you like. It watched you instead."
- **Mechanism:** Candidate generation (thousands of videos), then ranking (predict watch time, rewatch, share, follow), then the For You feed. Every swipe is a training signal.
- **Visual centrepiece:** A video card with live signal meters (watch-time %, rewatch, like, share) that feed into a funnel.
- **Context:** Watch time is the strongest signal (WSJ 2021 investigation). ByteDance's *Monolith* paper (2022) describes real-time training that updates the model within minutes.
- **Verdict:** "Your thumb is the algorithm's teacher."
- **Sources:** TikTok newsroom "How TikTok recommends videos #ForYou" (2020), WSJ "Inside TikTok's Algorithm" (2021), arXiv 2209.07663 (Monolith).

### #005 💥 The day CrowdStrike crashed 8.5 million PCs
- **Hook:** "One file. 8.5 million blue screens. Planes grounded worldwide."
- **Mechanism:** On July 19, 2024 a content update (Channel File 291) was pushed to every Falcon sensor. The kernel driver read memory out of bounds, so Windows crashed on boot and kept crashing.
- **Visual centrepiece:** One file fanning out to a wall of PCs that turn blue in a wave.
- **Context:** The fix needed hands on each machine (boot to Safe Mode and delete the file). The lesson is staged or canary rollouts.
- **Verdict:** "Ship to 1% first. Always."
- **Sources:** CrowdStrike Preliminary Post-Incident Review & RCA (Aug 2024); Microsoft blog (8.5M devices).

### #006 ⚙️ How WhatsApp served 450M users with 32 engineers
- **Hook:** "450 million users. 32 engineers. How?"
- **Mechanism:** Erlang (built for telecom switches; millions of lightweight processes) on FreeBSD; 2M+ connections on a single server (2012).
- **Visual centrepiece:** One server box filling up with millions of tiny connection dots.
- **Context:** A $19B acquisition by Facebook in 2014. Boring, proven tech chosen deliberately.
- **Verdict:** "Choose boring tech and do one thing well."
- **Sources:** blog.whatsapp.com "1 million is so 2011" (2012); Wired (2015) on 900M users / 50 engineers.

### #007 ⚙️ How Discord stores trillions of messages
- **Hook:** "Trillions of messages, and one search still takes milliseconds."
- **Mechanism:** MongoDB → Cassandra (2017) → ScyllaDB (2022). Rust "data services" combine duplicate requests (request coalescing), so a hot channel hits the DB once, not 10,000 times.
- **Visual centrepiece:** 10,000 identical arrows merge into one arrow before reaching the database.
- **Context:** 177 Cassandra nodes became 72 ScyllaDB nodes; p99 read latency dropped from 40–125ms to 15ms.
- **Sources:** discord.com/blog "How Discord Stores Trillions of Messages" (2023).

### #008 🧠 How Shazam names a song in 3 seconds
- **Hook:** "Noisy bar, 3 seconds of audio, exact song. How?"
- **Mechanism:** Audio → spectrogram → keep only the loudest peaks (a "constellation map") → hash pairs of peaks → look up the hashes and find the song whose hashes line up in time.
- **Visual centrepiece:** A spectrogram dissolves into stars, the stars connect into constellations, and a match lights up. Very visual.
- **Sources:** Avery Wang, "An Industrial-Strength Audio Search Algorithm" (ISMIR 2003).

### #009 💥 How Facebook disappeared from the internet for 6 hours
- **Hook:** "Oct 4, 2021: Facebook, Instagram and WhatsApp vanished. Even employees' badges stopped working."
- **Mechanism:** A maintenance command accidentally took down the backbone. Facebook's DNS servers then withdrew their BGP routes, so the rest of the internet "forgot" how to reach Facebook.
- **Visual centrepiece:** An internet map where the routes to Facebook get erased one by one, leaving an island.
- **Sources:** engineering.fb.com "More details about the October 4 outage" (2021), Cloudflare blog on the same outage.

### #010 🔐 How your password is (supposed to be) stored
- **Hook:** "In 2012, 6.5 million LinkedIn passwords leaked. Most were cracked within days."
- **Mechanism:** Plaintext (terrible) → hash (SHA-1, unsalted: rainbow tables) → hash + salt → slow hash (bcrypt / Argon2).
- **Visual centrepiece:** The same password going through each machine. The attacker's speed meter drops from billions per second to a handful.
- **Sources:** OWASP Password Storage Cheat Sheet; LinkedIn breach reports (2012, re-surfaced 2016 as 117M).

### #011 ⚙️ How Uber finds you a driver in seconds
- **Mechanism:** The world is tiled into hexagons (H3). You and nearby drivers fall into cells, so the search only checks neighbouring cells, not the whole city. Then supply and demand matching.
- **Visual centrepiece:** A city map snapping into a glowing hex grid.
- **Sources:** uber.com/blog "H3: Uber's Hexagonal Hierarchical Spatial Index" (2018).

### #012 ⚙️ How Stripe never charges you twice
- **Hook:** "You hit Pay. The Wi-Fi drops. You hit Pay again. Why aren't you charged twice?"
- **Mechanism:** Idempotency keys. Each request carries a unique key, and the server remembers the result per key, so a retry gets the same answer.
- **Sources:** stripe.com/blog "Designing robust and predictable APIs with idempotency" (2017).

### #013 💥 The Equifax breach: 147M people, one missed patch
- **Mechanism:** An Apache Struts vulnerability (CVE-2017-5638) was patched in March 2017, but Equifax didn't apply the patch. Attackers got in in May and stayed for ~76 days.
- **Sources:** US GAO report GAO-18-559 (2018); US House Oversight Committee report (2018).

**More "Is it secure?" spin-offs** (the format is easy to repeat): Is WhatsApp *really* private? (metadata), Is iMessage secure? (PQ3), Is Zoom end-to-end encrypted? (2020 FTC case), Is public Wi-Fi dangerous? (HTTPS/TLS), Are passkeys better than passwords?

---

## 3. Suggested release order
1. #001 Telegram (security, strong hook) ✅, which teases PlayStation
2. #002 PlayStation (scale + DevOps) ✅, which teases Netflix
3. #003 Netflix
4. #005 CrowdStrike (post-mortem, high drama)
5. #004 TikTok (algorithm, meta for the platform)
6. #008 Shazam (most visual)
7. #006 WhatsApp → #007 Discord → #009 Facebook → #010 Passwords → …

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
Case closed. Next one's Netflix.
