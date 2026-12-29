# Kubernetes Interview Questions · Part 1 · Season 1 · Ep 1: "Five phases"

**Question:** "What phases can a pod be in?"

Status (29 Dec 2026): rendered **without a voice-over**. The captions are the script below, word for word, on estimated
timings (about 2.8 words a second). The face-cam intro and outro are labelled 3 s placeholder cards.

- Video: `videos/interview-questions/K8s01-PodPhases-NoVoice-InstagramTikTok.mp4` (43.6 s, 1080x1920)
- Composition: `Interview-K8s01-PodPhases` (`src/episodes/interview/k8s01/PodPhasesEpisode.tsx`)
- Timings: `scripts/interview/k8s01_est_timing.py` → `src/episodes/interview/k8s01/vo.ts`
- Sound bed: `scripts/interview/k8s01_score.py` → `public/audio/iq_k8s01_bed.wav`
- Series plan: `docs/interview/kubernetes-series-plan.md`. Corner tag: `K8S · PART 1 · S1 · EP 1`. Wall clock: 22:00.

## Beats
1. Face-cam intro slot (3 s).
2. Clock close-up (22:00), pull back into the room. Question card: "What **phases** can a pod be in?"
3. What they're really testing: ~~What kubectl prints~~ → **The data model**.
4. Phase map: "POD PHASES · 5". Five cards pop in, dim, and each lights up as it's named:
   - **Pending:** the pod tile waits ("waiting for a node…"), then "pulling image" fills up.
   - **Running:** the tile slides down and spins. A tag reads "still Running while it restarts".
   - **Succeeded / Failed:** the pod branches into a green ✓ and a red ✕.
   - **Unknown:** a dashed card and a flickering node icon with a red cross.
5. Wrong answer: "CrashLoopBackOff is a phase" struck out. Terminal (EXAMPLE OUTPUT):
   - `kubectl get pod` shows STATUS `CrashLoopBackOff`.
   - `kubectl get pod … -o jsonpath='{.status.phase}'` prints `Running`.
   - Two chips: STATUS = what kubectl displays; `.status.phase` = what the API stores.
6. Takeaway: STATUS · FOR YOU (CrashLoopBackOff, Terminating) vs PHASE · STORED (the five), then "Status is for you. Phase
   is what Kubernetes stores."
7. Face-cam outro slot (3 s) with the trademark disclaimer.

## Script (li-human PASS)

li-human (`humanize.py`, then `detect.py`): **73.4 PASS** (burstiness 79.7, specificity 59.5, slop 100,
fingerprint 100, voice 74.2). humanize.py found nothing to strip. Five drafts:
- **v1, 59.6 REVIEW:** sentences too even.
- **v2, 72.4 PASS:** too long at 111 words.
- **v3, 68.2:** trimmed, but burstiness dropped.
- **v4, 74.6 PASS:** passed, but its Unknown line ("a lost node") was looser than the docs.
- **v5, 73.4 PASS:** the docs-accurate Unknown line ("can't be reached"), chosen over the slightly higher v4.

These are local heuristics, not GPTZero or similar.

The interviewer asks what phases a pod can be in.

They're checking you know the Kubernetes data model, not just kubectl.

There are 5.

Pending means the cluster has accepted the pod, but it isn't set up yet, maybe because it's waiting for a node or still pulling images.

In Running, it's on a node with a container up or restarting.

Succeeded and Failed mean every container has stopped, cleanly or not.

Unknown usually means the node can't be reached.

You won't find CrashLoopBackOff there.

That's just what kubectl shows under STATUS, and the pod is still Running.

Status is for you. Phase is what Kubernetes stores.

## Fact check (kubernetes/website, main @ 9a877df, read 29 Dec 2026)

kubernetes.io is blocked in this environment, so I read the docs source on GitHub:
- A: Pod Lifecycle, `content/en/docs/concepts/workloads/pods/pod-lifecycle.md`
  (https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/)

| Line / on-screen | Source wording |
|---|---|
| There are 5 phases | A, "Here are the possible values for `phase`": `Pending`, `Running`, `Succeeded`, `Failed`, `Unknown`. Also: "The number and meanings of Pod phase values are tightly guarded." |
| Pending: accepted but not set up yet; waiting for a node or pulling images | A: "The Pod has been accepted by the Kubernetes cluster, but one or more of the containers has not been set up and made ready to run. This includes time a Pod spends waiting to be scheduled as well as the time spent downloading container images over the network." |
| Running: on a node, a container up or restarting | A: "The Pod has been bound to a node, and all of the containers have been created. At least one container is still running, or is in the process of starting or restarting." |
| Succeeded and Failed: every container stopped, cleanly or not | A: Succeeded: "All containers in the Pod have terminated in success, and will not be restarted." Failed: "All containers in the Pod have terminated, and at least one container has terminated in failure … and is not set for automatic restarting." |
| Unknown usually means the node can't be reached | A: "For some reason the state of the Pod could not be obtained. This phase typically occurs due to an error in communicating with the node where the Pod should be running." |
| CrashLoopBackOff isn't a phase; it's what kubectl shows under STATUS | A (note): "When a pod is failing to start repeatedly, `CrashLoopBackOff` may appear in the `Status` field of some kubectl commands … Make sure not to confuse _Status_, a kubectl display field for user intuition, with the pod's `phase`." |
| …and the pod is still Running | A, Running: "or is in the process of starting or restarting". Failed needs the container to be "not set for automatic restarting", so a restarting container keeps the pod in Running. |
| Status is for you. Phase is what Kubernetes stores. | A (note): Status is "a kubectl display field for user intuition"; "Pod phase is an explicit part of the Kubernetes data model and of the Pod API". |
| On screen: Terminating as a STATUS | A (note): "when a pod is being deleted, `Terminating` may appear in the `Status` field of some kubectl commands." |
| On screen: `kubectl get pod … -o jsonpath='{.status.phase}'` prints Running | The phase lives in the Pod's `status.phase` field (A: "A Pod's `status` field is a PodStatus object, which has a `phase` field"). The command is standard kubectl JSONPath output. |

Example output: the pod name, restart count and age are invented and labelled EXAMPLE OUTPUT on screen. The column
layout follows the `kubectl get pods` example in A ("NAME READY STATUS RESTARTS AGE"; the docs' example adds a
NAMESPACE column because it lists every namespace).

## Post caption (Instagram / TikTok)

The STATUS column isn't the whole story.

#kubernetes #devops #k8s #techinterview #cloudnative #sre #devwithnabil

Kubernetes and the Kubernetes logo are registered trademarks of The Linux Foundation, shown only to identify the
project. Not affiliated with or endorsed by The Linux Foundation or the CNCF. Terminal output is an example. Facts from
the official Kubernetes documentation (kubernetes.io).
