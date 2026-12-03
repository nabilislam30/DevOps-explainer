# Kubernetes Explained (teaching series)

Everything Kubernetes in this project lives in this section, from the IRSA explainer to the autoscaling lesson.
This series is **separate from CASE FILES**: it is a teaching series, not case studies.

---

## Episodes

| # | Lesson | Format | Length | Status | Video |
|---|---|---|---|---|---|
| 01 | **Autoscaling: HPA & Cluster Autoscaler**, told through John Lewis getting ready for traffic spikes | 9:16 · 1080×1920 · 30fps · Royal Indigo | 1:44 | ✅ Final | `out/kubernetes-explained/K8sExplained-01-Autoscaling.mp4` |
| 02 | **IRSA: IAM Roles for Service Accounts** (static keys → OIDC trust → STS temporary credentials → cloud parity) | 16:9 · 1920×1080 · 60fps · space navy | 0:22.5 | ⚠️ Needs rework into a real-life case study like #01 (see BRIEF) | `out/kubernetes-explained/K8sExplained-02-IRSA.mp4` |

Notes for each episode:
- **01 Autoscaling:** [`01-autoscaling/SCRIPT.md`](01-autoscaling/SCRIPT.md) holds the voice-over script, timings and sources. [`01-autoscaling/FACTS-earlier-versions.md`](01-autoscaling/FACTS-earlier-versions.md) is the verified fact sheet from the earlier versions.
- **02 IRSA:** [`02-irsa/BRIEF.md`](02-irsa/BRIEF.md) holds the original brief, the scene breakdown and the design decisions.

---

## Series rules (from your feedback)

**Story and script**
- **Every lesson is a real-life case study, like #01 John Lewis.** The shape is:
  - a real company and the real problem it hit;
  - what caused it, in Kubernetes terms;
  - how they fixed it;
  - the lesson for the viewer.
  The story should come from the company's own engineering blog, case study or conference talk.
- **Practical, not theoretical.** Teach the concept through the story. No glossary lectures and no formulas for their own sake.
- **Real examples are UK ones** where possible, using current events. For example, Black Friday is **2026**, not older years.
- **Every fact is sourced** from official docs, engineering blogs or reputable articles. That covers commands, terms and numbers. Nothing is AI-made, and any unverified number is left out.
- **No quotations on screen.** There are no blog or company quote cards. Sources go in the script document, for the description or a pinned comment.
- **Human voice-over:** hook → beginning → middle → end. Short, natural sentences with no tongue twisters ("John Lewis load tested" was rewritten for this reason). Ask questions where natural ("So what was the fix?").

**Format and pacing**
- **Simple for every level.** No "Mid-level" or "Senior" tier labels.
- **Relaxed pace:** captions match the narration word for word and stay up long enough to read comfortably, so you never have to rush to keep up.
- **Length:** at most 2 minutes, 9:16 vertical.

**Look**
- **Palette:** Royal Indigo. No yellow or gold.
- **Branding:** the HUD reads "KUBERNETES EXPLAINED", and each lesson ends with the follow card ("FOLLOW FOR MORE KUBERNETES LESSONS", tagline "Kubernetes Explained").
- **Icons:** flat cloud-diagram tiles. Pods are Kubernetes-blue heptagons (from the IRSA icon-style choice: style A).

---

## Where everything lives

| What | Where |
|---|---|
| Lesson code | `src/episodes/k8s/` |
| · #01 Autoscaling | `src/episodes/k8s/ep01-autoscaling/` (`AutoscalingStory.tsx` + `scenes/`: Hook, ClusterIntro, ProblemFix, Lesson, common) |
| · #02 IRSA | `src/episodes/k8s/ep02-irsa/` (`IrsaExplainer.tsx`, S1–S4 scenes, `Tiles.tsx`, `Art.tsx`, `IconStyles.tsx`) |
| · Shared Pod icon (`MiniPod`, `K8S_BLUE`) | `src/episodes/k8s/shared/Cluster.tsx` |
| · Retired versions | `src/episodes/k8s/retired/` (`autoscaling-v1/` = 2:00 step-by-step version, `casefile005/` = the first attempt as a case study) |
| Remotion Studio | folder **Kubernetes-Explained**: `K8sExplained-01-Autoscaling`, `K8sExplained-02-IRSA`, `K8sExplained-02-IRSA-IconStyles`, plus the subfolder **Kubernetes-Explained-Retired** |
| Finished videos (in the repo) | `videos/kubernetes-explained/` |
| Fresh renders | `out/kubernetes-explained/` (old versions in `retired/`, palette boards in `palettes/`) |
| Scripts and facts | this folder: `kubernetes-explained/` |

### Render
Every Kubernetes Explained lesson:
```bash
node scripts/render.mjs k8s
```
One lesson:
```bash
node scripts/render.mjs K8sExplained-01-Autoscaling
```
In this cloud session, prefix the command with `REMOTION_BROWSER=/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell`.

---

## How we got here (history of this session's Kubernetes work)

1. **IRSA explainer.** You gave a full brief: a 60fps 1920×1080 Kurzgesagt-style composition in 4 sequences (static keys → IRSA config → STS token exchange → cloud parity). It was built as specified.
   - Feedback: *"not a fan of the imaging especially the pods and aws."* I made an icon-style comparison board (`K8sExplained-02-IRSA-IconStyles`) and you picked **style A, cloud-diagram tiles**.
