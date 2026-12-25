# Terraform trailer in one style each (21 Dec 2026)

- `videos/terraform-deep-dive/style-trailers/TerraformTrailer-Comic-InstagramTikTok.mp4`: 1950s comic strip (`ComicTrailer.tsx`).
- `videos/terraform-deep-dive/style-trailers/TerraformTrailer-Manual80s-InstagramTikTok.mp4`: 1980s computer manual (`ManualTrailer.tsx`).
- Comic: 55 s. 1980s manual: 35 s cinematic cut (3D camera, whip pans, zoom-through, impact frames, letterbox, grain), providers and fork beats dropped. Both 1080x1920, Instagram/TikTok only. Same 14 beats, headlines and timing as the first trailer (`src/episodes/terraform-trailer`); shared data in `trailerData.ts`. Mastered to -16.1 LUFS, -1.8 dBTP; blackdetect clean.
- Art: the comic hero panels (field, destroy, build) are `styles7/style5.jpg`; the manual destroy shot is `styles7/style1.jpg`. Everything else is type, print texture and simple diagrams made in code.

## Change from the first trailer
The first trailer's "one field" was `identifier = "db" -> "db-v2" # forces replacement`. That is out of date: the AWS provider now renames an RDS instance in place. Both new trailers use `storage_encrypted = false -> true # forces replacement`, which does force replacement.

## Facts and sources
- `storage_encrypted` is ForceNew; `identifier` is not: hashicorp/terraform-provider-aws `internal/service/rds/instance.go`.
- Plan wording and `-/+`: hashicorp/terraform `internal/command/jsonformat/plan.go`.
- `Acquiring state lock. This may take a few moments...` and `Error acquiring the state lock`: Terraform CLI output with a locking backend (developer.hashicorp.com/terraform/language/state/locking).
- `Note: Objects have changed outside of Terraform` and `# <addr> has changed`: Terraform plan output for drift (refresh-only changes), Terraform 0.15.4 and later.
- State holds sensitive values in plain text: developer.hashicorp.com/terraform/language/state/sensitive-data.
- `Initializing provider plugins...`, `- Finding latest version of hashicorp/aws...`, `Terraform has been successfully initialized!`: `terraform init` output.
- Independent resources are created in parallel (default `-parallelism=10`): developer.hashicorp.com/terraform/cli/commands/apply.
- `aws_s3_bucket_acl` with `acl = "public-read"`: AWS provider resource docs.
- Licence: HashiCorp moved Terraform from MPL 2.0 to BUSL 1.1 in August 2023; OpenTofu is the MPL 2.0 fork under the Linux Foundation (opentofu.org, hashicorp.com/blog/hashicorp-adopts-business-source-license).
- 16 clips, four seasons, clip numbers in the index: `design/terraform-series/README.md`.

## 1980s manual trailer, 3D version (22 Dec 2026)
- `ManualTrailer.tsx` + `world3d.tsx`: a 3D world (three.js via @remotion/three) drawn like `styles7/style1.jpg`: cream grid floor, beige 80s computer, navy outlines, red accents, soft shadows, cream fog. No AI art in this version; the style frame is no longer zoomed or cropped.
- One continuous camera across seven sets, whip moves with motion blur between them, cuts into the topic montage and the build.
- Beats: flash-forward (database shattering at 5:01 p.m.) and a tape rewind (the cubes reassemble), apply, the plan, the replacement (the database shatters and a new one rises in its place), state lock (padlock drops), drift (server grows, ≠), secrets (scanner finds the password), graph (nodes rise in build order, pulses along the edges), policy (BLOCKED stamp on a public bucket), topics fly past, code drops infrastructure into place, the logo assembles from four extruded blocks.
- The previous flat cut is kept as `ManualTrailer2D.tsx` (not registered).

## Final polish (23 Dec 2026), 36.3 s
- Original score written for this cut: `scripts/tf_trailer_score.py` → `public/audio/tf_trailer_score.wav` (numpy synthesis, D minor, 90 BPM, one beat = 20 frames). Every hit is on a picture event: the hook, tape rewind, the pulse gating out for the shatter, the lock, scan, stamp, one kick per topic card, a riser into silence, then the logo hit. No third-party music.
- Less music (24 Dec 2026): the score is now a sparse bed (one bass note per beat, a quiet pad, a kick per bar, no hats or claps) under the picture hits, mixed about 4 dB lower so the sound effects carry the trailer. No voice-over: the scene titles tell the story.
- The plan continues the apply output (no second command), ending on a typed `Enter a value: yes`; the "can't change in place" label sits in the empty row under the plan.
- Hook opens on "The database is gone." over the flash-forward, then the tape rewind.
- The state file uses the real `instances[].attributes` nesting; the lock screens use the CLI wording.
- Topic montage: one hard cut per card, on the kick, each card snapping in with its own push-in (the camera no longer flies through the cards).
- Handheld drift and a rim light on the camera, stronger whip blur, a light sweep and drifting motes on the logo reveal.
- Re-lit and re-shot scene by scene: night flash-forward under a spotlight; tight on the command, then pull back; the room goes dark for the plan, with a dolly zoom on "forces replacement"; a bullet-time orbit with a flickering alarm light on the shatter; a cold blue worm's-eye lock with a push-in on the padlock; a low daylight hero shot for drift; a dark raking scan on the state file; a top-down blueprint graph that cranes down; a high angle with the stamp coming past the lens; spotlit topic cards, each cut from a new angle; dawn for the build. RGB split on the big hits. No coloured point lights (red light on the beige sets read as pink).

## Post caption (Instagram / TikTok), 1980s manual trailer

Read the plan before you type yes.
Terraform Deep Dive is coming soon, for engineers and non-engineers alike.

#terraform #infrastructureascode #devops #aws #cloudengineering #platformengineering #techexplained #devwithnabil

Terraform and the Terraform logo are trademarks of HashiCorp. Not affiliated with or endorsed by HashiCorp.
Terminal output shortened; scenes are illustrations. Animation, 3D and music: @devwithnabil.

## Cover (Instagram / TikTok)
`videos/terraform-deep-dive/style-trailers/TerraformTrailer-Manual80s-thumbnail-Social.png`, rendered from the
`TerraformTrailer-Manual80s-Cover` composition at frame 18 (the flash-forward, the database blown apart). Text is the
trailer's own words and sits between y 470 and 1420, inside the 4:5 and 1:1 grid crops. Official Terraform mark;
the disclaimer is in the post caption.
