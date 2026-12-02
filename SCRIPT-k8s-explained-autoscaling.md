# Kubernetes Explained · Autoscaling: HPA & Cluster Autoscaler
**Format:** 9:16 vertical · **Length:** 2:00 exactly (including the 3.5s follow card) · **Audience:** all levels (beginner core + marked Mid-level / Senior callouts)
**Rule:** every fact, term, command and output below is sourced (see Sources). The real-world examples are UK.

---

## Timing (record to these marks)

| Step | Starts | Ends | On-screen heading |
|---|---|---|---|
| 1 | 0:00 | 0:13.5 | Why Black Friday breaks websites |
| 2 | 0:13.5 | 0:33 | 4 words to know first |
| 3 | 0:33 | 0:58.5 | How the HPA decides |
| 4 | 0:58.5 | 1:08 | Set it up in one command |
| 5 | 1:08 | 1:20 | Why Pods get stuck |
| 6 | 1:20 | 1:40.5 | Adding machines: the Cluster Autoscaler |
| 7 | 1:40.5 | 1:56.5 | Putting it together |
| — | 1:56.5 | 2:00 | Follow card (no voice-over) |

---

## Narration (for recording, ~320 words)

**Step 1 · Why Black Friday breaks websites** *(0:00)*
Black Friday 2014. Argos, Tesco, Currys and Boots buckled under the traffic. Some shoppers queued online for up to an hour. Last week, the UK spent about £1.3 billion online in one day. How do sites survive that? On Kubernetes: autoscaling.

**Step 2 · 4 words to know first** *(0:13.5)*
First, four words. A Pod is the smallest thing Kubernetes runs: one copy of your app. A Node is the machine Pods run on, usually a virtual machine. A Deployment keeps a set of identical Pods running. And a CPU request is how much processor a Pod asks for, in millicores: a thousand is one core, so 500m is half a core.

**Step 3 · How the HPA decides** *(0:33)*
Now the Horizontal Pod Autoscaler, or HPA. Horizontal means more copies of your Pod, not a bigger one. Every 15 seconds, it reads the average CPU from Metrics Server, as a percentage of each Pod's request. Then one sum: current Pods, times current usage, divided by your target, rounded up. Two Pods at 90 percent with a 50 percent target is 3.6. Round up: four Pods.

**Step 4 · Set it up in one command** *(0:58.5)*
To set it up: kubectl autoscale, your deployment, a CPU target, a minimum and a maximum.

**Step 5 · Why Pods get stuck** *(1:08)*
But Pods need room. The scheduler picks a Node for every new Pod. When every Node is full, new Pods wait in Pending: insufficient CPU. HPA can add Pods. It can't add Nodes.

**Step 6 · Adding machines: the Cluster Autoscaler** *(1:20)*
That's the Cluster Autoscaler's job. Every 10 seconds it looks for Pending Pods. If a new Node would fit them, it asks your cloud to add one to a node group, a set of identical machines, like an Auto Scaling group on AWS. That takes minutes, not seconds: about three to four on Google Cloud. When traffic drops, Nodes under half used for ten minutes are removed.

**Step 7 · Putting it together** *(1:40.5)*
From spike to new Pods running usually takes about five minutes. John Lewis saw this load testing johnlewis.com: workloads burst to hundreds of Pods, more than they had Nodes, and new Nodes slowed their autoscaling. So: HPA adds Pods. Cluster Autoscaler adds Nodes. Load test before Black Friday, not during it.

*(Say "kubectl" however your audience does: "cube control" or "cube C-T-L".)*

---

