import { Audio } from "@remotion/media";
import { linearTiming, TransitionSeries } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { slide } from "@remotion/transitions/slide";
import { AbsoluteFill, interpolate, staticFile } from "remotion";
import { Background } from "../../components/Background";
import { Hud } from "../../components/Hud";
import { FollowCard } from "../../components/FollowCard";
import { FOLLOW_FRAMES, FOLLOW_TRANSITION } from "../../brand";

import { CloudChatScene } from "./scenes/CloudChatScene";
import { CompareScene } from "./scenes/CompareScene";
import { HookScene } from "./scenes/HookScene";
import { MythScene } from "./scenes/MythScene";
import { OutroScene } from "./scenes/OutroScene";
import { RedFlagsScene } from "./scenes/RedFlagsScene";
import { SecretChatScene } from "./scenes/SecretChatScene";
import { VerdictScene } from "./scenes/VerdictScene";

// CASE FILE #001 — "Is Telegram actually secure?"
// 8 scenes, 7 × 15-frame transitions → 1905 − 105 = 1800 frames = 60.0s @ 30fps
export const TelegramEpisode: React.FC = () => {
  return (
    <AbsoluteFill>
      <Background accent="#2AABEE" />

      <TransitionSeries>
        <TransitionSeries.Sequence name="Hook" durationInFrames={170}>
          <HookScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: 15 })} />
        <TransitionSeries.Sequence name="Myth" durationInFrames={180}>
          <MythScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: 15 })} />
        <TransitionSeries.Sequence name="Cloud Chats" durationInFrames={330}>
          <CloudChatScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition
          presentation={slide({ direction: "from-right" })}
          timing={linearTiming({ durationInFrames: 15 })}
        />
        <TransitionSeries.Sequence name="Secret Chats" durationInFrames={330}>
          <SecretChatScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: 15 })} />
        <TransitionSeries.Sequence name="Compare" durationInFrames={230}>
          <CompareScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition
          presentation={slide({ direction: "from-right" })}
          timing={linearTiming({ durationInFrames: 15 })}
        />
        <TransitionSeries.Sequence name="Red flags" durationInFrames={290}>
          <RedFlagsScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: 15 })} />
        <TransitionSeries.Sequence name="Verdict" durationInFrames={255}>
          <VerdictScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: 15 })} />
        <TransitionSeries.Sequence name="Outro" durationInFrames={120}>
          <OutroScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: FOLLOW_TRANSITION })} />
        <TransitionSeries.Sequence name="Follow" durationInFrames={FOLLOW_FRAMES}>
          <FollowCard accent="#2AABEE" />
        </TransitionSeries.Sequence>
      </TransitionSeries>

      <Hud caseNo="001" topic="TELEGRAM" accent="#2AABEE" />

      <Audio
        name="Music bed"
        src={staticFile("audio/music.wav")}
        volume={(f) =>
          interpolate(f, [0, 30, 1830, 1890], [0, 0.32, 0.32, 0], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          })
        }
      />
    </AbsoluteFill>
  );
};
