// Teste do cockpit pela telemetria de Monza: a freada da 1a chicane vista por fora, no volante e nos pedais (a mesma freada, de novo),
// e a retomada no volante. O carro anda no tempo real da pole: tudo sai do metro da volta, então os blocos emendam.
// Fotos soltas: `quadros 101 102 ...` = a foto 1, 2... de FOTOS.
import * as THREE from "three";
import { estercoDaLinha, type Instante, type Telemetria } from "../../../src/comum/telemetria_ef1";
import { U } from "./mundo_monza";
import type { Palco } from "./palco";
import { anda, clamp, filma, kf, polar, s2 } from "./rig";

type P3 = [number, number, number]; const V3 = THREE.Vector3;
type Chave = [number, P3, P3, number];
export type Tomada = { t: number; nome: string; s0: number; faz: (p: Palco, k: number, s: number, e: Instante, est: number, t: number) => void };

/** Câmera presa ao carro: pontos no espaço dele (frente = -z, direita = +x). */
const noCarro = (p: Palco, k: number, c: Chave[], mexe: P3 = [0, 0, 0]) => {
  const q = kf(k, c.map(([t, a, b, f]) => [t, { ax: a[0], ay: a[1], az: a[2], bx: b[0], by: b[1], bz: b[2], f }] as [number, Record<string, number>])), g = p.carro.g; g.updateMatrixWorld(true);
  filma(p, g.localToWorld(new V3(q.ax + mexe[0], q.ay + mexe[1], q.az + mexe[2])), g.localToWorld(new V3(q.bx, q.by, q.bz)), q.f, { perto: 0.03 });
};
/** Olhos do piloto: a cabeça vai para a frente na freada, para o lado na curva e treme um pouco com a velocidade. */
const cabeca = (e: Instante, est: number, t: number): P3 => { const a = 0.0012 * clamp(e.v / 90); return [est * 0.05 + a * Math.sin(t * 71), a * Math.sin(t * 93 + 1), -0.018 * e.freio + 0.008 * e.acelerador]; };
/** Só o volante na imagem: ele e as luzes ficam na camada 1, e a câmera só olha para ela. */
const soVolante = (p: Palco, sim: boolean) => { p.cam.layers.set(sim ? 1 : 0); p.cena.background = sim ? new THREE.Color("#aebbd6") : null; if (sim) { p.carro.ef1!.userData.volante.traverse((o) => o.layers.enable(1)); p.cena.traverse((o) => { if ((o as THREE.Light).isLight) o.layers.enable(1); }); } };
const semCapacete = (p: Palco) => { p.carro.capacete!.visible = false; };

