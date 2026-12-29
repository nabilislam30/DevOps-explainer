# Kubernetes Interview Questions: series plan (Ep 0 to 24)

Agreed 28 Dec 2026. The Kubernetes series becomes an interview series in the Interview Questions template
(`src/episodes/interview/`). Instagram / TikTok only (@devwithnabil).

## Format rules
- **Every episode stands alone.** It opens on a full interview question and closes on a one-line takeaway. Most viewers
  will only ever see one.
- **The story stays in the background:** the same app (`api`), the same interview room, and the wall clock moving towards
  3:07 AM across Part 1. Part 2 picks up after 3:07 and Ep 24 solves it. No narration about the story beyond that.
- **Corner tag** (small, top corner): `K8S · PART 1 · S2 · EP 6`.
- **Hook title on screen** (the line in quotes below) with the question under it.
- **Length:** 30 to 45 s. Up to about 60 s for Ep 9, Ep 20, Ep 12 and Ep 24.
- **Beats:** face-cam intro slot → room + question → what they're really testing → answer (animated) → common wrong answer
  struck through → takeaway → face-cam outro slot.
- Each script still goes through li-human. Each episode file gets its own line-by-line fact check before it ships. The
  check below covers the premise, the wrong answer and the takeaway of every episode.

## Clock (background only)

| Ep | 0 | 1–4 | 5–8 | 9–11 | 12 | 13–16 | 17–20 | 21–23 | 24 |
|---|---|---|---|---|---|---|---|---|---|
| Wall clock | 03:07 | 22:00 → 23:00 | 23:15 → 00:30 | 01:00 → 02:30 | 03:07 | 03:10 → 04:00 | 04:15 → 05:00 | 05:15 → 05:45 | 06:00, case closed |

The Ep 0 pilot's clock currently reads 10:41 and its example log times are 10:41. Change both to 03:07 when it's
re-rendered as the trailer (a one-line prop change and three timestamps).

---

## Ep 0 · Trailer (done)
- **Question:** "A pod is stuck in CrashLoopBackOff. What do you do?"
- Built: `docs/interview/01-crashloopbackoff.md` (fact-checked, li-human 75.0 PASS). It touches the memory limit and the
  liveness probe without naming the Ep 24 culprit.

---

# Part 1 · Ship it (Ep 1–12): from one pod to a live app

## Season 1 · How Kubernetes thinks

### Ep 1 · "Five phases" (built 29 Dec: `docs/interview/k8s01-pod-phases.md`, li-human 73.4 PASS)
- **Question:** What phases can a pod be in?
- **Answer:** Pending, Running, Succeeded, Failed, Unknown. That's all of them.
- **Wrong answer:** "CrashLoopBackOff is a phase."
- **Takeaway:** What `kubectl get pods` shows under STATUS isn't always the pod's phase.
- **Sources:** pod-lifecycle.md, phase table: "`Pending` … `Running` … `Succeeded` … `Failed` … `Unknown`". Note: "When a pod
  is failing to start repeatedly, `CrashLoopBackOff` may appear in the `Status` field … Make sure not to confuse _Status_,
  a kubectl display field for user intuition, with the pod's `phase`."

