// O MESMO trecho no estilo atual, para comparar: o componente Vertical de produção, sem mudança, com a cena que o diretor
// escreveria hoje (criarCircuito com cenário + filmar). Suzuka ainda não existe em circuitos.json/CENARIOS: aqui ela entra
// só neste teste, pelo protótipo (assim nenhum arquivo da biblioteca é tocado).
import { Vertical, type PropsVertical } from "../../../video/src/Vertical";
import TRACADO from "./suzuka_tracado.json";

const suzuka = {
  ...TRACADO,
  arquibancadas: [
    { f0: 0.97, f1: 1.05, coberta: true, dist: -46 }, { f0: 0.145, f1: 0.19, dist: -62 }, { f0: 0.198, f1: 0.222, dist: -42 },
    { f0: 0.226, f1: 0.27, dist: -44 }, { f0: 0.285, f1: 0.325, dist: -56 },
  ],
  boxes: { f0: 1.0, f1: 1.04, dist: 44 },
};
Object.defineProperty(Object.prototype, "suzuka", { value: suzuka, enumerable: false, configurable: true, writable: true });

const codigo = `
const circ = obj(c.w, "circ:suzuka", () => criarCircuito("suzuka", { cenario: true }));
const f = (1078 + 71 * c.s) / ${TRACADO.comprimento};
poeNoCircuito(c.w, 6, circ, f, { v: 71 });
filmar(c.w, circ, f, c.k, ["heli", "atras", "travelling", "tresQuartos", "atras"], { v: 71 });
`;
const props: PropsVertical = {
  palavras: [{ t: "", i: 0, f: 9.5 }],
  planos: [{ id: "atual", i: 0, codigo, set: "real", clima: "sol", sem_legenda: true, titulo: { texto: "SUZUKA", sub: "A PISTA QUE NÃO PERDOA ERROS" } }],
  audio: "silencio.wav",
};
export const Atual: React.FC = () => <Vertical {...props} />;