2. **HPA + Cluster Autoscaler, first attempt (CASE FILE #005 "Black Friday vs. Kubernetes").** Built with a fictional store and US Black Friday numbers.
   - You asked for other palettes (no yellow or gold) and chose **Royal Indigo**.
   - Feedback: nothing was properly explained, it felt AI-made, and **"this is not a case study. It is a Kubernetes series."** It was retired and the **Kubernetes Explained** series was created: 9:16, all levels, UK examples.
3. **Lesson v1 (2:00, step by step):** glossary, HPA formula, `kubectl autoscale`, Pending Pods, Cluster Autoscaler, plus Mid/Senior callouts.
   - Feedback: no tier labels, too slow, script too long, needs more animation, Black Friday 2026 only, shouldn't have to read fast.
4. **Lesson v2 (one continuous animated cluster):** this was still theory-led.
   - Feedback: *"I just want a story arc, a real world example that shows practicality not anything theoretical"*. You also asked whether the example wording came from articles. It didn't (the numbers were mine), so it was dropped.
5. **Final: the John Lewis story.** Taken from John Lewis's own engineering posts on the Google Cloud blog:
   - In load tests, some services burst to several hundred Pods, more than they had Nodes.
   - New Nodes take minutes to add, so scaling slowed.
   - The cause was a rule allowing one copy per Node; they fixed it with topology spread constraints.
   - You approved the script with **no quotations on screen**, then reworded three lines:
     - "Let's look at John Lewis as an example."
     - "When John Lewis tested their site under heavy traffic, some services grew to several hundred Pods."
     - "So what was the fix?"

---

## Verified facts bank (reuse in future lessons)

All checked against primary sources during this work.

**Horizontal Pod Autoscaler (HPA)** ([Kubernetes docs: HPA](https://kubernetes.io/docs/concepts/workloads/autoscaling/horizontal-pod-autoscale/))
- Checks metrics every **15s** by default.
- The formula is `desiredReplicas = ceil[currentReplicas × currentMetricValue / desiredMetricValue]`.
- The default tolerance is **10%**, and the scale-down stabilisation window is **5 min**.
- CPU utilisation targets need Pod CPU **requests**, and the metrics come from **Metrics Server** (`metrics.k8s.io`).
- `kubectl autoscale deployment <name> --cpu=50% --min=2 --max=20`. The `--cpu` and `--memory` flags arrived in **kubectl 1.34**; older versions use `--cpu-percent` (now deprecated).
- In `kubectl get hpa`, the columns are NAME, REFERENCE, TARGETS, MINPODS, MAXPODS, REPLICAS and AGE, and targets are shown like `cpu: 90%/50%`.

**Scheduling**
- A Pod that won't fit stays **Pending** with a `FailedScheduling` event, for example `0/2 nodes are available: insufficient cpu`.
- CPU units: `1000m` = 1 core.

**Cluster Autoscaler (CA)** ([CA FAQ](https://github.com/kubernetes/autoscaler/blob/master/cluster-autoscaler/FAQ.md))
- Looks for unschedulable Pods every **10s**, and adds Nodes through node groups (on AWS, EC2 Auto Scaling Groups).
- A new Node takes about **3–4 min** on Google Cloud, and HPA plus CA together usually take about 5 min.
- Removes Nodes that are under **50%** requested and unneeded for **10 min**.
- The FAQ's HPA timing section (30s / 3 min) is out of date, so use the HPA docs instead.

**Node autoscalers**
- **Karpenter** and **Cluster Autoscaler** are the two Node autoscalers sponsored by SIG Autoscaling ([Kubernetes docs: Node autoscaling](https://kubernetes.io/docs/concepts/cluster-administration/node-autoscaling/)).

**Pod placement fields** (both are real Pod spec fields)
- `affinity.podAntiAffinity`: [Kubernetes docs: Assigning Pods to Nodes](https://kubernetes.io/docs/concepts/scheduling-eviction/assign-pod-node/).
- `topologySpreadConstraints` (with `maxSkew`): [Kubernetes docs: Pod Topology Spread Constraints](https://kubernetes.io/docs/concepts/scheduling-eviction/topology-spread-constraints/).

**UK Black Friday 2026**
- **£1.3bn** was spent online in the UK on 27 Nov 2026, the biggest online spending day Adobe has recorded in the UK (via Retail Week and ShopAppy).
- Barclays saw transaction volume **47.1%** above an average day. Do **not** use "158%", which couldn't be verified.

**John Lewis** ([Google Cloud blog part 1](https://cloud.google.com/blog/products/application-development/simplifying-platform-engineering-at-john-lewis-part-one), [part 2](https://cloud.google.com/blog/products/application-development/simplifying-platform-engineering-at-john-lewis-part-two))
- The e-commerce platform runs on Google Kubernetes Engine.
- In load tests, workloads burst to several hundred Pods, more than the usual Node count. That forced new Nodes, giving slower Pod autoscaling and poor bin-packing.
- The cause: default anti-affinity rules allowed one replica per Node. The fix: topology spread constraints, applied with no work needed from the tenant teams.

### Research tips (this cloud environment)
- kubernetes.io, aws.amazon.com and github.com web pages are blocked here.
- `raw.githubusercontent.com` works, so read the Kubernetes docs from `kubernetes/website/main/content/en/docs/...`.
- Google Cloud blog pages load with `curl -sL`.