### Ep 2 · "The loop that never sleeps"
- **Question:** What does a Kubernetes controller actually do?
- **Answer:** It keeps comparing the desired state (what you asked for) with the current state (what's running) and acts to
  close the gap. The docs use a thermostat as the example.
- **Wrong answer:** "kubectl apply makes the change happen once, and then it's done."
- **Takeaway:** You describe the end state. Controllers keep working until reality matches it.
- **Sources:** architecture/controller.md: "a _control loop_ … a thermostat … about your *desired state* … the *current
  state*. The thermostat acts to bring the current state closer to the desired state".

### Ep 3 · "One pod, many containers"
- **Question:** What's the difference between an init container and a sidecar?
- **Answer:** Init containers run one after another, and each must finish before the next starts. Sidecars keep running
  next to the app for the pod's whole life. They are init containers with `restartPolicy: Always`, stable since v1.33.
- **Wrong answer:** "A sidecar is just a second app container." It used to be the workaround. Native sidecars now start
  before the app and can be restarted on their own.
- **Takeaway:** Init containers prepare the pod. Sidecars keep it company.
- **Sources:** init-containers.md: "Init containers always run to completion. Each init container must complete successfully
  before the next one starts." sidecar-containers.md: "with `restartPolicy: Always`. Kubernetes treats such containers as
  sidecars that continue…"; "started and stopped independently". Feature gate SidecarContainers: stable from 1.33.

### Ep 4 · "Not everything is a Deployment"
- **Question:** When would you use a StatefulSet, a DaemonSet, a Job or a CronJob instead of a Deployment?
- **Answer:**
  - **StatefulSet:** a sticky identity for each pod, for stateful apps.
  - **DaemonSet:** a copy of the pod on every node, or on chosen nodes.
  - **Job:** runs until a set number of pods succeed.
  - **CronJob:** creates Jobs on a repeating schedule.
- **Wrong answer:** "Run the database as a Deployment."
- **Takeaway:** Pick the workload by what has to stay true: identity, one per node, run to completion, or run on a schedule.
- **Sources:** statefulset.md: "maintains a sticky identity for each of those Pods … used to manage stateful applications".
  daemonset.md: "ensures that all (or some) Nodes run a copy of a Pod". job.md: "will continue to retry execution of the
  Pods until a specified number of them successfully terminate". cron-jobs.md: "creates Jobs on a repeating schedule".

## Season 2 · Ready for traffic

### Ep 5 · "The health check that kills healthy apps"
- **Question:** What's the difference between liveness, readiness and startup probes?
- **Answer:**
  - **Liveness:** decides when to restart a container.
  - **Readiness:** decides when it gets traffic. If it fails, the pod's IP is taken out of the Service's EndpointSlices.
  - **Startup:** holds off the other two until the app has started.
- **Wrong answer:** "Make the liveness probe check everything, the database included." When a dependency goes down, the
  kubelet restarts every healthy pod.
- **Takeaway:** Liveness asks "is it stuck?" Readiness asks "can it take traffic right now?"
- **Sources:** probes.md: "Liveness probes determine when to restart a container … could catch a deadlock"; "must be
  configured carefully to ensure that they truly indicate unrecoverable application failure … Incorrect implementation of
  liveness probes can lead to cascading failures"; readiness: "removes the Pod's IP address from the EndpointSlices of all
  Services"; startup: "does not execute liveness or readiness probes until the startup probe succeeds". The database
  example is ours; the docs' caution supports it.

### Ep 6 · "Zero downtime is two numbers"
- **Question:** How do you do a rolling update with zero downtime?
- **Answer:** Two settings:
  - **maxUnavailable:** how many pods may be unavailable. The default is 25%.
  - **maxSurge:** how many extra pods may run. The default is 25%.
  "Available" means ready, so the rollout only holds as well as your readiness probe.
- **Wrong answer:** "Deployments are zero downtime out of the box."
- **Takeaway:** Two numbers set the pace. The readiness probe decides whether the rollout is safe.
- **Sources:** deployment.md: "ensures that at least 75% of the desired number of Pods are up (25% max unavailable)",
  "at most 125% … (25% max surge)"; "New Pods become ready or available (ready for at least MinReadySeconds)"; progress
  stalls on "Readiness probe failures".

### Ep 7 · "Pod IPs are written in pencil"
- **Question:** Why shouldn't you connect to a pod by its IP?
- **Answer:** Each pod gets its own IP, but pods are ephemeral. A replacement pod is a new pod, and the set of pods behind an
  app can change from one moment to the next.
- **Wrong answer:** "Hard-code the pod IP in the config."
- **Takeaway:** Pods come and go. Point at something that stays.
- **Sources:** service.md: "Pods are ephemeral resources (you should not expect that an individual Pod is reliable and
  durable). Each Pod gets its own IP address … the set of Pods running in one moment in time could be different from the
  set of Pods running that application a moment later." pod-lifecycle.md: a replacement "would have a different
  `.metadata.uid`".

### Ep 8 · "The IP that isn't a server"
- **Question:** What is a ClusterIP Service, and what makes it work?
- **Answer:** A virtual IP that stays fixed while the pods behind it change. kube-proxy implements the virtual IP and
  load-balances traffic to the pods.
