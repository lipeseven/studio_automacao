// As fotos do teste de dia, uma por segundo inteiro: `render.py teste_carro_dia quadros 0 1 2 ...`. `k` = segundos dentro da foto
// (vai um pouco abaixo de zero nos subquadros: é o borrão de movimento das fotos em que o carro anda).
import * as THREE from "three";
import { U } from "./mundo_suzuka";
import type { Ficha } from "./carros";
import type { Palco } from "./palco";
import { anda, filma, polar, type Polar } from "./rig";

export type Foto = { nome: string; faz: (p: Palco, k: number) => void };
type P3 = [number, number, number];
const V3 = THREE.Vector3;

/** Carro no metro `s` a `v` m/s; a câmera fica presa a ele (frente = -z, direita = +x). */
type Preso = { s: number; v?: number; est?: number; refl?: number; de: P3; para: P3; fov: number; quem?: "carro" | "azul" };
const preso = (nome: string, o: Preso): Foto => ({ nome, faz: (p, k) => {
  const f: Ficha = p[o.quem ?? "carro"], v = o.v ?? 0, s = o.s + v * k; anda(p, f, s, v, 0, k, { esterco: o.est ?? (v ? undefined : 0) }); U.sCarro.value = s; p.e.focoCarro = f.g.position.clone(); p.e.reflexo = o.refl ?? 0;
  f.g.updateMatrixWorld(true); filma(p, f.g.localToWorld(new V3(...o.de)), f.g.localToWorld(new V3(...o.para)), o.fov, { perto: 0.05 }); } });
/** Carro andando, câmera em volta dele como nas tomadas do vídeo. */
const volta = (nome: string, s0: number, v: number, q: Polar, refl = 0): Foto => ({ nome, faz: (p, k) => {
  const s = s0 + v * k; anda(p, p.carro, s, v); U.sCarro.value = s; p.e.focoCarro = p.carro.g.position.clone(); p.e.reflexo = refl; polar(p, s, 0, q, { dentro: [p.carro], perto: 0.1 }); } });

/** Carro parado com a equipe em volta: bonecos em metros, no espaço do carro. */
const comEquipe = (nome: string, s: number, onde: P3[], de: P3, para: P3, fov: number, refl = 0): Foto => ({ nome, faz: (p) => {
  const c = p.carro; anda(p, c, s, 0, 0, 0, { esterco: 0 }); U.sCarro.value = s; p.e.focoCarro = c.g.position.clone(); p.e.reflexo = refl; c.g.updateMatrixWorld(true);
  onde.forEach(([x, z, giro], i) => { const g = p.bonecos[i]; g.visible = true; g.position.copy(c.g.localToWorld(new V3(x, -0.012, z))); g.quaternion.copy(c.g.quaternion).multiply(new THREE.Quaternion().setFromAxisAngle(new V3(0, 1, 0), giro)); });
  filma(p, c.g.localToWorld(new V3(...de)), c.g.localToWorld(new V3(...para)), fov, { perto: 0.05 }); } });
/** O azul e o novo lado a lado, parados, como vão conviver em Monza. */
const juntos = (nome: string, s: number, de: P3, para: P3, fov: number): Foto => ({ nome, faz: (p) => {
  anda(p, p.carro, s, 0, -1.4, 0, { esterco: 0 }); anda(p, p.azul, s, 0, 1.4, 0, { esterco: 0 }); U.sCarro.value = s; p.e.focoCarro = p.d.em(s, 0); p.e.raioCarro = 8; const g = p.carro.g;
  filma(p, g.localToWorld(new V3(...de)), g.localToWorld(new V3(...para)), fov, { perto: 0.05 }); } });

const PERTO: [string, Omit<Preso, "refl">][] = [
  ["cockpit e capacete", { s: 1400, v: 60, de: [1.15, 1.35, -2.0], para: [0, 0.82, -0.35], fov: 40 }],
  ["lateral de perto", { s: 1568, v: 60, de: [3.1, 1.0, -2.6], para: [0.2, 0.62, -0.6], fov: 46 }],
  ["por cima do bico", { s: 1868, v: 60, de: [1.5, 2.1, -4.6], para: [0, 0.5, -0.9], fov: 44 }],
  ["lateral no sol", { s: 5560, v: 60, de: [-3.1, 1.0, -2.6], para: [-0.2, 0.62, -0.6], fov: 46 }],
];
export const FOTOS: Foto[] = [
  volta("perfil", 1868, 62, { ang: 90, r: 7.4, h: 1.0, olha: 0.1, oh: 0.9, fov: 72 }),
  volta("perfil no sol", 1868, 62, { ang: -90, r: 7.4, h: 1.0, olha: 0.1, oh: 0.9, fov: 72 }),
  volta("frente 3/4", 1568, 62, { ang: 150, r: 8, h: 1.6, olha: 0, oh: 0.8, fov: 52 }),
  volta("frente 3/4 no sol", 4885, 62, { ang: -148, r: 8, h: 1.6, olha: 0, oh: 0.8, fov: 52 }),
  volta("traseira", 1400, 62, { ang: -28, r: 8, h: 1.9, olha: 0, oh: 0.7, fov: 52 }),
  volta("traseira contra o sol", 3835, 62, { ang: 24, r: 7, h: 1.5, olha: 0.5, oh: 0.7, fov: 52 }),
  volta("aberta", 1568, 64, { ang: 26, r: 24, h: 9, olha: 6, oh: 1, fov: 56 }),
  volta("aberta alta", 1215, 64, { ang: 160, r: 34, h: 15, olha: 0, oh: 1, fov: 52 }),
  comEquipe("equipe e carro", 40, [[1.5, -2.5, -0.15], [-1.3, -3.2, 0.15], [-1.6, -0.9, 0.1]], [0.35, 1.7, -8.8], [-0.1, 0.9, -1.4], 58),
  comEquipe("equipe de perto", 40, [[0, -3.95, 0], [0.72, -3.7, -0.2], [-0.74, -3.7, 0.2]], [0.5, 1.5, -7.9], [0, 0.98, -3.6], 50),
  juntos("azul e novo", 1568, [2.9, 2.5, -9.4], [1.45, 0.4, -0.4], 52),
  ...PERTO.flatMap(([n, o]) => [0, 1].map((r) => preso(`${n} ${r ? "com" : "sem"} reflexo`, { ...o, refl: r }))),
];
