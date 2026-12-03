# DevOps Explainer

Animated explainers on system design, Kubernetes and the core AWS and Azure services. I take a real system or a real incident and animate how it works, step by step, so you can see the moving parts rather than read about them.

Built in code with Remotion, React and TypeScript. Facts come from the companies' own engineering blogs, post-mortems and official docs.

## System design

| Video | Covers |
|---|---|
| [Is Telegram actually secure?](videos/case-files/CaseFile001-Telegram.mp4) | Client-server vs end-to-end encryption, and Telegram's MTProto protocol |
| [How PlayStation Network keeps up](videos/case-files/CaseFile002-PlayStation.mp4) | Sony's move from EC2 to containers on Amazon ECS, with DynamoDB, SQS and Kinesis |
| [Live streaming, explained](videos/case-files/CaseFile003-LiveStreaming.mp4) | Encoding, RTMP ingest, transcoding, HLS and DASH, and CDN delivery |
| [How Google Maps picks your route](videos/case-files/CaseFile004-GoogleMaps.mp4) | Map tiles, location updates, routing and ETAs |
| [The outage that rebuilt Roblox](videos/case-files/CaseFile005-Roblox.mp4) | How one overloaded Consul cluster took Roblox offline for 73 hours |

## Kubernetes

| Video | Covers |
|---|---|
| [Autoscaling at John Lewis](videos/kubernetes-explained/K8sExplained-01-Autoscaling.mp4) | Horizontal Pod Autoscaler, Cluster Autoscaler and topology spread constraints |
| [IRSA](videos/kubernetes-explained/K8sExplained-02-IRSA.mp4) | Giving pods access to AWS through IAM roles instead of static keys |

## Running it locally

```bash
npm install
npm run dev
```

That opens Remotion Studio, where you can preview every video. To render one to `out/`:

```bash
node scripts/render.mjs CaseFile001-Telegram
```
