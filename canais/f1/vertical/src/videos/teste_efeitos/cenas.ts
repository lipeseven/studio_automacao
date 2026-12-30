// Uma disputa em Monza na chuva, em plano-sequência: vácuo na reta, faíscas, freada da primeira chicane, ultrapassagem e saída.
// Tudo é função do instante t (nada vem do quadro anterior): os blocos emendam em qualquer ordem.
// `LIGA` escolhe os efeitos: é o que as fotos de antes e depois trocam.
import * as THREE from "three";
import { calorDoFreio } from "../../../src/comum/efeitos_ef1/freio";
import { forcaDaRajada, type Rajada } from "../../../src/comum/efeitos_ef1/faiscas";
import { LanternaEF1, type LuzNoChao } from "../../../src/comum/efeitos_ef1/molhado";
import type { Trilho } from "../../../src/comum/efeitos_ef1/riscos";
import { estercoDaLinha, type Telemetria } from "../../../src/comum/telemetria_ef1";
import { U } from "./mundo_monza";
import type { Palco } from "./palco";
import { anda, clamp, kf, polar, s2 } from "./rig";
import { rastro } from "./volumes";

export type Liga = { spray: boolean; molhado: boolean; lente: boolean; faiscas: boolean; freio: boolean; placar: boolean };
export const TUDO: Liga = { spray: true, molhado: true, lente: true, faiscas: true, freio: true, placar: true }, NADA: Liga = { spray: false, molhado: false, lente: false, faiscas: false, freio: false, placar: false };
export const DUR = 22;
const FREIA = 835, T_FREIA = 10.9; // o nosso carro chega ao metro FREIA (ponto de freada da 1a chicane) em T_FREIA segundos
let calor: ((t: number) => number) | null = null, calorR: ((t: number) => number) | null = null;
/** Metro da volta no instante t, na velocidade medida pela telemetria. */
const metro = (tel: Telemetria, t: number) => tel.corre(FREIA, t - T_FREIA);
/** Carro com atraso `tau` (s) em relação ao nosso e lado `d`, os dois mudando no tempo. */
const trilhoDe = (d: Telemetria, tau: (t: number) => number, lado: (t: number) => number): Trilho => (t) => { const s = metro(d, t + tau(t)), v = (metro(d, t + 0.05 + tau(t + 0.05)) - metro(d, t - 0.05 + tau(t - 0.05))) / 0.1; return { s, d: lado(t), v }; };
const curva = (c: [number, number][]) => { const k = c.map(([t, v]) => [t, { v }] as [number, { v: number }]); return (t: number) => kf(t, k).v; };

const NOSSO = { tau: () => 0, lado: curva([[0, 0.1], [3.2, 0.1], [5.0, 3.0], [11.6, 3.0], [13.2, 0.5], [16, 0.1], [22, 0]]) };
const RIVAL = { tau: curva([[0, 0.19], [6, 0.15], [9.6, 0.11], [11.2, 0.055], [12.3, 0], [13.5, -0.20], [15.5, -0.38], [22, -0.5]]), lado: curva([[0, 0.2], [9.5, 0.1], [11.4, -0.5], [12.4, -2.7], [13.6, -2.7], [15.4, -0.4], [22, 0.3]]) };
// atrás, em ordem: [índice no grid, atraso em segundos, lado]
const ATRAS: [number, number, number][] = [[12, -0.50, -1.9], [8, -0.66, 1.0], [2, -0.98, -1.2], [15, -1.18, 1.2], [18, -1.55, -0.4], [6, -1.85, 0.9]];
export const passou = () => { for (let t = 8; t < 16; t += 1 / 60) if (RIVAL.tau(t) <= 0) return t; return 12; };
/** O número do placar: o da telemetria no metro em que o nosso carro está. */
export const kmh = (tel: Telemetria, t: number) => tel.em(metro(tel, t)).kmh;

type Cam = { ang: number; r: number; h: number; olha: number; oh: number; fov: number; ds: number; dd: number; /** graus que a câmera baixa: sobe o carro no quadro e abre lugar para o placar */ pit: number };
const CAM: [number, Cam][] = [
  [0, { ang: 5, r: 8.8, h: 2.9, olha: 15, oh: 0.7, fov: 58, ds: 0, dd: 0, pit: 11 }],
  [3.4, { ang: 7, r: 8.0, h: 2.5, olha: 13, oh: 0.6, fov: 58, ds: 0, dd: 0, pit: 11 }],
  [4.0, { ang: 20, r: 7.8, h: 2.2, olha: 3, oh: 0.6, fov: 58, ds: 0, dd: 0, pit: 9 }],
  [4.7, { ang: 85, r: 8.0, h: 1.9, olha: 0, oh: 0.65, fov: 58, ds: 0, dd: 0, pit: 6 }],
  [5.7, { ang: 163, r: 9.0, h: 1.9, olha: 0, oh: 0.75, fov: 58, ds: 0, dd: 0, pit: 5 }],
  [7.0, { ang: 167, r: 8.8, h: 1.7, olha: 0, oh: 0.7, fov: 58, ds: 0, dd: 0, pit: 5 }],
  [8.9, { ang: 36, r: 7.2, h: 0.9, olha: 0, oh: 0.5, fov: 56, ds: -1.6, dd: 0.1, pit: 5 }],
  [9.8, { ang: 42, r: 7.0, h: 0.85, olha: 0, oh: 0.5, fov: 56, ds: -1.3, dd: 0.1, pit: 5 }],
  [11.0, { ang: 108, r: 3.3, h: 0.75, olha: 0, oh: 0.45, fov: 52, ds: 1.4, dd: 0.4, pit: 6 }],
  [11.7, { ang: 116, r: 3.5, h: 0.85, olha: 0, oh: 0.45, fov: 53, ds: 1.3, dd: 0.3, pit: 6 }],
  [12.7, { ang: 156, r: 9.0, h: 2.6, olha: 0, oh: 0.6, fov: 58, ds: 0, dd: -1.0, pit: 5 }],
  [14.4, { ang: 150, r: 9.6, h: 3.0, olha: 0, oh: 0.6, fov: 58, ds: -1, dd: -0.4, pit: 5 }],
  [15.8, { ang: 88, r: 8.6, h: 2.4, olha: 0, oh: 0.6, fov: 58, ds: 0, dd: 0, pit: 5.5 }],
  [16.7, { ang: 35, r: 8.6, h: 2.6, olha: 2, oh: 0.6, fov: 58, ds: 0, dd: 0, pit: 8.5 }],
  [17.9, { ang: 10, r: 8.6, h: 2.8, olha: 12, oh: 0.7, fov: 58, ds: 0, dd: 0, pit: 11 }],
  [22, { ang: 4, r: 8.2, h: 2.7, olha: 15, oh: 0.7, fov: 58, ds: 0, dd: 0, pit: 11 }],
];
/** A única rajada do vídeo: topo de velocidade no fim da reta, um instante antes da freada. */
const RAJADAS: Rajada[] = [9.35];
/** Gotas na lente: cheias na perseguição, somem quando a câmera mostra o resto. */
export const naLente = (t: number) => Math.max(1 - s2(t, 3.6, 5.0), s2(t, 15.6, 17.6) * 0.95);

