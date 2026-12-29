# Case Files: episode plan

## Done
001 PlayStation · 002 Live streaming · 003 Google Maps · 004 Roblox · 005 Apple Pay ·
006 Street View · 007 Air traffic control (NATS) · 008 London Tube · 009 Fortnite ·
010 Great Firewall (delivered 18 Dec, conversational voice-over)

## Dropped
- Apple AirTag (21 Dec, user: not using it). Its draft script stays in `docs/011-airtag-script.md`.
- GTA 6 Online. Do not render or post it. Its code stays in `src/episodes/gta6`.
  Street View keeps #006, so there is no longer a number clash.

## Series closed (23 Dec)
The system-design case files are finished. The last two were posted:
- **WhatsApp ticks (#011).** The BMW first-car version in the family group chat. Code: `src/episodes/whatsapp/`, script and sources: `docs/whatsapp-ticks-script.md`.
- **WHOOP (#012, the final episode).** How it learns your normal baseline and flags when something is off.
Not made: Tesla FSD.

## Terraform Deep Dive (current focus)
- **Trailer posted (25 Dec)** on Instagram/TikTok: the 3D 1980s computer-manual cut, 36 s, no voice-over.
  Video, cover and caption: `videos/terraform-deep-dive/style-trailers/` and `design/terraform-series/blend/TRAILERS.md`.
  Code: `src/episodes/terraform-blend/ManualTrailer.tsx`. Posted as rendered, so the reveal still reads
  "For engineers and non-engineers alike."
- Next: the clips themselves (`design/terraform-series/README.md`).

## Kubernetes (not out yet) → now the Kubernetes Interview Questions series (28 Dec)
- The old Kubernetes Explained lessons and the retro look are retired. The series is rebuilt in the Interview Questions
  template: 24 episodes in 2 parts and 6 seasons, plus Ep 0 (the CrashLoopBackOff pilot) as the trailer.
- Full plan, fact-checked against the Kubernetes docs: `docs/interview/kubernetes-series-plan.md` (question, hook title,
  answer, wrong answer, takeaway and sources for every episode, plus the 3:07 AM clock).
- Ep 1 "Five phases" rendered without a voice-over (29 Dec, 43.6 s, li-human 73.4 PASS): `docs/interview/k8s01-pod-phases.md`.
- Standalone episodes; story in the background only; corner tag `K8S · PART n · Sn · EP n`; 30–45 s (about 60 s for
  Ep 9, 12, 20, 24).

## Next series: Observability Deep Dive (named 25 Dec)
16 clips in four seasons. Each opens on a real, documented incident and teaches the observability concept behind it
(golden signals, synthetic checks, dead man's switch, alert fatigue, on-call, out-of-band access, staged rollouts,
Prometheus, tracing, SLOs, postmortems). Every fact checked against the original postmortem or official docs.
The look must be new: not the Terraform comic or 80s manual, not the retro Kubernetes design. Style frames: `design/observability-series/`.
- Look chosen: **Observatory** (seismograph drum), 25 Dec. 10 s motion test in `videos/observability-deep-dive/style-tests/`.
- **Pilot (25 Dec): GitLab 2017 silent backups → dead man's switch.** v2 (literal servers/terminal/bucket, moving camera) rendered without a
  voice-over (captions on estimated timings), 75 s. Script (li-human 74.0 PASS), sources and post caption: `docs/observability/01-gitlab-backups.md`.
  Next: the user records the voice-over; then Whisper timings replace `vo.ts` and the bed is remixed under it.

## New series: Interview Questions (pilot 28 Dec)
- Cinematic DevOps interview questions, 30 to 45 s, Instagram/TikTok. Format: face-cam intro slot, interview-room hook
  with the question, "what they're really testing", the answer animated (terminal with example output), the common
  wrong answer struck through, a one-line takeaway, face-cam outro slot.
- Reusable template: `src/episodes/interview/` (see `docs/interview/01-crashloopbackoff.md`).
- #01 CrashLoopBackOff: pilot rendered without a voice-over (li-human 75.0 PASS), 44.8 s. Next: the user films the
  face-cam intro/outro and records the voice-over.

## Talking avatar of the user (Terraform, Kubernetes and later)
- The user wants their own avatar on screen, talking about the topic: avatar standing on
  one side, a clean animated diagram on the other, captions underneath.
- REJECTED (17 Dec, "absolutely hate it"): a hand-drawn flat vector avatar coded as SVG.
  Do not hand-draw the avatar in code again. The user wants either a 3D animated-film look
  or a proper 2D TV-cartoon look, made with an image model from their photos (Higgsfield),
  then animated to talk with a lip-sync model (check the model and price first).
- Photo upload: the container can't upload to Higgsfield (host blocked, user declined to
  open it; don't ask again). The user uploads the photos in Higgsfield themselves; find them
  with show_medias and use their media ids as references. Quote credits before generating.
- Needs from the user: about 5 photos (face front, face side, full body standing) in the
  outfit the avatar should wear. Style: the user wants BOTH a 3D animated-film version and a
  2D TV-cartoon version (17 Dec). Do this only after China #010 is delivered.
- 2D style references the user liked (Pinterest screenshots, 17 Dec; other people's work,
  so describe the style in words, never upload or copy them):
  (a) clean comic line art, bold black outlines, flat colours, soft blush, big glasses, plain
  backdrop; (b) black-ink look, solid black hair mass, white face, minimal lines, round
  glasses; (c) clean vector avatar, smooth shading, neat beard, smiling. Their yellow and
  coral backdrops break the palette rule: use the line style with our own colours.
- Outfit (user's choice, 17 Dec): brown hoodie, loose blue
  jeans, grey cap with the Arabic letter و (waw, isolated form) centred on the front, plus
  the user's thin metal double-bridge glasses and full dark beard. Render the و from a proper
  Arabic font and check the glyph is correct and the right way round.
- Do not copy another creator's character. The avatar is the user's own likeness only.
- 17 Dec: the user sent 4 photos in chat (face from the front, side and three-quarter, one
  smiling without a cap). Chat uploads don't carry over, so ask for them again in the new
  session, plus one full-body photo standing if they have one. Never commit the photos:
  the repo is public and other people appear in them. Only the finished cartoon goes in.

## Reference images (WHOOP)
Needs a large board of reference images before any animation is built.
- Pinterest is blocked in the cloud container. Do not fetch it through the user's Mac
  to get around that.
- References set the look only. Nothing from them goes into the video; models and
  scenes are our own.
- Source of the images (pins the user saves, Higgsfield reference frames, or both):
  the user's choice, still to be decided.
