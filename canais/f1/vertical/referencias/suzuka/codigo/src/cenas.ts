// As tomadas do filme, na ordem da narração. Cada corte cai numa palavra (ver tempos_voz.json); dentro da tomada, `k` = segundos
// desde o corte. Só posição, câmera e clima: o mundo, os carros e a luz moram em palco.ts, mundo_suzuka.ts e carros.ts.
import * as THREE from "three";
import type { Palco } from "./palco";
import { U, letreiro } from "./mundo_suzuka";
import { assentar, type Ficha } from "./carros";
import { filmar } from "./camera";
import { anda, clamp, corre, filma, kf, mix, polar, rumoMacio, s2, sm, veloc } from "./rig";
import { acenar, andar, animar, apontar, bandeirada, faseDoPasso, longe, olhar, pessoa, rumo, segurar } from "./elenco";
import { rastro, type Tufo } from "./volumes";
import { CENTRO, ESC } from "./prancheta";

export type Etiqueta = { texto: string; x: number; y: number; k: number; cor?: string };
export type Tomada = { t: number; nome: string; faz: (p: Palco, k: number, t: number) => void; amostras?: number };
export const etiquetas: Etiqueta[] = [];
const V3 = THREE.Vector3;
const surge = (k: number, a: number, dur = 0.3) => 1 - (1 - clamp((k - a) / dur)) ** 3;
/** Nome preso ao carro: fica logo acima do capacete. */
function nome(p: Palco, f: Ficha, texto: string, k: number, cor = "#ffffff", alto = 0.35) {
  if (k <= 0) return;
  const q = new V3(0, f.alto + alto, 0.2).applyMatrix4(f.g.matrixWorld).project(p.cam); if (q.z > 1) return;
  etiquetas.push({ texto, x: (q.x + 1) * 540, y: (1 - q.y) * 960, k: clamp(k), cor });
}
const nomes3D = new Map<string, THREE.Group>();
/** Nome da curva em letras de pé no terreno, no metro `s`, `lat` metros ao lado, virado para o ponto `olhando`. */
function letra(p: Palco, texto: string, s: number, lat: number, tam: number, olhando: THREE.Vector3, sobe: number) {
  let g = nomes3D.get(texto); if (!g) { g = letreiro(texto, tam); nomes3D.set(texto, g); p.cena.add(g); }
  const q = longe(p.d, s, lat); g.visible = sobe > 0.001; g.position.set(q.x, q.y - 0.4 - (1 - sobe) * tam * 1.25, q.z); g.rotation.y = Math.atan2(olhando.x - q.x, olhando.z - q.z);
}
export const esconderLetras = () => nomes3D.forEach((g) => (g.visible = false));

// ---------------------------------------------------------------- épocas
const anos60 = (p: Palco) => { Object.assign(p.e, { epoca: 1, epocaCeu: 1, grao: 1, desbota: 0.5, tom: [1.34, 1.28, 1.16] }); Object.assign(p.e.partes, { barreiras: false, predios: false, arquibancadas: false, torcida: false, mastros: false, parque: false, casas: false }); };
const anos80 = (p: Palco, forte = 1) => { Object.assign(p.e, { epoca: 0.34 * forte, epocaCeu: 0.34 * forte, grao: 0.6 * forte, desbota: 0.4 * forte, tom: [1.03, 1, 0.95] }); Object.assign(p.e.partes, { parque: false }); };
const chuva = (p: Palco) => { anos80(p); Object.assign(p.e, { nublado: 1, molhado: 1, grao: 0.6, epoca: 0.2, epocaCeu: 0.2, tom: [0.97, 1, 1.05] }); };
/** Dois sulcos de água levantados pelas rodas de trás. */
function agua(p: Palco, f: Ficha, t: number, onde: (t: number) => { s: number; d: number; v: number }, id: number, alfa = 0.2): Tufo[] {
  return rastro(t, (u) => { const o = onde(u), q = p.d.em(o.s - f.tras - 0.4, o.d), c = p.d.naLinha(o.s); return { p: q, chao: q.y, dir: new V3(c.tx, 0, c.tz), v: o.v }; }, { dt: 0.013, vida: 1.15, tam: [0.45, 2.9], alfa, sobe: 1.5, abre: 1.5, arrasta: 0.45, id });
}

// ---------------------------------------------------------------- pelotão da largada (1988 e 1990)
const VAGA = (i: number) => ({ s: 300 - 8 * i, d: i % 2 ? 1.4 : 8.6 });
const arranca = (k: number, a: number, vmax = 78) => { const t = Math.max(0, k), tm = vmax / a; return t < tm ? { x: (a * t * t) / 2, v: a * t } : { x: (vmax * tm) / 2 + vmax * (t - tm), v: vmax }; };
const reage = (i: number) => 0.06 + 0.11 * Math.abs(Math.sin(i * 12.9));

const S1 = 1078, N = (k: number, a: number, b: number) => clamp((k - a) / (b - a));
const SENNA = "#ffd23f", PROST = "#ff8d7d";
let meio89 = 0;
const DUELO89 = { s0: 5085, v: 74 };
/** 1989: os dois lado a lado até a chicane; toque leve, saem juntos em frente e param. `t` = segundo do vídeo. */
const T89 = 73.19;
function duelo89(p: Palco, t: number, fant = 0) {
  const sT = 5349, ate = (u: number) => { // metro de cada um: freia de 74 para 24 m/s até o toque, depois escorrega ~20 m
    const q = u - T89; if (q >= 0) return sT + 24 * ((1 - Math.exp(-q * 1.55)) / 1.55); const a = Math.min(-q, 1.5), v0 = 24, ac = 33.3; const x = v0 * a + (ac * a * a) / 2; return sT - x - Math.max(0, -q - 1.5) * 74; };
  const v = (ate(t + 0.01) - ate(t - 0.01)) / 0.02, q = t - T89, j = sm(q / 0.9), junto = s2(t, T89 - 1.0, T89 - 0.03);
  const parado = q > 3.2 ? 0 : v;
  // Prost por fora (esquerda) fecha; Senna por dentro (direita)
  assentar(p.d, p.prost, { s: ate(t) + 0.5, d: mix(1.2, 2.55, junto) - 0.4 * j, giro: 0.16 * junto * (1 - j) + 0.30 * j, v: parado, esterco: -0.2 * junto });
  assentar(p.d, p.senna, { s: ate(t) - 0.9 - 0.25 * j, d: mix(5.2, 4.72, junto) + 0.15 * j, giro: 0.05 * junto + 0.12 * j, v: parado, esterco: -0.1 * junto });
  p.e.partes.mastros = false; if (fant) { p.prost.u.fantasma.value = p.senna.u.fantasma.value = fant; }
}
/** 1990: chegam juntos à primeira curva, tocam rodas e saem reto na brita, por fora. */
const T90 = 84.95;
function duelo90(p: Palco, t: number, fant = 0) {
  const sT = 716, q = t - T90, corre90 = (u: number) => { const w = u - T90; return w < 0 ? sT + 66 * w : sT + 66 * ((1 - Math.exp(-w * 0.92)) / 0.92); };
  const s = corre90(t), v = Math.max(0, (corre90(t + 0.01) - corre90(t - 0.01)) / 0.02), par = q > 4.2 ? 0 : v;
  // linha reta para fora: o lado em relação à pista cresce com a curva
  const fora = (u: number) => { const a = Math.max(0, corre90(u) - sT + 6); return -Math.min(26.5, (a * a) / 235); }, d = fora(t), dl = (fora(t + 0.01) - fora(t - 0.01)) / 0.02, gi = v > 3 ? Math.atan2(dl, Math.max(v, 6)) : Math.atan2(fora(T90 + 2.4) - fora(T90 + 2.38), 0.02 * 7) * 0.8;
  const pra = 4.6 * (1 - s2(s, 575, 690)); const j = sm(q / 1.1), junto = s2(t, T90 - 0.9, T90 - 0.02);
  assentar(p.d, p.prost, { s: s + 1.2 + 1.6 * j, d: mix(-3.6, -2.45, junto) + d + pra, giro: gi - 0.55 * j, v: par, esterco: -0.15 });
  assentar(p.d, p.senna, { s: s - 1.7 - 2.2 * j, d: mix(1.6, -0.2, junto) + d + pra + 1.0 * j, giro: gi + 0.38 * j, v: par, esterco: -0.15 });
  if (fant) { p.prost.u.fantasma.value = p.senna.u.fantasma.value = fant; }
  return { s, d, v };
}
function poeira90(p: Palco, t: number) {
  const l: Tufo[] = [];
  for (const [f, id] of [[-1.5, 1], [1.2, 2]] as const) l.push(...rastro(t, (u) => {
    const w = u - T90, x = 66 * ((1 - Math.exp(-Math.max(0, w) * 0.92)) / 0.92), a = x + 6, d = -Math.min(26.5, (a * a) / 235) + f, q = p.d.em(716 + x - 2, d), c = p.d.naLinha(716 + x); return { p: q, chao: q.y, dir: new V3(c.tx, 0, c.tz), v: 66 * Math.exp(-Math.max(0, w) * 0.92) };
  }, { dt: 0.036, vida: 5.2, tam: [0.8, 6.2], alfa: 0.4, sobe: 2.6, abre: 2.0, arrasta: 0.22, de: T90 + 0.42, ate: T90 + 3.0, id }));
  p.poeira.por(l, p.cam.position);
}

