import { Composition } from "remotion";
import { DURACAO, Filme } from "./Filme";
import { Atual } from "./Atual";

// Suzuka: o vídeo inteiro ("Filme") e o trecho no estilo antigo, para comparar ("Atual"). Projeto à parte do vertical de produção.
const D = { fps: 60, width: 1080, height: 1920 };
export const Root: React.FC = () => (
  <>
    <Composition id="Filme" component={Filme} durationInFrames={Math.round(DURACAO * 60)} {...D} defaultProps={{ amostras: 10 }} />
    <Composition id="Atual" component={Atual} durationInFrames={570} {...D} />
  </>
);
