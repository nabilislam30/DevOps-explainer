# DevOps Explainer

Short animated videos explaining system design, Kubernetes and AWS and Azure services.

Made with Remotion (React and TypeScript).

## System design

| Video | Covers |
|---|---|
| How PlayStation Network keeps up ([LinkedIn](videos/case-files/CaseFile001-PlayStation-LinkedIn.mp4), [Instagram and TikTok](videos/case-files/CaseFile001-PlayStation-InstagramTikTok.mp4)) | Sony's move from EC2 to containers on Amazon ECS, with DynamoDB, SQS and Kinesis. Voiced |
| [Live streaming, explained](videos/case-files/CaseFile002-LiveStreaming.mp4) | How the Sidemen Charity Match reached 2 million+ live viewers: encoding, transcoding, chunks and CDNs |
| [How Google Maps picks your route](videos/case-files/CaseFile003-GoogleMaps.mp4) | Map tiles, location updates, routing and ETAs |
| [The outage that rebuilt Roblox](videos/case-files/CaseFile004-Roblox.mp4) | How one overloaded Consul cluster took Roblox offline for 73 hours |
| [What happens when you tap to pay](videos/case-files/CaseFile005-ApplePay.mp4) | Apple Pay: stand-in card numbers, the Secure Element and one-time payment codes |
| [How Street View blurs faces and number plates](videos/case-files/CaseFile006-StreetView.mp4) | Google's two-step detection: catch everything, then drop the false alarms |
| [How one flight plan stopped UK flights](videos/case-files/CaseFile007-AirTrafficControl.mp4) | The 2023 NATS failure: a duplicate waypoint name, and a backup running the same code |
| [Two people, one button: Figma multiplayer](videos/system-design/SystemDesign-Figma.mp4) | WebSockets, one server program per file, last change wins per property, checkpoints and a numbered journal |

## Kubernetes

| Video | Covers |
|---|---|
| [Autoscaling at John Lewis](videos/kubernetes-explained/K8sExplained-01-Autoscaling.mp4) | Horizontal Pod Autoscaler, Cluster Autoscaler and topology spread constraints |

## Kubernetes Deep Dive

| Video | Covers |
|---|---|
| Part 1 trailer · Ship it ([LinkedIn](videos/kubernetes-deep-dive/KubernetesDeepDive-Part1-ShipIt-Trailer-LinkedIn.mp4), [Instagram and TikTok](videos/kubernetes-deep-dive/KubernetesDeepDive-Part1-ShipIt-Trailer-InstagramTikTok.mp4)) | Episodes 1–12, from one pod to a live app |
| Part 2 trailer · Keep it alive ([LinkedIn](videos/kubernetes-deep-dive/KubernetesDeepDive-Part2-KeepItAlive-Trailer-LinkedIn.mp4), [Instagram and TikTok](videos/kubernetes-deep-dive/KubernetesDeepDive-Part2-KeepItAlive-Trailer-InstagramTikTok.mp4)) | Episodes 13–24: data, security and production |

## Terraform Deep Dive

| Video | Covers |
|---|---|
| Series trailer ([LinkedIn](videos/terraform-deep-dive/TerraformDeepDive-Trailer-LinkedIn.mp4), [Instagram and TikTok](videos/terraform-deep-dive/TerraformDeepDive-Trailer-InstagramTikTok.mp4)) | What the 16 clips cover, across four seasons |

## Running it locally

```bash
npm install
npm run dev
```

That opens Remotion Studio, where you can preview every video. To render one to `out/`:

```bash
npm run render -- CaseFile001-PlayStation-LinkedIn
```

The Kubernetes Deep Dive trailers are built outside Remotion. See [trailers/kubernetes-deep-dive](trailers/kubernetes-deep-dive/README.md).
