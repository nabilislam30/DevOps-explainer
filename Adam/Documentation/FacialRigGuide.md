# Adam: facial rig

The face is one mesh with 97 shapes: 77 controls, 14 speech shapes and 6 correctives. It includes real eyeballs, lids, upper
and lower teeth, a tongue and a mouth interior. Every control runs from 0 to 1. Names ending in `Left` and `Right` mean his
own left and right, so either side can move alone. Full lists: `Rig/FacialControls/FacialControls.json`.

## Controls

| Area | Controls |
|---|---|
| Brows (L/R) | browUp, browInnerUp, browOuterUp, browDown, browOuterDown, browPinch |
| Eyes (L/R) | eyeBlink, eyeSquint, eyeWide, eyeLookUp, eyeLookDown, eyeLookIn, eyeLookOut, eyeLaugh, eyeSqueeze |
| Cheeks, nose (L/R) | cheekSquint, cheekPuff, noseSneer |
| Jaw | jawOpen, jawForward, jawLeft, jawRight |
| Mouth (L/R) | mouthSmile, mouthFrown, mouthDimple, mouthStretch, mouthPress, mouthPucker, mouthFunnel, mouthRollUpper, mouthRollLower, mouthUpperUp, mouthLowerDown, mouthCornerOpen, chinRaise, lipCornerPull, lipCornerDepress |
| Mouth (whole) | mouthClose, mouthLeft, mouthRight |
| Extras | irisSmall, blush, tired, tear |
| Speech | viseme_PP, FF, TH, DD, kk, CH, SS, nn, RR, aa, E, I, O, U |

The eyeballs turn with the bones `eye.L` and `eye.R`, so each can look its own way. The `eyeLook` shapes only move the lids to
follow. Turn the bone and set the matching `eyeLook` value together: 1 is 25 degrees.

## Correctives

Two shapes that look right alone can look wrong together. These six fix that:

| Shape (L/R) | Value | Why |
|---|---|---|
| eyeBlinkMid | 4 x blink x (1 - blink) | keeps a half-closed lid round the eyeball |
| cheekLid | cheekSquint x (1 - how shut the eye is) | a raised cheek lifts the lower lid |
| browLid | browDown x (1 - how shut the eye is) | a low brow presses on the upper lid |

"How shut the eye is" means eyeBlink + eyeLaugh + eyeSqueeze, at most 1.

**In Blender** they follow on their own. **In the GLB** they do not, because that format cannot store such rules. Every clip in
the GLB already has the right values in it. If you move `eyeBlink`, `cheekSquint` or `browDown` by hand in Three.js, set these
six too. `controls()` in `src/characters/adam/solve.ts` does it for you.

## Blender

Open `Adam.blend`, open the text `adam_panel.py` in the Text Editor and press Run Script once. In the 3D view press N and choose
**Adam**: pick an expression, an intensity, and a second expression to mix in. **Key this face** sets keyframes.

On the armature, `IK_hands`, `IK_feet` and `Look_at` go from 0 to 1. At 1, the red handles move the hands and feet and
the eyes follow `look_at`.

## Three.js, React Three Fiber and Remotion

```ts
const mixer = new THREE.AnimationMixer(gltf.scene);
const play = (name: string, weight: number) =>
  mixer.clipAction(THREE.AnimationClip.findByName(gltf.animations, name)).setEffectiveWeight(weight).play();
play("15_Shock", 0.7);          // 70% shock
play("01_Neutral", 0.3);        // the rest must be Neutral, so the weights add up to 1
```

In Remotion, `<Adam model={model} play={[{ clip: "15_Shock", weight: 0.7 }]} />` adds the Neutral part itself.

## Speech

Mix the 14 viseme shapes over any expression. In Remotion, `speak(frame, words)` picks them from word timings and spelling, not
from the recorded sound.

## How it was checked (2 January 2027)

`Adam.glb` was loaded in plain Three.js without Blender, and 1,942 points of the face were measured against Blender:

- all 29 expressions, one at half intensity and one 50/50 mix
- 91 frames from the 14 moving clips

The largest difference was under 0.5 mm. All 29 were also rendered in Three.js and looked at. To repeat it, run
`blender/adam/check_blend.py`, then `src/characters/adam/glb.check.ts` (commands at the top of each file).

Blender 5.3.1 note: export with animation mode "Actions". The "NLA Tracks" mode freezes the face in every moving clip.
