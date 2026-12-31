// Cenário de partida do Hungaroring: as ajudas de câmera do vídeo-base e tomadas de prova da pista (a volta do alto e cada trecho).
// Num card, as tomadas de prova saem e entram as do roteiro, cada uma no começo de uma palavra.
import * as THREE from "three";
import { vistaDoAlto } from "../../../src/comum/tracado_ef1";
import { estercoDaLinha } from "../../../src/comum/telemetria_ef1";
import { U } from "./mundo_hungaroring";
import type { Ficha } from "./carros";
import type { Palco } from "./palco";
import { anda, clamp, filma, kf, mix, polar, s2, type Polar } from "./rig";

const V3 = THREE.Vector3; type P3 = [number, number, number];
export type Tomada = { t: number; nome: string; /** segundos de fusão com a tomada anterior */ funde?: number; faz: (p: Palco, k: number, t: number, quadro: number) => void };

// ---------------------------------------------------------------- ajudas
/** Carro no metro `s`, na velocidade medida da pole, com o esterço da linha. */
const conduz = (p: Palco, f: Ficha, s: number, lado: number | ((k: number) => number) = 0, k = 0, giro = 0) => {
  const e = p.tel.em(s); anda(p, f, s, e.v, lado, k, { giro, esterco: estercoDaLinha((x) => p.d.naLinha(x).curv, s, e.v) });
  if (f === p.carro) f.ef1!.userData.cockpit!(e, e); return e;
};
/** Vários carros na mesma passada: [carro, segundos à frente (+) ou atrás (-), lado]. */
const tropa = (p: Palco, s0: number, k: number, l: [Ficha, number, number | ((k: number) => number)][]) => { for (const [f, dt, la] of l) conduz(p, f, p.tel.corre(s0, k + dt), la, k); };
/** De lado o carro é comprido para o quadro em pé: a câmera se afasta sozinha e gira o que faltar para ele não sair cortado. */
const roda = (p: Palco, s: number, d: number, k: number, c: [number, Polar][], o: Parameters<typeof polar>[4] = {}) => { const z = kf(k, c), dono = [p.carro].find((x) => x.g.visible); z.r *= 1 + 0.42 * Math.abs(Math.sin((z.ang * Math.PI) / 180)) ** 1.5; polar(p, s, d, z, { perto: 0.1, dentro: dono ? [dono] : [], margem: 0.9, ...o }); };
const q = (ang: number, r: number, h: number, olha: number, oh: number, fov: number): Polar => ({ ang, r, h, olha, oh, fov });
/** Câmera de helicóptero em volta do carro: longe e alta, sem borrão radial, com o eixo da pista bem suavizado. */
const voo = (p: Palco, s: number, d: number, k: number, c: [number, Polar][]) => { polar(p, s, d, kf(k, c), { macio: 70, perto: 1, inclina: 0 }); p.e.velo = 0.01; p.e.longe = 900; };
/** Contorno do trecho de que se fala: as duas bordas do asfalto acendem do metro `a` ao `b`. */
const contorno = (p: Palco, a: number, b: number, k: number, dura = 1.0, esp = 1.5) => p.tracado.contorno(a, b, k, dura, esp);
/** O traçado inteiro visto do alto, com os trechos em destaque (sem nenhum, tudo amarelo). */
const tracado = (p: Palco, ate: number, larg: number, trechos: [number, number][] = []) => p.tracado.cheio(ate, larg, trechos);
/** Câmera livre por chaves: [tempo, posição, alvo, lente], em metros do mundo ou já convertidos por `em`. */
const livre = (p: Palco, k: number, c: [number, THREE.Vector3 | P3, THREE.Vector3 | P3, number][], o: Parameters<typeof filma>[4] = {}) => {
  const n = (v: THREE.Vector3 | P3) => (Array.isArray(v) ? v : v.toArray()), z = kf(k, c.map(([t, a, b, f]) => { const A = n(a), B = n(b); return [t, { ax: A[0], ay: A[1], az: A[2], bx: B[0], by: B[1], bz: B[2], f }] as [number, Record<string, number>]; }));
  filma(p, new V3(z.ax, z.ay, z.az), new V3(z.bx, z.by, z.bz), z.f, o);
};
/** Ponto [metro, lado, altura] da pista. */
const naPista = (p: Palco, s: number, l: number, h: number) => { const v = p.d.em(s, l); v.y += h; return v; };
/** Câmera presa ao carro (espaço dele: frente -z, direita +x). */
const noCarro = (p: Palco, f: Ficha, k: number, c: [number, P3, P3, number][], mexe: P3 = [0, 0, 0]) => {
  const z = kf(k, c.map(([t, a, b, v]) => [t, { ax: a[0], ay: a[1], az: a[2], bx: b[0], by: b[1], bz: b[2], v }] as [number, Record<string, number>])); f.g.updateMatrixWorld(true);
  filma(p, f.g.localToWorld(new V3(z.ax + mexe[0], z.ay + mexe[1], z.az + mexe[2])), f.g.localToWorld(new V3(z.bx, z.by, z.bz)), z.v, { perto: 0.03 });
};
const foco = (p: Palco, v: THREE.Vector3 | P3, raio: number) => { p.e.foco = Array.isArray(v) ? new V3(...v) : v.clone(); p.e.raioSombra = raio; };