- **Wrong answer:** "A Service is a load balancer pod sitting in front of your app."
- **Takeaway:** A Service is an address and a set of rules, not a box.
- **Sources:** cluster-ip-allocation.md: "a cluster-scoped virtual IP address (using a Service of `type: ClusterIP`).
  Clients can connect using that virtual IP address, and Kubernetes then load-balances traffic". virtual-ips.md: "The
  `kube-proxy` component is responsible for implementing a _virtual IP_ mechanism for Services".

## Season 3 · Across the cluster

### Ep 9 · "A packet's journey" (~60 s)
- **Question:** Walk me through what happens when one pod calls another by Service name.
- **Answer:**
  1. DNS turns the name into the Service's virtual IP (search domains expand `data` to `data.<ns>.svc.cluster.local`).
  2. kube-proxy's rules on the node send the traffic to one of the ready pods' IPs.
  3. The pod network delivers it.
- **Wrong answer:** "The request goes through the Service to the pod." No Service process sits in the path.
- **Takeaway:** Name to IP, IP to pod. Every hop is a lookup or a rule.
- **Sources:** dns-pod-service.md: "Services defined in the cluster are assigned DNS names"; "expanded to
  `data.test.svc.cluster.local`". virtual-ips.md (kube-proxy). probes.md (only ready pods stay in EndpointSlices).

### Ep 10 · "Every pod can reach your database"
- **Question:** By default, can any pod talk to any other pod? How do you stop it?
- **Answer:** Yes. Pods are non-isolated for ingress and egress by default. A NetworkPolicy locks that down, but only if
  the cluster's network plugin enforces it.
- **Wrong answer:** "Add a NetworkPolicy and you're covered." Without a plugin that enforces it, it does nothing.
- **Takeaway:** The policy is a request. The network plugin enforces it.
- **Sources:** network-policies.md: "By default, a pod is non-isolated for egress; all outbound connections are allowed."
  "By default, a pod is non-isolated for ingress; all inbound connections are allowed." "Creating a NetworkPolicy resource
  without a controller that implements it will have no effect."

### Ep 11 · "An Ingress does nothing on its own"
- **Question:** You created an Ingress and nothing happened. Why?
- **Answer:** An Ingress needs an Ingress controller running in the cluster. Also worth saying in an interview: the
  Ingress API is frozen, and the Kubernetes project recommends Gateway instead.
- **Wrong answer:** "Apply the Ingress and you're done."
- **Takeaway:** Ingress is just the rules. A controller has to carry them out.
- **Sources:** ingress.md: "You must have an Ingress controller to satisfy an Ingress. Only creating an Ingress resource
  has no effect." Note: "The Kubernetes project recommends using Gateway instead of Ingress. The Ingress API has been
  frozen."
- **Change from your outline:** the episode now mentions Gateway. Without it the answer would be out of date.

### Ep 12 · "Front door vs hallways" (Part 1 finale, ~60 s)
- **Question:** How does traffic from outside reach your app, and how is that different from service-to-service traffic?
- **Answer:** Outside traffic comes through the front door: an Ingress or Gateway exposing HTTP routes from outside the
  cluster to Services. Inside, services call each other through Service names and virtual IPs.
- **Wrong answer:** "Expose every service with its own load balancer."
- **Takeaway:** One front door, many hallways.
- **Cliffhanger:** the app is live. The clock hits 03:07 and a pod dies. No explanation.
- **Sources:** ingress.md: "exposes HTTP and HTTPS routes from outside the cluster to Services within the cluster";
  Gateway note as Ep 11; service.md as Ep 7–8.
- **Check before writing:** the wrong answer is a cost and sprawl argument, not a docs claim. Keep it phrased as advice.

---

# Part 2 · Keep it alive (Ep 13–24): data, security and running in production

## Season 4 · Where data lives

### Ep 13 · "Containers have amnesia"
- **Question:** What happens to files a container writes when it restarts?
- **Answer:** They're gone. The kubelet restarts the container with a clean state. A volume keeps the data.
- **Wrong answer:** "Restarting a container keeps its files, only deleting the pod loses them."
- **Takeaway:** If it matters, it doesn't live in the container.
- **Sources:** volumes.md: "On-disk files in a container are ephemeral … the container state is not saved, so all of the
  files that were created or modified during the lifetime of the container are lost. After a crash, kubelet restarts the
  container with a clean state."
