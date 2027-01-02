import { Composition, Folder, Still } from "remotion";
import { FollowCard } from "./components/FollowCard";
import { BRAND } from "./brand";
import { WC_FRAMES, WorldCupEpisode, WorldCupThumbnail } from "./episodes/worldcup/WorldCupEpisode";
import { MAPS3D_FRAMES, MapsTraffic3D } from "./episodes/maps3d/MapsTraffic3D";
import { GTA6_FRAMES, Gta6OnlineEpisode } from "./episodes/gta6/Gta6OnlineEpisode";
import { FORTNITE_FRAMES, FortniteEpisode } from "./episodes/fortnite/FortniteEpisode";
import { TUBE_FRAMES, TubeEpisode } from "./episodes/tube/TubeEpisode";
import { TubeThumbLinkedIn, TubeThumbSocial } from "./episodes/tube/TubeThumbs";
import { FortniteThumbSocial } from "./episodes/fortnite/FortniteThumbs";
import { ChinaThumbSocial } from "./episodes/china/ChinaThumbs";
import { WhoopThumbSocial } from "./episodes/whoop/WhoopThumbs";
import { CHINA_FRAMES, ChinaEpisode } from "./episodes/china/ChinaEpisode";
import { CHINA_CINE_FRAMES, ChinaCinematic } from "./episodes/china/ChinaCinematic";
import { FORTNITE_CINE_FRAMES, FortniteCinematic } from "./episodes/fortnite/FortniteCinematic";
import { WA_PREVIEW_FRAMES, WaTicksPreview } from "./episodes/whatsapp/WaTicksPreview";
import { WA_FRAMES, WhatsAppEpisode } from "./episodes/whatsapp/WhatsAppEpisode";
import { WHOOP_FRAMES, WhoopEpisode } from "./episodes/whoop/WhoopEpisode";
import { KitTest } from "./episodes/city3d/KitTest";
import { MAPS_FRAMES, MapsEpisode3D } from "./episodes/maps3d/MapsEpisode";
import { MapsThumbLinkedIn, MapsThumbSocial } from "./episodes/maps3d/MapsThumbs";
import { TerraformTrailer, TF_TRAILER_FRAMES } from "./episodes/terraform-trailer/TerraformTrailer";
import { TerraformBlend, TF_BLEND_FRAMES } from "./episodes/terraform-blend/TerraformBlend";
import { TerraformRefCut, TF_REFCUT_FRAMES } from "./episodes/terraform-blend/TerraformRefCut";
import { ComicTrailer } from "./episodes/terraform-blend/ComicTrailer";
import { ManualTrailer, ManualTrailerCover, MANUAL_FRAMES } from "./episodes/terraform-blend/ManualTrailer";
import { Episode01 as TerraformEpisode01, EPISODE_01_FRAMES } from "./episodes/terraform-series/Episode01";
import { Declarative, DECLARATIVE_FRAMES } from "./episodes/terraform-series/clip02/Declarative";
import { Anatomy, ANATOMY_FRAMES } from "./episodes/terraform-series/clip03/Anatomy";
import { TRAILER_FRAMES as TF_STYLE_TRAILER_FRAMES } from "./episodes/terraform-blend/trailerData";
import { PS_FRAMES, sceneLength } from "./episodes/playstation/timing";
import { ApplePayEpisode } from "./episodes/applepay/ApplePayEpisode";
import { StreetViewEpisode } from "./episodes/streetview/StreetViewEpisode";
import { YusufOptions } from "./episodes/streetview/Yusuf";
import { NATS_FRAMES, NatsEpisode } from "./episodes/nats/NatsEpisode";
import { FIGMA_FRAMES, FigmaEpisode } from "./episodes/figma/FigmaEpisode";
import { AutoscalingStory, STORY_FRAMES } from "./episodes/k8s/ep01-autoscaling/AutoscalingStory";
import { K8sRetroTest, K8S_RETRO_FRAMES } from "./episodes/k8s/retro/K8sRetroTest";
import { ObservatoryTest, OBSERVATORY_FRAMES } from "./episodes/observability/ObservatoryTest";
import { GitLabPilot, GITLAB_FRAMES } from "./episodes/observability/gitlab/GitLabPilot";
import { CrashLoopEpisode, CRASHLOOP_FRAMES } from "./episodes/interview/crashloop/CrashLoopEpisode";
import { PodPhasesEpisode, K8S01_FRAMES } from "./episodes/interview/k8s01/PodPhasesEpisode";
import { PaletteCard } from "./components/PaletteCard";
import { CdnScene as LCdn } from "./episodes/live/scenes/CdnScene";
import { HookScene as LHook } from "./episodes/live/scenes/HookScene";
import { IngestScene as LIngest } from "./episodes/live/scenes/IngestScene";
import { LessonScene as LLesson } from "./episodes/live/scenes/LessonScene";
import { OutroScene as LOutro } from "./episodes/live/scenes/OutroScene";
import { PlayerScene as LPlayer } from "./episodes/live/scenes/PlayerScene";
import { SpoilerScene as LSpoiler } from "./episodes/live/scenes/SpoilerScene";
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

