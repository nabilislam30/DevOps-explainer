import { CaseClosed } from "../../../components/CaseClosed";
import { usePalette } from "../../../palettes";

export const OutroScene: React.FC = () => {
  const p = usePalette();
  return (
    <CaseClosed
      accent={p.accent}
      next={
        <>
          How <span style={{ color: "#FF2D55" }}>live streaming</span> works
        </>
      }
    />
  );
};
