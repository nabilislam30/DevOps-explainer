import { CaseClosed } from "../../../components/CaseClosed";
import { usePalette } from "../../../palettes";

export const OutroScene: React.FC = () => {
  const p = usePalette();
  return (
    <CaseClosed
      accent={p.accent}
      next={
        <>
          The <span style={{ color: "#FF4D5E" }}>73-hour outage</span> that rebuilt Roblox
        </>
      }
    />
  );
};
