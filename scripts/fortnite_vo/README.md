# Voice-over pass (written for Fortnite #009; reuse it for China #010)

Run these from a working folder that holds the recordings, not from the repo.

1. `asr2.py main pick`: Whisper small.en word timings for `main16.wav` and `pick16.wav` (16 kHz mono copies). Edit the
   `prompt` to the episode's names. Writes `<take>_words.json` and prints the transcript.
2. `fnvo.py`: webrtcvad speech regions, then edge trims (lip smacks, inhales), then gap rules (0.34 s if the original
   gap was over 0.9 s, 0.22 s if over 0.45 s, else 0.12 s), split into sections. A pickup take is tone-matched
   (linear-phase EQ from Welch spectra, plus level) and replaces the main take from its splice point.
   **Hard-coded for Fortnite:** section boundaries `B` are Whisper word indices, plus the pickup splice point. Set
   both for the new script.
3. `build_vo.py`: lays the sections on the video clock (`ORDER`, `GAP`), polishes the result (highpass 80, deesser,
   acompressor 2.5:1, adeclick, loudnorm -16 LUFS / -1.5 dBTP), and writes `public/audio/<ep>_vo.wav` and
   `src/episodes/<ep>/vo.ts` (`VO_START`, `VO_END`, `VO_CHUNKS`, `VO_WORDS`). `FIX` maps misheard words to the
   intended ones, because captions must match the script.

Then re-time the episode as `src/episodes/fortnite/FortniteCinematic.tsx` does: each section window starts at
`VO_START - 6`, labels land on `wf(section, word)`, and captions use `TopCaptions ... top={200} plate`.

China #010 (done 18 Dec 2026): `china_asr.py`, `china_sections.py` and `china_build_vo.py` are the versions used
for the conversational re-record (sections hook, spin, wall, dns, sni, rst, fet, recap, end; no pickup take). Run them
from a working folder holding `main_dc.wav` (48 kHz float, 40 Hz high-pass) and `main16.wav` (16 kHz mono).
`src/episodes/china/ChinaCinematic.tsx` maps ranges of the Blender shots onto spoken words, so the picture follows the voice.
