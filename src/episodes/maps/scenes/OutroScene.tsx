import { CaseClosed } from "../../../components/CaseClosed";
import { usePalette } from "../../../palettes";

export const OutroScene: React.FC = () => {
  const p = usePalette();
  return (
    <CaseClosed
      accent={p.accent}
      next={
        <>
          Black Friday vs. <span style={{ color: "#818CF8" }}>Kubernetes</span>
        </>
      }
    />
  );
};
