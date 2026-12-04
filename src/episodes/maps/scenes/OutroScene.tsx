import { CaseClosed } from "../../../components/CaseClosed";
import { usePalette } from "../../../palettes";

export const OutroScene: React.FC = () => {
  const p = usePalette();
  return (
    <CaseClosed
      accent={p.accent}
      next={
        <>
          The 73-hour outage that <span style={{ color: "#FF4D5E" }}>rebuilt Roblox</span>
        </>
      }
    />
  );
};