## On screen (no voice-over needed)
- **Step 1:** "28 Nov 2014 · UK Black Friday"; browser cards for Argos / Tesco / Currys / Boots (screens recreated) · "Online queues of up to an hour" · "£1.3bn · the UK's biggest online spending day on record (Adobe)"
- **Step 2:** glossary cards: Pod · Node · Deployment · CPU request (`1000m = 1 core · 500m = ½ core`, `resources.requests.cpu: 500m`)
- **Step 3:** Horizontal vs Vertical panels · "HPA = Horizontal Pod Autoscaler" · loop Pods → Metrics Server → HPA (every 15s) → Deployment · CPU gauge (90% vs 50% target; "90% of a 500m request ≈ 450m in use") · worked formula `⌈ 2 × 90% ÷ 50% ⌉ = ⌈ 3.6 ⌉ = 4 Pods`
  - **Mid-level:** No CPU request set? HPA can't calculate CPU utilisation for that Pod, so it won't scale on CPU.
  - **Senior:** Changes within 10% are ignored (tolerance). Scaling down waits 5 min (stabilisation window).
- **Step 4:** `kubectl autoscale deployment shop --cpu=50% --min=2 --max=20`, each part explained · "kubectl 1.34+ · older versions: --cpu-percent=50"
- **Step 5:** kube-scheduler · two full Nodes · two Pending Pods · `Warning FailedScheduling default-scheduler · 0/2 nodes available: insufficient cpu` = no Node has enough CPU left for this Pod's request
- **Step 6:** Cluster Autoscaler panel (every 10s → found 2 Pending → ask the cloud) · node group = identical machines (AWS: Auto Scaling group) · "minutes, not seconds (≈3–4 on Google Cloud)" · node-3 joins, Pods run · "when traffic drops: under 50% requested for 10 min → removed"
  - **Senior:** CA counts Pod requests, not real CPU usage. The other node autoscaler backed by SIG Autoscaling: Karpenter.
- **Step 7:** timeline Traffic spikes → HPA adds Pods → Pending → CA adds a Node → Running (≈5 min) · John Lewis quote (Google Cloud blog) · recap

---

## Sources
- UK 2014: [The Drum](https://www.thedrum.com/news/2014/11/28/argos-tesco-currys-boots-buckle-under-weight-black-friday-demand) · [ITPro](https://www.itpro.com/strategy/23626/black-friday-deals-cause-online-meltdown-in-uk) · [HuffPost UK](https://huffingtonpost.co.uk/amp/entry/black-friday-2014-websites-crash_n_6235278)
- UK 2026: [Retail Week (Adobe data)](https://www.retail-week.com/data/black-friday-weekend-online-spending-hits-record-4-12bn/7052766.article) · [ShopAppy](https://shopappy.com/news/industry-news/black-friday-2026-uk-online-record-footfall)
- Kubernetes docs: [Pods](https://kubernetes.io/docs/concepts/workloads/pods/) · [Nodes](https://kubernetes.io/docs/concepts/architecture/nodes/) · [Deployments](https://kubernetes.io/docs/concepts/workloads/controllers/deployment/) · [Resource management (CPU units, requests, FailedScheduling)](https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/) · [Horizontal Pod Autoscaling](https://kubernetes.io/docs/concepts/workloads/autoscaling/horizontal-pod-autoscale/) · [HPA walkthrough](https://kubernetes.io/docs/tasks/run-application/horizontal-pod-autoscale-walkthrough/) · [kube-scheduler](https://kubernetes.io/docs/concepts/scheduling-eviction/kube-scheduler/) · [Pod lifecycle](https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/) · [Node autoscaling](https://kubernetes.io/docs/concepts/cluster-administration/node-autoscaling/)
- [Kubernetes v1.34 changelog (`--cpu` flag)](https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.34.md)
- [Cluster Autoscaler FAQ](https://github.com/kubernetes/autoscaler/blob/master/cluster-autoscaler/FAQ.md) · [CA on AWS (Auto Scaling Groups)](https://github.com/kubernetes/autoscaler/blob/master/cluster-autoscaler/cloudprovider/aws/README.md)
- [Google Cloud blog: Simplifying platform engineering at John Lewis, part two](https://cloud.google.com/blog/products/application-development/simplifying-platform-engineering-at-john-lewis-part-two)
