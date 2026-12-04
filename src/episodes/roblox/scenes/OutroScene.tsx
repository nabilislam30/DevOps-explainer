import { CaseClosed } from "../../../components/CaseClosed";
import { usePalette } from "../../../palettes";

export const OutroScene: React.FC = () => {
  const p = usePalette();
  return (
    <CaseClosed
      accent={p.accent}
      label="NEXT · KUBERNETES EXPLAINED"
      next={
        <>
          How John Lewis handles <span style={{ color: "#818CF8" }}>traffic spikes</span>
        </>
      }
    />
  );
};