/** Trecho inteiro no quadro, de fora e do alto, com o contorno aceso do metro `a` ao `b`. `az` = de que lado a câmera olha (graus; 0 = do sul), `el` = altura (graus). */
const trecho = (p: Palco, k: number, a: number, b: number, az: number, el = 48, fov = 50) => {
  const c = new THREE.Box3(); for (let s = a; s <= b; s += 10) c.expandByPoint(p.d.em(s, 0));
  const m = c.getCenter(new V3()), raio = c.getSize(new V3()).length() / 2, A = ((az + (k - 1) * 5) * Math.PI) / 180, E = (el * Math.PI) / 180, r = raio / Math.tan((fov * Math.PI) / 360) / 0.56 * mix(1.04, 0.97, k / 2);
  filma(p, new V3(m.x + Math.sin(A) * Math.cos(E) * r, m.y + Math.sin(E) * r, m.z + Math.cos(A) * Math.cos(E) * r), m, fov, { perto: 1 });
  foco(p, m, Math.max(320, raio * 1.6)); contorno(p, a, b, k); p.e.longe = 900; p.e.dens = 0.5;
};
const alto = (p: Palco) => { const v = vistaDoAlto(p.d, 50); filma(p, v.pos, v.alvo, 50); p.e.nuvens = false; p.e.dens = 0.05; foco(p, [v.alvo.x, 10, v.alvo.z], 1000); };
const passa = (p: Palco, s0: number, k: number) => { const s = p.tel.corre(s0, k); conduz(p, p.carro, s); U.sCarro.value = s; return s; };

export const TOMADAS: Tomada[] = [
  { t: 0, nome: "01 a volta do alto", faz: (p, k) => { alto(p); tracado(p, s2(k, 0, 1.5), 13); } },
  { t: 2, nome: "02 as 14 curvas", faz: (p, k) => { alto(p); tracado(p, 1, 13); p.marcos.por((i) => (k - i * 0.085) / 0.3, 30); } },
  { t: 4, nome: "03 reta principal e largada", faz: (p, k) => { const s0 = 4290; passa(p, s0, k); tropa(p, s0, k, [[p.grid[0], -0.4, 3], [p.grid[1], -0.8, -2]]); livre(p, k, [[0, naPista(p, 130, 3, 26), naPista(p, 0, 0, 2), 58], [2, naPista(p, 120, 3, 20), naPista(p, 0, 0, 2), 58]]); foco(p, naPista(p, 20, 0, 0), 320); p.e.longe = 900; } },
  { t: 6, nome: "04 curva 1", faz: (p, k) => trecho(p, k, 540, 800, -60) },
  { t: 8, nome: "05 curvas 2 e 3", faz: (p, k) => trecho(p, k, 980, 1420, 40) },
  { t: 10, nome: "06 subida e curva 4", faz: (p, k) => trecho(p, k, 1640, 1930, -90) },
  { t: 12, nome: "07 curva 5 e chicane", faz: (p, k) => trecho(p, k, 1960, 2500, -20) },
  { t: 14, nome: "08 curvas 8 a 11", faz: (p, k) => trecho(p, k, 2540, 3180, 90) },
  { t: 16, nome: "09 curvas 12 e 13", faz: (p, k) => trecho(p, k, 3440, 3860, 30) },
  { t: 18, nome: "10 curva 14", faz: (p, k) => trecho(p, k, 3920, 4180, 40) },
  { t: 20, nome: "11 helicóptero na curva 4", faz: (p, k) => { const s = passa(p, 1700, k); voo(p, s, 0, k, [[0, q(-25, 34, 15, 18, 0, 55)], [2, q(20, 38, 17, 18, 0, 55)]]); } },
  { t: 22, nome: "12 beira da pista na curva 1", faz: (p, k) => { passa(p, 560, k); livre(p, k, [[0, naPista(p, 690, -11, 2.2), naPista(p, 610, 0, 0.8), 46], [2, naPista(p, 690, -11, 2.2), naPista(p, 640, 0, 0.8), 46]]); foco(p, naPista(p, 630, 0, 0), 200); } },
  { t: 24, nome: "13 letreiro no vale", faz: (p, k) => { p.e.letras = true; const l = p.v.letras.position; livre(p, k, [[0, [l.x + 88, l.y + 34, l.z + 152], [l.x, l.y + 8, l.z], 58], [2, [l.x + 83, l.y + 28, l.z + 144], [l.x, l.y + 8, l.z], 58]]); foco(p, [l.x, l.y, l.z], 320); } },
  { t: 26, nome: "14 a chicane de perto", faz: (p, k) => trecho(p, k, 2330, 2480, 120, 35) },
  { t: 28, nome: "15 boxes", faz: (p, k) => { livre(p, k, [[0, naPista(p, 60, -8, 14), naPista(p, 170, 34, 4), 60], [2, naPista(p, 75, -8, 13), naPista(p, 185, 34, 4), 60]]); foco(p, naPista(p, 150, 20, 0), 320); } },
];
export const qual = (t: number) => { let n = 0; while (n + 1 < TOMADAS.length && t >= TOMADAS[n + 1].t) n++; return n; };