// ---------------------------------------------------------------- sequência única das curvas (S, Degner, Spoon, 130R): o tempo acelera entre uma e outra
const VOLTA13: [number, { s: number }][] = [[0, { s: 1165 }], [2.55, { s: 1420 }], [3.35, { s: 2255 }], [5.45, { s: 2490 }], [6.3, { s: 3700 }], [7.85, { s: 3925 }], [9.05, { s: 4700 }], [9.75, { s: 4840 }], [11.6, { s: 4988 }], [13.4, { s: 5135 }]];
const s13 = (k: number) => kf(k, VOLTA13).s;

export const TOMADAS: Tomada[] = [
  { t: 0, nome: "1 abertura", faz: (p, k, t) => {
    p.e.letras = true; const { s } = filmar(p.d, p.cam, t); assentar(p.d, p.carro, { s, v: 66 }); U.sCarro.value = s; p.e.velo = 0.055 * clamp((t - 2) / 1.2); p.e.focoCarro = p.carro.g.position.clone(); p.e.foco = p.carro.g.position.clone().lerp(new V3(590, -20, 60), 1 - s2(t, 2, 4)); } },
  { t: 6.25, nome: "2 grua", faz: (p, k) => {
    const s = corre(p.d, 1555, k, 1.02); anda(p, p.carro, s, 64); U.sCarro.value = s;
    polar(p, s, 0, kf(k, [[0, { ang: 12, r: 7.4, h: 1.7, olha: 9, oh: 1.0, fov: 60 }], [1.5, { ang: -16, r: 9.6, h: 2.9, olha: 5, oh: 2.6, fov: 61 }], [3.4, { ang: -52, r: 15.5, h: 5.2, olha: 1, oh: 4.4, fov: 60 }]]), { dentro: [p.carro] }); } },
  { t: 9.55, nome: "3a zebra", faz: (p, k) => {
    const s = corre(p.d, 1138, k, 0.97); anda(p, p.carro, s, 62); U.sCarro.value = s;
    polar(p, s, 0, kf(k, [[0, { ang: 30, r: 9.4, h: 0.5, olha: 4, oh: 0.95, fov: 58 }], [1.0, { ang: 24, r: 8.6, h: 0.42, olha: 4, oh: 0.95, fov: 60 }], [2.0, { ang: 40, r: 9.2, h: 0.6, olha: 2, oh: 1.0, fov: 58 }]]), { dentro: [p.carro], perto: 0.1 }); } },
  { t: 11.47, nome: "3b frente", faz: (p, k) => {
    const s = corre(p.d, 1262, k, 1); anda(p, p.carro, s, 62); U.sCarro.value = s;
    polar(p, s, 0, kf(k, [[0, { ang: 196, r: 8.2, h: 1.15, olha: 0.4, oh: 0.95, fov: 56 }], [1.6, { ang: 164, r: 8.8, h: 1.9, olha: 0.2, oh: 0.95, fov: 57 }]]), { dentro: [p.carro], macio: 30 }); } },
  { t: 12.97, nome: "3c pequena falha", faz: (p, k) => falha(p, k, 0) },
  { t: 14.86, nome: "3d correção", faz: (p, k) => falha(p, k + 1.89, 1) },
  { t: 17.18, nome: "4 vira época", faz: (p, k, t) => {
    const s0 = 5650, s = corre(p.d, s0, k, 1), v = veloc(p.d, s0, k, 1); anda(p, p.carro, s, v, (u) => 3.2 * sm(u / 3), k); U.sCarro.value = s; p.e.partes.parque = false;
    polar(p, s, 2, kf(k, [[0, { ang: 38, r: 9.5, h: 2.0, olha: 3, oh: 1.2, fov: 58 }], [1.9, { ang: 96, r: 11.8, h: 1.3, olha: 0, oh: 1.5, fov: 58 }], [3.5, { ang: 160, r: 9.6, h: 1.9, olha: -0.5, oh: 1.7, fov: 60 }], [4.6, { ang: 171, r: 10.6, h: 2.5, olha: -0.5, oh: 1.9, fov: 61 }]]), { dentro: [p.carro] });
    const w = t - 20.55; if (w > 0) { const o = p.d.em(corre(p.d, s0, 3.37, 1) - 60, 0), R = 15 + 270 * Math.pow(w / 1.15, 1.6); U.onda.value.set(o.x, o.z, R, 1); p.e.epocaCeu = s2(w, 0.55, 1.2); p.e.grao = s2(w, 0.3, 1.1); p.e.desbota = 0.55 * p.e.grao; } } },
  { t: 21.75, nome: "5a 1962", faz: (p, k) => {
    anos60(p); const s = corre(p.d, 1235, k, 0.62), v = veloc(p.d, 1235, k, 0.62); anda(p, p.velho, s, v);
    polar(p, s, 0, kf(k, [[0, { ang: 30, r: 21, h: 10.5, olha: 4, oh: 0.8, fov: 54 }], [1.7, { ang: 62, r: 10, h: 3.2, olha: 1.5, oh: 0.9, fov: 55 }], [3.2, { ang: 108, r: 7.8, h: 1.25, olha: 0, oh: 0.95, fov: 55 }]]), { dentro: [p.velho] }); p.e.velo = 0.012; } },
  { t: 24.94, nome: "5b pista de testes", faz: (p, k, t) => {
    anos60(p); const s = corre(p.d, 142, k, 0.42), v = veloc(p.d, 142, k, 0.42); anda(p, p.velho, s, v, 3.5); const el = p.elenco, d = p.d; el.galpao.visible = true;
    const lg: [number, number, number][] = [[194, 9.6, 0.1], [196.4, 10.4, -0.2], [199, 9.7, 0.2], [207, 14.5, 0.9], [209, 14.1, -0.9]];
    el.tecnicos.forEach((q, i) => { const [ss, la, g] = lg[i], o = longe(d, ss, la), alvo = i < 3 ? p.velho.g.position : longe(d, i === 3 ? 209 : 207, 14.3); pessoa(q, o, Math.atan2(alvo.x - o.x, alvo.z - o.z) + g * 0.4); if (i === 1) segurar(q, 0.9); else if (i === 2) apontar(q, "dir", s2(k, 0.7, 1.3), 0.05); else if (i === 0) segurar(q, 0.8); else olhar(q, 0.1 * Math.sin(t * 2 + i), 0); });
    const seg = Math.exp(-(((s - 201) / 11) ** 2)); const c = kf(k, [[0, { s: 189, a: -8.5, h: 1.5, x: 200, y: 2.3, f: 58 }], [3.1, { s: 194, a: -7.5, h: 1.9, x: 202, y: 2.2, f: 54 }]]), pos = longe(d, c.s, c.a), al = longe(d, c.x, 14); al.y += c.y; al.lerp(p.velho.g.position.clone().setY(al.y - 0.6), 0.6 * seg); filma(p, pos.setY(pos.y + c.h), al, c.f); p.e.foco = longe(d, 199, 9); p.e.raioCarro = 26; } },
  { t: 27.95, nome: "5c prancheta", faz: (p, k) => prancheta(p, k) },
  { t: 32.97, nome: "6a o oito", faz: (p, k, t) => oito(p, k, t) },
  { t: 39.26, nome: "6b ponte por baixo", faz: (p, k, t) => {
    const T = 40.55, sb = 2538 + 16 * (t - T), sc = 4898 + 18 * (t - T); assentar(p.d, p.claro, { s: sb, d: 3.4, v: 50 }); assentar(p.d, p.carro, { s: sc, d: -2.2, v: 60 }); p.e.partes.parque = false; p.e.partes.mastros = false;
    const po = p.d.em(4898, -1), c = kf(k, [[0, { s: 2572, d: 15, h: 6.6, y: -2.4, f: 54 }], [3.1, { s: 2566, d: 17, h: 5.4, y: -2.9, f: 56 }]]), q = longe(p.d, c.s, c.d); q.y = po.y + c.h; const al = po.clone(); al.y += c.y; al.lerp(p.claro.g.position, 0.25 * s2(k, 1.6, 2.6));
    filma(p, q, al, c.f); p.e.foco = po.clone(); p.e.raioCarro = 44; } },
  { t: 42.31, nome: "7a vira F1", faz: (p, k) => {
    const s0 = 5690, s = corre(p.d, s0, k, 0.92), v = veloc(p.d, s0, k, 0.92), m = s2(k, 0.75, 1.75); anda(p, p.velho, s, v, 4); anda(p, p.pelotao[0], s, v, 4);
    const z = mix(-2.6, 2.6, m); if (m <= 0) p.pelotao[0].g.visible = false; else if (m >= 1) p.velho.g.visible = false; else { p.velho.u.corte.value.set(z, -1); p.pelotao[0].u.corte.value.set(z, 1); }
    anos80(p); const a = s2(k, 0.6, 1.9); p.e.epoca = mix(1, 0.34, a); p.e.epocaCeu = p.e.epoca; p.e.grao = 1; p.e.tv = a * 0.9; p.e.desbota = mix(0.55, 0.35, a); U.festa.value = a; U.sCarro.value = s;
    const o = p.d.em(corre(p.d, s0, 1.2, 0.92), 0); U.onda.value.set(o.x, o.z, mix(420, -10, s2(k, 0.7, 1.9)), 1);
    polar(p, s, 4, kf(k, [[0, { ang: 70, r: 10.8, h: 1.4, olha: 0.4, oh: 1.0, fov: 54 }], [1.3, { ang: 96, r: 11.2, h: 1.2, olha: 0.1, oh: 1.0, fov: 54 }], [3.4, { ang: 146, r: 9.8, h: 1.5, olha: 0, oh: 1.1, fov: 56 }]]), { dentro: [m < 0.5 ? p.velho : p.pelotao[0]] }); } },
  { t: 45.65, nome: "7b arquibancada", faz: (p, k) => {
    tv87(p); const s0 = 96, ss = corre(p.d, s0, k, 0.9), v = veloc(p.d, s0, k, 0.9); for (let i = 0; i < 9; i++) anda(p, p.pelotao[i], ss - i * 11.5 - (i % 3) * 2, v, i % 2 ? 5.2 : 1.4 + (i % 3) * 0.6); U.sCarro.value = ss; U.festa.value = 1;
    polar(p, ss - 15, 3, kf(k, [[0, { ang: 154, r: 24, h: 5.4, olha: 0, oh: 1.6, fov: 47 }], [2.8, { ang: 172, r: 20, h: 3.2, olha: 0, oh: 1.6, fov: 50 }]]), { macio: 40 }); p.e.foco = p.d.em(ss - 24, 3); p.e.raioCarro = 60; } },
  { t: 48.38, nome: "7c teleobjetiva", faz: (p, k) => {
    tv87(p); const s0 = 1238, ss = corre(p.d, s0, k, 0.84), v = veloc(p.d, s0, k, 0.84); for (let i = 0; i < 9; i++) anda(p, p.pelotao[(i + 3) % 14], ss - i * 12, v, 0.9 * Math.sin(i * 2.1)); U.sCarro.value = ss; U.festa.value = 0.6;
    polar(p, ss - 14, 0, kf(k, [[0, { ang: 172, r: 46, h: 6.5, olha: 0, oh: 0.6, fov: 19 }], [2.7, { ang: 186, r: 34, h: 5, olha: 0, oh: 0.7, fov: 27 }]]), { macio: 40, dentro: [p.pelotao[3]], margem: 0.8 }); p.e.partes.mastros = false; p.e.foco = p.d.em(ss - 30, 0); p.e.raioCarro = 70; p.e.velo = 0; } },
  { t: 50.99, nome: "8a match cut", amostras: 20, faz: (p, k) => {
    // câmera parada na beira da reta: o carro atual cruza a lente e o que sai do outro lado é o de 1988
    const L = 4560, kc = 1.72, v = 70, s = L + v * (k - kc), dp = k >= kc; const f = dp ? p.senna : p.carro; assentar(p.d, f, { s, d: 0, v }); U.sCarro.value = s; if (dp) anos80(p);
    const c = p.d.em(L, 2.35), q = p.d.em(s + (dp ? 0.4 : -0.2), 0); q.y += 0.62; filma(p, c.setY(c.y + 0.72), q, kf(k, [[0, { f: 15 }], [1.35, { f: 34 }], [1.62, { f: 82 }], [1.82, { f: 82 }], [2.1, { f: 46 }], [2.45, { f: 20 }]]).f, { perto: 0.08 }); p.e.velo = 0; } },
  { t: 53.32, nome: "8b capacete", faz: (p, k) => {
    anos80(p); const s = corre(p.d, 1885, k, 0.85); anda(p, p.senna, s, 60); U.sCarro.value = s;
    polar(p, s, 0, kf(k, [[0, { ang: 112, r: 4.0, h: 1.5, olha: 0, oh: 0.86, fov: 42 }], [1.2, { ang: 136, r: 3.7, h: 1.45, olha: 0, oh: 0.86, fov: 42 }]])); } },
  { t: 54.45, nome: "9a grid", faz: (p, k) => {
    anos80(p); grid88(p, -9); U.festa.value = 0.7; const c = kf(k, [[0, { s: 184, d: 5, h: 6.4, a: 238, y: 0.6 }], [2.7, { s: 255, d: 5, h: 3.0, a: 322, y: 0.9 }]]), q = p.d.em(c.s, c.d), al = p.d.em(c.a, 5); filma(p, q.setY(q.y + c.h), al.setY(al.y + c.y), 58); } },
  { t: 57.0, nome: "9b os dois", faz: (p, k, t) => {
    anos80(p); grid88(p, -9); U.festa.value = 0.7; const c = kf(k, [[0, { s: 312.5, d: 11.2, h: 1.5, f: 48 }], [2.2, { s: 311.5, d: 8.6, h: 1.25, f: 50 }]]), q = p.d.em(c.s, c.d), al = p.d.em(296.5, 5.2); filma(p, q.setY(q.y + c.h), al.setY(al.y + 0.85), c.f, { dentro: [p.senna, p.prost], margem: 0.92 });
    p.e.raioCarro = 66; p.elenco.portico.visible = false; nome(p, p.senna, "SENNA", surge(k, 0.1), SENNA); nome(p, p.prost, "PROST", surge(t, 57.95), PROST); } },
  { t: 59.15, nome: "9c largada ruim", faz: (p, k, t) => {
    anos80(p); const kk = t - 59.4; grid88(p, kk); U.festa.value = 1; const acende = clamp((k + 0.05) / 0.12); p.elenco.luzes.forEach((m) => { m.color.set(kk < 0 ? "#3a1210" : "#12301c"); m.emissive.set(kk < 0 ? "#ff2a16" : "#27d05a"); m.emissiveIntensity = 2.6 * acende; });
    const c = kf(k, [[0, { s: 327, d: 6.6, h: 2.6, f: 34 }], [2.0, { s: 322, d: 9.6, h: 1.9, f: 40 }]]), q = p.d.em(c.s, c.d), al = p.d.em(298.5, 6.4); filma(p, q.setY(q.y + c.h), al.setY(al.y + 1.0), c.f); p.e.raioCarro = 66; p.elenco.portico.visible = false; nome(p, p.senna, "SENNA", surge(k, 0.55), SENNA); } },
  { t: 61.13, nome: "9d no pelotão", faz: (p, k) => {
    anos80(p); const s0 = 640, ss = corre(p.d, s0, k, 0.86), v = veloc(p.d, s0, k, 0.86); // engolido: carros à frente, dos lados e atrás
    const meio = (x: number) => kf(x, [[600, { m: 0.6 }], [650, { m: -0.4 }], [720, { m: -2.1 }], [780, { m: 3.1 }], [840, { m: -2.6 }]]).m, faixa = (f: Ficha, ds: number, la: number) => anda(p, f, ss + ds, v, (u) => meio(corre(p.d, s0, u, 0.86) + ds) + la, k);
    faixa(p.senna, 0, -1.7); const lug: [number, number][] = [[13, -2.2], [15, 1.9], [27, -1.6], [30, 2.1], [42, -2.1], [45, 1.7], [2.2, 2.2], [-12.5, -2.2], [-14, 1.9], [-26, -1.2]]; lug.forEach(([ds, la], i) => faixa(p.pelotao[i], ds, la)); faixa(p.prost, 58, 0);
    U.sCarro.value = ss; polar(p, ss, 0, kf(k, [[0, { ang: 28, r: 15, h: 7.6, olha: 12, oh: 0.3, fov: 55 }], [1.7, { ang: -8, r: 18, h: 9.4, olha: 13, oh: 0.2, fov: 56 }]]), { dentro: [p.senna], forca: 0.6 }); p.e.foco = p.d.em(ss + 8, 0); p.e.raioCarro = 55; nome(p, p.senna, "SENNA", 1, SENNA, 0.9); } },
  { t: 62.92, nome: "9e recupera", faz: (p, k) => {
    anos80(p); const s = corre(p.d, 1462, k, 0.95); anda(p, p.senna, s, 62, (u) => mix(0.2, -3.3, s2(u, -0.3, 0.4)), k); for (const [i, a, la] of [[2, 8.5, 0.8], [4, 17.5, 0.9]] as const) anda(p, p.pelotao[i], s + a - 11 * (k + 0.1), 52, la);
    U.sCarro.value = s; polar(p, s, -1, kf(k, [[0, { ang: -22, r: 11.5, h: 3.0, olha: 6, oh: 0.6, fov: 54 }], [1.0, { ang: -48, r: 11.5, h: 2.2, olha: 2, oh: 0.8, fov: 55 }]]), { dentro: [p.senna] }); p.e.raioCarro = 16; } },
  { t: 63.75, nome: "9f passa Prost", faz: (p, k, t) => {
    chuva(p); const s0 = 60, on = (id: number) => (u: number) => { const q = u - 63.75, s = corre(p.d, s0, q, 0.86); return id ? { s: s + 5.2 - 11.5 * s2(q, -0.1, 1.35), d: 1.2, v: 62 } : { s: s, d: mix(1.7, 5.4, s2(q, -0.4, 0.35)), v: 70 }; }, a = on(0)(t), b = on(1)(t);
    assentar(p.d, p.senna, { ...a, giro: 0.03 * (1 - s2(k, 0, 0.4)) }); assentar(p.d, p.prost, b); U.sCarro.value = a.s; p.e.foco = p.senna.g.position.clone(); p.e.raioCarro = 14; U.festa.value = 0.8;
    polar(p, (a.s + b.s) / 2, 3.2, kf(k, [[0, { ang: 152, r: 15, h: 1.6, olha: 0, oh: 0.95, fov: 55 }], [1.3, { ang: 164, r: 11, h: 1.3, olha: 0, oh: 0.95, fov: 55 }]]), { dentro: [p.senna, p.prost], margem: 0.94 });
    p.spray.por([...agua(p, p.senna, t, on(0), 1, 0.5), ...agua(p, p.prost, t, on(1), 2, 0.5)], p.cam.position); nome(p, p.senna, "SENNA", surge(k, 0.05), SENNA); nome(p, p.prost, "PROST", surge(k, 0.05), PROST); } },
  { t: 65.06, nome: "9g bandeirada", faz: (p, k, t) => {
    chuva(p); const on = (u: number) => ({ s: -3 + 60 * (u - 65.9), d: 5.4, v: 62 }), a = on(t); assentar(p.d, p.senna, a); U.sCarro.value = a.s; U.festa.value = 1; bandeirada(p.elenco, longe(p.d, 3, 9.7), rumo(p.d, 0) + 0.3, t);
    const c = longe(p.d, 31, 1.2), al = longe(p.d, 2, 5.9); al.y += 1.5; al.lerp(p.senna.g.position, 0.35 * s2(k, 0.3, 0.9)); filma(p, c.setY(c.y + 1.3), al, kf(k, [[0, { f: 40 }], [1.23, { f: 50 }]]).f, { perto: 0.1 }); p.e.foco = p.d.em(2, 5); p.e.raioCarro = 30;
    p.spray.por(agua(p, p.senna, t, on, 3, 0.55), p.cam.position); } },
  { t: 66.29, nome: "9h campeão", faz: (p, k, t) => {
    chuva(p); p.e.molhado = 0.8; const on = (u: number) => ({ s: 92 + 27 * (u - 66.29), d: 0.8, v: 27 }), a = on(t); assentar(p.d, p.senna, a); U.sCarro.value = a.s; U.festa.value = 1.4;
    polar(p, a.s, 0.8, kf(k, [[0, { ang: 122, r: 8.8, h: 1.2, olha: 0, oh: 1.5, fov: 55 }], [2.6, { ang: 152, r: 7.4, h: 1.5, olha: 0, oh: 1.45, fov: 55 }]]), { dentro: [p.senna] }); p.spray.por(agua(p, p.senna, t, on, 4, 0.2), p.cam.position); } },
  { t: 68.82, nome: "10a lado a lado", faz: (p, k, t) => { const q = duo89(p, t); polar(p, q, meio89, kf(k, [[0, { ang: 14, r: 12, h: 4.2, olha: 7, oh: 0.6, fov: 54 }], [1.8, { ang: -10, r: 13, h: 3.2, olha: 5, oh: 0.7, fov: 55 }]]), { dentro: [p.senna, p.prost] }); nome(p, p.senna, "SENNA", surge(k, 0.2), SENNA); nome(p, p.prost, "PROST", surge(k, 0.2), PROST); } },
  { t: 70.56, nome: "10b de frente", faz: (p, k, t) => { const q = duo89(p, t); polar(p, q, meio89, kf(k, [[0, { ang: 170, r: 13, h: 1.3, olha: 0, oh: 0.9, fov: 52 }], [1.5, { ang: 186, r: 13.4, h: 1.6, olha: 0, oh: 0.85, fov: 53 }]]), { dentro: [p.senna, p.prost], margem: 0.94 }); } },
  { t: 72.01, nome: "10c toque", faz: (p, k, t) => {
    anos80(p); duelo89(p, t); U.sCarro.value = 5349; const c = kf(k, [[0, { s: 5402, d: 15, h: 9.5, y: 0.5, f: 37 }], [2.6, { s: 5396, d: 13.5, h: 7.6, y: 0.4, f: 33 }]]), q = p.d.em(5396, 13), al = p.d.em(5352, 3.2); const m = p.senna.g.position.clone().lerp(p.prost.g.position, 0.5); al.lerp(m, 0.55);
    q.y += c.h; filma(p, q, al.setY(al.y + c.y), c.f, { dentro: [p.senna, p.prost] }); p.e.foco = p.d.em(5352, 3); p.e.focoCarro = m.clone(); p.e.raioCarro = 26; p.e.velo = 0; } },
  { t: 74.56, nome: "10d cruza e é desclassificado", faz: (p, k, t) => {
    anos80(p); const v = 47, s = -3 + v * (t - 75.5) * (t < 75.5 ? 1 : mix(1, 0.72, clamp((t - 75.5) / 2.4))); assentar(p.d, p.senna, { s, d: 5.2, v }); U.sCarro.value = s; U.festa.value = 0.8 * (1 - s2(t, 76.4, 76.9)); bandeirada(p.elenco, longe(p.d, 4, 9.6), rumo(p.d, 0) + Math.PI - 0.3, t);
    const c = kf(k, [[0, { s: -34, h: 1.5, f: 50 }], [1.6, { s: -30, h: 1.7, f: 44 }], [3.5, { s: -26, h: 2.0, f: 25 }]]), q = longe(p.d, c.s, 2.2), al = longe(p.d, 4, 6); al.y += 1.4; al.lerp(p.senna.g.position, 0.75 * s2(k, 1.3, 2.2)); filma(p, q.setY(q.y + c.h), al, c.f); p.e.foco = p.d.em(4, 5); p.e.raioCarro = 48; const e = s2(t, 76.45, 77.05); p.e.escuro = 0.70 * e; p.e.sat = 1 - 0.75 * e; } },
  { t: 78.01, nome: "10e Prost campeão", faz: (p, k, t) => {
    anos80(p); duelo89(p, 90); p.senna.g.visible = false; if (p.prost.piloto) p.prost.piloto.visible = false; const o = p.prost.g.localToWorld(new V3(1.5, 0, -1.0)), al = p.prost.g.position.clone(); o.y = p.d.altura(o.x, o.z); p.prost.g.updateMatrixWorld();
    const cm = p.prost.g.localToWorld(new V3(mix(-4.6, -5.6, k / 1.6), 1.7, mix(-7.6, -6.6, k / 1.6))); pessoa(p.elenco.piloto, o, Math.atan2(cm.x - o.x, cm.z - o.z)); acenar(p.elenco.piloto, t * 0.6, "dir", 0.85); al.lerp(o, 0.3); filma(p, cm, al.setY(al.y + 0.95), 46, { dentro: [p.prost] }); p.e.foco = p.prost.g.position.clone(); p.e.velo = 0; nome(p, p.prost, "PROST", 0, PROST); } },
  { t: 79.64, nome: "11a 1990 larga", faz: (p, k, t) => {
    anos80(p); const kk = t - 79.75; largada90(p, kk); U.festa.value = 1; const x = arranca(kk, 17).x; const c = kf(k, [[0, { a: -13, h: 1.7, d: 3.6, f: 58, o: 12 }], [2.6, { a: -16, h: 3.5, d: 4.4, f: 50, o: 16 }]]), q = p.d.em(296 + c.a + x * 0.94, c.d), al = p.d.em(296 + c.o + x, 4.6); filma(p, q.setY(q.y + c.h), al.setY(al.y + 0.8), c.f, { dentro: [p.senna, p.prost] }); p.e.foco = p.d.em(300 + x, 5); p.e.raioCarro = 40; p.e.velo = 0.03; } },
  { t: 82.17, nome: "11b grua na curva 1", faz: (p, k, t) => {
    anos80(p); const o = duelo90(p, t); U.sCarro.value = o.s; const q = p.d.em(kf(k, [[0, { s: 716 }], [2.3, { s: 728 }]]).s, -19), al = p.senna.g.position.clone().lerp(p.prost.g.position, 0.5); q.y += kf(k, [[0, { h: 7.5 }], [2.3, { h: 9.6 }]]).h; al.y += 0.6;
    filma(p, q, al, kf(k, [[0, { f: 7 }], [1.3, { f: 12.5 }], [2.3, { f: 27 }]]).f, { dentro: [p.senna, p.prost] }); p.e.foco = al.clone(); p.e.raioCarro = 14; p.e.velo = 0; nome(p, p.senna, "SENNA", surge(k, 0.25), SENNA, 1.0); nome(p, p.prost, "PROST", surge(k, 0.25), PROST, 1.0); } },
  { t: 84.39, nome: "11c toque, brita e subida", faz: (p, k, t) => {
    // plano-sequência: o toque, a brita e a câmera que recua e sobe sem parar até mostrar a pista e as arquibancadas
    anos80(p); const o = duelo90(p, t); U.sCarro.value = o.s; U.festa.value = 0.4 * s2(k, 1.5, 2.8); const m = p.senna.g.position.clone().lerp(p.prost.g.position, 0.5), sobe = s2(k, 2.0, 4.85);
    const c = kf(k, [[0, { s: 742, d: 11, h: 7.2, f: 25 }], [0.75, { s: 745, d: 15, h: 8.6, f: 46 }], [2.4, { s: 750, d: 9, h: 11.5, f: 43 }], [4.77, { s: 744, d: 5, h: 26, f: 55 }]]), q = p.d.em(c.s, c.d); q.y += c.h;
    const al = m.clone().lerp(longe(p.d, 818, -62), sobe * 0.5); al.y += mix(0.5, 1.5, sobe);
    filma(p, q, al, c.f, { dentro: [p.senna, p.prost], margem: 0.9 }); p.e.foco = m.clone(); p.e.raioCarro = 16; p.e.velo = 0; poeira90(p, t); } },
  { t: 89.16, nome: "12a presente", faz: (p, k) => { const s = corre(p.d, 1868, k, 1); anda(p, p.carro, s, 70); U.sCarro.value = s; polar(p, s, 0, kf(k, [[0, { ang: 150, r: 10, h: 1.3, olha: 0, oh: 1.0, fov: 56 }], [1.2, { ang: 96, r: 11.4, h: 1.2, olha: 0.1, oh: 1.2, fov: 56 }], [2.3, { ang: 40, r: 11, h: 2.4, olha: 3, oh: 1.2, fov: 58 }]]), { dentro: [p.carro] }); } },
  { t: 91.4, nome: "12b fantasma 88", faz: (p, k) => {
    const s = corre(p.d, -70, k, 0.95); anda(p, p.carro, s, 75, 4.6); anda(p, p.senna, s + 1.6 - 1.6 * s2(k, 0.2, 2.2), 75, 0.6); p.senna.u.fantasma.value = 0.95 * surge(k, 0.25, 0.8); if (k < 0.27) p.senna.g.visible = false; U.sCarro.value = s; U.festa.value = 0.7; p.e.partes.parque = false;
    polar(p, s, 3.2, kf(k, [[0, { ang: 156, r: 13.5, h: 1.6, olha: 0, oh: 1.2, fov: 56 }], [2.3, { ang: 174, r: 11.6, h: 1.8, olha: 0, oh: 1.2, fov: 56 }]]), { dentro: [p.carro, p.senna], margem: 0.93 }); p.e.raioCarro = 14; } },
  { t: 93.67, nome: "12c fantasmas 89", faz: (p, k, t) => {
    const T = 94.75, s = 5349 + 30 * (t - T) - 17; duelo89(p, T89 - (T - t) * 0.9, 0.95 * surge(k, 0.05, 0.4)); if (k < 0.07) { p.senna.g.visible = p.prost.g.visible = false; } assentar(p.d, p.carro, { s, d: 0.2, v: 34 }); U.sCarro.value = s;
    const c = kf(k, [[0, { s: 5388, d: 12, h: 4.6, f: 46 }], [1.5, { s: 5384, d: 9, h: 3.4, f: 48 }]]), q = p.d.em(c.s, c.d), al = p.carro.g.position.clone().lerp(p.senna.g.position, 0.42); q.y += c.h; al.y += 0.6; filma(p, q, al, c.f, { dentro: [p.carro, p.senna, p.prost], margem: 0.94 }); p.e.foco = p.d.em(5345, 3); p.e.focoCarro = p.carro.g.position.clone().lerp(p.senna.g.position, 0.5); p.e.raioCarro = 26; } },
  { t: 95.17, nome: "12d fantasmas 90", faz: (p, k, t) => {
    const T = 96.45, tt = T90 + (t - T) * 0.95; const o = duelo90(p, tt, 0.95 * surge(k, 0.05, 0.4) * (1 - 0.55 * s2(k, 1.4, 2.05))); if (k < 0.07) p.senna.g.visible = p.prost.g.visible = false; const s = 716 + 62 * (t - T) - 13; anda(p, p.carro, s, 62, 0.4); U.sCarro.value = s;
    polar(p, s, 0, kf(k, [[0, { ang: 16, r: 11, h: 3.6, olha: 12, oh: 0.6, fov: 56 }], [2.05, { ang: 34, r: 10.4, h: 2.8, olha: 8, oh: 0.8, fov: 58 }]]), { dentro: [p.carro] }); p.e.foco = p.carro.g.position.clone(); p.e.raioCarro = 30; void o; } },
  { t: 97.22, nome: "12e o circuito", faz: (p, k) => {
    const s = corre(p.d, 1180, k, 1); anda(p, p.carro, s, 64); U.sCarro.value = s; const c = kf(k, [[0, { x: 905, y: 74, z: 250, a: 620, b: 40, f: 58 }], [2.85, { x: 640, y: 58, z: 330, a: 480, b: -20, f: 56 }]]); const al = new V3(c.a, -24, c.b).lerp(p.carro.g.position, 0.35); filma(p, new V3(c.x, c.y, c.z), al, c.f, { dentro: [p.carro] }); p.e.dens = 0.8; p.e.raioCarro = 10; p.e.foco = p.carro.g.position.clone(); } },
  { t: 100.0, nome: "13 volta única", amostras: 12, faz: (p, k) => {
    const s = s13(k), v = clamp((s13(k + 0.01) - s13(k - 0.01)) / 0.02, 0, 900); assentar(p.d, p.carro, { s, v: 70, d: 0 }); U.sCarro.value = s; p.e.foco = p.carro.g.position.clone();
    const q = kf(k, [[0, { ang: 24, r: 13, h: 3.2, olha: 12, oh: 1.6, fov: 59 }], [0.9, { ang: 52, r: 11.5, h: 1.8, olha: 3, oh: 1.7, fov: 57 }], [1.7, { ang: 92, r: 11.6, h: 1.5, olha: 0.4, oh: 1.8, fov: 57 }], [2.4, { ang: 40, r: 14, h: 5, olha: 5, oh: 1.2, fov: 58 }], [2.95, { ang: 6, r: 24, h: 14, olha: 18, oh: 0, fov: 62 }], [3.6, { ang: -4, r: 14, h: 4.6, olha: 14, oh: 1.0, fov: 58 }], [4.5, { ang: -44, r: 12.5, h: 2.4, olha: 2, oh: 1.2, fov: 56 }], [5.3, { ang: -62, r: 13.5, h: 4, olha: 1, oh: 1, fov: 57 }], [5.85, { ang: -8, r: 24, h: 14, olha: 18, oh: 0, fov: 62 }], [6.5, { ang: 8, r: 19, h: 7, olha: 16, oh: 1.0, fov: 58 }], [7.5, { ang: 52, r: 21, h: 6.5, olha: 3, oh: 0.8, fov: 55 }], [8.5, { ang: 14, r: 18, h: 7, olha: 14, oh: 0.4, fov: 61 }], [9.3, { ang: 4, r: 9.6, h: 2.3, olha: 16, oh: 1.5, fov: 62 }], [10.6, { ang: 7, r: 8.8, h: 2.1, olha: 16, oh: 1.5, fov: 64 }], [12.0, { ang: -3, r: 8.4, h: 1.9, olha: 15, oh: 1.4, fov: 65 }], [13.4, { ang: -10, r: 8.8, h: 2.0, olha: 13, oh: 1.3, fov: 64 }]]);
    p.e.velo = 0; polar(p, s, 0, q, { dentro: [p.carro], macio: mix(20, 60, clamp(v / 500)), inclina: mix(0.8, 1.7, s2(k, 9.4, 10.4)) }); p.e.velo = 0.03 + 0.09 * clamp((v - 110) / 500); p.e.partes.parque = k < 3 || k > 12;
    p.e.partes.mastros = !(k > 2.6 && k < 9);
    const cv = p.cam.position; letra(p, "CURVAS EM S", 1219, -19, 1.9, cv, 1.5 * surge(k, -0.3, 0.4) * +(k < 2.8)); letra(p, "DEGNER", 2372, -17, 5.0, cv, surge(k, 2.9, 0.5) * +(k > 2.8 && k < 5.7)); letra(p, "SPOON", 3842, 27, 7.2, cv, surge(k, 5.8, 0.5) * +(k > 5.7 && k < 8.3)); letra(p, "130R", 5015, 25, 7.6, cv, surge(k, 8.5, 0.5) * +(k > 8.4)); } },
  { t: 113.29, nome: "14a ola", faz: (p, k) => {
    const s = corre(p.d, 108, k, 0.62); anda(p, p.carro, s, 60, 1.2); U.ola.value = s + 4; U.festa.value = 0.12; const c = kf(k, [[0, { a: 30, d: 9.6, h: 8.5, o: 34, y: 5.5, l: -20, f: 60 }], [2.8, { a: 20, d: 8.8, h: 3.6, o: 34, y: 6.5, l: -20, f: 60 }]]), q = longe(p.d, s - c.a, c.d), al = longe(p.d, s + c.o, c.l); q.y = p.d.piso(s - c.a, 0) + c.h; al.y = p.d.piso(s, 0) + c.y; filma(p, q, al, c.f, { dentro: [p.carro], margem: 0.86 }); p.e.partes.parque = false; p.e.velo = 0.02; } },
  { t: 116.02, nome: "14b torcida de perto", faz: (p, k) => {
    U.festa.value = 1.7; p.e.partes.parque = p.e.partes.mastros = false; const c = kf(k, [[0, { s: 1868, d: -11, h: 3.0, a: 1874, l: -25, y: 4.6, f: 40 }], [1.8, { s: 1884, d: -12.5, h: 4.2, a: 1888, l: -26, y: 5.0, f: 35 }]]), q = longe(p.d, c.s, c.d), al = longe(p.d, c.a, c.l), b = p.d.piso(1880, 0); filma(p, q.setY(b + c.h), al.setY(b + c.y), c.f); p.e.velo = 0; p.e.foco = al.clone(); p.e.raioCarro = 20; } },
  { t: 117.76, nome: "14c paddock", faz: (p, k, t) => paddock(p, k, t) },
  { t: 119.85, nome: "14d passagem", faz: (p, k) => {
    const s = corre(p.d, 1568, k, 1); anda(p, p.carro, s, 64); U.sCarro.value = s; U.festa.value = 0.9; polar(p, s, 0, kf(k, [[0, { ang: 98, r: 12.2, h: 1.2, olha: 0, oh: 2.4, fov: 58 }], [1.3, { ang: 52, r: 11, h: 2.2, olha: 2, oh: 2.6, fov: 60 }], [2.4, { ang: 14, r: 12.5, h: 4.6, olha: 5, oh: 3.2, fov: 61 }]]), { dentro: [p.carro] }); } },
  { t: 122.23, nome: "15a coragem", faz: (p, k) => {
    // câmera do santantônio, logo atrás e acima do capacete
    const s = corre(p.d, 1185, k, 1.12); anda(p, p.carro, s, 72); U.sCarro.value = s; const m = p.carro.g, c = kf(k, [[0, { y: 1.32, z: 0.92, a: 0.72, f: 74 }], [1.8, { y: 1.24, z: 0.8, a: 0.76, f: 78 }]]), pos = m.localToWorld(new V3(0, c.y, c.z)), al = m.localToWorld(new V3(0, c.a, -5)); const fr = p.d.em(s + 26, 0); fr.y += 0.8; al.lerp(fr, 0.12); filma(p, pos, al, c.f, { perto: 0.06, rolar: clamp(rumoMacio(p.d, s).cv * 7, -0.09, 0.09) }); p.e.velo = 0.075; } },
  { t: 123.94, nome: "15b ritmo", faz: (p, k) => {
    const s = corre(p.d, 1400, k, 1.02); anda(p, p.carro, s, 64); U.sCarro.value = s; polar(p, s, 0, kf(k, [[0, { ang: 82, r: 11.8, h: 0.8, olha: 0.3, oh: 1.5, fov: 56 }], [1.4, { ang: 112, r: 11.4, h: 1.0, olha: 0, oh: 1.3, fov: 55 }], [3.0, { ang: 158, r: 9.4, h: 1.5, olha: 0, oh: 1.1, fov: 56 }]]), { dentro: [p.carro] }); } },
  { t: 126.94, nome: "15c Spoon", faz: (p, k) => { const s = corre(p.d, 3835, k, 1.05); anda(p, p.carro, s, 62); U.sCarro.value = s; polar(p, s, 0, kf(k, [[0, { ang: 20, r: 9, h: 2.2, olha: 6, oh: 0.8, fov: 58 }], [1.5, { ang: 58, r: 10, h: 1.6, olha: 2, oh: 1.1, fov: 57 }]]), { dentro: [p.carro] }); } },
  { t: 128.37, nome: "15d relance 88", faz: (p, k, t) => { chuva(p); const on = (u: number) => ({ s: 5262 + 58 * (u - 128.37), d: 1.5, v: 58 }), a = on(t); assentar(p.d, p.senna, a); U.sCarro.value = a.s; polar(p, a.s, 1.5, { ang: 150 + 14 * k, r: 9, h: 1.2, olha: 0, oh: 0.9, fov: 54 }, { dentro: [p.senna] }); p.spray.por(agua(p, p.senna, t, on, 7, 0.45), p.cam.position); } },
  { t: 128.95, nome: "15e 130R", faz: (p, k) => { const s = corre(p.d, 4885, k, 1); anda(p, p.carro, s, 84); U.sCarro.value = s; polar(p, s, 0, kf(k, [[0, { ang: -118, r: 9.6, h: 1.0, olha: 0, oh: 1.1, fov: 58 }], [1.4, { ang: -158, r: 8.8, h: 1.3, olha: 0, oh: 1.0, fov: 58 }]]), { dentro: [p.carro] }); p.e.velo = 0.06; } },
  { t: 130.13, nome: "15f relance 89", faz: (p, k, t) => { const q = duo89(p, 70.7 + (t - 130.13)); polar(p, q, meio89, { ang: 34 - 14 * k, r: 13.5, h: 2.0, olha: 3, oh: 0.8, fov: 54 }, { dentro: [p.senna, p.prost] }); } },
  { t: 130.83, nome: "15g aqui", faz: (p, k) => { const s = corre(p.d, 5515, k, 1.05); anda(p, p.carro, s, 60); U.sCarro.value = s; U.festa.value = 0.8; polar(p, s, 0, kf(k, [[0, { ang: 162, r: 8.6, h: 1.3, olha: 0, oh: 1.0, fov: 56 }], [1.4, { ang: 122, r: 11.6, h: 1.5, olha: 0.2, oh: 1.7, fov: 57 }]]), { dentro: [p.carro] }); } },
  { t: 132.17, nome: "16 final", faz: (p, k, t) => final(p, k, t) },
];

