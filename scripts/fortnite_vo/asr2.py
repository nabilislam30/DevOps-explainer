import whisper, json, sys
m = whisper.load_model("small.en")
prompt = "Adam, Fortnite, Battle Bus, Epic, AWS, Amazon data centre, autoscaling, Super Bowl weekend, 3.4 million, lobbies."
for n in sys.argv[1:]:
    r = m.transcribe(f"{n}16.wav", language="en", word_timestamps=True, initial_prompt=prompt, temperature=0, condition_on_previous_text=False)
    words = [{"w": w["word"], "s": round(w["start"], 3), "e": round(w["end"], 3)} for seg in r["segments"] for w in seg["words"]]
    json.dump(words, open(f"{n}_words.json", "w"), indent=0)
    print("==", n); 
    for seg in r["segments"]: print(f'{seg["start"]:7.2f}-{seg["end"]:7.2f} {seg["text"]}')