- **Caveat for the script:** an `emptyDir` volume survives container restarts but not pod deletion. Say "a volume" and
  show emptyDir vs PersistentVolume on screen.

### Ep 14 · "Nobody created this disk"
- **Question:** How does a PersistentVolumeClaim get a disk when nobody created one?
- **Answer:** Dynamic provisioning. The claim names a StorageClass, and storage is created on demand.
- **Wrong answer:** "An admin has to create a PersistentVolume for every claim." That was the case before dynamic
  provisioning.
- **Takeaway:** You claim storage. The StorageClass makes it.
- **Sources:** dynamic-provisioning.md: "allows storage volumes to be created on-demand. Without dynamic provisioning,
  cluster administrators have to manually make calls…"; "automatically provisions storage when users create
  PersistentVolumeClaims".

### Ep 15 · "db-0 always comes back as db-0"
- **Question:** What does a StatefulSet guarantee that a Deployment doesn't?
- **Answer:** Each pod gets a stable name made of the set's name and an ordinal (`db-0`), a stable network identity and
  stable storage. That identity sticks to the pod whichever node it's scheduled on.
- **Wrong answer:** "A StatefulSet keeps the same pod running." It keeps the identity: a replacement pod comes back with the
  same name and storage.
- **Takeaway:** StatefulSets keep the identity, not the pod.
- **Sources:** statefulset.md: "Stable, unique network identifiers. Stable, persistent storage."; "a unique identity that
  consists of an ordinal, a stable network identity, and stable storage. The identity sticks to the Pod, regardless of
  which node it's (re)scheduled on."; hostname pattern `$(statefulset name)-$(ordinal)`.

### Ep 16 · "Your app didn't see the change"
- **Question:** You updated a ConfigMap. Why didn't the app pick it up?
- **Answer:** It depends on how the app reads it:
  - **Environment variables:** never update. The pod has to restart.
  - **Mounted files:** update automatically, after a delay.
  - **`subPath` mounts:** never update.
  The app may also need to reload the file itself.
- **Wrong answer:** "ConfigMap changes are live everywhere straight away."
- **Takeaway:** Ask how the app reads its config before you edit it.
- **Sources:** configmap.md: "Mounted ConfigMaps are updated automatically"; delay "as long as the kubelet sync period +
  cache propagation delay"; "ConfigMaps consumed as environment variables are not updated automatically and require a pod
  restart."; "A container using a ConfigMap as a subPath volume mount will not receive ConfigMap updates."

## Season 5 · Who gets in

### Ep 17 · "Base64 is not encryption"
- **Question:** Are Kubernetes Secrets encrypted?
- **Answer:** Not by default. Values are base64-encoded, and Secrets are stored unencrypted in etcd. Anyone with API access
  can read them, and so can anyone with access to etcd. Turn on encryption at rest and lock access down with RBAC.
- **Wrong answer:** "They're Secrets, so they're encrypted."
- **Takeaway:** Base64 hides nothing. Encryption at rest and RBAC do the protecting.
- **Sources:** secret.md: "Kubernetes Secrets are, by default, stored unencrypted in the API server's underlying data store
  (etcd). Anyone with API access can retrieve or modify a Secret, and so can anyone with access to etcd."; "Enable
  Encryption at Rest for Secrets"; "The values for all keys in the `data` field have to be base64-encoded strings."

### Ep 18 · "Kubernetes has no users"
- **Question:** How do you add a user to a Kubernetes cluster?
- **Answer:** You can't, through the API. Kubernetes has no objects for normal users. People are authenticated from outside
  (certificates, an identity provider), and RBAC decides what they're allowed to do.
- **Wrong answer:** "`kubectl create user`."
- **Takeaway:** Kubernetes checks who you are. It doesn't store who you are.
- **Sources:** authentication.md: "All Kubernetes clusters have two categories of users: service accounts managed by
  Kubernetes, and normal users."; "_Kubernetes does not have objects which represent normal user accounts._ Normal users
  cannot be added to a cluster through an API call."
