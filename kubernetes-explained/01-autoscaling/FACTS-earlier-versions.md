> **Note:** this fact sheet was written for the earlier versions of the autoscaling lesson (the retired CASE FILE #005 and the step-by-step v1). The facts are still verified and reusable; the final lesson's sources are in `SCRIPT.md`.

# CASE FILE #005: Black Friday vs. Kubernetes (HPA + Cluster Autoscaler)

Fact sheet: every claim, number, command and output shown on screen, with its primary source.
Story device: **Nova Kicks** is a *fictional* store. Its Pod counts and CPU numbers are illustrative, but they are computed with the real HPA formula below.

## Real-world numbers (hook)
| On screen | Source |
|---|---|
| "$13.1B spent online in the US on Black Friday 2026" | Adobe Analytics, reported Nov 28 2026 (e.g. [SGB Media](https://sgbonline.com/adobe-black-friday-online-sales-hit-record-13-1-billion-up-11-percent/), [Digital Commerce 360](https://www.digitalcommerce360.com/article/black-friday-ecommerce-sales/)) |
| "$6.8M in sales per minute at 12:01 PM EST" (Shopify merchants) | Shopify BFCM 2026 press release, filed with the SEC: "a peak of $6.8 million in sales per minute at 12:01 PM EST on Black Friday" ([sec.gov](https://www.sec.gov/Archives/edgar/data/1594805/000159480526000075/a2026bfcmpressrelease.htm)) |

## Horizontal Pod Autoscaler (HPA)
| On screen | Source (Kubernetes docs: [HPA concept](https://kubernetes.io/docs/concepts/workloads/autoscaling/horizontal-pod-autoscale/)) |
|---|---|
| HPA checks "every 15 seconds" | "the default interval is 15 seconds" (`--horizontal-pod-autoscaler-sync-period`) |
| `desiredReplicas = ceil(currentReplicas × currentMetric ÷ targetMetric)` | Algorithm details: `desiredReplicas = ceil[currentReplicas * (currentMetricValue / desiredMetricValue)]` |
| `ceil(2 × 90% ÷ 50%) = ceil(3.6) = 4`, then `ceil(4 × 100% ÷ 50%) = 8` | Arithmetic using the formula above (illustrative values) |
| CPU % is measured against each Pod's **resource request** | "the controller then calculates the utilization value as a percentage of the equivalent resource request" |
| CPU comes from **Metrics Server** | "The `metrics.k8s.io` API is usually provided by an add-on named Metrics Server" |
| Scale-down waits **5 minutes** (stabilization window) | `--horizontal-pod-autoscaler-downscale-stabilization` "defaults to 5 minutes" |

## Pending Pods
| On screen | Source |
|---|---|
| New Pods stay **Pending** when no node has room | [Manage resources: "My Pods are pending with event message FailedScheduling"](https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/#my-pods-are-pending-with-event-message-failedscheduling) |
| `FailedScheduling … 0/2 nodes available: insufficient cpu` | Same page shows `Warning  FailedScheduling  23s  default-scheduler  0/42 nodes available: insufficient cpu`; we show the same message for our 2-node cluster |

## Cluster Autoscaler (CA)
| On screen | Source ([Cluster Autoscaler FAQ](https://github.com/kubernetes/autoscaler/blob/master/cluster-autoscaler/FAQ.md)) |
|---|---|
| CA adds nodes when Pods **can't be scheduled**, not because CPU is high | "increases the size of the cluster when there are pods that failed to schedule on any of the current nodes due to insufficient resources" |
| CA checks "every 10 seconds" | "It checks for any unschedulable pods every 10 seconds (configurable by `--scan-interval` flag)" |
| New node comes from a **node group** | "It is assumed that the underlying cluster is run on top of some kind of node groups" |
| "~3–4 minutes for a new node (on GCE)" | "on GCE it usually takes 3 to 4 minutes from CA request to when pods can be scheduled on newly created nodes" |
| "Spike → running Pods: usually ~5 minutes" | "Total time is a sum of those steps, and it's usually about 5 minutes" |
| Node removed when its Pods request **< 50%** of it and can move, after **10 minutes** unneeded | "less than 50% of the node's allocatable" … "If a node is unneeded for more than 10 minutes, it will be terminated" |
| "Alternative: Karpenter" | [Kubernetes docs: Node autoscaling](https://kubernetes.io/docs/concepts/cluster-administration/node-autoscaling/): "Cluster Autoscaler and Karpenter are the two Node autoscalers currently sponsored by SIG Autoscaling" |

> Note: the CA FAQ's "How fast is HPA when combined with CA?" section still says HPA checks every 30s and backs off for 3 minutes. That's outdated. The current HPA docs (15s loop, 5-minute downscale stabilization) are used instead.

## Terminal (exact syntax)
| On screen | Source |
|---|---|
| `kubectl autoscale deployment shop --cpu=50% --min=2 --max=20` | [HPA walkthrough](https://kubernetes.io/docs/tasks/run-application/horizontal-pod-autoscale-walkthrough/): `kubectl autoscale deployment php-apache --cpu=50% --min=1 --max=10` |
| `horizontalpodautoscaler.autoscaling/shop autoscaled` | Walkthrough output: `horizontalpodautoscaler.autoscaling/php-apache autoscaled` |
| "kubectl ≥ 1.34 · older: `--cpu-percent=50`" | [Kubernetes v1.34 changelog](https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.34.md): "Added support for `--cpu`, `--memory` flag to `kubectl autoscale`, started deprecating `--cpu-precent`" (PR #129373); kubectl source marks `cpu-percent` deprecated |
| `kubectl get hpa shop --watch` | Walkthrough: `kubectl get hpa php-apache --watch` |
| Columns `NAME REFERENCE TARGETS MINPODS MAXPODS REPLICAS AGE`, targets as `cpu: 90%/50%` | kubectl printer source ([printers.go](https://github.com/kubernetes/kubernetes/blob/master/pkg/printers/internalversion/printers.go)): `fmt.Sprintf("%s: %s/%s", name, current, target)`, reference `Kind/Name` |
| `kubectl get pods` columns `NAME READY STATUS RESTARTS AGE` | Same printer source (pod column definitions) |

## The lesson
| On screen | Source |
|---|---|
| "Autoscaling takes minutes, so Shopify starts BFCM prep in March" (capacity planning, Game Days, load tests) | [Shopify Engineering: How we prepare Shopify for BFCM (2025)](https://shopify.engineering/bfcm-readiness-2025) |
