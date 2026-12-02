import { CaseClosed } from "../../../../../components/CaseClosed";
import { usePalette } from "../../../../../palettes";

export const OutroScene: React.FC = () => {
  const p = usePalette();
  return (
    <CaseClosed
      accent={p.accent}
      next={
        <>
          How Netflix streams to <span style={{ color: "#E50914" }}>300M+</span> subscribers
        </>
      }
    />
  );
};