- **Note:** `kubectl create user` is not a real command. Show it typed and failing, labelled as an example.

### Ep 19 · "Every pod has an identity"
- **Question:** What identity does a pod use when it talks to the API server?
- **Answer:** A ServiceAccount. Every namespace has one named `default`, and pods that don't name one get it. It has no
  permissions beyond basic API discovery.
- **Wrong answer:** "Pods don't have an identity unless you give them one."
- **Takeaway:** Every pod has an identity. Give each app its own ServiceAccount and only the permissions it needs.
- **Sources:** service-accounts.md: "provides a distinct identity in a Kubernetes cluster"; "automatically creates a
  ServiceAccount object named `default` for every namespace … get no permissions by default other than the default API
  discovery permissions". configure-service-account.md: "automatically assigns the ServiceAccount named `default` in that
  namespace."
  rbac-good-practices.md, "Least privilege": "minimal RBAC rights should be assigned to users and service accounts. Only
  permissions explicitly required for their operation should be used."

### Ep 20 · "The gate that rewrites your YAML" (~60 s)
- **Question:** What happens to your YAML between `kubectl apply` and the object being saved?
- **Answer:** Admission controllers intercept the request. Mutating ones can change it (for example, filling in
  defaults). Validating ones can only accept or reject it.
- **Wrong answer:** "What you apply is exactly what gets stored."
- **Takeaway:** Check what's running, not what you sent.
- **Sources:** admission-controllers.md: "a piece of code that intercepts requests to the Kubernetes API server prior to
  persistence"; "may be _validating_, _mutating_, or both. Mutating controllers may modify the data for the resource being
  modified; validating controllers may not."
  Order: "The admission control process proceeds in two phases. In the first phase, mutating admission controllers are
  run. In the second phase, validating…"

## Season 6 · Production reality

### Ep 21 · "Promises and walls"
- **Question:** What's the difference between resource requests and limits?
- **Answer:**
  - **Requests:** what the scheduler uses to decide where the pod goes.
  - **Limits:** enforced at runtime. Over the CPU limit, the container is throttled. Over the memory limit, it's
    OOM-killed.
- **Wrong answer:** "Limits reserve resources for you."
- **Takeaway:** Requests are a promise. Limits are a wall.
- **Sources:** manage-resources-containers.md: "kube-scheduler uses this information to decide which node to place the Pod
  on"; "`cpu` limits are enforced by CPU throttling"; "`memory` limits are enforced by the kernel with out of memory (OOM)
  kills".

### Ep 22 · "The scheduler writes one field"
- **Question:** What does the scheduler actually do?
- **Answer:** It filters the nodes that can run the pod, scores them, picks the best one and binds the pod to it, which is
  recorded in the pod's `nodeName`. Affinity attracts pods to nodes. Taints repel them unless the pod has a matching
  toleration. The kubelet on the chosen node runs the pod.
- **Wrong answer:** "The scheduler starts the containers."
- **Takeaway:** The scheduler only chooses. The kubelet runs.
- **Sources:** kube-scheduler.md: "finds feasible Nodes … score … picks a Node with the highest score … notifies the API
  server about this decision in a process called _binding_". assign-pod-node.md: "`nodeName` is a field in the Pod spec.
  If the `nodeName` field is not empty, the scheduler ignores the Pod and the kubelet on the named node tries to place the
  Pod". taint-and-toleration.md: affinity "*attracts* them"; "Taints are the opposite -- they allow a node to repel a set of
  pods."
- **Wording note:** the docs say "binding" and never literally "the scheduler writes nodeName". The title is a fair
  simplification, but the script should say "binds the pod to a node".

### Ep 23 · "Kubernetes never moves a pod"
- **Question:** A node needs maintenance. How do you get the pods off safely?
- **Answer:**
  1. Cordon the node (mark it unschedulable).
  2. Drain it. Drain evicts pods through the Eviction API, which respects PodDisruptionBudgets, and controllers create
     replacement pods elsewhere.
  A pod is never rescheduled to another node: it's replaced by a new one with a new UID.
