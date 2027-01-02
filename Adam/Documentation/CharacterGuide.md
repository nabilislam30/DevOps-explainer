# Adam: character guide

One permanent model. His standard is the five expression sheets supplied on 2 January 2027, and they replace every earlier
version. Expression, pose, camera, light and setting may change from scene to scene. Nothing else may.

## Never change

- Young adult, 25 to 30, South Asian, warm medium-brown skin, clean-shaven, slim, head slightly larger than life.
- Deep black hair with midnight-blue tones, swept across from a side part. The same hair in every expression.
- Midnight-navy overshirt, unbuttoned, sleeves rolled twice. White ribbed crew-neck tee. Charcoal slim-straight chinos.
  Plain white low-top trainers.
- No suit, tie, watch, glasses, jewellery, headphones, logos or other accessories.
- Stylised 3D animated-film look with soft, semi-matte skin.

## What is in the folder

| Folder | Contents |
|---|---|
| `Models` | `Adam.blend` (full detail, rig, expression panel) and `Adam.glb` (lighter, for the web) |
| `Materials` | Skin, Hair, Eyes and Clothing as Blender libraries, each with a list of its settings |
| `Rig` | Names of every face control, body handle and corrective shape, plus the Blender panel |
| `Expressions` | One folder per expression: its control values and its portrait |
| `Renders` | 29 portraits, five reference sheets, turnaround, comparisons |
| `Animations` | Idle, blinking, expression transitions, speech |
| `Documentation` | This guide, `FacialRigGuide.md`, `ExpressionControls.md` |

`Renders/Comparisons` contains the supplied reference images. Keep that folder out of the public repository.

## Facts

- `Adam.glb`: 42.9 MB, 440,436 triangles, 43 clips, 97 face shapes. It stands about 1.76 m tall and faces +Z (-Y in Blender).
  His left is +X.
- 54 bones move the body. The Blender file adds handles for hands, feet, elbows, knees and gaze.
- Colours are painted on the model itself. The only pictures it uses are the two fabric weaves.

**Moving clips:** Idle, Walk, Talk, Wave, Surprised, Think, Point, Shrug, ThumbsUp, Laugh, Type, Knock, Blinking,
ExpressionTransitions. **Expression clips:** `01_Neutral` to `29_UncontrollableLaughter`.

**Arm poses:** rest, soft, hip, think, point, side, up, raised, wave, type, open, cheer, head, face, knock, hold, fall, push.
**Hand shapes:** rest, open, flat, point, fist, thumb, type, palm, chin, claw, grip, press.

## Use him in a Remotion clip

```tsx
const model = useAdam();
// mount the canvas only once the model is there
{model && (
  <ThreeCanvas width={1080} height={1920} flat shadows>
    <Stage model={model} mood={mood}>
      <Actor
        path={[0.8, 0, 1.2]}
        turn={-20}
        d={{
          mood: [[0, "Curiosity"], [40, "Realisation"]],
          armR: [[0, "think"], [40, "up"]],
          handR: [[0, "chin"], [40, "point"]],
          blinks: [25, 90],
        }}
      />
    </Stage>
  </ThreeCanvas>
)}
```

Each entry is `[frame, value, length of the move]`, and the length defaults to 10 frames. `turn` 0 faces the viewer; above 0
turns him towards the right of the screen. `reach` puts a wrist on an exact point. `walk()`, `typing()` and `speak()` in
`src/characters/adam/act.ts` add steps, typing and mouth movement.

## Rebuild

Close other Blender renders first. From `blender/adam`:

1. `blender -b --factory-startup --python-exit-code 1 -P export.py` writes `Adam.blend`, `Adam.glb` and the Remotion data.
   Copy `Adam/Models/Adam.glb` to `public/adam/`.
2. `blender -b ../../Adam/Models/Adam.blend --python-exit-code 1 -P package.py` refreshes Materials, Rig and Expressions.
3. `blender -b --factory-startup --python-exit-code 1 -P expression_sheet.py -- <folder> 2 160` renders the 29 portraits.
4. `python3 sheets.py sheets <folder> <out>` lays out the five sheets (set `FFMPEG` to your ffmpeg first).

## Known limits

- The portraits use Cycles. Videos use real-time light, where skin is a little more saturated and soft shading simpler.
- Small differences from the reference sheets remain: the front hair tufts are slightly smoother, the head is slightly smaller
  when it tips forward (07, 12, 18), the mouth in 15 is slightly narrower, 17 has no neck crease, and the tongue in 29 is smaller.
- Hair and clothes follow the body. They are not simulated, so they do not move in wind.
- He is detailed for video. A phone web page would need a lighter version.
