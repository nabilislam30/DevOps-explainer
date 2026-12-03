# Kubernetes Explained #02 · IRSA (IAM Roles for Service Accounts)

**Composition:** `K8sExplained-02-IRSA` (previously `IrsaExplainer`) · 1920×1080 · 60fps · 1350 frames (22.5s)
**Code:** `src/episodes/k8s/ep02-irsa/`
**Video:** `out/kubernetes-explained/K8sExplained-02-IRSA.mp4`

## Your original brief
A vibrant, Kurzgesagt-style flat-vector animation on a dark space-navy background (`#0B1021`), with floating stars and rounded geometric shapes. It has four timed `<Sequence>`s:

| Frames | Sequence | What happens | File |
|---|---|---|---|
| 0–300 | The Old Way (Static Keys) | A Pod and an S3 bucket. A static key (`AKIA_STATIC_KEY`) drops into the Pod, turns coral red with a pulsing danger ring and the badge "STATIC CREDENTIAL LEAK RISK", then shatters | `S1OldWay.tsx` |
| 300–600 | The IRSA Configuration | A dark YAML card (`kind: ServiceAccount`) with the `eks.amazonaws.com/role-arn` line glowing violet. A glowing OIDC trust bridge links the ServiceAccount to an AWS IAM Role | `S2Config.tsx` |
| 600–1050 | Dynamic STS Token Exchange | The Pod emits a cyan OIDC token, which goes into AWS STS. Emerald temporary credentials come out with an auto-refreshing TTL ring, and data packets stream from the Pod to S3 | `S3Exchange.tsx` |
| 1050–1350 | Summary & Cloud Parity | Badges for AWS IRSA, GCP Workload Identity and Azure Workload Identity, all built on OIDC. Checkmarks: "No Static Keys", "Auto-Rotating", "CloudTrail Audited" | `S4Parity.tsx` |

Every entrance uses `spring()` with `{ damping: 12, stiffness: 180 }`.

## Decisions
- Feedback: *"not a fan of the imaging especially the pods and aws."* Three icon styles were compared (`K8sExplained-02-IRSA-IconStyles`, saved as `out/kubernetes-explained/K8sExplained-02-IRSA-IconStyles.png`), and you chose **style A: cloud-diagram tiles**. That means Kubernetes-blue heptagon Pods and ServiceAccounts, and AWS-style S3, STS, IAM Role and cloud tiles (`Tiles.tsx`).
- The same Pod icon is reused across the series (`src/episodes/k8s/shared/Cluster.tsx`).

## Next: rework it like #01 (John Lewis)
You want every Kubernetes lesson to follow the John Lewis approach. For IRSA that means:
1. **Find a real-life case study** where static cloud keys in Kubernetes caused a problem, or where a company moved to IRSA or Workload Identity. Use a UK company where possible, taken from its own engineering blog, a case study or a conference talk, and verify every fact.
2. **Write the story script** for approval before animating. Use the same shape as #01: the setup, the problem, what caused it, the fix, the lesson. It must sound human and carry no quote cards.
3. **Rebuild it** as 9:16, Royal Indigo, at most 2 minutes, with captions matching the narration and the follow card. The existing scenes (static key leak, ServiceAccount YAML, OIDC → STS → temporary credentials, cloud parity) can be reused as the animation for the "how it works" and "the fix" parts.
