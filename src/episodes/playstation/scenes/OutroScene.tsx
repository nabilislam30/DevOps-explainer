import { CaseClosed } from "../../../components/CaseClosed";

export const OutroScene: React.FC = () => (
  <CaseClosed
    accent="#3D7BFF"
    next={
      <>
        How Netflix streams to <span style={{ color: "#E50914" }}>300M+</span> subscribers
      </>
    }
  />
);
