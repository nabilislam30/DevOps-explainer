// Timeline for Case File #001, driven by the recorded voiceover.
// Scene starts are global frames; each scene's own frame 0 is its start.
// Consecutive scenes overlap by TRANSITION frames (TransitionSeries).
// Generated from the forced alignment of the cleaned voiceover (public/audio/vo/playstation.wav).
// Every value is a frame on the episode timeline (30 fps). The voiceover starts at VO_START.
export const VO_START = 9;
export const VO_FRAMES = 2158;

// Global frame where each word starts (or ends, for *End).
export const CUE = {
  christmas: 14, // "christmas"
  millions: 55, // "millions"
  once: 137, // "once"
  onceEnd: 149, // "once"
  how: 170, // "how"
  cope: 203, // "cope"
  copeEnd: 214, // "cope"
  december: 237, // "december"
  hundredAnd: 279, // "a"
  million: 321, // "million"
  millionEnd: 333, // "million"
  players: 333, // "players"
  launch: 371, // "launch"
  holidays: 394, // "holidays"
  double: 439, // "double"
  triple: 466, // "triple"
  hundreds: 495, // "hundreds"
  secondEnd: 562, // "second"
  back: 581, // "back"
  ran: 660, // "ran"
  virtual: 703, // "virtual"
  serversEnd: 731, // "servers"
  eachOne: 746, // "each"
  wholeComputer: 769, // "whole"
  patch: 823, // "patch"
  update: 851, // "update"
  keepAnEye: 876, // "keep"
  eyeOnEnd: 895, // "on"
  sonyMoved: 914, // "so"
  moved: 927, // "moved"
  intoContainers: 950, // "containers"
  aContainer: 1015, // "a"
  runsAnywhere: 1091, // "runs"
  anywhereEnd: 1109, // "anywhere"
  quickToStart: 1124, // "it's"
  copy: 1177, // "copy"
  trafficSpikes: 1197, // "traffic"
  spikesEnd: 1223, // "spikes"
  andEasy: 1231, // "and"
  remove: 1249, // "remove"
  drops: 1267, // "drops"
  dropsEnd: 1279, // "drops"
  forThePs5: 1298, // "for"
  built: 1343, // "built"
  services: 1382, // "services"
  amazonRuns: 1405, // "amazon"
  database: 1457, // "database"
  cache: 1488, // "cache"
  queues: 1512, // "queues"
  muchLess: 1540, // "so"
  lookAfterEnd: 1610, // "after"
  afterTheSwitch: 1629, // "after"
  releasing: 1672, // "releasing"
  almost: 1701, // "almost"
  fourTimes: 1726, // "times"
  often: 1747, // "often"
  eachOneWent: 1763, // "each"
  tenth: 1801, // "tenth"
  timeEnd: 1829, // "time"
  theseDays: 1843, // "these"
  kubernetes: 1909, // "kubernetes"
  kubernetesEnd: 1929, // "kubernetes"
  soWhen: 1949, // "so"
  youDont: 1997, // "you"
  everything: 2024, // "everything"
  everythingEnd: 2040, // "everything"
  justThePart: 2048, // "just"
  busy: 2068, // "busy"
  busyEnd: 2079, // "busy"
  thatsHow: 2094, // "that's"
  morningEnd: 2163, // "morning"
} as const;
export const TRANSITION = 15;

// Where each scene starts on the episode timeline.
export const SCENE_START = {
  hook: 0,
  scale: 222,
  before: 568,
  containers: 902,
  ps5: 1286,
  results: 1617,
  lesson: 1937,
  outro: 2170,
  follow: 2275,
} as const;

export const PS_FRAMES = 2380;

type SceneName = keyof typeof SCENE_START;
const ORDER: SceneName[] = ["hook", "scale", "before", "containers", "ps5", "results", "lesson", "outro", "follow"];

// Length of each TransitionSeries.Sequence so the next scene starts on time.
export const sceneLength = (s: SceneName): number => {
  const i = ORDER.indexOf(s);
  const next = i + 1 < ORDER.length ? SCENE_START[ORDER[i + 1]] : PS_FRAMES;
  return next - SCENE_START[s] + (i + 1 < ORDER.length ? TRANSITION : 0);
};

// A word cue as a frame inside a given scene.
export const local = (s: SceneName, cue: keyof typeof CUE): number => CUE[cue] - SCENE_START[s];

// Sound effects sit under the voice in this episode.
export const sfx = (v: number) => v * 0.5;
