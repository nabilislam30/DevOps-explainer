import { CaseClosed } from "../../../components/CaseClosed";
import { usePalette } from "../../../palettes";

export const OutroScene: React.FC = () => {
  const p = usePalette();
  return (
    <CaseClosed
      accent={p.accent}
      next={
        <>
          What happens when you tap your phone to <span style={{ color: "#3DF2B5" }}>pay</span>
        </>
      }
    />
  );
};
