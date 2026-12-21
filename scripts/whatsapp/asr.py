import whisper, json
m = whisper.load_model("small.en")
prompt = "Adam, BMW M4, WhatsApp, Just got my first car!, one grey tick, two grey ticks, flight mode, encrypted, 30 days, read receipts, end-to-end encryption."
r = m.transcribe("main16.wav", language="en", word_timestamps=True, initial_prompt=prompt, temperature=0, condition_on_previous_text=False)
words = [{"w": w["word"], "s": round(w["start"], 3), "e": round(w["end"], 3)} for seg in r["segments"] for w in seg["words"]]
json.dump(words, open("main_words.json", "w"), indent=0)
for seg in r["segments"]: print(f'{seg["start"]:7.2f}-{seg["end"]:7.2f} {seg["text"]}')
