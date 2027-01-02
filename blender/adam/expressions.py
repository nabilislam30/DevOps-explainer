"""Adam's 29 expressions. Each one sets brows, lids, eyes, cheeks, mouth, jaw and head together.

Head and gaze are in degrees. Head: x nods down, y tips towards his left shoulder, z turns to his left. Gaze: x to his left, z up, and how far the eyes turn in (7 at rest).
A control without Left or Right moves both sides; Left and Right are his own.
shrug turns the shoulders up (degrees), lift raises them and sink lowers the head between them, sway moves it to his left (model units).
"""
import rig as R

NECK = .12            # the neck stays upright; nearly all of the tilt happens at the top of it
DRAW = .18            # raised shoulders are also drawn in towards the neck


def E(face, gaze=(0, 0), head=(0, 0, 0), shrug=0., lift=0., sink=0., sway=0., chest=0.):
    """A pair of numbers is (his left, his right)."""
    out = {}
    for k, v in face.items():
        if isinstance(v, tuple):
            out[k + "Left"], out[k + "Right"] = v
        else:
            out[k] = v
    assert all(0 <= v <= 1 for v in out.values()), out      # every control runs from 0 to 100%
    return dict(face=out, gaze=gaze, head=head, shrug=shrug, lift=lift, sink=sink, sway=sway, chest=chest)


