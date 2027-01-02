# Adam: the 29 expressions

Each one is a preset of the same model: face controls (0 to 1), gaze, head and shoulders. The same numbers are in
`Expressions/<name>/<name>.json`, and each is a clip with that name in `Adam.glb` and `Adam.blend`.

- **Intensity:** 0% is 01 Neutral, 100% is the values below. Play the clip at the weight you want and 01 Neutral at the rest.
- **Changing expression:** fade one clip out while the next fades in. 8 to 12 frames at 30 fps looks natural.
- **Mixing:** give two clips weights that add up to 1, such as 0.5 Friendly smile and 0.5 Concern.
- **Talking:** add the viseme shapes on top. Keep wide-open faces (04, 15, 16, 29) at 50% or less while he speaks.
- Left and right are his own. Head is nod down / tip to his left / turn to his left, gaze is to his left / up, in degrees.

| No. | Expression | Head | Gaze | Face controls |
|---|---|---|---|---|
| 01 | Neutral | 0 / 0 / 0 | 0 / 0 | all at 0 |
| 02 | Friendly smile | 0 / 0 / 0.7 | 0 / 1 | mouthSmile L 0.86 R 0.84, mouthPress 0.25, cheekSquint 0.15, browOuterUp 0.08 |
| 03 | Genuine happiness | -2.5 / 0 / 1 | 1 / 2 | browUp 0.14, browOuterUp 0.16, eyeSquint 0.3, cheekSquint 0.8, mouthSmile 1, mouthUpperUp 0.58, mouthLowerDown 0.27, mouthCornerOpen 0.06 |
| 04 | Excitement | -7 / 0 / 1.6 | 1 / -3 | browUp 0.88, eyeWide 0.85, cheekSquint 0.15, mouthSmile 0.9, mouthLowerDown 0.2, mouthUpperUp 0.06, jawOpen 0.7 |
| 05 | Curiosity | -2 / -16 / 5.3 | 19 / 7 | browUp L 0.92 R 0, browInnerUp L 0 R 0.32, browDown L 0 R 0.5, browOuterDown L 0.05 R 0.15, browPinch L 0.15 R 0.1, eyeWide L 0.25 R 0.1, jawOpen 0.25, mouthPucker 0.32, mouthLeft 0.25, mouthFrown 0.15 |
| 06 | Confusion | 4 / 11.8 / -0.5 | 0.5 / 3 | browInnerUp L 0.22 R 0.12, browDown L 0.98 R 0.84, browOuterDown 0.22, browPinch 0.85, jawOpen 0.27, mouthPucker 0.15, mouthFrown 0.35, mouthRight 0.08 |
| 07 | Deep concentration | 19 / 0 / 3 | -1 / 2 | browDown 1, browPinch 0.9, eyeBlink 0.1, eyeSquint 0.2, mouthPress 0.25, mouthPucker 0.12 |
| 08 | Suspicion | -2 / -6.4 / 11 | 25 / 4 | browOuterUp L 0.3 R 0, browDown L 0.8 R 1, browOuterDown L 0 R 0.95, browPinch 0.45, eyeBlink L 0.1 R 0.27, eyeSquint L 0.25 R 0.4, mouthFrown 0.2, mouthPress 0.25, mouthPucker 0.12 |
| 09 | Disbelief | -6.8 / -6.7 / 4 | 0 / 0 | browUp L 0.85 R 0, browOuterUp L 0.14 R 0, browInnerUp L 0 R 0.55, browDown L 0 R 0.52, browPinch L 0.1 R 0.2, eyeWide 0.95, irisSmall 0.35, mouthFrown 0.6, jawOpen 0.46, mouthPucker 0.3, mouthLeft 0.12 |
| 10 | Mild annoyance | -1.3 / -3.3 / 3.6 | 1 / 13 | browDown L 0.78 R 0.82, browOuterDown 0.46, browPinch 0.62, eyeBlink 0.38, mouthFrown 0.18, mouthPress 0.25, mouthPucker 0.18, mouthLeft 0.1 |
| 11 | Frustration | 0 / -3.8 / 2.7 | 0 / 0 | browDown 1, browOuterDown L 0.1 R 0.18, browPinch 0.8, eyeSqueeze 1, noseSneer 0.85, cheekSquint 0.8, mouthSmile 0.18, mouthStretch 0.32, mouthUpperUp 0.68, mouthLowerDown 0.16, mouthCornerOpen 0.6, mouthLeft 0.05 |
| 12 | Embarrassment | 13 / -5.8 / -4.8 | -15 / -14 | browUp L 0.22 R 0.1, browInnerUp 0.48, browDown L 0.55 R 0.42, eyeBlink L 0.24 R 0.31, cheekSquint 0.25, mouthSmile L 0.98 R 0.62, mouthPress 0.25, blush 1 |
| 13 | Nervousness | -1.5 / -1.5 / 0 | -29 / 6 | browInnerUp 0.62, browDown L 0.54 R 0.62, browPinch 0.3, eyeWide 0.2, mouthSmile L 0.28 R 0, mouthFrown L 0 R 0.18, mouthStretch 0.18, mouthUpperUp L 0.34 R 0.16, mouthLowerDown L 0.2 R 0.12, mouthCornerOpen 0.15 |
| 14 | Concern | -3 / -7.2 / 6.5 | -2 / 3 | browInnerUp L 0.76 R 0.68, browDown L 0.66 R 0.74, browOuterDown 0.18, browPinch 0.2, eyeWide 0.25, jawOpen 0.27, mouthPucker 0.22, mouthFrown 0.42, mouthLeft 0.08 |
| 15 | Shock | -8 / 0 / 0 | 0 / -3 | browUp 0.72, browOuterUp 0.1, browOuterDown 0.12, eyeWide 0.95, irisSmall 0.5, jawOpen 0.9, mouthFunnel 0.8, mouthPucker 0.12, mouthUpperUp 0.1, mouthRollUpper 1 |
| 16 | Panic | -5.6 / 0 / 0 | 1 / -6 | browInnerUp 0.72, browDown L 0.52 R 0.46, browOuterDown 0.16, browPinch 0.55, eyeWide 1, irisSmall 1, mouthSmile 0.46, mouthStretch 0.52, mouthUpperUp 0.16, mouthLowerDown 0.14, mouthCornerOpen 0.85, jawOpen 1, noseSneer 0.2, shoulders up 5°, shoulders raised 0.35 |
| 17 | Fear | -8 / 0 / 7.8 | 22 / 0 | browInnerUp L 0.66 R 0.74, browOuterDown 0.06, browPinch 0.32, eyeWide 1, irisSmall 0.6, mouthFrown 0.52, mouthStretch 0.55, mouthUpperUp 0.34, mouthLowerDown 0.52, mouthCornerOpen 0.45, shoulders up 1.5° |
| 18 | Exhaustion | 5 / 6.9 / 3.7 | 0 / -9 | browUp 0.12, browInnerUp 0.25, browOuterDown 0.2, eyeBlink 0.54, tired 1, mouthFrown 0.42, jawOpen 0.44, mouthPucker 0.14, mouthLowerDown 0.05 |
| 19 | Disappointment | 10 / -1 / 0.7 | 1 / -23 | browInnerUp 0.88, browDown 0.72, browOuterDown 0.28, browPinch 0.15, eyeBlink 0.2, mouthFrown 0.34, mouthPress 0.25, mouthPucker 0.12 |
| 20 | Sadness | 1 / -1.2 / 1.8 | 0 / 2 | browInnerUp 0.9, browDown 0.56, browOuterDown 0.34, browPinch 0.3, mouthFrown 1, jawOpen 0.24, mouthStretch 0.12, mouthUpperUp 0.03, chinRaise 0.1, tear 1 |
| 21 | Relief | -19 / -4.7 / 3.6 | 0 / 0 | browUp L 0.42 R 0.32, browInnerUp 0.22, browOuterDown 0.12, eyeBlink 1, mouthSmile L 0.6 R 0.62, mouthLowerDown 0.12, jawOpen 0.33, cheekSquint 0.1 |
| 22 | Confidence | 0 / 0 / 0 | 1 / 1 | browDown L 0.62 R 0.66, browOuterDown L 0.52 R 0.58, browPinch 0.1, eyeSquint 0.08, mouthSmile L 0.74 R 0.62, mouthPress 0.25 |
| 23 | Smug satisfaction | -10.4 / -8.8 / 9 | -4 / 1 | browUp L 1 R 0, browOuterUp L 0.4 R 0, browInnerUp L 0.15 R 0.15, browDown L 0 R 0.24, eyeBlink L 0.38 R 0.44, mouthSmile L 0.92 R 0.3, mouthPress 0.25, mouthDimple L 0.4 R 0 |
| 24 | Realisation | -3.4 / 0 / 0.9 | 0 / -2 | browUp L 0.86 R 0.8, eyeWide 0.95, mouthSmile L 0.62 R 0.46, jawOpen 0.55, mouthPucker 0.08, mouthUpperUp 0.04 |
| 25 | Deadpan | 0 / 0 / 0.5 | 1 / 4 | browDown 0.42, browOuterDown 0.55, eyeBlink 0.43, mouthPress 0.25, mouthPucker 0.22 |
| 26 | Sarcastic expression | -1.2 / -11 / 3.3 | 5 / 23 | browUp L 0.58 R 0.04, browOuterDown 0.1, eyeBlink L 0.05 R 0.12, mouthSmile L 1 R 0.1, mouthPress 0.25, mouthDimple L 0.5 R 0, cheekSquint L 0.25 R 0 |
| 27 | Raised eyebrow | -2 / 0.9 / 0.9 | 1 / 0 | browUp L 0 R 0.36, browOuterUp L 0 R 0.76, browDown L 0.78 R 0.18, browOuterDown L 1 R 0, browPinch 0.12, eyeWide L 0 R 0.35, eyeSquint L 0.15 R 0, mouthPress 0.25, mouthFrown 0.05, mouthPucker 0.24 |
| 28 | Awkward smile | -3.3 / 0 / 2.6 | 30 / 4 | browInnerUp L 0.72 R 0.8, browDown L 0.12 R 0.3, browPinch 0.18, eyeWide 0.15, cheekSquint 0.15, mouthSmile 0.48, mouthStretch 0.54, mouthUpperUp 0.27, mouthLowerDown 0.46, mouthCornerOpen 0.4 |
| 29 | Uncontrollable laughter | -16 / -4.3 / 0.3 | 0 / 0 | browUp L 0.3 R 0.2, browDown 0.4, browOuterDown 0.12, eyeLaugh 1, cheekSquint 1, mouthSmile 1, mouthStretch 0.25, mouthUpperUp 0.62, mouthLowerDown 0.2, mouthCornerOpen 0.12, jawOpen 0.88, noseSneer 0.25, shoulders up 1.5° |
