import { Composition, Folder } from "remotion";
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
    </>
  );
};
