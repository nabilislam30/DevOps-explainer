# Case Files: episode plan

## Done
001 PlayStation · 002 Live streaming · 003 Google Maps · 004 Roblox · 005 Apple Pay ·
006 Street View · 007 Air traffic control (NATS) · 008 London Tube · 009 Fortnite ·
010 Great Firewall (due Friday 18 Dec, waiting on the user's voice-over)

## Dropped
- GTA 6 Online. Do not render or post it. Its code stays in `src/episodes/gta6`.
  Street View keeps #006, so there is no longer a number clash.

## Next up (numbered when posted)
- **Apple AirTag.** How a tag with no GPS or mobile signal still gets found. It sends out
  a Bluetooth signal, nearby Apple devices in the Find My network pick it up and send its
  location to iCloud, encrypted, and the owner sees it on a map (Apple's own description).
  Full fact-check when the script is written.
- **WHOOP.** How it learns your normal baseline and flags when something is off.
- **Tesla FSD.** What the car works out on board versus what goes to the cloud.

## Talking avatar of the user (Terraform, Kubernetes and later)
- The user wants their own avatar on screen, talking about the topic: avatar standing on
  one side, a clean animated diagram on the other, captions underneath.
- Proposed: a flat 2D cartoon of the user drawn as vector art from their photos, with mouth
  shapes lip-synced to their voice-over (Rhubarb Lip Sync, open source), blinks, and a few
  poses (pointing, arms folded) switched on key words. Built and animated in Remotion.
- Needs from the user: about 5 photos (face front, face side, full body standing) in the
  outfit the avatar should wear. Style choice (flat cartoon vs realistic video avatar)
  still to be confirmed.
- Style confirmed: flat cartoon. Outfit (user's choice, 17 Dec): brown hoodie, loose blue
  jeans, grey cap with the Arabic letter و (waw, isolated form) centred on the front, plus
  his thin metal double-bridge glasses and full dark beard. Render the و from a proper
  Arabic font and check the glyph is correct and the right way round.
- Do not copy another creator's character. The avatar is the user's own likeness only.
- First draft (17 Dec) is drawn by `scripts/avatar/avatar_svg.py <path to NotoNaskhArabic 700 woff2>`
  (font from npm `@fontsource/noto-naskh-arabic@5.1.0`). It writes avatar.svg and a preview page.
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