EXPRESSIONS = {
    "Neutral": E({}),
    "Friendly smile": E(dict(mouthSmile=(.86, .84), mouthPress=.25, cheekSquint=.15, browOuterUp=.08), gaze=(0, 1, 9), head=(0, 0, .7)),
    "Genuine happiness": E(dict(browUp=.14, browOuterUp=.16, eyeSquint=.30, cheekSquint=.80, mouthSmile=1., mouthUpperUp=.58, mouthLowerDown=.27, mouthCornerOpen=.06),
                           gaze=(1, 2, 9), head=(-2.5, 0, 1)),
    "Excitement": E(dict(browUp=.88, eyeWide=.85, cheekSquint=.15, mouthSmile=.90, mouthLowerDown=.20, mouthUpperUp=.06, jawOpen=.70), gaze=(1, -3, 9), head=(-7, 0, 1.6)),
    "Curiosity": E(dict(browUp=(.92, 0.), browInnerUp=(0., .32), browDown=(0., .50), browOuterDown=(.05, .15), browPinch=(.15, .10), eyeWide=(.25, .10),
                        jawOpen=.25, mouthPucker=.32, mouthLeft=.25, mouthFrown=.15), gaze=(19, 7, 6), head=(-2, -16, 5.3), sway=.06),
    "Confusion": E(dict(browInnerUp=(.22, .12), browDown=(.98, .84), browOuterDown=.22, browPinch=.85, jawOpen=.27, mouthPucker=.15, mouthFrown=.35, mouthRight=.08),
                   gaze=(.5, 3, 12), head=(4, 11.8, -.5), sway=-.08),
    "Deep concentration": E(dict(browDown=1., browPinch=.90, eyeBlink=.10, eyeSquint=.20, mouthPress=.25, mouthPucker=.12), gaze=(-1, 2, 12), head=(19, 0, 3), sink=.05),
    "Suspicion": E(dict(browOuterUp=(.30, 0.), browDown=(.80, 1.), browOuterDown=(0., .95), browPinch=.45, eyeBlink=(.10, .27), eyeSquint=(.25, .40), mouthFrown=.20, mouthPress=.25,
                        mouthPucker=.12), gaze=(25, 4, 3), head=(-2, -6.4, 11)),
    "Disbelief": E(dict(browUp=(.85, 0.), browOuterUp=(.14, 0.), browInnerUp=(0., .55), browDown=(0., .52), browPinch=(.10, .20), eyeWide=.95, irisSmall=.35,
                        mouthFrown=.60, jawOpen=.46, mouthPucker=.30, mouthLeft=.12), gaze=(0, 0, 12), head=(-6.8, -6.7, 4), sway=.05),
    "Mild annoyance": E(dict(browDown=(.78, .82), browOuterDown=.46, browPinch=.62, eyeBlink=.38, mouthFrown=.18, mouthPress=.25, mouthPucker=.18, mouthLeft=.10), gaze=(1, 13, 11), head=(-1.3, -3.3, 3.6), sway=.03),
    "Frustration": E(dict(browDown=1., browOuterDown=(.10, .18), browPinch=.80, eyeSqueeze=1., noseSneer=.85, cheekSquint=.80, mouthSmile=.18, mouthStretch=.32, mouthUpperUp=.68,
                          mouthLowerDown=.16, mouthCornerOpen=.60, mouthLeft=.05), head=(0, -3.8, 2.7)),
    "Embarrassment": E(dict(browUp=(.22, .10), browInnerUp=.48, browDown=(.55, .42), eyeBlink=(.24, .31), cheekSquint=.25, mouthSmile=(.98, .62), mouthPress=.25, blush=1.),
                       gaze=(-15, -14, 10), head=(13, -5.8, -4.8), sway=.02, sink=.06),
    "Nervousness": E(dict(browInnerUp=.62, browDown=(.54, .62), browPinch=.30, eyeWide=.20, mouthSmile=(.28, 0.), mouthFrown=(0., .18), mouthStretch=.18, mouthUpperUp=(.34, .16),
                          mouthLowerDown=(.20, .12), mouthCornerOpen=.15), gaze=(-29, 6, 4), head=(-1.5, -1.5, 0)),
    "Concern": E(dict(browInnerUp=(.76, .68), browDown=(.66, .74), browOuterDown=.18, browPinch=.20, eyeWide=.25, jawOpen=.27, mouthPucker=.22, mouthFrown=.42, mouthLeft=.08),
                 gaze=(-2, 3, 12), head=(-3, -7.2, 6.5), sway=.03, sink=.03),
    "Shock": E(dict(browUp=.72, browOuterUp=.10, browOuterDown=.12, eyeWide=.95, irisSmall=.50, jawOpen=.90, mouthFunnel=.80, mouthPucker=.12, mouthUpperUp=.10, mouthRollUpper=1.), gaze=(0, -3, 9), head=(-8, 0, 0), sink=.02),
    "Panic": E(dict(browInnerUp=.72, browDown=(.52, .46), browOuterDown=.16, browPinch=.55, eyeWide=1., irisSmall=1., mouthSmile=.46, mouthStretch=.52, mouthUpperUp=.16,
                    mouthLowerDown=.14, mouthCornerOpen=.85, jawOpen=1., noseSneer=.2), gaze=(1, -6, 13), head=(-5.6, 0, 0), shrug=5, lift=.35, sink=.05),
    "Fear": E(dict(browInnerUp=(.66, .74), browOuterDown=.06, browPinch=.32, eyeWide=1., irisSmall=.60, mouthFrown=.52, mouthStretch=.55, mouthUpperUp=.34, mouthLowerDown=.52,
                   mouthCornerOpen=.45), gaze=(22, 0, 8), head=(-8, 0, 7.8), shrug=1.5, sink=.05, sway=-.03),
    "Exhaustion": E(dict(browUp=.12, browInnerUp=.25, browOuterDown=.20, eyeBlink=.54, tired=1., mouthFrown=.42, jawOpen=.44, mouthPucker=.14, mouthLowerDown=.05), gaze=(0, -9, 10), head=(5, 6.9, 3.7),
                    sink=.08, sway=-.04, chest=2),
    "Disappointment": E(dict(browInnerUp=.88, browDown=.72, browOuterDown=.28, browPinch=.15, eyeBlink=.20, mouthFrown=.34, mouthPress=.25, mouthPucker=.12), gaze=(1, -23, 11), head=(10, -1, .7), sink=.05),
    "Sadness": E(dict(browInnerUp=.90, browDown=.56, browOuterDown=.34, browPinch=.30, mouthFrown=1., jawOpen=.24, mouthStretch=.12, mouthUpperUp=.03, chinRaise=.1, tear=1.), gaze=(0, 2, 10), head=(1, -1.2, 1.8), sink=.03),
    "Relief": E(dict(browUp=(.42, .32), browInnerUp=.22, browOuterDown=.12, eyeBlink=1., mouthSmile=(.60, .62), mouthLowerDown=.12, jawOpen=.33, cheekSquint=.1), gaze=(0, 0, 7), head=(-19, -4.7, 3.6), sway=.03),
    "Confidence": E(dict(browDown=(.62, .66), browOuterDown=(.52, .58), browPinch=.10, eyeSquint=.08, mouthSmile=(.74, .62), mouthPress=.25), gaze=(1, 1, 11), chest=-1),
    "Smug satisfaction": E(dict(browUp=(1., 0.), browOuterUp=(.40, 0.), browInnerUp=(.15, .15), browDown=(0., .24), eyeBlink=(.38, .44), mouthSmile=(.92, .30), mouthPress=.25, mouthDimple=(.4, 0.)),
                           gaze=(-4, 1, 11), head=(-10.4, -8.8, 9), sway=.06),
    "Realisation": E(dict(browUp=(.86, .80), eyeWide=.95, mouthSmile=(.62, .46), jawOpen=.55, mouthPucker=.08, mouthUpperUp=.04), gaze=(0, -2, 11), head=(-3.4, 0, .9)),
    "Deadpan": E(dict(browDown=.42, browOuterDown=.55, eyeBlink=0.43, mouthPress=.25, mouthPucker=.22), gaze=(1, 4, 11), head=(0, 0, .5)),
    "Sarcastic expression": E(dict(browUp=(.58, .04), browOuterDown=.10, eyeBlink=(.05, .12), mouthSmile=(1., .10), mouthPress=.25, mouthDimple=(.5, 0.), cheekSquint=(.25, 0.)),
                              gaze=(5, 23, 12), head=(-1.2, -11, 3.3), sway=.06),
    "Raised eyebrow": E(dict(browUp=(0., .36), browOuterUp=(0., .76), browDown=(.78, .18), browOuterDown=(1., 0.), browPinch=.12, eyeWide=(0., .35), eyeSquint=(.15, 0.),
                             mouthPress=.25, mouthFrown=.05, mouthPucker=.24), gaze=(1, 0, 12), head=(-2, .9, .9), sway=-.02),
    "Awkward smile": E(dict(browInnerUp=(.72, .80), browDown=(.12, .30), browPinch=.18, eyeWide=.15, cheekSquint=.15, mouthSmile=.48, mouthStretch=.54, mouthUpperUp=.27, mouthLowerDown=.46,
                            mouthCornerOpen=.40), gaze=(30, 4, 4), head=(-3.3, 0, 2.6)),
    "Uncontrollable laughter": E(dict(browUp=(.30, .20), browDown=.40, browOuterDown=.12, eyeLaugh=1., cheekSquint=1., mouthSmile=1., mouthStretch=.25, mouthUpperUp=.62, mouthLowerDown=.20, mouthCornerOpen=.12,
                                      jawOpen=.88, noseSneer=.25), gaze=(0, 0, 7), head=(-16, -4.3, .3), shrug=1.5, sink=-.02, chest=-2),
}


def express(name, pose=None, amount=1.):
    """Adds an expression to a pose (relaxed standing if none is given)."""
    p = pose or R.relaxed()
    e = EXPRESSIONS[name]
    f = {}
    for k, v in e["face"].items():
        for n in ([k + "Left", k + "Right"] if k in R.PAIRS else [k]):
            f[n] = f.get(n, 0) + v * amount
    p.face(**f)
    x, y, z = (a * amount for a in e["head"])
    p.rot("neck", x * NECK, y * NECK, z * NECK).rot("head", x * (1 - NECK), y * (1 - NECK), z * (1 - NECK))
    p.both("clavicle", y=-e["shrug"] * amount)
    for s in "LR":
        p.slide("clavicle." + s, x=-DRAW * e["lift"] * amount * (1 if s == "L" else -1), z=e["lift"] * amount)
    p.slide("head", x=e["sway"] * amount, z=-e["sink"] * amount)
    p.rot("chest", x=e["chest"] * amount)
    g = tuple(e["gaze"]) + (7.,) * (3 - len(e["gaze"]))
    return p.gaze(g[0] * amount, g[1] * amount, 7 + (g[2] - 7) * amount)
