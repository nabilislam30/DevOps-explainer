# Terraform Deep Dive: series look (exploration, 18 Dec 2026)

Three directions on the "building worlds" theme, each with series key art (`k`), an episode cover (`e`) and an
explainer frame (`x`):

1. Terraforming: a planet half barren, half alive; resources orbit as satellites (`tf_k1`, `tf_e1`, `tf_x1`).
2. From the ashes: destroy turns the skyline to ash, apply rebuilds it as glowing wireframe (`tf_k2`, `tf_e2`, `tf_x2`).
3. Mission programme: a retro space agency, with an embroidered series patch and mission briefings (`tf_k3`, `tf_e3`, `tf_x3`).

`series.html` draws all nine frames. To re-render, put these woff2 files from npm `@fontsource/*` in `fonts/`:
barlow-condensed (500, 700), inter (400, 600, 700), ibm-plex-mono (400, 600), josefin-sans (300, 700).
The Terraform mark is the Simple Icons geometry, used nominatively with a disclaimer on every cover.

## Pixel-art direction (18 Dec 2026)

`px_p1` (key art) and `px_p2` (explainer): a 16-bit planet where each resource block builds one pixel building, with plan colours (+ green, ~ orange, - red). `pixel.html` draws both; it needs `press-start-2p-latin-400-normal.woff2` from npm `@fontsource/press-start-2p` in `fonts/`.

## Terminal and database test (18 Dec 2026)

The same episode ("Terraform wants to destroy your database") in all three looks: `int_pa` 1950s poster with a control console (CRT, dials, lamps, guarded APPLY button, ticker tape), `int_pb` neon grid with a glowing terminal, `int_pc` pixel planet with the dialog-box terminal. `integrate.html` draws them.

## Decision (18 Dec 2026)

Dropped: the pixel planet / retro space look (looked odd and unprofessional) and the neon grid (looked like GTA 6). Kept: the 1950s control console with the retro-futurist city. The Blender build for it is on the Mac at ~/Downloads/tf-sample-console/tf_console.py.

## Seven retro styles (18 Dec 2026, vidIQ image generation)

`styles7/style1..7.jpg`: 1980s computer manual, Swiss/Bauhaus, engineering blueprint, risograph print, 1950s newspaper comic, claymation miniature, 1940s film noir. All show the same moment (rename forces replacement of aws_db_instance.orders). AI style frames: terminal text is approximate; the chosen style gets rebuilt with exact text.

## The 16 clips and their lead style (from the first trailer, commit 5ae6ed8)

Rule: incidents lead with the 1950s comic strip, mechanisms lead with the 1980s manual. Season 2's four clip titles
were never written out in the trailer; they are inferred from its season page and its word list.

| # | Season | Clip | Lead style |
|---|---|---|---|
| 01 | The Basics | Why IaC? | Comic |
| 02 | The Basics | Declarative + idempotent | 1980s manual |
| 03 | The Basics | HCL anatomy | 1980s manual |
| 04 | Inside the Engine | State (inferred) | 1980s manual |
| 05 | Inside the Engine | Providers (inferred) | 1980s manual |
| 06 | Inside the Engine | The dependency graph (inferred) | 1980s manual |
| 07 | Inside the Engine | The plan, and why one field can replace a database (inferred) | Comic |
| 08 | Teams & Scale | Remote state + locking | Comic |
| 09 | Teams & Scale | Modules | 1980s manual |
| 10 | Teams & Scale | count vs for_each | Comic |
| 11 | Teams & Scale | Environments | 1980s manual |
| 12 | Production Reality | Drift + import + moved | Comic |
| 13 | Production Reality | Secrets in state | Comic |
| 14 | Production Reality | Policy as code | 1980s manual |
| 15 | Production Reality | CI/CD | 1980s manual |
| 16 | Production Reality | OpenTofu | Comic |
