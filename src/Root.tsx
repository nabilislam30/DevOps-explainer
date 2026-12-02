import { Composition, Folder, Still } from "remotion";
import { PaletteCard } from "./components/PaletteCard";
import { PlayStationEpisode } from "./episodes/playstation/PlayStationEpisode";
import { BeforeScene as PSBefore } from "./episodes/playstation/scenes/BeforeScene";
import { ContainersScene as PSContainers } from "./episodes/playstation/scenes/ContainersScene";
import { HookScene as PSHook } from "./episodes/playstation/scenes/HookScene";
import { LessonScene as PSLesson } from "./episodes/playstation/scenes/LessonScene";
import { OutroScene as PSOutro } from "./episodes/playstation/scenes/OutroScene";
import { PS5Scene as PSPS5 } from "./episodes/playstation/scenes/PS5Scene";
import { ResultsScene as PSResults } from "./episodes/playstation/scenes/ResultsScene";
import { ScaleScene as PSScale } from "./episodes/playstation/scenes/ScaleScene";
import { TelegramEpisode } from "./episodes/telegram/TelegramEpisode";
import { CloudChatScene } from "./episodes/telegram/scenes/CloudChatScene";
import { CompareScene } from "./episodes/telegram/scenes/CompareScene";
import { HookScene } from "./episodes/telegram/scenes/HookScene";
import { MythScene } from "./episodes/telegram/scenes/MythScene";
import { OutroScene } from "./episodes/telegram/scenes/OutroScene";
import { RedFlagsScene } from "./episodes/telegram/scenes/RedFlagsScene";
import { SecretChatScene } from "./episodes/telegram/scenes/SecretChatScene";
import { VerdictScene } from "./episodes/telegram/scenes/VerdictScene";

// One <Folder> per episode. Each scene is also registered on its own
// ("connected compositions") so it can be previewed & edited in isolation.
export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="CaseFile001-Telegram"
        component={TelegramEpisode}
        width={1080}
        height={1920}
        fps={30}
        durationInFrames={1800}
      />
      <Folder name="CaseFile001-Scenes">
        <Composition id="TG-Hook" component={HookScene} width={1080} height={1920} fps={30} durationInFrames={170} />
        <Composition id="TG-Myth" component={MythScene} width={1080} height={1920} fps={30} durationInFrames={180} />
        <Composition id="TG-CloudChats" component={CloudChatScene} width={1080} height={1920} fps={30} durationInFrames={330} />
        <Composition id="TG-SecretChats" component={SecretChatScene} width={1080} height={1920} fps={30} durationInFrames={330} />
        <Composition id="TG-Compare" component={CompareScene} width={1080} height={1920} fps={30} durationInFrames={230} />
        <Composition id="TG-RedFlags" component={RedFlagsScene} width={1080} height={1920} fps={30} durationInFrames={290} />
        <Composition id="TG-Verdict" component={VerdictScene} width={1080} height={1920} fps={30} durationInFrames={255} />
        <Composition id="TG-Outro" component={OutroScene} width={1080} height={1920} fps={30} durationInFrames={120} />
      </Folder>

      <Composition
        id="CaseFile002-PlayStation"
        component={PlayStationEpisode}
        width={1080}
        height={1920}
        fps={30}
        durationInFrames={1800}
        defaultProps={{ palette: "midnight" as const }}
      />
      <Folder name="CaseFile002-Scenes">
        <Composition id="PS-Hook" component={PSHook} width={1080} height={1920} fps={30} durationInFrames={150} />
        <Composition id="PS-Scale" component={PSScale} width={1080} height={1920} fps={30} durationInFrames={260} />
        <Composition id="PS-Before" component={PSBefore} width={1080} height={1920} fps={30} durationInFrames={225} />
        <Composition id="PS-Containers" component={PSContainers} width={1080} height={1920} fps={30} durationInFrames={345} />
        <Composition id="PS-PS5" component={PSPS5} width={1080} height={1920} fps={30} durationInFrames={315} />
        <Composition id="PS-Results" component={PSResults} width={1080} height={1920} fps={30} durationInFrames={290} />
        <Composition id="PS-Lesson" component={PSLesson} width={1080} height={1920} fps={30} durationInFrames={200} />
        <Composition id="PS-Outro" component={PSOutro} width={1080} height={1920} fps={30} durationInFrames={120} />
      </Folder>

      <Folder name="Palettes">
        <Still id="PaletteCard" component={PaletteCard} width={1080} height={1920} defaultProps={{ palette: "midnight" as const }} />
      </Folder>
    </>
  );
};