- **Wrong answer:** "Kubernetes moves the pods to another node."
- **Takeaway:** Pods are replaced, not moved. A disruption budget decides how many can go at once.
- **Sources:** pod-lifecycle.md: "A given Pod (as defined by a UID) is never 'rescheduled' to a different node; instead,
  that Pod can be replaced by a new, near-identical Pod". disruptions.md: "A PDB limits the number of Pods of a replicated
  application that are down simultaneously"; tools "respect PodDisruptionBudgets by calling the Eviction API".
  safely-drain-node.md: "optionally respecting the PodDisruptionBudget you have defined"; "marked it unschedulable".

### Ep 24 · "Who killed my pod?" (Part 2 finale, ~60 s)
- **Question:** A pod died at 3:07 AM. How do you find out what killed it?
- **Answer:** Check the five suspects, each against its evidence:
  - **Memory limit:** Last State `OOMKilled`, exit code 137 (the kernel killed it).
  - **Liveness probe:** the kubelet restarted it. Events say it failed the liveness probe.
  - **Node pressure:** the kubelet failed the pod to reclaim memory, disk or inodes.
  - **Preemption:** the scheduler evicted it for a higher-priority pod.
  - **Drain:** it was evicted through the Eviction API during maintenance.
- **Wrong answer:** "It crashed, just restart it."
- **Takeaway:** Every kill leaves a fingerprint. Read it before you restart anything.
- **Sources:** assign-memory-resource.md (OOMKilled, 137), probes.md and configure-liveness-readiness-startup-probes.md
  ("failed liveness probe, will be restarted"), node-pressure-eviction.md ("the kubelet can proactively fail one or more
  pods on the node to reclaim resources"), pod-priority-preemption.md ("scheduler tries to preempt (evict) lower priority
  Pods"), disruptions.md and safely-drain-node.md (Eviction API).
- **Who did it:** pick the culprit when Ep 24 is written. Plant one clue for it in Ep 12's cliffhanger frame.

---

## Fact-check record

Source: kubernetes/website at main @ 9a877df (28 Dec 2026), read from the docs source on GitHub because kubernetes.io is
blocked in this environment. Pages are under `content/en/docs/`; the published URL is the same path on kubernetes.io:
- concepts/workloads/pods/: pod-lifecycle, init-containers, sidecar-containers, probes, disruptions
- concepts/workloads/controllers/: deployment, statefulset, daemonset, job, cron-jobs, replicaset
- concepts/architecture/controller
- concepts/services-networking/: service, cluster-ip-allocation, dns-pod-service, network-policies, ingress,
  ingress-controllers
- reference/networking/virtual-ips
- concepts/storage/: volumes, dynamic-provisioning
- concepts/configuration/: configmap, secret, manage-resources-containers
- concepts/security/service-accounts
- reference/access-authn-authz/: authentication, admission-controllers
- concepts/scheduling-eviction/: kube-scheduler, assign-pod-node, taint-and-toleration, node-pressure-eviction,
  pod-priority-preemption
- tasks/: administer-cluster/safely-drain-node, configure-pod-container/configure-service-account,
  configure-pod-container/assign-memory-resource
- reference/command-line-tools-reference/feature-gates/SidecarContainers (stable from 1.33)

### Changes the fact check made to the original outline
1. **Ep 11 / Ep 12:** the Ingress API is frozen and the project recommends Gateway. Both episodes now say so.
2. **Ep 13:** "a container loses its files when it restarts" is true, but an `emptyDir` volume survives container restarts
   too. The script says "a volume" and the visuals separate emptyDir from persistent storage.
3. **Ep 22:** the docs call it binding. The title stays, and the script says "binds the pod to a node".
4. **Ep 10:** added the network-plugin catch. A NetworkPolicy without enforcement has no effect.
5. **Ep 3:** native sidecars are stable since v1.33. Give the version on screen so the answer doesn't age badly.
6. **Ep 0:** change the clock and example log times from 10:41 to 03:07 when it's re-rendered as the trailer.

### Still to confirm per episode (when each is written)
- Ep 12's wrong answer is advice, not a docs quote. Phrase it as advice.
- (Done: Ep 19's least-privilege line and Ep 20's mutating-then-validating order are both confirmed above.)
- Any invented example output (pod names, logs) is labelled EXAMPLE OUTPUT on screen, as in Ep 0.
