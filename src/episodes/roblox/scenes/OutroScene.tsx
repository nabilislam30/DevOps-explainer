import { CaseClosed } from "../../../components/CaseClosed";
import { usePalette } from "../../../palettes";

export const OutroScene: React.FC = () => {
  const p = usePalette();
  return (
    <CaseClosed
      accent={p.accent}
      next={
        <>
          How Google Maps <span style={{ color: "#2BD98B" }}>picks your route</span>
        </>
      }
    />
  );
};
