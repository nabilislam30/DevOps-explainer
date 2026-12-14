import whisper, json
m = whisper.load_model("small.en")
prompt = "Adam, 37p, payday, Istanbul, Heathrow, Terminals 2 and 3, Elizabeth line, TfL, deny list, Ealing Broadway, Central line, Shepherd's Bush, batch processing."
r = m.transcribe("raw16.wav", language="en", word_timestamps=True, initial_prompt=prompt, temperature=0, condition_on_previous_text=False)
words = [{"w": w["word"], "s": round(w["start"], 3), "e": round(w["end"], 3)} for seg in r["segments"] for w in seg["words"]]
json.dump(words, open("words.json", "w"), indent=0)
print(r["text"])
