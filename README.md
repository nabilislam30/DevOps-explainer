# DevOps Explainer

Short animated videos about real tech, made with Remotion.

## Videos

**Case Files:** real tech stories in about a minute.
1. Is Telegram actually secure?
2. How PlayStation Network keeps up
3. Live streaming, explained
4. How Google Maps picks your route
5. The outage that rebuilt Roblox

**Kubernetes Explained:** Kubernetes lessons told through real stories.
1. Autoscaling: how John Lewis handles traffic spikes
2. IRSA: IAM Roles for Service Accounts (to be redone in the John Lewis style)

The finished videos are in `videos/`.

## How the videos are made
- Each one tells a real story, with facts checked against real sources.
- Simple enough for anyone to follow.
- I record the voice-over and the animation is synced to it.
- Every video ends with my follow card (@nabilislam).

## Editing a video
Preview in the browser:
```bash
npm install
npm run dev
```
Render a video into `out/`:
```bash
node scripts/render.mjs K8sExplained-01-Autoscaling
```

Each video's code lives in its own folder in `src/episodes/`.
