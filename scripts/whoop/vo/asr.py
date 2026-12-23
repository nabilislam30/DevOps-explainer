import json, sys
from faster_whisper import WhisperModel
m = WhisperModel("small.en", device="cpu", compute_type="int8")
prompt = "Adam, WHOOP, HRV, heart rate variability, resting heart rate, Recovery, fourteen-day baseline, moving house, 2am."
segs, info = m.transcribe(sys.argv[1], language="en", word_timestamps=True, initial_prompt=prompt, temperature=0, condition_on_previous_text=False, vad_filter=False)
words = []
text = []
for s in segs:
    text.append(s.text)
    for w in s.words:
        words.append({"w": w.word.strip(), "s": round(w.start, 3), "e": round(w.end, 3), "p": round(w.probability, 2)})
json.dump(words, open(sys.argv[2], "w"), indent=0)
print(" ".join(text))
