import { CaseClosed } from "../../../components/CaseClosed";
import { usePalette } from "../../../palettes";

export const OutroScene: React.FC = () => {
  const p = usePalette();
  return (
    <CaseClosed
      accent={p.accent}
      next={
        <>
          How <span style={{ color: "#3B82F6" }}>2 million fans</span> watched one match live
        </>
      }
    />
  );
};
