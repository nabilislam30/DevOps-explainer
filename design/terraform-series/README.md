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
