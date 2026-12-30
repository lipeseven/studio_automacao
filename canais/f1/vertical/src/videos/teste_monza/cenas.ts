// As fotos do teste de Monza, uma por segundo inteiro: `render.py teste_monza quadros 0 1 2 ...`. `k` = segundos dentro da foto
// (vai um pouco abaixo de zero nos subquadros: é o borrão de movimento).
import * as THREE from "three";
import { U } from "./mundo_monza";
import type { Palco } from "./palco";
import { anda, filma, polar, type Polar } from "./rig";

export type Foto = { nome: string; faz: (p: Palco, k: number) => void };
type P3 = [number, number, number];
const V3 = THREE.Vector3;

/** Carro andando no metro `s0`, câmera em volta dele como nas tomadas do vídeo. */
const volta = (nome: string, s0: number, q: Polar, lado = 0): Foto => ({ nome, faz: (p, k) => {
  const v = p.d.naLinha(s0).v, s = s0 + v * k; anda(p, p.carro, s, v, lado); U.sCarro.value = s; p.e.focoCarro = p.carro.g.position.clone(); p.e.reflexo = 1; polar(p, s, lado, q, { dentro: [p.carro], perto: 0.1 }); } });
/** Vista aérea presa à pista: `r` metros de distância e `h` de altura do carro. */
const aerea = (nome: string, s0: number, ang: number, r: number, h: number, fov = 56, olha = 0): Foto => ({ nome, faz: (p) => {
  anda(p, p.carro, s0, p.d.naLinha(s0).v); U.sCarro.value = s0; p.e.focoCarro = p.carro.g.position.clone(); p.e.dens = 0.6; polar(p, s0, 0, { ang, r, h, olha, oh: 0, fov }, { macio: 60, inclina: 0 }); p.e.velo = 0; } });
/** Vista do alto: câmera e alvo no mundo; `fita` acende o traçado. */
const alto = (nome: string, de: P3, para: P3, fov: number, o: { fita?: number; s?: number; sombra?: number; dens?: number } = {}): Foto => ({ nome, faz: (p) => {
  if (o.s !== undefined) { anda(p, p.carro, o.s, p.d.naLinha(o.s).v); U.sCarro.value = o.s; p.e.focoCarro = p.carro.g.position.clone(); }
  p.e.foco = new V3(para[0], p.d.altura(para[0], para[2]), para[2]); p.e.raioSombra = o.sombra ?? 700; p.e.dens = o.dens ?? 0.5;
  if (o.fita) { p.v.fita.visible = true; U.fita.value.set(0, p.d.volta, o.fita, 1.5); p.e.nuvens = false; }
  filma(p, new V3(...de), new V3(...para), fov); } });

export const FOTOS: Foto[] = [
  alto("vista de cima do traçado", [231, 3300, 14], [230, 40, -16], 50, { fita: 9, sombra: 1500, dens: 0.02 }),
  alto("vista de cima inclinada", [-900, 900, 1900], [150, 40, -80], 58, { fita: 5, sombra: 1500, dens: 0.3 }),
  volta("reta principal com box", 60, { ang: -28, r: 9, h: 2.4, olha: 14, oh: 1.6, fov: 62 }),
  alto("reta e box do alto", [-395, 95, 690], [-352, 40, 330], 58, { s: 5700 }),
  volta("primeira chicane", 960, { ang: 158, r: 11, h: 2.6, olha: 0, oh: 0.8, fov: 58 }),
  aerea("primeira chicane do alto", 935, 178, 95, 80),
  volta("curva grande", 1500, { ang: 28, r: 12, h: 3, olha: 6, oh: 1, fov: 60 }),
  aerea("roggia do alto", 2150, 20, 90, 70),
  volta("lesmo 1", 2560, { ang: 150, r: 10, h: 2.2, olha: 0, oh: 0.8, fov: 58 }),
  aerea("lesmo 1 e 2 do alto", 2640, 0, 190, 170, 62, 60),
  volta("lesmo 2", 2885, { ang: 24, r: 11, h: 2.6, olha: 6, oh: 0.9, fov: 60 }),
  volta("ponte da oval", 3520, { ang: 14, r: 12, h: 2.2, olha: 30, oh: 3, fov: 62 }),
  aerea("ponte da oval do alto", 3560, 10, 90, 60, 60),
  alto("oval antiga", [-152, 49.5, -446], [-60, 47, -489], 66, { sombra: 300 }),
  alto("oval antiga do alto", [-330, 100, -330], [-105, 44, -470], 50, { sombra: 300 }),
  volta("ascari", 3950, { ang: 152, r: 12, h: 2.8, olha: 0, oh: 0.8, fov: 58 }),
  aerea("ascari do alto", 4000, 185, 110, 95, 60),
  volta("reta oposta", 4600, { ang: 90, r: 7.6, h: 1.1, olha: 0.1, oh: 0.9, fov: 70 }),
  volta("parabólica", 5180, { ang: 150, r: 11, h: 2.4, olha: 0, oh: 0.8, fov: 58 }),
  alto("parabólica do alto", [-215, 260, 1290], [-255, 38, 960], 58, { s: 5250 }),
  volta("perfil na parabólica", 5330, { ang: -90, r: 7.6, h: 1.1, olha: 0.1, oh: 0.9, fov: 70 }),
  alto("paddock do alto", [-130, 110, 610], [-310, 40, 410], 60),
  alto("box e pit lane", [-366.5, 43.2, 556], [-345, 41.8, 340], 60, { sombra: 300 }),
  volta("chegada", 5735, { ang: 180, r: 10, h: 1.6, olha: 0, oh: 0.9, fov: 58 }),
  // a volta inteira atrás do carro, de 240 em 240 m: conferência de buraco e de coisa solta no ar
  ...Array.from({ length: 24 }, (_, i) => volta(`volta ${i * 240} m`, i * 240, { ang: i % 2 ? -12 : 12, r: 9, h: 2.6, olha: 22, oh: 1, fov: 66 })),
];
