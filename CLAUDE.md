# Case Files — standing rules

Animated system-design explainers (Remotion + Blender). Recurring character: Adam.

## Delivery
- Animations are for **Instagram / TikTok only (@devwithnabil)**. Do not render or deliver LinkedIn cuts of animations.
- Always commit and push finished work.

## Content
- Every fact must be fact-checked, with sources noted in the episode file.
- Scripts must sound human, not AI: no rhetorical Q&A, no stacked fragments, no repeated words or phrases.
- Every voice-over script goes through the li-human skill (linkedin-agent plugin): run `humanize.py` then `detect.py`, rewrite flagged lines by hand, and aim for PASS (70+, no check below 55). Flow when read aloud comes first: short, linear sentences, one idea each, no nested clauses or tongue-twisters, and the opening must set up the whole story. Never trade flow for a higher score. Never add made-up numbers or names to raise the score; any detail added must be fact-checked. Show the user the cleaned script with its score, and say these are local heuristics, not GPTZero or similar.
- Captions are burned into the video, word for word from the user's script (not subheadings), so it reads without audio. Where a word was mispronounced in the voice-over, show the intended word.
- Post captions (Instagram/TikTok): never use Adam's name, and don't spell out the story. One short, understated line, then hashtags and the required disclaimer and credits.

## Look
- Clean, uncluttered, crisp, cinematic. No flat or amateur-looking visuals.
- No yellow, gold or pink in the palette (exceptions: official logos, authentic real-world colours such as TfL yellow readers).
- Official logos only, used nominatively with a disclaimer. Logos must never show square or white edges: give them real rounded geometry.
- No recreations of copyrighted game art.

## Voice-overs (top priority)
- Every voice-over must be smooth and crisp: remove all heavy or deep breathing, saliva and mouth noises, and long silences. Low background music may be used to mask anything faint.
- Pipeline: `scripts/tube_vo/` (clean, VAD, gap rules, polish chain, loudnorm to -16 LUFS / -1.5 dBTP; Whisper word timing for captions).

## Rendering
- Heavy Blender shots render on the user's Mac mini (Apple M4 GPU, Cycles/Metal), one at a time to avoid GPU out-of-memory; clips come back via the `china-renders` style branch.
- Clean up `/tmp/remotion-webpack-bundle-*` after Remotion renders.