function tv87(p: Palco) { anos80(p); p.e.tv = 0.9; p.e.grao = 0.9; }
/** Volta 1989 antes do toque: devolve o metro do meio dos dois. */
function duo89(p: Palco, t: number) {
  anos80(p); const s = DUELO89.s0 + DUELO89.v * (t - 70.7), g = 0.9 * Math.sin(t * 1.3); const m0 = kf(s, [[4930, { m: 2.6 }], [4952, { m: 4 }], [4975, { m: 3.4 }], [5005, { m: 0.5 }], [5050, { m: -3 }], [5100, { m: -4.2 }], [5140, { m: -4.9 }], [5170, { m: -4 }], [5200, { m: -1.6 }], [5230, { m: 0.5 }], [5290, { m: 2.6 }]]).m; assentar(p.d, p.prost, { s: s + 0.6 + g * 0.5, d: m0 - 1.75, v: DUELO89.v }); assentar(p.d, p.senna, { s: s - 0.9 - g * 0.5, d: m0 + 1.75, v: DUELO89.v }); U.sCarro.value = s; U.festa.value = 0.6; p.e.foco = p.senna.g.position.clone(); p.e.raioCarro = 14; p.e.partes.mastros = false; meio89 = m0; return s;
}
/** Grid de 1988: Senna na pole (direita), Prost ao lado. `k` = segundos desde a luz verde (negativo = parados). */
function grid88(p: Palco, k: number) {
  const lista: [Ficha, number][] = [[p.senna, 0], [p.prost, 1], ...p.pelotao.map((f, i) => [f, i + 2] as [Ficha, number])];
  const xs = arranca(k - 1.45, 7).x + 0.9 * s2(k, 0.3, 0.8), vs = arranca(k - 1.45, 7).v; // quase apaga, rola um palmo e só depois vai
  for (const [f, i] of lista) {
    const g = VAGA(i); if (i === 0) { assentar(p.d, f, { s: g.s + xs, d: g.d, v: vs, rodas: xs }); continue; }
    const a = arranca(k - reage(i), 21 - (i % 5) * 0.5), s = g.s + a.x, perto = i % 2 ? 0 : s2(s, 262, 290); // quem vinha atrás dele abre para um lado
    const desvia = i % 4 === 2 ? 11.9 : 5.1, ant = i % 2 ? 0 : s2(s - a.v * 0.02, 262, 290); assentar(p.d, f, { s, d: mix(g.d, desvia, perto), giro: a.v > 4 ? Math.atan2(((perto - ant) / 0.02) * (desvia - g.d), a.v) : 0, v: a.v, rodas: a.x });
  }
  U.sCarro.value = 290; p.e.foco = p.d.em(288, 5); p.e.raioCarro = 62; p.elenco.portico.visible = true;
}
function largada90(p: Palco, k: number) {
  const lista: [Ficha, number][] = [[p.senna, 0], [p.prost, 1], ...p.pelotao.slice(0, 12).map((f, i) => [f, i + 2] as [Ficha, number])];
  for (const [f, i] of lista) { const g = VAGA(i), a = arranca(k - (i === 1 ? 0 : reage(i) + 0.06), i === 1 ? 17.5 : 17 - (i % 4) * 0.3); assentar(p.d, f, { s: g.s + (i === 1 ? 5 : 0) + a.x, d: i === 0 ? 7 - 1.2 * s2(k, 0.8, 2.6) : i === 1 ? 2.4 : g.d, v: a.v, rodas: a.x }); }
  U.sCarro.value = 330;
}
/** A pequena falha: na saída da Degner as rodas de fora pisam a grama/brita, o volante corrige e o carro volta à linha. */
function falha(p: Palco, k: number, vista: number) {
  const s0 = 2262, f = 0.94, s = corre(p.d, s0, k, f), v = veloc(p.d, s0, k, f), TF = 0.77; // "falha" = 14,35; a roda sai em ~13,75
  const lado = (u: number) => -2.1 * s2(u, 0.15, 1.05) + 2.1 * s2(u, 1.45, 3.0), giro = -0.10 * Math.exp(-(((k - 1.0) / 0.35) ** 2)) + 0.12 * Math.exp(-(((k - 1.55) / 0.28) ** 2)) - 0.05 * Math.exp(-(((k - 2.05) / 0.3) ** 2));
  anda(p, p.carro, s, v, lado, k, { giro, esterco: -giro * 2.6 - Math.sign(p.d.naLinha(s).curv) * 0.05 }); U.sCarro.value = s;
  if (vista === 0) polar(p, s, lado(k) * 0.75, kf(k, [[0, { ang: -18, r: 9.2, h: 1.5, olha: 4, oh: 0.8, fov: 57 }], [1.0, { ang: -34, r: 9.0, h: 1.0, olha: 1, oh: 0.75, fov: 56 }], [1.95, { ang: -52, r: 10.6, h: 1.1, olha: 0, oh: 0.8, fov: 56 }]]), { dentro: [p.carro] });
  else polar(p, s, lado(k) * 0.6, kf(k - 1.89, [[0, { ang: 150, r: 11, h: 3.0, olha: 0, oh: 0.7, fov: 54 }], [2.4, { ang: 196, r: 13, h: 5.4, olha: 1, oh: 0.6, fov: 55 }]]), { dentro: [p.carro] });
  const onde = (u: number) => { const ss = corre(p.d, s0, u, f), q = p.d.em(ss - 1.9, lado(u) - 0.8), c = p.d.naLinha(ss); return { p: q, chao: q.y, dir: new V3(c.tx, 0, c.tz), v: 60 }; };
  p.poeira.por(rastro(k, onde, { dt: 0.014, vida: 1.7, tam: [0.7, 3.6], alfa: 0.45, sobe: 1.3, abre: 1.2, arrasta: 0.85, de: TF, ate: 1.75 }), p.cam.position);
}
/** Prancheta: o lápis desenha o traçado; a câmera termina a prumo, na mesma vista do circuito real. */
const H0 = 1.36, FOV0 = 50;
function prancheta(p: Palco, k: number) {
  const pr = p.pr; p.e.prancheta = 1; pr.prog.value = 0.015 + 0.985 * s2(k, 0.05, 4.45) ** 0.9; pr.quente.value = s2(k, 4.35, 4.9);
  const a = pr.ponta(pr.prog.value), some = s2(k, 4.35, 4.75); pr.lapis.position.set(a.x, 0.0045 + some * 0.25, a.z); pr.lapis.rotation.set(0.62 + 0.05 * Math.sin(k * 5), 0.5, -0.52 + 0.05 * Math.cos(k * 6)); pr.lapis.visible = some < 0.98;
  const c = kf(k, [[0, { x: 0.40, y: 0.42, z: 0.62, ax: 0.0, az: 0.24, f: 46 }], [2.2, { x: 0.22, y: 0.70, z: 0.66, ax: 0.0, az: 0.06, f: 47 }], [4.3, { x: 0, y: H0, z: 0.012, ax: 0, az: 0, f: FOV0 }], [6, { x: 0, y: H0, z: 0.0005, ax: 0, az: 0, f: FOV0 }]]);
  const al = new V3(c.ax, 0, c.az).lerp(new V3(a.x, 0, a.z), 0.45 * (1 - s2(k, 2.0, 4.2))), cam = p.cam; cam.position.set(c.x, c.y, c.z); cam.fov = c.f; cam.near = 0.02; cam.far = 14000; cam.up.set(0, 0, -1).lerp(new V3(0, 1, 0), 1 - s2(k, 2.4, 4.0)).normalize(); cam.lookAt(al); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); p.e.dens = 0; p.e.grao = 0.55; p.e.epoca = 0; p.e.chao = 0; p.e.tom = [0.92, 0.9, 0.86];
}
/** Circuito inteiro a prumo, traçado aceso; a câmera inclina, dá a volta e mergulha na ponte, onde os dois carros vão se cruzar. */
function oito(p: Palco, k: number, t: number) {
  const topo = H0 / ESC, g = p.d.altura(CENTRO.x, CENTRO.z), T = 38.4; Object.assign(p.e, { nuvens: false, dens: mix(0.10, 1, s2(k, 2.6, 4.6)), letras: false });
  const pr = mix(0, 5768, s2(k, 0.15, 2.35)), al2 = 1 - s2(k, 3.9, 4.7); if (al2 > 0.01) { p.v.fita.visible = true; const w = mix(11, 2.2, s2(k, 2.6, 4.3)); U.fita.value.set(0, k < 0.12 ? 5768 : Math.max(pr, 5768 * +(k < 0.12)), w * al2, 0.7); }
  const po = p.d.em(4898, -1), c = kf(k, [[0, { x: CENTRO.x, y: topo + g, z: CENTRO.z, ax: CENTRO.x, ay: g, az: CENTRO.z, f: FOV0 }], [1.5, { x: 260, y: 2560, z: 60, ax: 10, ay: g, az: 10, f: FOV0 }], [2.5, { x: 620, y: 2050, z: 260, ax: 20, ay: g, az: 20, f: FOV0 }], [3.6, { x: 260, y: 420, z: 420, ax: -240, ay: 0, az: 120, f: 51 }], [4.4, { x: po.x + 74, y: po.y + 34, z: po.z + 62, ax: po.x, ay: po.y - 3, az: po.z, f: 50 }], [6.4, { x: po.x + 47, y: po.y + 13, z: po.z + 43, ax: po.x - 2, ay: po.y - 3.4, az: po.z - 2, f: 48 }]]);
  const cam = p.cam; cam.position.set(c.x, c.y, c.z); cam.fov = c.f; cam.near = clamp(c.y * 0.02, 0.5, 20); cam.far = 14000; cam.up.set(-1, 0, 0).lerp(new V3(0, 1, 0), s2(k, 0.1, 1.9)).normalize(); cam.lookAt(c.ax, c.ay, c.az); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
  if (k > 2.4) { const sb = 2538 + 30 * (t - T), sc = 4898 + 36 * (t - T); assentar(p.d, p.carro, { s: sb, d: 3, v: 50 }); assentar(p.d, p.claro, { s: sc, d: -2.5, v: 60 }); }
  p.e.foco = k < 3.4 ? new V3(CENTRO.x, g, CENTRO.z) : po.clone(); p.e.focoCarro = po.clone(); p.e.raioSombra = k < 3.4 ? 1330 : 420; p.e.raioCarro = 70; p.e.chao = -12;
}
function paddock(p: Palco, k: number, t: number) {
  const d = p.d, el = p.elenco, s0 = 96, la = 74, r = rumo(d, 100); el.mesas.visible = true; { const o = longe(d, 100, la); el.mesas.position.copy(o); el.mesas.rotation.y = r; }
  const seno = Math.sin(r), cose = Math.cos(r), em = (x: number, z: number) => { const o = longe(d, 100, la), X = o.x + x * cose + z * seno, Z = o.z - x * seno + z * cose; return new V3(X, d.altura(X, Z), Z); };
  const rota: [number, number, number, string][] = [[0.6, -7, 1, "carregar"], [2.6, -3, 1, "livre"], [-1.6, 6, -1, "livre"], [1.2, 9, -1, "carregar"], [3.6, 2, 1, "livre"], [-2.8, -12, 1, "livre"], [4.4, -9, 0, ""], [4.9, -7.6, 0, ""], [0.2, 15, -1, "livre"], [3.0, 17, -1, "livre"]];
  el.paddock.forEach((q, i) => { const [x, z, dir, modo] = rota[i], m = 1.35 * (k + 1) * dir; pessoa(q, em(x, z + m), r + (dir < 0 ? Math.PI : dir > 0 ? 0 : i === 6 ? 0.4 : Math.PI + 0.5)); if (dir) { andar(q, faseDoPasso(Math.abs(m) + i * 0.6), 1, modo); } else { animar(q, i === 6 ? "aplauso_a" : "aplauso_b", t); } });
  const c = kf(k, [[0, { x: 0.9, z: 19.6, h: 1.9, ax: 2.2, az: 0, y: 2.6 }], [2.2, { x: 0.2, z: 14.5, h: 1.6, ax: 2.4, az: -6, y: 2.8 }]]), q = em(c.x, c.z), al = em(c.ax, c.az); filma(p, q.setY(q.y + c.h), al.setY(al.y + c.y), 58); p.e.foco = em(1, 2); p.e.raioCarro = 26; U.festa.value = 1; void s0;
}
/** Bandeirada na reta e a subida até o traçado inteiro, que acende em oito. */
function final(p: Palco, k: number, t: number) {
  const s = corre(p.d, -58, k, 0.95); anda(p, p.carro, s, 76, 3.4); U.sCarro.value = s; U.festa.value = 1; if (k < 3) bandeirada(p.elenco, longe(p.d, 5, 9.6), rumo(p.d, 0) + Math.PI + 0.4, t);
  const cz = p.d.em(s, 3.4), g = -12, c = kf(k, [[0, { m: 0, s: 26, d: 9.6, h: 1.4, f: 46 }], [0.9, { m: 0, s: 26, d: 9.6, h: 2.2, f: 64 }], [1.9, { m: 0.05, s: 14, d: 6, h: 30, f: 60 }], [4.2, { m: 1, s: 24, d: 6, h: 60, f: 50 }], [6.6, { m: 1.03, s: 24, d: 6, h: 60, f: 50 }]]);
  const a = p.d.em(c.s, c.d); a.y += c.h; const fim = new V3(-1500, 3380, 0), u = sm(clamp(c.m)); const pos = a.clone().lerp(fim, Math.pow(u, 1.2)); pos.x = mix(a.x, fim.x, Math.pow(u, 1.8)); pos.z = mix(a.z, fim.z, Math.pow(u, 1.8)); pos.y += Math.max(0, k - 4.2) * 9;
  const fx = p.d.em(4, 5.5); fx.y += 1.3; const al = cz.clone(); al.y += 0.9; al.lerp(fx, 0.5 * (1 - s2(k, 0.45, 0.95))); const al2 = al.clone().lerp(new V3(-455, g, 12), s2(k, 1.7, 3.7));
  p.cam.up.set(0, 1, 0); filma(p, pos, al2, c.f, { perto: clamp(pos.y * 0.02, 0.15, 12) }); if (k > 1.4) { const v = p.cam; v.up.set(0, 1, 0).lerp(new V3(1, 0.4, 0), s2(k, 1.6, 3.8)).normalize(); v.lookAt(al2); v.updateMatrixWorld(true); }
  const f = s2(k, 2.0, 4.4); if (f > 0) { p.v.fita.visible = true; U.fita.value.set(0, 5768 * f, mix(3, 12, s2(k, 2.2, 3.8)), 0.8); }
  p.e.nuvens = k < 1.8; p.e.dens = mix(1, 0.12, s2(k, 1.6, 3.6)); const alto = k > 2.1; p.e.foco = alto ? new V3(CENTRO.x, g, CENTRO.z) : p.d.em(20, 4); p.e.raioSombra = alto ? 1330 : 420; p.e.raioCarro = 44; p.e.chao = -12; p.e.velo = 0;
}