export const TOMADAS: Tomada[] = [
  { t: 0, nome: "por fora", s0: 505, faz: (p, k, s) => { p.e.reflexo = 1; polar(p, s, 0, kf(k, [[0, { ang: 156, r: 10.5, h: 1.7, olha: 0, oh: 0.5, fov: 52 }], [2.2, { ang: 142, r: 8.8, h: 2.0, olha: 0, oh: 0.6, fov: 52 }]]), { dentro: [p.carro], perto: 0.1 }); } },
  { t: 2.2, nome: "volante", s0: 706, faz: (p, k, _s, e, est, t) => { semCapacete(p); noCarro(p, k, [[0, [0, 0.83, -0.35], [0, 0.690, -0.80], 80], [1.2, [0, 0.84, -0.39], [0, 0.665, -0.80], 70], [7.6, [0, 0.84, -0.40], [0, 0.665, -0.80], 68]], cabeca(e, est, t)); } },
  { t: 9.6, nome: "pedais", s0: 690, faz: (p, k) => { p.carro.ef1!.userData.corte!(s2(k, 0.2, 1.1)); noCarro(p, k, [[0, [2.5, 2.0, -3.5], [0, 0.45, -1.2], 48], [1.5, [0.66, 1.08, -1.03], [0, 0.40, -1.50], 44], [4.6, [0.56, 1.10, -1.00], [0, 0.40, -1.51], 43], [6.0, [0.02, 1.22, -0.99], [0, 0.40, -1.53], 42], [9.2, [0.0, 1.20, -1.00], [0, 0.40, -1.53], 41]]); } },
  { t: 18.8, nome: "retomada", s0: 962, faz: (p, k, _s, e, est, t) => { semCapacete(p); noCarro(p, k, [[0, [0.20, 0.94, -0.37], [0.01, 0.655, -0.78], 56], [3.2, [0.13, 0.91, -0.37], [0, 0.66, -0.79], 60], [6.0, [0, 0.84, -0.38], [0, 0.668, -0.80], 72], [8.2, [0, 0.83, -0.36], [0, 0.685, -0.80], 80]], cabeca(e, est, t)); } },
];
type Foto = [nome: string, s: number, corte: number, pov: boolean, de: P3, para: P3, fov: number, estado?: Partial<Instante> | null, esterco?: number];
export const FOTOS: Foto[] = [
  ["fim da reta, pé embaixo", 770, 0, true, [0, 0.84, -0.40], [0, 0.665, -0.80], 68],
  ["reduzindo", 831.6, 0, true, [0, 0.84, -0.40], [0, 0.665, -0.80], 68],
  ["dentro da chicane", 925, 0, true, [0.16, 0.95, -0.38], [0, 0.65, -0.78], 58],
  ["luzes acesas, vai trocar", 1080, 0, true, [0.10, 0.80, -0.50], [0.03, 0.625, -0.77], 50],
  ["pedais: acelerador no fundo", 770, 1, false, [0.62, 1.08, -1.03], [0, 0.40, -1.50], 43],
  ["pedais: freio no fundo", 850, 1, false, [0.62, 1.08, -1.03], [0, 0.40, -1.50], 43],
  ["pedais de frente", 850, 1, false, [0.78, 1.10, -2.35], [0, 0.42, -1.48], 40],
  ["corte do bico por fora", 1010, 1, false, [2.3, 2.1, -3.3], [0, 0.45, -1.1], 46],
  ["bico fechado, com cockpit ligado", 1010, 0, false, [2.3, 2.1, -3.3], [0, 0.45, -1.1], 46],
  ["volante de frente", 770, 0, true, [0, 0.72, -0.40], [0, 0.65, -0.77], 72],
  ["volante 3/4 direita", 770, 0, true, [0.15, 0.90, -0.42], [0.02, 0.605, -0.77], 44],
  ["volante 3/4 esquerda", 770, 0, true, [-0.15, 0.90, -0.42], [-0.02, 0.605, -0.77], 44],
  ["mão direita por cima", 770, 0, true, [0.07, 0.88, -0.66], [0.11, 0.602, -0.785], 46],
  ["mãos por trás do volante", 770, 0, false, [0.26, 1.06, -1.04], [0.02, 0.612, -0.78], 34],
  ["mão esquerda por trás", 770, 0, false, [-0.16, 1.06, -0.98], [-0.10, 0.602, -0.78], 28],
  ["virado à direita", 925, 0, true, [0, 0.82, -0.42], [0, 0.65, -0.78], 62],
  ["virado à esquerda", 960, 0, true, [0, 0.82, -0.42], [0, 0.65, -0.78], 62],
  ["virado a 90 graus, um lado", 770, 0, true, [0, 0.92, -0.36], [0, 0.63, -0.78], 62, null, 9],
  ["virado a 90 graus, outro lado", 770, 0, true, [0, 0.92, -0.36], [0, 0.63, -0.78], 62, null, -9],
  ["mão direita de perto, visão do piloto", 770, 0, true, [0.06, 0.80, -0.48], [0.125, 0.597, -0.77], 34],
  ["mão esquerda de perto, visão do piloto", 770, 0, true, [-0.06, 0.80, -0.48], [-0.125, 0.597, -0.77], 34],
  ["mão direita, de lado e de cima", 770, 0, true, [0.17, 0.95, -0.56], [0.13, 0.592, -0.77], 34],
  ["por fora, de longe", 770, 0, false, [1.9, 1.7, -3.6], [0, 0.72, -0.6], 34],
  ["por fora, de lado", 770, 0, false, [3.6, 1.15, -0.9], [0, 0.70, -0.6], 34],
  ["só o volante, de frente", 1080, 0, true, [0, 0.614, 0.02], [0, 0.611, -0.77], 42, null, 0],
  ["só o volante, 3/4", 1080, 0, true, [0.42, 0.932, -0.22], [0, 0.607, -0.79], 40, null, 0],
];

export const qual = (t: number) => { let i = 0; TOMADAS.forEach((x, k) => { if (t >= x.t) i = k; }); return TOMADAS[i]; };
export const metro = (tel: Telemetria, t: number) => { if (t >= 100) return FOTOS[Math.floor(t) - 101][1]; const T = qual(t); return tel.corre(T.s0, t - T.t); };
/** Monta o instante t. `corteDe` = instante do quadro: os subquadros (um pouco antes) ficam na mesma tomada. */
export function cena(p: Palco, t: number, corteDe = t) {
  const foto = corteDe >= 100 ? FOTOS[Math.floor(corteDe) - 101] : null, T = qual(corteDe), k = foto ? t - Math.floor(corteDe) : t - T.t, s = p.tel.corre(foto ? foto[1] : T.s0, k), e = p.tel.em(s), est = foto?.[8] ?? estercoDaLinha((x) => p.d.naLinha(x).curv, s, e.v), u = p.carro.ef1!.userData;
  anda(p, p.carro, s, e.v, 0, 0, { esterco: est }); U.sCarro.value = s; p.e.focoCarro = p.carro.g.position.clone(); p.carro.capacete!.visible = true; u.cockpit!(e, p.tel.em(metro(p.tel, corteDe))); u.corte!(0);
  soVolante(p, !!foto && foto[0].startsWith("só o volante"));
  if (foto) { u.corte!(foto[2]); if (foto[3]) semCapacete(p); noCarro(p, 0, [[0, foto[4], foto[5], foto[6]]]); } else T.faz(p, k, s, e, est, t);
}
