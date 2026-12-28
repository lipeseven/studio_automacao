import { Composition } from "remotion";
import { DURACAO, Filme } from "./Filme";

export const Root: React.FC = () => <Composition id="Filme" component={Filme} durationInFrames={Math.round(DURACAO * 60)} fps={60} width={1080} height={1920} defaultProps={{ amostras: 8 }} />;
