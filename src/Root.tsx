import { Composition, Folder, Still } from "remotion";
import { FollowCard } from "./components/FollowCard";
import { AutoscaleEpisode } from "./episodes/k8s/retired/casefile005/AutoscaleEpisode";
import { AutoscalingLesson } from "./episodes/k8s/retired/autoscaling-v1/AutoscalingLesson";
import { AutoscalingStory, STORY_FRAMES } from "./episodes/k8s/ep01-autoscaling/AutoscalingStory";
import { IconStyleBoard } from "./episodes/k8s/ep02-irsa/IconStyles";
import { IrsaExplainer } from "./episodes/k8s/ep02-irsa/IrsaExplainer";
import { PaletteCard } from "./components/PaletteCard";
import { LiveEpisode } from "./episodes/live/LiveEpisode";
import { CdnScene as LCdn } from "./episodes/live/scenes/CdnScene";
import { CompareScene as LCompare } from "./episodes/live/scenes/CompareScene";
import { HookScene as LHook } from "./episodes/live/scenes/HookScene";
import { IngestScene as LIngest } from "./episodes/live/scenes/IngestScene";
import { LessonScene as LLesson } from "./episodes/live/scenes/LessonScene";
import { OutroScene as LOutro } from "./episodes/live/scenes/OutroScene";
import { PackageScene as LPackage } from "./episodes/live/scenes/PackageScene";
import { PlayerScene as LPlayer } from "./episodes/live/scenes/PlayerScene";
import { ProtocolsScene as LProtocols } from "./episodes/live/scenes/ProtocolsScene";
import { TranscodeScene as LTranscode } from "./episodes/live/scenes/TranscodeScene";
import { MapsEpisode } from "./episodes/maps/MapsEpisode";
import { EtaScene as MEta } from "./episodes/maps/scenes/EtaScene";
import { HookScene as MHook } from "./episodes/maps/scenes/HookScene";
import { LessonScene as MLesson } from "./episodes/maps/scenes/LessonScene";
import { LocationScene as MLocation } from "./episodes/maps/scenes/LocationScene";
import { OutroScene as MOutro } from "./episodes/maps/scenes/OutroScene";
import { RerouteScene as MReroute } from "./episodes/maps/scenes/RerouteScene";
import { RouteScene as MRoute } from "./episodes/maps/scenes/RouteScene";
import { TilesScene as MTiles } from "./episodes/maps/scenes/TilesScene";
import { RobloxEpisode } from "./episodes/roblox/RobloxEpisode";
import { CellsScene as RCells } from "./episodes/roblox/scenes/CellsScene";
import { FallScene as RFall } from "./episodes/roblox/scenes/FallScene";
import { HookScene as RHook } from "./episodes/roblox/scenes/HookScene";
import { LessonScene as RLesson } from "./episodes/roblox/scenes/LessonScene";
import { OutroScene as ROutro } from "./episodes/roblox/scenes/OutroScene";
import { ResultsScene as RResults } from "./episodes/roblox/scenes/ResultsScene";
import { SetupScene as RSetup } from "./episodes/roblox/scenes/SetupScene";
import { TestScene as RTest } from "./episodes/roblox/scenes/TestScene";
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
        durationInFrames={1890}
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
        durationInFrames={1890}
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

      <Composition
        id="CaseFile003-LiveStreaming"
        component={LiveEpisode}
        width={1080}
        height={1920}
        fps={30}
        durationInFrames={1890}
        defaultProps={{ palette: "liveRed" as const }}
      />
      <Folder name="CaseFile003-Scenes">
        <Composition id="LS-Hook" component={LHook} width={1080} height={1920} fps={30} durationInFrames={150} />
        <Composition id="LS-Compare" component={LCompare} width={1080} height={1920} fps={30} durationInFrames={195} />
        <Composition id="LS-Ingest" component={LIngest} width={1080} height={1920} fps={30} durationInFrames={225} />
        <Composition id="LS-Transcode" component={LTranscode} width={1080} height={1920} fps={30} durationInFrames={225} />
        <Composition id="LS-Package" component={LPackage} width={1080} height={1920} fps={30} durationInFrames={210} />
        <Composition id="LS-Protocols" component={LProtocols} width={1080} height={1920} fps={30} durationInFrames={240} />
        <Composition id="LS-CDN" component={LCdn} width={1080} height={1920} fps={30} durationInFrames={195} />
        <Composition id="LS-Player" component={LPlayer} width={1080} height={1920} fps={30} durationInFrames={225} />
        <Composition id="LS-Lesson" component={LLesson} width={1080} height={1920} fps={30} durationInFrames={150} />
        <Composition id="LS-Outro" component={LOutro} width={1080} height={1920} fps={30} durationInFrames={120} />
      </Folder>



      <Composition
        id="Backlog-Roblox"
        component={RobloxEpisode}
        width={1080}
        height={1920}
        fps={30}
        durationInFrames={1890}
        defaultProps={{ palette: "graphite" as const }}
      />
      <Folder name="Backlog-Roblox-Scenes">
        <Composition id="RB-Hook" component={RHook} width={1080} height={1920} fps={30} durationInFrames={150} />
        <Composition id="RB-Setup" component={RSetup} width={1080} height={1920} fps={30} durationInFrames={270} />
        <Composition id="RB-Fall" component={RFall} width={1080} height={1920} fps={30} durationInFrames={345} />
        <Composition id="RB-Cells" component={RCells} width={1080} height={1920} fps={30} durationInFrames={330} />
        <Composition id="RB-Test" component={RTest} width={1080} height={1920} fps={30} durationInFrames={270} />
        <Composition id="RB-Results" component={RResults} width={1080} height={1920} fps={30} durationInFrames={255} />
        <Composition id="RB-Lesson" component={RLesson} width={1080} height={1920} fps={30} durationInFrames={165} />
        <Composition id="RB-Outro" component={ROutro} width={1080} height={1920} fps={30} durationInFrames={120} />
      </Folder>

      <Composition
        id="CaseFile004-GoogleMaps"
        component={MapsEpisode}
        width={1080}
        height={1920}
        fps={30}
        durationInFrames={1890}
        defaultProps={{ palette: "mapsNight" as const }}
      />
      <Folder name="CaseFile004-Scenes">
        <Composition id="GM-Hook" component={MHook} width={1080} height={1920} fps={30} durationInFrames={150} />
        <Composition id="GM-Tiles" component={MTiles} width={1080} height={1920} fps={30} durationInFrames={285} />
        <Composition id="GM-Location" component={MLocation} width={1080} height={1920} fps={30} durationInFrames={270} />
        <Composition id="GM-Route" component={MRoute} width={1080} height={1920} fps={30} durationInFrames={360} />
        <Composition id="GM-ETA" component={MEta} width={1080} height={1920} fps={30} durationInFrames={255} />
        <Composition id="GM-Reroute" component={MReroute} width={1080} height={1920} fps={30} durationInFrames={300} />
        <Composition id="GM-Lesson" component={MLesson} width={1080} height={1920} fps={30} durationInFrames={165} />
        <Composition id="GM-Outro" component={MOutro} width={1080} height={1920} fps={30} durationInFrames={120} />
      </Folder>


      {/* ---------- Kubernetes Explained (teaching series): everything Kubernetes lives here ---------- */}
      <Folder name="Kubernetes-Explained">
        <Composition
          id="K8sExplained-01-Autoscaling"
          component={AutoscalingStory}
          width={1080}
          height={1920}
          fps={30}
          durationInFrames={STORY_FRAMES}
          defaultProps={{ palette: "royalIndigo" as const }}
        />
        <Composition id="K8sExplained-02-IRSA" component={IrsaExplainer} width={1920} height={1080} fps={60} durationInFrames={1350} />
        <Still id="K8sExplained-02-IRSA-IconStyles" component={IconStyleBoard} width={1920} height={1080} />
        <Folder name="Kubernetes-Explained-Retired">
          <Composition
            id="Retired-K8sExplained-01-v1"
            component={AutoscalingLesson}
            width={1080}
            height={1920}
            fps={30}
            durationInFrames={3600}
            defaultProps={{ palette: "royalIndigo" as const }}
          />
          <Composition
            id="Retired-CaseFile005-Autoscaling"
            component={AutoscaleEpisode}
            width={1080}
            height={1920}
            fps={30}
            durationInFrames={1890}
            defaultProps={{ palette: "royalIndigo" as const }}
          />
        </Folder>
      </Folder>

      <Folder name="Branding">
        <Composition id="FollowCard" component={FollowCard} width={1080} height={1920} fps={30} durationInFrames={105} />
      </Folder>

      <Folder name="Palettes">
        <Still id="PaletteCard" component={PaletteCard} width={1080} height={1920} defaultProps={{ palette: "midnight" as const }} />
      </Folder>
    </>
  );
};