// One <Folder> per episode. Each scene is also registered on its own
// ("connected compositions") so it can be previewed & edited in isolation.
export const RemotionRoot: React.FC = () => {
  return (
    <>

      <Folder name="TerraformDeepDive">
        <Composition
          id="TerraformDeepDive-Trailer-LinkedIn"
          component={TerraformTrailer}
          width={1080}
          height={1920}
          fps={30}
          durationInFrames={TF_TRAILER_FRAMES}
          defaultProps={{ handle: BRAND.handle }}
        />
        <Composition
          id="TerraformDeepDive-Trailer-InstagramTikTok"
          component={TerraformTrailer}
          width={1080}
          height={1920}
          fps={30}
          durationInFrames={TF_TRAILER_FRAMES}
          defaultProps={{ handle: BRAND.socialHandle }}
        />
        {/* Draft: the trailer restyled as a 1950s comic strip + 1980s computer manual blend (Instagram/TikTok only) */}
        <Composition
          id="TerraformBlend-Draft-InstagramTikTok"
          component={TerraformBlend}
          width={1080}
          height={1920}
          fps={30}
          durationInFrames={TF_BLEND_FRAMES}
          defaultProps={{ handle: BRAND.socialHandle }}
        />
        {/* Drafts from the two chosen style frames: A = camera edit, B = page edit */}
        <Composition
          id="TerraformRefCut-A-Camera-InstagramTikTok"
          component={TerraformRefCut}
          width={1080}
          height={1920}
          fps={30}
          durationInFrames={TF_REFCUT_FRAMES}
          defaultProps={{ variant: "camera" as const, handle: BRAND.socialHandle }}
        />
        <Composition
          id="TerraformRefCut-B-Page-InstagramTikTok"
          component={TerraformRefCut}
          width={1080}
          height={1920}
          fps={30}
          durationInFrames={TF_REFCUT_FRAMES}
          defaultProps={{ variant: "page" as const, handle: BRAND.socialHandle }}
        />
        {/* Full trailer in one style each */}
        <Composition
          id="TerraformTrailer-Comic-InstagramTikTok"
          component={ComicTrailer}
          width={1080}
          height={1920}
          fps={30}
          durationInFrames={TF_STYLE_TRAILER_FRAMES}
          defaultProps={{ handle: BRAND.socialHandle }}
        />
        <Composition
          id="TerraformTrailer-Manual80s-InstagramTikTok"
          component={ManualTrailer}
          width={1080}
          height={1920}
          fps={30}
          durationInFrames={MANUAL_FRAMES}
          defaultProps={{ handle: BRAND.socialHandle }}
        />
        <Composition id="Terraform01-WhyIaC-InstagramTikTok" component={TerraformEpisode01} width={1080} height={1920} fps={30} durationInFrames={EPISODE_01_FRAMES} />
        <Composition id="Terraform02-Declarative-InstagramTikTok" component={Declarative} width={1080} height={1920} fps={30} durationInFrames={DECLARATIVE_FRAMES} />
        <Composition id="Terraform03-ReadAnyFile-InstagramTikTok" component={Anatomy} width={1080} height={1920} fps={30} durationInFrames={ANATOMY_FRAMES} />
        <Composition id="TerraformTrailer-Manual80s-Cover" component={ManualTrailerCover} width={1080} height={1920} fps={30} durationInFrames={MANUAL_FRAMES} defaultProps={{ text: true }} />
      </Folder>

      {/* Case File #001 is voiced: one cut per end-card handle */}
      <Composition
        id="CaseFile001-PlayStation-LinkedIn"
        component={PlayStationEpisode}
        width={1080}
        height={1920}
        fps={30}
        durationInFrames={PS_FRAMES}
        defaultProps={{ palette: "midnight" as const, handle: BRAND.handle }}
      />
      <Composition
        id="CaseFile001-PlayStation-InstagramTikTok"
        component={PlayStationEpisode}
        width={1080}
        height={1920}
        fps={30}
        durationInFrames={PS_FRAMES}
        defaultProps={{ palette: "midnight" as const, handle: BRAND.socialHandle }}
      />
      <Folder name="CaseFile001-Scenes">
        <Composition id="PS-Hook" component={PSHook} width={1080} height={1920} fps={30} durationInFrames={sceneLength("hook")} />
        <Composition id="PS-Scale" component={PSScale} width={1080} height={1920} fps={30} durationInFrames={sceneLength("scale")} />
        <Composition id="PS-Before" component={PSBefore} width={1080} height={1920} fps={30} durationInFrames={sceneLength("before")} />
        <Composition id="PS-Containers" component={PSContainers} width={1080} height={1920} fps={30} durationInFrames={sceneLength("containers")} />
        <Composition id="PS-PS5" component={PSPS5} width={1080} height={1920} fps={30} durationInFrames={sceneLength("ps5")} />
        <Composition id="PS-Results" component={PSResults} width={1080} height={1920} fps={30} durationInFrames={sceneLength("results")} />
        <Composition id="PS-Lesson" component={PSLesson} width={1080} height={1920} fps={30} durationInFrames={sceneLength("lesson")} />
        <Composition id="PS-Outro" component={PSOutro} width={1080} height={1920} fps={30} durationInFrames={sceneLength("outro")} />
      </Folder>

      {/* Case File #002 is voiced: one cut per end-card handle */}
      <Composition
        id="CaseFile002-LiveStreaming-LinkedIn"
        component={WorldCupEpisode}
        width={1080}
        height={1920}
        fps={30}
        durationInFrames={WC_FRAMES}
        defaultProps={{ handle: BRAND.handle }}
      />
      <Composition
        id="CaseFile002-LiveStreaming-InstagramTikTok"
        component={WorldCupEpisode}
        width={1080}
        height={1920}
        fps={30}
        durationInFrames={WC_FRAMES}
        defaultProps={{ handle: BRAND.socialHandle }}
      />
      <Still id="CaseFile002-LiveStreaming-Thumbnail" component={WorldCupThumbnail} width={1080} height={1920} />
      <Composition id="CaseFile003-GoogleMaps-LinkedIn" component={MapsEpisode3D} width={1080} height={1920} fps={30} durationInFrames={MAPS_FRAMES} defaultProps={{ handle: BRAND.handle }} />
      <Composition id="CaseFile003-GoogleMaps-InstagramTikTok" component={MapsEpisode3D} width={1080} height={1920} fps={30} durationInFrames={MAPS_FRAMES} defaultProps={{ handle: BRAND.socialHandle }} />
      <Still id="CaseFile003-GoogleMaps-Thumbnail-LinkedIn" component={MapsThumbLinkedIn} width={1080} height={1920} />
      <Still id="CaseFile003-GoogleMaps-Thumbnail-Social" component={MapsThumbSocial} width={1080} height={1920} />
      <Still id="CaseFile008-Tube-Thumbnail-LinkedIn" component={TubeThumbLinkedIn} width={1080} height={1920} />
      <Still id="CaseFile008-Tube-Thumbnail-Social" component={TubeThumbSocial} width={1080} height={1920} />
      <Still id="CaseFile009-Fortnite-Thumbnail-Social" component={FortniteThumbSocial} width={1080} height={1920} />
      <Still id="CaseFile010-GreatFirewall-Thumbnail-Social" component={ChinaThumbSocial} width={1080} height={1920} />
      <Still id="CaseFile-Whoop-Thumbnail-Social" component={WhoopThumbSocial} width={1080} height={1920} />
      <Composition id="CaseFile006-GTA6Online-LinkedIn" component={Gta6OnlineEpisode} width={1080} height={1920} fps={30} durationInFrames={GTA6_FRAMES} defaultProps={{ handle: BRAND.handle }} />
      <Composition id="CaseFile006-GTA6Online-InstagramTikTok" component={Gta6OnlineEpisode} width={1080} height={1920} fps={30} durationInFrames={GTA6_FRAMES} defaultProps={{ handle: BRAND.socialHandle }} />
      <Composition id="CaseFile009-Fortnite-LinkedIn" component={FortniteEpisode} width={1080} height={1920} fps={30} durationInFrames={FORTNITE_FRAMES} defaultProps={{ handle: BRAND.handle }} />
      <Composition id="CaseFile009-Fortnite-InstagramTikTok" component={FortniteEpisode} width={1080} height={1920} fps={30} durationInFrames={FORTNITE_FRAMES} defaultProps={{ handle: BRAND.socialHandle }} />
      <Composition id="CaseFile008-Tube-LinkedIn" component={TubeEpisode} width={1080} height={1920} fps={30} durationInFrames={TUBE_FRAMES} defaultProps={{ handle: BRAND.handle }} />
      <Composition id="CaseFile008-Tube-InstagramTikTok" component={TubeEpisode} width={1080} height={1920} fps={30} durationInFrames={TUBE_FRAMES} defaultProps={{ handle: BRAND.socialHandle }} />
      <Composition id="CaseFile010-GreatFirewall-LinkedIn" component={ChinaEpisode} width={1080} height={1920} fps={30} durationInFrames={CHINA_FRAMES} defaultProps={{ handle: BRAND.handle }} />
      <Composition id="CaseFile010-GreatFirewall-InstagramTikTok" component={ChinaEpisode} width={1080} height={1920} fps={30} durationInFrames={CHINA_FRAMES} defaultProps={{ handle: BRAND.socialHandle }} />
      <Composition id="CaseFile010-GreatFirewall-Cinematic-LinkedIn" component={ChinaCinematic} width={1080} height={1920} fps={30} durationInFrames={CHINA_CINE_FRAMES} defaultProps={{ handle: BRAND.handle }} />
      <Composition id="CaseFile010-GreatFirewall-Cinematic-InstagramTikTok" component={ChinaCinematic} width={1080} height={1920} fps={30} durationInFrames={CHINA_CINE_FRAMES} defaultProps={{ handle: BRAND.socialHandle }} />
      <Composition id="CaseFile-Whoop-InstagramTikTok" component={WhoopEpisode} width={1080} height={1920} fps={30} durationInFrames={WHOOP_FRAMES} defaultProps={{ handle: BRAND.socialHandle }} />
      <Composition id="CaseFile011-WhatsAppTicks-InstagramTikTok" component={WhatsAppEpisode} width={1080} height={1920} fps={30} durationInFrames={WA_FRAMES} defaultProps={{ handle: BRAND.socialHandle }} />
      <Composition id="CaseFile009-Fortnite-Cinematic-InstagramTikTok" component={FortniteCinematic} width={1080} height={1920} fps={30} durationInFrames={FORTNITE_CINE_FRAMES} defaultProps={{ handle: BRAND.socialHandle }} />
      <Folder name="StyleTests">
        <Composition id="StyleTest-WhatsAppTicks" component={WaTicksPreview} width={1080} height={1920} fps={30} durationInFrames={WA_PREVIEW_FRAMES} />
        <Composition id="StyleTest-CityKit" component={KitTest} width={1080} height={1920} fps={30} durationInFrames={2} />
        <Composition id="StyleTest-Maps3D" component={MapsTraffic3D} width={1080} height={1920} fps={30} durationInFrames={MAPS3D_FRAMES} />
      </Folder>
      <Folder name="CaseFile002-Scenes">
        <Composition id="LS-Hook" component={LHook} width={1080} height={1920} fps={30} durationInFrames={315} />
        <Composition id="LS-Spoiler" component={LSpoiler} width={1080} height={1920} fps={30} durationInFrames={240} />
        <Composition id="LS-Ingest" component={LIngest} width={1080} height={1920} fps={30} durationInFrames={255} />
        <Composition id="LS-Transcode" component={LTranscode} width={1080} height={1920} fps={30} durationInFrames={300} />
        <Composition id="LS-CDN" component={LCdn} width={1080} height={1920} fps={30} durationInFrames={225} />
        <Composition id="LS-Player" component={LPlayer} width={1080} height={1920} fps={30} durationInFrames={210} />
        <Composition id="LS-Lesson" component={LLesson} width={1080} height={1920} fps={30} durationInFrames={240} />
        <Composition id="LS-Outro" component={LOutro} width={1080} height={1920} fps={30} durationInFrames={120} />
      </Folder>



      <Composition
        id="CaseFile004-Roblox"
        component={RobloxEpisode}
        width={1080}
        height={1920}
        fps={30}
        durationInFrames={1890}
        defaultProps={{ palette: "graphite" as const }}
      />
      <Folder name="CaseFile004-Scenes">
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
        id="CaseFile003-GoogleMaps"
        component={MapsEpisode}
        width={1080}
        height={1920}
        fps={30}
        durationInFrames={1890}
        defaultProps={{ palette: "mapsNight" as const }}
      />
      <Folder name="CaseFile003-Scenes">
        <Composition id="GM-Hook" component={MHook} width={1080} height={1920} fps={30} durationInFrames={150} />
        <Composition id="GM-Tiles" component={MTiles} width={1080} height={1920} fps={30} durationInFrames={285} />
        <Composition id="GM-Location" component={MLocation} width={1080} height={1920} fps={30} durationInFrames={270} />
        <Composition id="GM-Route" component={MRoute} width={1080} height={1920} fps={30} durationInFrames={360} />
        <Composition id="GM-ETA" component={MEta} width={1080} height={1920} fps={30} durationInFrames={255} />
        <Composition id="GM-Reroute" component={MReroute} width={1080} height={1920} fps={30} durationInFrames={300} />
        <Composition id="GM-Lesson" component={MLesson} width={1080} height={1920} fps={30} durationInFrames={165} />
        <Composition id="GM-Outro" component={MOutro} width={1080} height={1920} fps={30} durationInFrames={120} />
      </Folder>
      <Composition
        id="CaseFile005-ApplePay"
        component={ApplePayEpisode}
        width={1080}
        height={1920}
        fps={30}
        durationInFrames={1890}
        defaultProps={{ palette: "mintRush" as const }}
      />
      <Composition
        id="CaseFile006-StreetView"
        component={StreetViewEpisode}
        width={1080}
        height={1920}
        fps={30}
        durationInFrames={1890}
        defaultProps={{ palette: "monoBlue" as const }}
      />
      <Composition
        id="CaseFile007-AirTrafficControl"
        component={NatsEpisode}
        width={1080}
        height={1920}
        fps={30}
        durationInFrames={NATS_FRAMES}
        defaultProps={{ palette: "arcticIce" as const }}
      />
      <Composition
        id="SystemDesign-Figma"
        component={FigmaEpisode}
        width={1080}
        height={1920}
        fps={30}
        durationInFrames={FIGMA_FRAMES}
        defaultProps={{ palette: "electricViolet" as const }}
      />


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
        <Composition id="K8sRetro-StyleTest" component={K8sRetroTest} width={1080} height={1920} fps={30} durationInFrames={K8S_RETRO_FRAMES} />
        <Composition id="Observatory-StyleTest" component={ObservatoryTest} width={1080} height={1920} fps={30} durationInFrames={OBSERVATORY_FRAMES} />
        <Composition id="Observability-Pilot-GitLab" component={GitLabPilot} width={1080} height={1920} fps={30} durationInFrames={GITLAB_FRAMES} />
        <Composition id="Interview-01-CrashLoopBackOff" component={CrashLoopEpisode} width={1080} height={1920} fps={30} durationInFrames={CRASHLOOP_FRAMES} defaultProps={{ bed: true }} />
        <Composition id="Interview-K8s01-PodPhases" component={PodPhasesEpisode} width={1080} height={1920} fps={30} durationInFrames={K8S01_FRAMES} defaultProps={{ bed: true }} />
      </Folder>

      <Folder name="Branding">
        <Still id="Yusuf-Options" component={YusufOptions} width={1600} height={900} />
        <Composition id="FollowCard" component={FollowCard} width={1080} height={1920} fps={30} durationInFrames={105} />
      </Folder>

      <Folder name="Palettes">
        <Still id="PaletteCard" component={PaletteCard} width={1080} height={1920} defaultProps={{ palette: "midnight" as const }} />
      </Folder>
    </>
  );
};
