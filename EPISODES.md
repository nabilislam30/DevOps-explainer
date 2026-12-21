# Case Files: episode plan

## Done
001 PlayStation · 002 Live streaming · 003 Google Maps · 004 Roblox · 005 Apple Pay ·
006 Street View · 007 Air traffic control (NATS) · 008 London Tube · 009 Fortnite ·
010 Great Firewall (delivered 18 Dec, conversational voice-over)

## Dropped
- GTA 6 Online. Do not render or post it. Its code stays in `src/episodes/gta6`.
  Street View keeps #006, so there is no longer a number clash.

## Next up (numbered when posted)
- **WhatsApp ticks (in build, end card says #011).** What one grey, two grey and two blue ticks mean:
  the server's private queue, delivery receipts, duplicate IDs, end-to-end encryption. Reference-reel style:
  first-person phone shots with live WhatsApp-style screens, cut with a moving Blender server hall.
  Code: `src/episodes/whatsapp/`, script and sources: `docs/whatsapp-ticks-script.md`. Waiting on the voice-over.
- **Apple AirTag.** How a tag with no GPS or mobile signal still gets found. It sends out
  a Bluetooth signal, nearby Apple devices in the Find My network pick it up and send its
  location to iCloud, encrypted, and the owner sees it on a map (Apple's own description).
  Full fact-check when the script is written.
- **WHOOP (draft rendered 21 Dec).** How it learns your normal baseline and flags when something is off.
  Glossy rim-lit alert-swarm look (our own Blender objects, Cycles on the Mac mini; clips on the `whoop-renders`
  branch, copied into `public/whoop/`). Code: `src/episodes/whoop/`, script and sources: `docs/whoop-script.md`.
  Waiting on the voice-over; whoop.com was blocked here, so re-read the cited WHOOP pages before posting.
- **Tesla FSD.** What the car works out on board versus what goes to the cloud.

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

## Reference images (AirTag and WHOOP)
Both need a large board of reference images before any animation is built.
- Pinterest is blocked in the cloud container. Do not fetch it through the user's Mac
  to get around that.
- References set the look only. Nothing from them goes into the video; models and
  scenes are our own (for example, the AirTag is modelled in Blender).
- Source of the images (pins the user saves, Higgsfield reference frames, or both):
  the user's choice, still to be decided.
