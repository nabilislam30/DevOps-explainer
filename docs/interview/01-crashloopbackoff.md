# Interview Questions #01: "A pod is stuck in CrashLoopBackOff. What do you do?"

Status (28 Dec 2026): pilot rendered **without a voice-over**. The captions are the script below, word for word, on
estimated timings (about 2.8 words a second). The face-cam intro and outro are labelled placeholder cards (3 s each).

- Video: `videos/interview-questions/Interview01-CrashLoopBackOff-Pilot-NoVoice-InstagramTikTok.mp4` (44.8 s, 1080x1920)
- Composition: `Interview-01-CrashLoopBackOff` (`src/episodes/interview/crashloop/CrashLoopEpisode.tsx`)
- Timings: `scripts/interview/crashloop_est_timing.py` → `src/episodes/interview/crashloop/vo.ts`
- Sound bed: `scripts/interview/crashloop_score.py` → `public/audio/iq_crashloop_bed.wav`
- Preview stills: `node scripts/interview/stills.mjs Interview-01-CrashLoopBackOff <outDir> <frame> ...`

## Template (reuse for the next questions)

`src/episodes/interview/`:
- `theme.ts`: palette (graphite, cyan key light, signal red, mint; no yellow, gold or pink), easing helpers.
- `Stage.tsx`: `Shot` camera rig (keyframed focus/scale/roll, handheld drift, shake, whip-pan cuts with motion blur),
  `Atmosphere` (haze, beam, dust), `Finish` (animated grain + vignette), `glass` panel style.
- `InterviewRoom.tsx`: the room (blinds and light, ticking wall clock, empty chair, desk, question sheet, steaming cup)
  with layer parallax.
- `Cards.tsx`: `QuestionCard`, `TestingCard`, `WrongAnswer` (strike + X + burst), `Takeaway`, `FaceCamSlot`
  (placeholder now; pass `src="facecam/intro.mp4"` once the user films it), `LogoChip`.
- `Terminal.tsx`: typed commands, streaming output, timed highlight pills, always badged EXAMPLE OUTPUT.
- `Captions.tsx`: word-for-word burned-in captions from a `vo.ts`.
Reused: `src/episodes/whatsapp/fx.tsx` (`LightLeak`, `Burst`).

A new question = a script, a timing file (copy `crashloop_est_timing.py`), and one or two scene components.

To add the voice-over: run it through `scripts/tube_vo/` (clean, VAD, gap rules, polish, loudnorm -16 LUFS / -1.5 dBTP),
replace `crashloop/vo.ts` with the Whisper word timings (frame 0 = after the intro slot), re-run the score script, and
remix the bed about 14 dB under the voice. If a word is mispronounced, keep the intended word in `vo.ts`.

## Script (li-human PASS)

li-human (`humanize.py`, then `detect.py`): **75.0 PASS** (burstiness 60.8, specificity 77.5, slop 100,
fingerprint 100, voice 83.8). humanize.py found nothing to strip; burstiness and specificity were raised by hand over
three drafts (68.7 REVIEW → 75.0), with real figures from the docs only. Local heuristics, not GPTZero or similar.

The interviewer asks what you'd do with a pod stuck in CrashLoopBackOff.

They're checking how you debug, not what you've memorised.

That status means the container keeps exiting, and Kubernetes waits longer before each restart, from 10 seconds up to 5 minutes.

Start with kubectl describe pod. Exit code 137 and OOMKilled mean it hit its memory limit.

Then kubectl logs --previous shows you the last crash.

You might also find an app that dies on start, a missing Secret or env var, or a failing liveness probe.

Deleting the pod won't help. The new one comes from the same spec.

Read the evidence, then fix one thing.

(Spoken: "kubectl logs dash dash previous". On screen the caption keeps `--previous`.)

## Fact check (kubernetes/website, main @ 9a877df, read 28 Dec 2026)

kubernetes.io is blocked in this environment, so the pages were read from the docs source on GitHub
(https://github.com/kubernetes/website, `content/en/docs/...`). Published URLs given for each.

- A: Pod Lifecycle, https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/
- B: Debug Running Pods, https://kubernetes.io/docs/tasks/debug/debug-application/debug-running-pod/
- C: Assign Memory Resources to Containers and Pods, https://kubernetes.io/docs/tasks/configure-pod-container/assign-memory-resource/
- D: Configure Liveness, Readiness and Startup Probes, https://kubernetes.io/docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes/
- E: ReplicaSet, https://kubernetes.io/docs/concepts/workloads/controllers/replicaset/

| Line / on-screen | Source wording |
|---|---|
| CrashLoopBackOff = the container keeps exiting and is restarted | A: "a container in the Pod fails to start properly and then continually tries and fails in a loop"; "the backoff delay mechanism is currently in effect for a given container that is in a crash loop, failing and restarting repeatedly." |
| Kubernetes (the kubelet) waits longer before each restart, 10 s up to 5 min; on screen 10s → 20s → 40s … capped at 5 min | A: "the kubelet restarts them with an exponential backoff delay (10s, 20s, 40s, …), that is capped at 300 seconds (5 minutes)." (80 s and 160 s on the to-scale bar are the same doubling. Newer feature gates can change these defaults; not mentioned.) |
| kubectl describe pod: events, last state, exit code, reason | A: "Inspect events: Use `kubectl describe pod <name-of-pod>` to see events for the Pod". B shows the describe layout: "State: Waiting / Reason: CrashLoopBackOff / Last State: Terminated / Reason: Error / Exit Code: 1". |
| Exit code 137 and OOMKilled mean it hit its memory limit | C: a container allocating past its 100 MiB limit; "the Container was killed because it is out of memory (OOM)": `exitCode: 137`, `reason: OOMKilled`; "the Container is killed, restarted, killed again". |
| Event "Back-off restarting failed container" | C: `Warning BackOff   Back-off restarting failed container` |
| kubectl logs --previous shows the last crash | B: "If your container has previously crashed, you can access the previous container's crash log with: `kubectl logs ${POD_NAME} -c ${CONTAINER_NAME} --previous`" |
| app dies on start; missing Secret or env var; failing liveness probe; memory | A, causes of CrashLoopBackOff: "Application errors that cause the container to exit", "Configuration errors, such as incorrect environment variables or missing configuration files", "Resource constraints, where the container might not have enough memory", "Container liveness probes or startup probes returning a Failure result". |
| Liveness clue on screen: "Events: failed liveness probe, will be restarted" | D: "Container liveness failed liveness probe, will be restarted"; "the kubelet kills the container and restarts it." |
| Deleting the pod won't help; the new one comes from the same spec | E: "When a ReplicaSet needs to create new Pods, it uses its Pod template." The replacement gets the same spec, so the same fault. (Applies to Pods owned by a controller such as a Deployment, the usual case; a bare Pod would just be gone.) |
| "Read the evidence, then fix one thing" | Editorial; follows A's order: logs, events, configuration, resource limits, then the app. |

Example output: pod name, timestamps, app log lines, 256Mi limit and restart count are invented for the example and
labelled EXAMPLE OUTPUT on screen. Field layout follows B and C.

## Post caption (Instagram / TikTok)

Interviewers care about the order you check things in.

#kubernetes #devops #sre #k8s #techinterview #cloudnative #devwithnabil

Kubernetes and the Kubernetes logo are registered trademarks of The Linux Foundation, shown only to identify the
project. Not affiliated with or endorsed by The Linux Foundation or the CNCF. Terminal output is an example. Facts from
the official Kubernetes documentation (kubernetes.io).