/** `tq` = instante do quadro (o t dos subquadros é um pouco antes): a tela do volante mostra o número dele, sem borrão. */
export function cena(p: Palco, t: number, L: Liga, tq = t) {
  const d = p.d, eu = trilhoDe(p.tel, NOSSO.tau, NOSSO.lado), ele = trilhoDe(p.tel, RIVAL.tau, RIVAL.lado), carros = [{ f: p.carro, tr: eu }, { f: p.rival, tr: ele }, ...ATRAS.map(([i, a, l]) => ({ f: p.grid[i], tr: trilhoDe(p.tel, (x) => a + 0.24 * s2(x, 3.4, 5.2) * (1 - s2(x, 9.8, 13.2)), (x) => l * (1 - 0.35 * s2(x, 9, 13))) }))];
  carros.forEach(({ f, tr }) => { const q = tr(t); anda(p, f, q.s, q.v, (k) => tr(t + k).d, 0, { esterco: estercoDaLinha((x) => d.naLinha(x).curv, q.s, q.v) }); });
  p.carro.ef1!.userData.cockpit!(p.tel.em(metro(p.tel, t)), p.tel.em(metro(p.tel, tq)));
  const q = eu(t), c = kf(t, CAM); U.sCarro.value = q.s; U.festa.value = 0.6;
  polar(p, q.s + c.ds, q.d + c.dd, c, { perto: 0.1, macio: 18 }); p.cam.rotateX((-c.pit * Math.PI) / 180); p.cam.updateMatrixWorld(true);
  p.e.molhado = 1; p.e.nublado = 1; p.e.dens = 1.7; p.e.reflexo = 1; p.e.velo = 0.030 * clamp((q.v - 20) / 50);
  const cam = p.cam.position, n = d.naLinha(q.s), vCam = new THREE.Vector3(n.tx, 0, n.tz).multiplyScalar(q.v);
  if (L.spray) { const colado = 1 - s2(Math.min(c.ang, 360 - c.ang), 25, 70); p.agua.por(t, carros.map(({ tr }, i) => ({ trilho: tr, id: i, forca: i ? (i === 1 ? 1 - 0.6 * colado : 1) : (1 - 0.62 * colado) * (1 - 0.4 * s2(c.ang, 90, 140)) })), { chao: d, cam, vCam, chuva: 1 }); }
  else p.spray.por(carros.flatMap(({ tr }, i) => [-0.8, 0.8].flatMap((b, j) => rastro(t + 5, (x) => { const u = tr(x - 5), s = u.s - 1.9, e = d.em(s, u.d + b), m = d.naLinha(s); return { p: e, chao: e.y, dir: new THREE.Vector3(m.tx, 0, m.tz), v: u.v }; }, { dt: 0.03, vida: 0.75, tam: [0.4, 3.2], alfa: 0.34, sobe: 1.5, abre: 0.9, arrasta: 0.35, id: i * 2 + j }))), cam);
  if (L.faiscas) p.faiscas.por(t, eu, { chao: d, rajadas: RAJADAS, chuva: true, vCam });
  if (L.freio) { calor ??= calorDoFreio((x) => eu(x).v, -2, DUR + 1); calorR ??= calorDoFreio((x) => ele(x).v, -2, DUR + 1, { pico: 860 }); p.brasas[0].por(calor(t), q.v); p.brasas[1].por(calorR(t), ele(t).v); }
  if (L.molhado) {
    p.asfalto.forca.value = 1; const luz: LuzNoChao[] = carros.map(({ f }, i) => (p.lanternas.get(f) as LanternaEF1).por(t, 1, i * 0.37));
    if (L.freio) p.brasas.forEach((b) => b.rodas.forEach((r) => luz.push({ p: r.getWorldPosition(new THREE.Vector3()), cor: b.cor, forca: b.forca * 0.5 })));
    if (L.faiscas) { const f = forcaDaRajada(t - 0.04, RAJADAS, true); luz.push({ p: d.em(q.s - 2.6, q.d).add(new THREE.Vector3(0, 0.25, 0)), cor: new THREE.Color(1, 0.5, 0.12), forca: 2.2 * f }); }
    p.asfalto.luzes(luz, t);
  }
}
