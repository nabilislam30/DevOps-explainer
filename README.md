# DevOps Explainer

Short animated videos explaining system design, Kubernetes and AWS and Azure services.

Made with Remotion (React and TypeScript).

## System design

| Video | Covers |
|---|---|
| [Is Telegram actually secure?](videos/case-files/CaseFile001-Telegram.mp4) | Client-server vs end-to-end encryption, and Telegram's MTProto protocol |
| [How PlayStation Network keeps up](videos/case-files/CaseFile002-PlayStation.mp4) | Sony's move from EC2 to containers on Amazon ECS, with DynamoDB, SQS and Kinesis |
| [Live streaming, explained](videos/case-files/CaseFile003-LiveStreaming.mp4) | How the Sidemen Charity Match reached 2 million+ live viewers: encoding, transcoding, chunks and CDNs |
| [How Google Maps picks your route](videos/case-files/CaseFile004-GoogleMaps.mp4) | Map tiles, location updates, routing and ETAs |
| [The outage that rebuilt Roblox](videos/case-files/CaseFile005-Roblox.mp4) | How one overloaded Consul cluster took Roblox offline for 73 hours |

## Kubernetes

| Video | Covers |
|---|---|
| [Autoscaling at John Lewis](videos/kubernetes-explained/K8sExplained-01-Autoscaling.mp4) | Horizontal Pod Autoscaler, Cluster Autoscaler and topology spread constraints |

## Running it locally

```bash
npm install
npm run dev
```

That opens Remotion Studio, where you can preview every video. To render one to `out/`:

```bash
node scripts/render.mjs CaseFile001-Telegram
```
