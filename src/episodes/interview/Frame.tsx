// Episode scaffolding for the Interview Questions template, so a new episode only writes its answer scenes:
// - cues(): word-cue lookup into a vo.ts (estimated or Whisper timings)
// - RoomOpening: clock close-up → pull back into the room → question card → "what they're really testing"
// - SeriesTag: the small corner tag (e.g. K8S · PART 1 · S1 · EP 1)
// - EpisodeFrame: face-cam intro and outro slots, the body, light leaks at the slot cuts, disclaimer, grain, sound bed
import React from "react";
import { AbsoluteFill, Easing, Img, Sequence, staticFile, useCurrentFrame } from "remotion";
import { Audio } from "@remotion/media";
import { LightLeak } from "../whatsapp/fx";
import { FaceCamSlot, QuestionCard, TestingCard } from "./Cards";
import { InterviewRoom } from "./InterviewRoom";
import { Finish, Key, Shot } from "./Stage";
import { DISPLAY, IQ, MONO, r01 } from "./theme";

export const INTRO_FRAMES = 90; // face-cam intro slot (3 s)
export const OUTRO_FRAMES = 90; // face-cam outro slot (3 s)

const clean = (w: string) => w.toLowerCase().replace(/[^a-z0-9'-]/g, "");

// at("pending", "node", 1) → frame (body-local) of the 2nd "node" in the "pending" section.
export const cues = <S extends string>(words: Record<string, [string, number][]>) => (sec: S, word: string, n = 0) => {
  const hits = (words[sec] ?? []).filter(([w]) => clean(w) === clean(word));
  if (!hits[n]) throw new Error(`cue not found: ${sec}/${word}`);
  return hits[n][1];
};

export const RoomOpening: React.FC<{
  number: string;
  question: string;
  hot?: string[];
  qAt: number; // first question word
  testingAt: number;
  endAt: number; // the next scene's first frame
  notText: string;
  yesText: string;
  clock?: { startSec?: number; minute?: number; hour?: number };
  pullAt?: number; // frame the camera finishes pulling back from the clock
  qOut?: number; // frame the question card leaves (default: just before the testing line)
  testingCardAt?: number; // frame the testing card lands (default: with the testing line)
  step?: number; // frames between question words
}> = ({ number, question, hot = [], qAt, testingAt, endAt, notText, yesText, clock, pullAt = 62, qOut, testingCardAt, step = 5 }) => {
  const f = useCurrentFrame();
  const tc = testingCardAt ?? testingAt;
  const keys: Key[] = [
    [0, 790, 470, 2.7, -3],
    [Math.round(pullAt * 0.4), 760, 520, 2.2, -1],
    [pullAt, 540, 880, 1.04, 0],
    [tc, 540, 940, 1.16, 0.6],
    [endAt, 540, 1000, 1.32, 1],
  ];
  const dim = r01(f, tc - 10, tc + 10);
  return (
    <>
      <Shot from={0} to={endAt} keys={keys} whipIn={false}>
        <div style={{ position: "absolute", inset: 0, filter: dim > 0 ? `blur(${dim * 10}px) brightness(${1 - dim * 0.45})` : undefined }}>
          <InterviewRoom par={r01(f, 20, endAt, Easing.inOut(Easing.quad))} sheetGlow={r01(f, qAt - 10, qAt + 10) * (1 - dim)} clock={clock} />
        </div>
      </Shot>
      <AbsoluteFill style={{ opacity: 1 - r01(f, endAt - 6, endAt + 6) }}>
        <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(4,6,10,.75) 0%, rgba(4,6,10,0) 45%)", opacity: r01(f, qAt - 10, qAt + 6) }} />
        <QuestionCard number={number} text={question} at={qAt} step={step} hot={hot} y={760} out={qOut ?? testingAt - 8} />
        <TestingCard at={tc} not={notText} yes={yesText} y={520} />
      </AbsoluteFill>
    </>
  );
};

export const SeriesTag: React.FC<{ text: string; from?: number; to?: number }> = ({ text, from = 0, to = 1e9 }) => {
  const f = useCurrentFrame();
  const o = r01(f, from, from + 12) * (1 - r01(f, to - 8, to));
  if (o <= 0) return null;
  return (
    <div style={{ position: "absolute", left: 60, top: 140, display: "flex", alignItems: "center", gap: 12, padding: "10px 18px", borderRadius: 14, background: "rgba(6,10,16,.72)", border: `1.5px solid ${IQ.faint}`, opacity: o, transform: `translateX(${(1 - r01(f, from, from + 14)) * -30}px)` }}>
      <div style={{ width: 10, height: 10, borderRadius: 5, background: IQ.cyan, boxShadow: `0 0 10px ${IQ.cyan}` }} />
      <span style={{ font: `700 22px ${MONO}`, letterSpacing: ".16em", color: IQ.steel }}>{text}</span>
    </div>
  );
};

export const K8S_DISCLAIMER =
  "Kubernetes and the Kubernetes logo are registered trademarks of The Linux Foundation, shown only to identify the project. Not affiliated with or endorsed by The Linux Foundation or the CNCF. Terminal output is an example.";

export const EpisodeFrame: React.FC<{
  body: number; // body length in frames
  bed?: string; // public/ path of the sound bed
  disclaimer?: string;
  logo?: { src: string; ratio: number };
  intro?: string; // public/ path of the user's face-cam intro clip, when filmed
  outro?: string;
  children: React.ReactNode;
}> = ({ body, bed, disclaimer = K8S_DISCLAIMER, logo = { src: "brand/kubernetes-icon-color.svg", ratio: 223.35 / 230.1 }, intro, outro, children }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: IQ.bg }}>
      {bed ? <Audio src={staticFile(bed)} /> : null}
      <Sequence durationInFrames={INTRO_FRAMES}>
        <FaceCamSlot kind="INTRO" seconds={3} dur={INTRO_FRAMES} fadeOut={false} src={intro} note="Placeholder: film your intro, about 3 seconds" />
      </Sequence>
      <Sequence from={INTRO_FRAMES} durationInFrames={body}>
        {children}
      </Sequence>
      <Sequence from={INTRO_FRAMES + body} durationInFrames={OUTRO_FRAMES}>
        <FaceCamSlot kind="OUTRO" seconds={3} dur={OUTRO_FRAMES} fadeIn={false} src={outro} note="Placeholder: film your outro, about 3 seconds" />
        <div style={{ position: "absolute", left: 90, right: 90, bottom: 90, textAlign: "center", font: `500 22px/1.35 ${DISPLAY}`, color: IQ.dim }}>
          {logo ? <Img src={staticFile(logo.src)} style={{ width: 40, height: 40 * logo.ratio, verticalAlign: "middle", marginRight: 10 }} /> : null}
          {disclaimer}
        </div>
      </Sequence>
      <LightLeak l={f - INTRO_FRAMES + 4} seed={9} />
      <LightLeak l={f - INTRO_FRAMES - body + 4} seed={12} />
      <Finish />
    </AbsoluteFill>
  );
};
