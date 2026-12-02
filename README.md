# CASE FILES

60-second animated tech case studies ("Is Telegram secure?", "How Netflix streams…") built with **Remotion + Node.js**.
Vertical 1080×1920 @ 30fps, made for TikTok, Reels and Shorts.

See **[CASE_STUDIES.md](./CASE_STUDIES.md)** for the series plan, the 60-second formula and the episode slate.

## Quick start

```bash
npm install
npm run dev          # Remotion Studio: preview and tweak every scene
npm run render       # Node.js render → out/CaseFile00N-*.mp4 for every episode
npm run audio        # (re)generate the music bed + SFX in public/audio
npm run palettes     # screenshot boards of every colour palette → out/palettes/
```

Render a single episode: `node scripts/render.mjs CaseFile001-Telegram`

If Remotion can't download its headless browser (offline or behind a firewall), point it at a local one:

```bash
REMOTION_BROWSER=/path/to/chrome-headless-shell npm run render
```

## Project layout

```
src/
  Root.tsx                      # registers episodes + each scene (connected compositions)
  theme.ts                      # palette + fonts (bundled in public/fonts)
  components/                   # reusable across episodes
    Background.tsx              #   dark blueprint grid + accent glow
    Hud.tsx                     #   "CASE FILE #001" + progress bar
    MessageFlow.tsx             #   You → Server → Friend encryption diagram
    Stamp.tsx                   #   rubber-stamp slam + camera shake
    Icons.tsx                   #   lock, key, phone, server, gamepad, check/cross…
    SceneHeader.tsx             #   label + title block used by most scenes
    CaseClosed.tsx              #   shared outro (stamp + next-episode teaser)
    anim.ts                     #   fade / rise / pop helpers
    EpisodeShell.tsx            #   palette + background + HUD + music wrapper, <Sfx> helper
    Caption.tsx                 #   timed caption
  episodes/telegram/
    TelegramEpisode.tsx         # 8 scenes in a TransitionSeries + HUD + music
    scenes/*.tsx                # Hook, Myth, CloudChats, SecretChats, Compare, RedFlags, Verdict, Outro
  episodes/playstation/
    PlayStationEpisode.tsx      # CASE FILE #002: How PlayStation Network keeps up
    scenes/*.tsx                # Hook, Scale, Before, Containers, PS5, Results, Lesson, Outro
  episodes/live/                # CASE FILE #003: live streaming, explained
  episodes/roblox/              # backlog: the 73-hour outage that rebuilt Roblox (composition "Backlog-Roblox")
  episodes/maps/                # CASE FILE #004: how Google Maps picks your route (CityMap.tsx = reusable map)
scripts/
  generate-audio.mjs            # synthesizes music + SFX from math (no licensing issues)
  render.mjs                    # Node.js render pipeline (@remotion/bundler + @remotion/renderer)
public/
  audio/  fonts/
```

## Kubernetes Explained (teaching series)

`src/episodes/k8s/`: vertical lessons, separate from the case studies. The HUD reads "KUBERNETES EXPLAINED". Each lesson tells one real story in short numbered chapters, with captions that match the narration.
- `K8sExplained-01-Autoscaling`: HPA & Cluster Autoscaler, told through John Lewis (`src/episodes/k8s/story/`; script: `SCRIPT-k8s-explained-autoscaling.md`)

```bash
node scripts/render.mjs K8sExplained-01-Autoscaling
```

## Landscape explainers

`src/irsa/IrsaExplainer.tsx`: Kubernetes IRSA (IAM Roles for Service Accounts), 1920×1080 @ 60fps, 1350 frames (22.5s), four `<Sequence>`s:

| Frames | Sequence | File |
|---|---|---|
| 0–300 | The Old Way (Static Keys) | `S1OldWay.tsx` |
| 300–600 | The IRSA Configuration | `S2Config.tsx` |
| 600–1050 | Dynamic STS Token Exchange | `S3Exchange.tsx` |
| 1050–1350 | Summary & Cloud Parity | `S4Parity.tsx` |

Space background + cloud-diagram icons: `Tiles.tsx` (K8s-blue heptagon Pod/ServiceAccount, AWS-style S3 / STS / IAM Role / cloud tiles), `Art.tsx` (starfield, key, checks), `style.ts` palette. `IrsaIconStyles` still compares the three icon styles considered (A was chosen). Every entrance uses `spring()` with `{ damping: 12, stiffness: 180 }`.

```bash
node scripts/render.mjs IrsaExplainer
```

## Creator end card

Every episode ends (after CASE CLOSED) with a 3-second follow card: headshot, `@handle`, and a cursor that clicks the name.
Change the handle, photo or tagline in `src/brand.ts` (the photo lives in `public/brand/`).
Preview it on its own as the `FollowCard` composition. Episodes are 1890 frames (63s) because of it.

## Colour palettes

`src/palettes.ts` defines 8 palettes: `midnight` (default), `faceButtons`, `ps5White`, `neonArcade`, `obsidianGold`, `graphite` (Roblox), `liveRed` (Live Streaming), `mapsNight` (Google Maps).
The PlayStation episode takes a `palette` prop: switch it in the Studio props panel, or render with

```bash
npx remotion render CaseFile002-PlayStation --props='{"palette":"ps5White"}'
```

## Making the next episode

1. Copy `src/episodes/telegram/` to `src/episodes/netflix/`.
2. Keep the beat structure (Hook → Myth → Mechanism → Context → Verdict → Outro) and swap the copy and diagrams.
3. Register `CaseFile002-Netflix` in `Root.tsx` (ids starting with `CaseFile` are picked up by `npm run render`).
4. Pick a new accent colour and pass it to `<Background>` and `<Hud>`.

Timing math: total frames = sum of scene durations − (number of transitions × 15). Keep it at **1800** for 60s.

## Licensing notes
- Fonts: Space Grotesk and JetBrains Mono (SIL Open Font License).
- Music and SFX are generated by `scripts/generate-audio.mjs`. Replace them with your own tracks anytime.
- Remotion is free for individuals and teams of up to 3. See remotion.dev/license.
