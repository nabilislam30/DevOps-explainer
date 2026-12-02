# Kubernetes Explained · Autoscaling: HPA & Cluster Autoscaler
### The story: how John Lewis got johnlewis.com ready for traffic spikes

**Format:** 9:16 vertical · **Length:** 1:44 (including the 3.5s follow card) · **Audience:** all levels
**Style:** one real UK story, told practically. Captions on screen match the narration. There are no quote cards on screen; sources are listed at the bottom (for the description or pinned comment).

---

## Timing (record to these marks)

| Chapter | Starts | Ends | On screen |
|---|---|---|---|
| 1 · The spike | 0:00 | 0:16 | Black Friday 27 Nov 2026 calendar, £1.3bn counter, johnlewis.com and its visitors |
| 2 · The setup | 0:16 | 0:29 | johnlewis.com runs on a Kubernetes cluster (Google Cloud) · 3 Nodes · 1 Pod each · "Pod / Node" cards |
| 3 · Scaling up | 0:29 | 0:44 | visitors jump · Pods split 3 → 6 → 12 → 24 → 48 · Horizontal Pod Autoscaler · "Several hundred Pods" |
| 4 · The problem | 0:44 | 1:08 | new Pods bounce off empty slots · Pending · Cluster Autoscaler adds Nodes (minutes) · "1/4 used" · locks: the one-copy-per-Node rule |
| 5 · The fix | 1:08 | 1:29 | rule card flips to topology spread constraints · locks open · Pods stack onto existing Nodes · 0 waiting · app teams: no changes |
| 6 · The lesson | 1:29 | 1:41 | race: Add a Pod (quick) vs Add a Node (minutes) · two takeaways |
| Follow card | 1:41 | 1:44 | no voice-over |

---

## Narration (~155 words, relaxed pace)

**1 · The spike** *(0:00)*
Black Friday 2026. UK shoppers spent £1.3 billion online in a single day. *(0:07)* So how does a big retailer's website keep up? *(0:12)* Let's look at John Lewis as an example.

**2 · The setup** *(0:16)*
johnlewis.com runs on Kubernetes, on Google Cloud. *(0:21)* Each part of the site runs as Pods (copies of the app) on machines called Nodes.

**3 · Scaling up** *(0:29)*
When traffic jumps, Kubernetes adds Pods automatically. *(0:34)* That's the Horizontal Pod Autoscaler. *(0:37)* When John Lewis tested their site under heavy traffic, some services grew to several hundred Pods.

**4 · The problem** *(0:44)*
But that was more Pods than they had Nodes. *(0:49)* So new Nodes had to be added. That's the Cluster Autoscaler's job, *(0:55)* and new machines take minutes, not seconds. Their scaling slowed down. *(1:01)* The reason? A rule allowed only one copy of each app per Node.

**5 · The fix** *(1:08)*
So what was the fix? *(1:10)* They swapped that rule for topology spread constraints, *(1:15)* so busy services can put several copies on one Node. *(1:20)* Pods share Nodes instead of waiting for new ones. *(1:24)* And no team had to change a thing.

**6 · The lesson** *(1:29)*
Adding Pods is quick. Adding Nodes takes minutes. *(1:34)* So let your Pods share Nodes, and load test before the big day.

---

## Where each line comes from

| Line | Source |
|---|---|
| £1.3bn UK online spend on Black Friday 2026; the biggest online spending day Adobe has recorded in the UK | Adobe data, via Retail Week and ShopAppy |
| Black Friday 2026 = Friday 27 November 2026 | calendar |
| johnlewis.com runs on Kubernetes on Google Cloud | Google Cloud blog, John Lewis part 1 (e-commerce modernised with Google Kubernetes Engine) |
| Pod = a running copy of the app; Node = the machine Pods run on | Kubernetes docs: Pods, Nodes |
| Kubernetes adds Pods automatically = Horizontal Pod Autoscaler | Kubernetes docs: Horizontal Pod Autoscaling |
| Load tests: some services burst to several hundred Pods, more than the usual number of Nodes, so new Nodes were created and Pod autoscaling slowed | Google Cloud blog, John Lewis part 2 |
| Adding Nodes is the Cluster Autoscaler's job; a new Node takes about 3–4 minutes on Google Cloud | Cluster Autoscaler FAQ; Kubernetes docs: Node autoscaling |
| Their default rule allowed no more than one replica per Node (pod anti-affinity, `podAntiAffinity`) | Google Cloud blog, John Lewis part 2; Kubernetes docs: Assigning Pods to Nodes |
| The fix: topology spread constraints (`topologySpreadConstraints`) let busy services stack several replicas on a Node, with no change needed from the teams using the platform | Google Cloud blog, John Lewis part 2; Kubernetes docs: Pod Topology Spread Constraints |

The cluster on screen is a **simplified view**: the Node and Pod counts are illustrative (the label "simplified view" is shown), not John Lewis's real numbers.

---

## Sources
- [Retail Week: Black Friday weekend online spending (Adobe data)](https://www.retail-week.com/data/black-friday-weekend-online-spending-hits-record-4-12bn/7052766.article) · [ShopAppy: Black Friday 2026 UK online record](https://shopappy.com/news/industry-news/black-friday-2026-uk-online-record-footfall)
- [Google Cloud blog: Simplifying platform engineering at John Lewis, part one](https://cloud.google.com/blog/products/application-development/simplifying-platform-engineering-at-john-lewis-part-one)
- [Google Cloud blog: Simplifying platform engineering at John Lewis, part two](https://cloud.google.com/blog/products/application-development/simplifying-platform-engineering-at-john-lewis-part-two)
- Kubernetes docs: [Pods](https://kubernetes.io/docs/concepts/workloads/pods/) · [Nodes](https://kubernetes.io/docs/concepts/architecture/nodes/) · [Horizontal Pod Autoscaling](https://kubernetes.io/docs/concepts/workloads/autoscaling/horizontal-pod-autoscale/) · [Node autoscaling](https://kubernetes.io/docs/concepts/cluster-administration/node-autoscaling/) · [Assigning Pods to Nodes (pod anti-affinity)](https://kubernetes.io/docs/concepts/scheduling-eviction/assign-pod-node/) · [Pod Topology Spread Constraints](https://kubernetes.io/docs/concepts/scheduling-eviction/topology-spread-constraints/)
- [Cluster Autoscaler FAQ](https://github.com/kubernetes/autoscaler/blob/master/cluster-autoscaler/FAQ.md)
