// Gente de corpo inteiro numa malha só: o volume é um campo de distância (músculos, roupa, dobras) virado em malha lisa,
// presa a ossos com os mesmos nomes de boneco.ts (andar, sentar, apontar... valem aqui). A roupa é pintada no shader, no corpo
// em repouso: costura e faixa nítidas em qualquer distância. Piloto sem rosto, com tom de pele (regra do canal).
// Modelado olhando para -z, como criarPiloto; a raiz gira 180° e a pessoa fica de frente para +z.
import * as THREE from "three";
import { neutro } from "../../../comum/codigo3d/boneco";

type V3 = [number, number, number];
const ABRE = 0.62; // braços abertos (rad) na pose em que a malha é feita
const cA = Math.cos(ABRE), sA = Math.sin(ABRE);
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const lim = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const suave = (a: number, b: number, x: number) => { const k = lim((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const smin = (a: number, b: number, k: number) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const smax = (a: number, b: number, k: number) => -smin(-a, -b, k);
/** Elipsoide (distância aproximada). */
const elip = (p: V3, c: V3, r: V3) => { const x = (p[0] - c[0]) / r[0], y = (p[1] - c[1]) / r[1], z = (p[2] - c[2]) / r[2], k0 = Math.hypot(x, y, z), k1 = Math.hypot(x / r[0], y / r[1], z / r[2]); return k1 < 1e-9 ? -Math.min(...r) : (k0 * (k0 - 1)) / k1; };
/** Cone redondo de a (raio ra) a b (raio rb). */
const cone = (p: V3, a: V3, b: V3, ra: number, rb: number) => { const ba = sub(b, a), pa = sub(p, a), h = lim((pa[0] * ba[0] + pa[1] * ba[1] + pa[2] * ba[2]) / (ba[0] ** 2 + ba[1] ** 2 + ba[2] ** 2)); return Math.hypot(pa[0] - ba[0] * h, pa[1] - ba[1] * h, pa[2] - ba[2] * h) - (ra + (rb - ra) * h); };
const cx = (p: V3, c: V3, m: V3, r: number) => { const x = Math.abs(p[0] - c[0]) - m[0] + r, y = Math.abs(p[1] - c[1]) - m[1] + r, z = Math.abs(p[2] - c[2]) - m[2] + r; return Math.hypot(Math.max(x, 0), Math.max(y, 0), Math.max(z, 0)) + Math.min(Math.max(x, y, z), 0) - r; };

// ---------------------------------------------------------------- malha de um campo (surface nets) com normais do próprio campo
export function malhar(f: (p: V3) => number, a: V3, b: V3, passo: number): THREE.BufferGeometry {
  const n = [0, 1, 2].map((k) => Math.ceil((b[k] - a[k]) / passo) + 1), [X, Y, Z] = n, v = new Float32Array(X * Y * Z).fill(1), G = 4;
  const em = (i: number, j: number, k: number): V3 => [a[0] + i * passo, a[1] + j * passo, a[2] + k * passo];
  for (let k = 0; k < Z; k += G) for (let j = 0; j < Y; j += G) for (let i = 0; i < X; i += G) { // só calcula perto da superfície
    const c = em(i + G / 2, j + G / 2, k + G / 2), d = f(c); if (Math.abs(d) > passo * G * 1.25 + 0.01) { const s = Math.sign(d); for (let c2 = k; c2 < Math.min(Z, k + G); c2++) for (let b2 = j; b2 < Math.min(Y, j + G); b2++) for (let a2 = i; a2 < Math.min(X, i + G); a2++) v[(c2 * Y + b2) * X + a2] = s; continue; }
    for (let c2 = k; c2 < Math.min(Z, k + G); c2++) for (let b2 = j; b2 < Math.min(Y, j + G); b2++) for (let a2 = i; a2 < Math.min(X, i + G); a2++) v[(c2 * Y + b2) * X + a2] = f(em(a2, b2, c2)); }
  const id = new Int32Array(X * Y * Z).fill(-1), pos: number[] = [], ind: number[] = [], at = (i: number, j: number, k: number) => (k * Y + j) * X + i;
  for (let k = 0; k < Z - 1; k++) for (let j = 0; j < Y - 1; j++) for (let i = 0; i < X - 1; i++) {
    let neg = 0; for (let q = 0; q < 8; q++) if (v[at(i + (q & 1), j + ((q >> 1) & 1), k + (q >> 2))] < 0) neg++;
    if (neg === 0 || neg === 8) continue;
    let sx = 0, sy = 0, sz = 0, c = 0; for (let q = 0; q < 8; q++) for (const e of [1, 2, 4]) if (!(q & e)) { const r = q | e, A = [q & 1, (q >> 1) & 1, q >> 2], B = [r & 1, (r >> 1) & 1, r >> 2], va = v[at(i + A[0], j + A[1], k + A[2])], vb = v[at(i + B[0], j + B[1], k + B[2])]; if (va < 0 !== vb < 0) { const t = va / (va - vb); sx += A[0] + (B[0] - A[0]) * t; sy += A[1] + (B[1] - A[1]) * t; sz += A[2] + (B[2] - A[2]) * t; c++; } }
    id[at(i, j, k)] = pos.length / 3; pos.push(a[0] + (i + sx / c) * passo, a[1] + (j + sy / c) * passo, a[2] + (k + sz / c) * passo);
  }
  const quad = (p: number, q: number, r: number, s: number, vira: boolean) => { if (p < 0 || q < 0 || r < 0 || s < 0) return; if (vira) ind.push(p, r, q, p, s, r); else ind.push(p, q, r, p, r, s); };
  for (let k = 1; k < Z - 1; k++) for (let j = 1; j < Y - 1; j++) for (let i = 1; i < X - 1; i++) { const o = v[at(i, j, k)] < 0;
    if (o !== v[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !o);
    if (o !== v[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], !o);
    if (o !== v[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !o); }
  const P = new Float32Array(pos), N = new Float32Array(pos.length), e = passo * 0.6;
  for (let q = 0; q < P.length; q += 3) { const p: V3 = [P[q], P[q + 1], P[q + 2]]; let g: V3 = [0, 0, 0];
    for (let r = 0; r < 2; r++) { g = [f([p[0] + e, p[1], p[2]]) - f([p[0] - e, p[1], p[2]]), f([p[0], p[1] + e, p[2]]) - f([p[0], p[1] - e, p[2]]), f([p[0], p[1], p[2] + e]) - f([p[0], p[1], p[2] - e])]; const l = Math.hypot(...g) || 1; g = [g[0] / l, g[1] / l, g[2] / l]; if (r === 0) { const d = lim(f(p), -passo, passo) * 0.9; p[0] -= g[0] * d; p[1] -= g[1] * d; p[2] -= g[2] * d; } }
    P.set(p, q); N.set(g, q); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.BufferAttribute(N, 3)); g.setIndex(ind);
  return g;
}

// ---------------------------------------------------------------- o corpo (metros, em pé, olhando para -z)
export type Roupa = "atleta" | "macacao" | "camada" | "mecanico";
/** Junta do pescoço (m do chão). O queixo fica a uns 8 cm da linha dos ombros, como numa pessoa; subir isto deixa o corpo pescoçudo. */
export const PESCOCO = 1.475;
const OMB: V3 = [0.188, 1.415, 0.0], QUA: V3 = [0.09, 0.92, 0];
const noBraco = (t: number): V3 => [OMB[0] + t * sA, OMB[1] - t * cA, 0]; // t metros do ombro para a mão (braço aberto)
/** Distância ao corpo. `parte`: 0 tronco, 1 braço, 2 perna, 3 pescoço (a menor delas diz o dono do vértice). */
function corpoSDF(roupa: Roupa) {
  const folga = roupa === "macacao" ? 0.011 : roupa === "mecanico" ? 0.013 : roupa === "camada" ? 0.003 : 0, vestido = roupa === "macacao" || roupa === "mecanico";
  const partes = (q: V3): [number, number, number, number] => {
    const p: V3 = [Math.abs(q[0]), q[1], q[2]];
    // tronco: quadril, cintura, caixa torácica, peito, trapézio, dorsais, glúteo
    let t = elip(p, [0, 0.955, 0.0], [0.158, 0.105, 0.108]); t = smin(t, elip(p, [0, 1.09, 0.0], [0.132, 0.15, 0.092]), 0.09); t = smin(t, elip(p, [0, 1.285, 0.006], [0.166, 0.17, 0.112]), 0.09);
    t = smin(t, elip(p, [0.074, 1.33, -0.068], [0.083, 0.062, 0.042]), 0.035); t = smin(t, elip(p, [0.075, 0.925, 0.062], [0.082, 0.085, 0.07]), 0.05); t = smin(t, elip(p, [0.105, 1.30, 0.045], [0.075, 0.14, 0.06]), 0.05);
    t = smin(t, cone(p, [0.0, 1.485, 0.02], [0.160, 1.428, 0.008], 0.050, 0.036), 0.05); t = smin(t, cone(p, [0.040, 1.496, 0.024], [0.135, 1.446, 0.012], 0.040, 0.036), 0.04);
    if (roupa === "atleta") { t = smax(t, -cone(p, [0, 1.36, -0.125], [0, 1.02, -0.108], 0.006, 0.005), 0.02); }
    // braço: deltoide, bíceps, tríceps, antebraço, punho
    const c0 = noBraco(0.0), cE = noBraco(0.29), cP = noBraco(0.535);
    let b = elip(p, noBraco(0.030), [0.056, 0.074, 0.058]); b = smin(b, cone(p, c0, cE, 0.052, 0.039), 0.03); { const m = noBraco(0.155); b = smin(b, elip(p, [m[0], m[1], -0.017], [0.038, 0.07, 0.037]), 0.03); b = smin(b, elip(p, [m[0] + 0.006, m[1] + 0.01, 0.018], [0.037, 0.08, 0.034]), 0.03); }
    b = smin(b, cone(p, cE, cP, 0.040, 0.0265), 0.03); b = smin(b, elip(p, noBraco(0.355), [0.044, 0.075, 0.043]), 0.03);
    // perna: coxa, joelho, panturrilha, canela
    const cJ: V3 = [0.09, 0.49, -0.004], cT: V3 = [0.09, 0.10, 0.012];
    let l = cone(p, [0.092, 0.90, 0.004], cJ, 0.088, 0.053); l = smin(l, elip(p, [0.096, 0.73, -0.026], [0.07, 0.16, 0.062]), 0.04); l = smin(l, elip(p, [0.09, 0.495, -0.012], [0.05, 0.05, 0.05]), 0.03); l = smin(l, cone(p, cJ, cT, 0.047, 0.034), 0.03); l = smin(l, elip(p, [0.094, 0.36, 0.030], [0.049, 0.115, 0.046]), 0.03);
    let n = cone(p, [0, 1.44, 0.016], [0, 1.59, -0.004], 0.061, 0.053);
    t -= folga; b -= folga; l -= folga; if (roupa !== "atleta") n -= 0.007;
    if (vestido) { // pano: mais solto na coxa e no antebraço, dobras no cotovelo, joelho, cintura e barra
      const fo = roupa === "mecanico" ? 1.25 : 1, tb = (p[0] - OMB[0]) * sA - (p[1] - OMB[1]) * cA;
      b -= 0.007 * fo; b -= fo * 0.0045 * Math.sin(tb * 95 + q[2] * 30 + Math.sin(q[2] * 60) * 0.8) * (Math.exp(-(((tb - 0.29) / 0.07) ** 2)) + 0.8 * Math.exp(-(((tb - 0.49) / 0.045) ** 2)) + 0.3);
      l -= 0.008 * fo + 0.007 * suave(0.45, 0.2, p[1]); l -= fo * 0.0055 * Math.sin(p[1] * 80 + q[0] * 22 + Math.sin(q[2] * 45)) * (Math.exp(-(((p[1] - 0.49) / 0.075) ** 2)) + Math.exp(-(((p[1] - 0.17) / 0.06) ** 2)) + 0.22);
      t -= fo * 0.0045 * Math.sin(p[1] * 72 + Math.sin(q[0] * 17) * 1.4) * (Math.exp(-(((p[1] - 1.05) / 0.07) ** 2)) + 0.25);
      n = smin(n, cone(p, [0, 1.45, 0.014], [0, 1.515, 0.006], 0.071, 0.066), 0.012);
    }
    if (roupa === "atleta") { // camiseta de treino e bermuda soltas
const tb = (p[0] - OMB[0]) * sA - (p[1] - OMB[1]) * cA; t = Math.min(t, smax(t - 0.010 - 0.004 * suave(1.2, 1.0, p[1]) - 0.0025 * Math.sin(p[1] * 60 + Math.sin(q[0] * 20) * 1.5), Math.max(0.965 - p[1], 0.080 - Math.hypot(p[0], (q[2] - 0.014) * 0.92), p[1] - 1.56), 0.006));
      b = Math.min(b, smax(smin(cone(p, noBraco(0.0), noBraco(0.17), 0.066, 0.064), 9, 0.01) + 0.002 * Math.sin(tb * 90), tb - 0.150, 0.006));
      const bar = smax(cone(p, [0.10, 0.95, 0.0], [0.115, 0.60, -0.002], 0.112, 0.105) + 0.0035 * Math.sin(Math.atan2(q[2], p[0] - 0.11) * 7), 0.615 - p[1], 0.006); l = Math.min(smin(l, bar, 0.004), l); t = smin(t, elip(p, [0, 0.95, 0.0], [0.172, 0.085, 0.122]), 0.03);
    }
    return [t, b, l, n];
  };
  const f = (p: V3) => { const [t, b, l, n] = partes(p); return smin(smin(smin(t, b, 0.035), l, 0.035), n, 0.03); };
  return { f, partes };
}
/** Só o tronco, para peças vestidas por cima (colete, toalha). */
export const tronco = (roupa: Roupa) => { const { partes } = corpoSDF(roupa); return (p: V3) => partes(p)[0]; };
const cache = new Map<Roupa, THREE.BufferGeometry>();
function geoCorpo(roupa: Roupa) {
  const c = cache.get(roupa); if (c) return c;
  const { f, partes } = corpoSDF(roupa), corte = (p: V3) => Math.max(f(p), 0.115 - p[1], p[1] - (roupa === "atleta" ? 1.565 : 1.55), Math.abs(p[0]) > 0.3 ? (Math.abs(p[0]) - OMB[0]) * sA - (p[1] - OMB[1]) * cA - 0.528 : -1);
  const g = malhar(corte, [-0.60, 0.09, -0.22], [0.60, 1.63, 0.22], 0.0125), P = g.getAttribute("position"), n = P.count;
  const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  // ossos: 0 coluna, 1 pescoço, 2-4 braço E, 5-7 braço D, 8-10 perna E, 11-13 perna D
  for (let i = 0; i < n; i++) {
    const p: V3 = [P.getX(i), P.getY(i), P.getZ(i)], q = partes(p), lado = p[0] < 0 ? 0 : 1, ax = Math.abs(p[0]); const w: [number, number][] = [];
    const tb = (ax - OMB[0]) * sA - (p[1] - OMB[1]) * cA, bracoE = suave(-0.045, 0.055, tb) * suave(0.02, -0.02, q[1] - Math.min(q[0], q[3]) - 0.03) , pn = suave(0.955, 0.845, p[1]) , pc = suave(PESCOCO - 0.03, PESCOCO + 0.03, p[1]) * suave(0.10, 0.075, ax);
    const B = p[1] > 0.86 ? bracoE : (ax > 0.34 ? 1 : 0), L = B > 0.5 && p[1] < 0.98 && ax > 0.3 ? 0 : pn * (1 - B), C = pc, T = Math.max(0, 1 - B - L - C);
    w.push([0, T], [1, C]); const cot = suave(0.245, 0.335, tb), jo = suave(0.545, 0.435, p[1]); w.push([2 + lado * 3, B * (1 - cot)], [3 + lado * 3, B * cot], [8 + lado * 3, L * (1 - jo)], [9 + lado * 3, L * jo]);
    w.sort((a, b) => b[1] - a[1]); const s = w.slice(0, 4).reduce((a, b) => a + b[1], 0) || 1; for (let k = 0; k < 4; k++) { si[i * 4 + k] = w[k][0]; sw[i * 4 + k] = w[k][1] / s; }
  }
  g.setAttribute("skinIndex", new THREE.BufferAttribute(si, 4)); g.setAttribute("skinWeight", new THREE.BufferAttribute(sw, 4));
  cache.set(roupa, g); return g;
}

// ---------------------------------------------------------------- mãos, tênis/bota, cabeça
const maoG = new Map<string, THREE.BufferGeometry>();
/** Mão direita com a palma para dentro (-x), dedos para -y. `fecha` 0 aberta .. 1 punho em volta de um tubo de eixo z. */
function mao(fecha: number, luva: boolean) {
  const ch = `${fecha}|${luva}`, c = maoG.get(ch); if (c) return c;
  const gr = luva ? 0.0028 : 0, D: { a: V3; b: V3; c: V3; d: V3; r: number }[] = [];
  for (let k = 0; k < 4; k++) { const z = -0.0315 + k * 0.021, comp = [0.036, 0.041, 0.039, 0.031][k], a: V3 = [0.004, -0.083 + (k === 3 ? 0.006 : 0), z], g1 = 0.18 + fecha * 1.15, g2 = g1 + 0.2 + fecha * 1.35, g3 = g2 + 0.15 + fecha * 0.9; // dobra para a palma (-x)
    const b: V3 = [a[0] - Math.sin(g1) * comp, a[1] - Math.cos(g1) * comp, z * 1.02], c2: V3 = [b[0] - Math.sin(g2) * comp * 0.72, b[1] - Math.cos(g2) * comp * 0.72, z * 1.02], d: V3 = [c2[0] - Math.sin(g3) * comp * 0.55, c2[1] - Math.cos(g3) * comp * 0.55, z]; D.push({ a, b, c: c2, d, r: [0.0088, 0.0092, 0.0088, 0.0078][k] + gr }); }
  const T: V3[] = [[0.0, -0.03, -0.028], [-0.014 - 0.012 * fecha, -0.056, -0.05 + 0.006 * fecha], [-0.026 - 0.014 * fecha, -0.08, -0.05 + 0.022 * fecha], [-0.034 - 0.010 * fecha, -0.098 + 0.008 * fecha, -0.044 + 0.038 * fecha]];
  const f = (p: V3) => { let d = cx(p, [0.003, -0.052, 0.0], [0.0145 + gr, 0.036, 0.040 + gr], 0.013); d = smin(d, cone(p, [0, 0.015, 0], [0.002, -0.03, 0], luva ? 0.031 : 0.0255, 0.024), 0.02); d = smin(d, cone(p, T[0], T[1], 0.0145 + gr, 0.0118 + gr), 0.014); d = smin(d, cone(p, T[1], T[2], 0.0112 + gr, 0.0102 + gr), 0.004); d = smin(d, cone(p, T[2], T[3], 0.0102 + gr, 0.0086 + gr), 0.004);
    for (const q of D) { let e = cone(p, q.a, q.b, q.r * 1.06, q.r); e = smin(e, cone(p, q.b, q.c, q.r, q.r * 0.94), 0.003); e = smin(e, cone(p, q.c, q.d, q.r * 0.94, q.r * 0.82), 0.003); d = smin(d, e, 0.005); }
    if (luva) d = smin(d, cone(p, [0, 0.04, 0], [0, 0.0, 0], 0.036, 0.0325), 0.006); return d; };
  const g = malhar(f, [-0.10, -0.20, -0.075], [0.05, luva ? 0.075 : 0.03, 0.06], 0.0042); maoG.set(ch, g); return g;
}
const peG = new Map<string, THREE.BufferGeometry>();
/** Tênis ou bota de piloto (origem = tornozelo; sola em y = -0.075; bico em -z). */
function calcado(bota: boolean) {
  const ch = String(bota), c = peG.get(ch); if (c) return c;
  const f = (p: V3) => { const larg = 0.036 + 0.010 * suave(0.02, -0.09, p[2]) - 0.018 * suave(-0.13, -0.185, p[2]); const q: V3 = [p[0] * (0.044 / larg), p[1], p[2]];
    const sola = cx(q, [0, -0.0655 + 0.012 * suave(-0.10, -0.19, p[2]), -0.052], [0.046, 0.0115, 0.140], 0.011) * 0.8; let c2 = elip(p, [0, -0.052, -0.095], [0.044, 0.04, 0.09]); c2 = smin(c2, elip(p, [0, -0.03, 0.022], [0.037, 0.055, 0.052]), 0.03); c2 = smin(c2, cone(p, [0, -0.012, -0.02], [0, -0.042, -0.10], 0.036, 0.031), 0.025); c2 = smin(c2, cone(p, [0, -0.01, 0.012], [0, bota ? 0.085 : 0.018, 0.012], 0.041, 0.042), 0.02);
    c2 = smax(c2, -0.062 - p[1], 0.004); return smin(sola, c2, 0.003); };
  const g = malhar(f, [-0.07, -0.095, -0.215], [0.07, bota ? 0.14 : 0.07, 0.115], 0.0058); peG.set(ch, g); return g;
}
let cabG: THREE.BufferGeometry | null = null, cabeloG: THREE.BufferGeometry | null = null, boneG: THREE.BufferGeometry | null = null;
/** Cabeça sem rosto: crânio, testa, maçãs, nariz, queixo e orelhas (origem = junta do pescoço, `PESCOCO`). */
function cabeca() {
  const f0 = (q: V3) => { const p: V3 = [Math.abs(q[0]), q[1], q[2]]; let d = elip(p, [0, 0.200, 0.012], [0.0765, 0.096, 0.094]); d = smin(d, elip(p, [0, 0.128, -0.022], [0.060, 0.066, 0.066]), 0.05); d = smin(d, elip(p, [0, 0.092, -0.052], [0.027, 0.020, 0.024]), 0.03); d = smin(d, elip(p, [0.033, 0.150, -0.055], [0.024, 0.02, 0.022]), 0.03); d = smin(d, elip(p, [0.018, 0.190, -0.066], [0.036, 0.014, 0.016]), 0.04);
    d = smin(d, cone(p, [0, 0.182, -0.078], [0, 0.146, -0.098], 0.006, 0.0115), 0.022); d = smin(d, elip(p, [0.078, 0.160, 0.008], [0.009, 0.029, 0.018]), 0.006); d = smin(d, cone(p, [0, 0.035, 0.008], [0, 0.10, 0.0], 0.044, 0.046), 0.03); return d; };
  cabG ??= malhar(f0, [-0.11, -0.04, -0.14], [0.11, 0.31, 0.13], 0.0062);
  cabeloG ??= malhar((p) => smax(f0(p) - 0.011 - 0.004 * Math.sin(p[0] * 90 + p[2] * 40) * Math.sin(p[2] * 70), -(p[1] - 0.205 - 0.75 * Math.max(-0.05, Math.min(0.045, -p[2] - 0.0)) + 0.075 * suave(0.0, 0.05, p[2])), 0.012), [-0.12, 0.05, -0.12], [0.12, 0.33, 0.14], 0.0066);
  boneG ??= malhar((p) => { const casco = smax(elip(p, [0, 0.215, 0.012], [0.091, 0.098, 0.108]), 0.222 - p[1], 0.004); const aba = Math.max(elip(p, [0, 0.224 - 0.5 * p[0] * p[0] * 6, -0.115], [0.073, 0.012, 0.085]), p[2] + 0.055); return smin(casco, aba, 0.008); }, [-0.12, 0.18, -0.22], [0.12, 0.33, 0.14], 0.0066);
  return { cabG, cabeloG, boneG };
}

// ---------------------------------------------------------------- roupa no shader
export type Cores = { base: string; faixa: string; detalhe: string; pele: string };
export type Ajuste = { suor: { value: number }; ziper: { value: number }; corpoAgua: { value: number }; corpoCalor: { value: number }; vidro: { value: number }; veste: { value: number }; tempo: { value: number }; brilhoC: { value: number }; cinto: { value: number }; corpoFrio: { value: number } };
export const novoAjuste = (): Ajuste => ({ suor: { value: 0 }, ziper: { value: 1 }, corpoAgua: { value: 0 }, corpoCalor: { value: 0 }, vidro: { value: 0 }, veste: { value: 1 }, tempo: { value: 0 }, brilhoC: { value: 0 }, cinto: { value: 0 }, corpoFrio: { value: 0 } });
const RU = "float r3(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);} float vn3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(mix(r3(i),r3(i+vec3(1,0,0)),f.x),mix(r3(i+vec3(0,1,0)),r3(i+vec3(1,1,0)),f.x),f.y),mix(mix(r3(i+vec3(0,0,1)),r3(i+vec3(1,0,1)),f.x),mix(r3(i+vec3(0,1,1)),r3(i+vec3(1,1,1)),f.x),f.y),f.z);}";
// de que parte é o ponto (corpo em repouso, braço aberto): x 1 braço, 2 perna, 0 tronco; y metros ao longo do braço; z ângulo em volta do membro
const REGIAO = `vec4 regiao(vec3 r) { float ax = abs(r.x), u = ax - 0.188, v = r.y - 1.415, tb = u * sAb - v * cAb, pr = u * cAb + v * sAb; bool br = tb > 0.036 && pr > -0.064 && ax > 0.13;
  return br ? vec4(1.0, tb, atan(r.z, pr), sign(r.x)) : r.y < 0.868 ? vec4(2.0, r.y, atan(r.z, ax - 0.09), sign(r.x)) : vec4(0.0, r.y, atan(r.z, ax), sign(r.x)); }`;
const DESENHO: Record<Roupa, string> = {
  // camiseta com ombro e lateral em outra cor, bermuda com faixa; pele de fora
  atleta: `bool br = o.x > 0.5 && o.x < 1.5, per = o.x > 1.5; c = pele; pano = 0.0;
    if (br ? o.y < 0.152 : (!per && r.y > 0.968 && length(vec2(r.x, (r.z - 0.014) * 0.92)) > 0.0845)) { c = base; pano = 1.0; if (br && o.y > 0.128) c = faixa; if (!br && abs(r.x) > 0.138 && r.y < 1.30) c = faixa; if (!br && length(vec2(r.x, (r.z - 0.014) * 0.92)) < 0.097 && r.y > 1.36) c = faixa; if (!br && abs(r.y - 1.225) < 0.014 && r.z < 0.0) c = detalhe; if (!br && abs(r.y - 1.195) < 0.006 && r.z < 0.0) c = detalhe; }
    else if (!br && r.y < 0.98 && r.y > 0.612) { c = detalhe * 0.10; pano = 1.0; if (abs(r.x) > 0.186) c = faixa; if (r.y < 0.627) c = faixa; }`,
  // macacão de prova: ombro claro, faixa diagonal no peito, lateral e punho, zíper, cinto de pano, costuras
  macacao: `pano = 1.0; c = base; bool br = o.x > 0.5 && o.x < 1.5, per = o.x > 1.5 && o.x < 2.5; if (!br && !per) { float dg = r.y + abs(r.x) * 0.55; if (dg > 1.445 && r.y > 1.3) c = detalhe; else if (dg > 1.425 && r.y > 1.3) c = faixa; if (abs(r.x) > 0.135 && r.y < 1.31) c = faixa; if (abs(r.x) > 0.150 && r.y < 1.31) c = detalhe;
      if (abs(r.y - 1.035) < 0.021) c = base * 0.45; if (abs(r.y - 1.035) < 0.015 && abs(r.x) < 0.030 && r.z < 0.0) c = detalhe; if (r.y > 1.497 && length(vec2(r.x, r.z - 0.012)) < 0.082) c = base * 0.5; if (abs(r.x) < 0.011 && r.z < 0.0 && r.y > 1.05) c = base * 0.35; if (abs(r.x) < 0.0045 && r.z < 0.0 && r.y > 1.05) c = r.y < mix(1.05, 1.50, ziper) ? vec3(0.62) : vec3(0.05); }
    if (br) { if (o.y < 0.055) c = detalhe; else if (o.y < 0.075) c = faixa; if (abs(o.z) < 0.42 && o.y > 0.075) c = detalhe; else if (abs(o.z) < 0.58 && o.y > 0.075) c = faixa; if (o.y > 0.485) c = faixa; }
    if (per) { if (abs(o.z) < 0.36) c = detalhe; else if (abs(o.z) < 0.52) c = faixa; if (r.y < 0.165) c = faixa; float cs = min(abs(r.y - 0.60), abs(r.y - 0.40)); if (cs < 0.0035) c *= 0.72; }
    if (cinto > 0.5 && !br && !per) { float xc = mix(0.022, 0.082, smoothstep(1.02, 1.36, r.y)), dc = abs(abs(r.x) - xc); if (r.y > 1.02 && dc < 0.026) c = dc > 0.021 ? vec3(0.02) : vec3(0.05, 0.06, 0.10); if (abs(r.y - 1.02) < 0.028 && r.z < 0.0) c = vec3(0.05, 0.06, 0.10); if (length(r.xy - vec2(0.0, 1.03)) < 0.032 && r.z < 0.0) c = vec3(0.75, 0.78, 0.85); }`,
  // roupa de baixo antichamas: branca, com malha canelada
  camada: "pano = 1.0; c = vec3(0.74, 0.77, 0.85); if (o.x < 0.5 && r.y > 1.49) c *= 0.85; c *= 0.93 + 0.07 * step(0.5, fract(atan(r.z, abs(r.x)) * 26.0)); if (o.x < 0.5 && abs(r.y - 1.0) < 0.012) c = vec3(0.6, 0.64, 0.74); if (o.x == 1.0 && o.y > 0.505) c = vec3(0.6, 0.64, 0.74);",
  // mecânico: macacão escuro de trabalho com ombro e joelho em outra cor
  mecanico: `pano = 1.0; c = base; bool br = o.x > 0.5 && o.x < 1.5, per = o.x > 1.5 && o.x < 2.5; if (!br && !per) { if (r.y + abs(r.x) * 0.3 > 1.42) c = faixa; if (abs(r.y - 1.03) < 0.02) c = base * 0.4; if (abs(r.x) < 0.005 && r.z < 0.0) c = base * 0.4; if (r.y > 1.497) c = faixa; if (abs(abs(r.x) - 0.075) < 0.035 && abs(r.y - 1.30) < 0.034 && r.z < 0.0) c = base * 0.72; if (abs(r.y - 1.16) < 0.018) c = detalhe; }
    if (br) { if (o.y < 0.06) c = faixa; if (abs(o.y - 0.19) < 0.018) c = detalhe; if (o.y > 0.49) c = faixa; } if (per) { if (abs(r.y - 0.33) < 0.022) c = detalhe; if (r.y < 0.56 && r.y > 0.43 && r.z < 0.02) c = base * 0.72; }`,
};
function vestirMaterial(roupa: Roupa, cores: Cores, a: Ajuste) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.8, envMapIntensity: 0.45, side: THREE.DoubleSide }), C = (h: string) => ({ value: new THREE.Color(h) }), u = { base: C(cores.base), faixa: C(cores.faixa), detalhe: C(cores.detalhe), pele: C(cores.pele) };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u, a);
    const topo = `const float cAb = ${cA.toFixed(5)}, sAb = ${sA.toFixed(5)}; `+"varying vec3 r; uniform vec3 base, faixa, detalhe, pele; uniform float suor, ziper, corpoAgua, corpoCalor, vidro, veste, tempo, brilhoC, cinto, corpoFrio;\n";
    s.vertexShader = topo + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nr = position;");
    s.fragmentShader = topo + RU + REGIAO + "\n" + s.fragmentShader
      .replace("#include <color_fragment>", `#include <color_fragment>\nfloat pano = 0.0; { vec3 c = base; vec4 o = regiao(r); ${DESENHO[roupa]}
        if (veste < 0.999) { float alt = o.x == 1.0 ? 1.415 - o.y * 0.72 : r.y; if (alt > veste * 1.62) discard; if (alt > veste * 1.62 - 0.012) c = vec3(3.0, 1.8, 0.3); }
        // suor: a malha escurece no peito, nas costas e na lombar
        float md = exp(-pow(length(vec2(r.x * 1.0, (r.y - 1.28) * 0.75)) / 0.13, 2.0)) + 0.8 * exp(-pow(length(vec2(r.x, (r.y - 1.03) * 1.3)) / 0.09, 2.0)); float su = smoothstep(0.55, 0.62, suor * (md * 1.25 + 0.35) * (0.75 + 0.5 * vn3(r * 26.0))); if (pano > 0.5) c *= 1.0 - 0.42 * su * (1.0 - 0.6 * dot(c, vec3(0.3, 0.6, 0.1)));
        diffuseColor.rgb = c; }`)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = pano > 0.5 ? 0.88 : mix(0.62, 0.30, suor);")
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>\nif (pano > 0.5) { vec3 e = vec3(0.004, 0.0, 0.0); vec3 q = r * vec3(15.0, 26.0, 15.0); float n0 = vn3(q); vec3 gn = vec3(vn3(q + vec3(0.12, 0, 0)) - n0, vn3(q + vec3(0, 0.12, 0)) - n0, vn3(q + vec3(0, 0, 0.12)) - n0); normal = normalize(normal - (viewMatrix * vec4(gn, 0.0)).xyz * 0.55); }`)
      .replace("#include <opaque_fragment>", `
        float bordaV = 1.0 - clamp(abs(dot(normalize(vViewPosition), normal)), 0.0, 1.0);
        outgoingLight += diffuseColor.rgb * 0.10 + vec3(0.75, 0.82, 1.0) * pow(bordaV, 3.5) * 0.22 * (1.0 + brilhoC * 5.0);
        if (vidro > 0.001) { // corpo como recipiente: a água desce, o calor sobe a partir do peito
          vec4 o = regiao(r); float alt = (o.x == 1.0 ? 1.415 - o.y * 0.9 : r.y); float nivel = 0.10 + 1.50 * corpoAgua + 0.012 * sin(r.x * 26.0 + tempo * 4.0) + 0.008 * sin(r.x * 47.0 - tempo * 6.0 + r.z * 20.0);
          vec3 dentro = alt < nivel ? mix(vec3(0.02, 0.25, 0.85), vec3(0.10, 0.62, 1.0), smoothstep(0.2, 1.6, alt)) : vec3(0.10, 0.13, 0.26); if (abs(alt - nivel) < 0.009) dentro = vec3(0.9, 1.3, 1.5);
          float q = length(vec3(r.x, (r.y - 1.27) * 0.75, r.z)); float ca = corpoCalor * smoothstep(0.62 * corpoCalor + 0.02, 0.0, q) ; dentro = mix(dentro, vec3(1.35, 0.42, 0.04), clamp(ca * 1.25, 0.0, 0.95));
          { float fr = o.x == 0.0 ? smoothstep(0.96, 1.04, r.y) * smoothstep(1.49, 1.40, r.y) * smoothstep(0.215, 0.15, abs(r.x)) : 0.0; dentro = mix(dentro, vec3(0.05, 0.55, 1.25), corpoFrio * fr); }
          vec3 vd = dentro * (0.75 + 0.35 * (1.0 - bordaV)) + vec3(0.65, 0.85, 1.2) * pow(bordaV, 2.2) * 0.9; outgoingLight = mix(outgoingLight, vd, vidro); }
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => "corpo_" + roupa;
  return m;
}

// ---------------------------------------------------------------- pessoa pronta
export type Pessoa = THREE.Group & { userData: { juntas: Record<string, THREE.Object3D>; ajuste: Ajuste; malha: THREE.SkinnedMesh; cabeca: THREE.Group; maos: Record<string, THREE.Mesh>; pes: THREE.Mesh[] } };
export type OpcoesPessoa = { roupa: Roupa; base?: string; faixa?: string; detalhe?: string; pele?: string; cabelo?: string | null; bone?: string | null; faixaCabeca?: string; mao?: number; sapato?: string; sola?: string; semCabeca?: boolean };
export function pessoa3D(o: OpcoesPessoa): Pessoa {
  const cores: Cores = { base: o.base ?? "#1d3f9e", faixa: o.faixa ?? "#ffc814", detalhe: o.detalhe ?? "#ffffff", pele: o.pele ?? "#c98d68" }, aj = novoAjuste(), luva = o.roupa === "macacao" || o.roupa === "mecanico";
  const g = new THREE.Group() as Pessoa, B = (nome: string, pai: THREE.Object3D, x: number, y: number, z = 0) => { const b = new THREE.Bone(); b.name = nome; b.position.set(x, y, z); pai.add(b); return b; };
  const raiz = B("raiz", g, 0, 0), coluna = B("coluna", raiz, 0, 0.92), pescoco = B("pescoco", coluna, 0, PESCOCO - 0.92), J: Record<string, THREE.Object3D> = { raiz, coluna, pescoco };
  const ossos: THREE.Bone[] = [coluna, pescoco];
  for (const [l, s] of [["E", -1], ["D", 1]] as const) { const om = B("ombro" + l, coluna, s * OMB[0], OMB[1] - 0.92), co = B("cotovelo" + l, om, 0, -0.29), pu = B("pulso" + l, co, 0, -0.245); Object.assign(J, { ["ombro" + l]: om, ["cotovelo" + l]: co, ["pulso" + l]: pu }); ossos.push(om, co, pu); om.rotation.z = s * ABRE; }
  for (const [l, s] of [["E", -1], ["D", 1]] as const) { const qu = B("quadril" + l, raiz, s * QUA[0], QUA[1]), jo = B("joelho" + l, qu, 0, -0.43), to = B("tornozelo" + l, jo, 0, -0.415); Object.assign(J, { ["quadril" + l]: qu, ["joelho" + l]: jo, ["tornozelo" + l]: to }); ossos.push(qu, jo, to); }
  g.updateMatrixWorld(true);
  const malha = new THREE.SkinnedMesh(geoCorpo(o.roupa), vestirMaterial(o.roupa, cores, aj)); malha.frustumCulled = false; g.add(malha); malha.bind(new THREE.Skeleton(ossos), new THREE.Matrix4());
  const mm = (c: string, r = 0.7) => { const m = new THREE.MeshStandardMaterial({ color: c, roughness: r, envMapIntensity: 0.4, side: THREE.DoubleSide }); m.onBeforeCompile = (s) => { Object.assign(s.uniforms, { vidro: aj.vidro }); s.fragmentShader = "uniform float vidro;\n" + s.fragmentShader.replace("#include <opaque_fragment>", "float bV = 1.0 - clamp(abs(dot(normalize(vViewPosition), normal)), 0.0, 1.0); outgoingLight += diffuseColor.rgb * 0.10 + vec3(0.75, 0.82, 1.0) * pow(bV, 3.5) * 0.2; outgoingLight = mix(outgoingLight, vec3(0.10, 0.13, 0.26) + vec3(0.65, 0.85, 1.2) * pow(bV, 2.2) * 0.9, vidro);\n#include <opaque_fragment>"); }; m.customProgramCacheKey = () => "membro"; return m; };
  const corLuva = o.roupa === "macacao" ? cores.detalhe : "#23283a", maos: Record<string, THREE.Mesh> = {};
  for (const [l, s] of [["E", -1], ["D", 1]] as const) { const h = new THREE.Mesh(mao(o.mao ?? 0.25, luva), mm(luva ? corLuva : cores.pele, luva ? 0.8 : 0.62)); h.scale.x = s; J["pulso" + l].add(h); maos[l] = h; }
  const pes: THREE.Mesh[] = []; for (const l of ["E", "D"]) { const mt = mm(o.sapato ?? (o.roupa === "macacao" ? "#f2f4fa" : "#20263c"), 0.55), q = new THREE.Mesh(calcado(o.roupa === "macacao" || o.roupa === "mecanico"), mt), ant = mt.onBeforeCompile, sl = new THREE.Color(o.sola ?? (o.roupa === "atleta" ? "#ffffff" : "#12151f")), fx = new THREE.Color(cores.faixa);
    mt.onBeforeCompile = (s, r) => { ant.call(mt, s, r); s.uniforms.sl = { value: sl }; s.uniforms.fx = { value: fx }; s.vertexShader = "varying vec3 vL;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvL = position;"); s.fragmentShader = "varying vec3 vL; uniform vec3 sl, fx;\n" + s.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\nif (vL.y < -0.053 + 0.012 * smoothstep(-0.10, -0.19, vL.z)) diffuseColor.rgb = sl; else if (abs(vL.z + 0.055 + vL.y * 0.5) < 0.012 && abs(vL.x) > 0.022) diffuseColor.rgb = fx; else if (abs(vL.x) < 0.014 && vL.z < -0.03 && vL.z > -0.105 && fract(vL.z * 70.0) < 0.5) diffuseColor.rgb = fx; else if (vL.y > 0.082) diffuseColor.rgb = fx;"); }; mt.customProgramCacheKey = () => "pe";
    J["tornozelo" + l].add(q); pes.push(q); }
  const cab = new THREE.Group(); cab.scale.setScalar(1.07); pescoco.add(cab);
  if (!o.semCabeca) { const c = cabeca(); cab.add(new THREE.Mesh(c.cabG!, mm(cores.pele, 0.6))); if (o.bone) cab.add(new THREE.Mesh(c.boneG!, mm(o.bone, 0.8))); if (o.cabelo !== null) { const ca = new THREE.Mesh(c.cabeloG!, mm(o.cabelo ?? "#2c1d16", 0.85)); cab.add(ca); if (o.bone) ca.scale.set(0.985, 0.86, 0.985); }
    if (o.faixaCabeca) { const f = new THREE.Mesh(new THREE.TorusGeometry(0.0835, 0.007, 10, 64), mm(o.faixaCabeca, 0.9)); f.rotation.x = Math.PI / 2 - 0.12; f.scale.set(0.99, 1.17, 2.2); f.position.set(0, 0.222, 0.008); cab.add(f); } }
  g.traverse((q) => { const m = q as THREE.Mesh; if (m.isMesh) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; } });
  g.userData.juntas = J; g.userData.ajuste = aj; g.userData.malha = malha; g.userData.cabeca = cab; g.userData.maos = maos; g.userData.pes = pes;
  neutro(g); return g;
}

/** Dobra dois ossos (de `a`, com `b` no meio) para a ponta chegar a `alvo` (mundo); `polo` (espaço do pai) diz para onde a junta aponta. */
function dobra(a: THREE.Object3D, b: THREE.Object3D, A: number, B: number, alvo: THREE.Vector3, polo: THREE.Vector3, sinal: number, k: number) {
  const pai = a.parent!; pai.updateWorldMatrix(true, false); const qa = a.quaternion.clone(), qb = b.quaternion.clone(), t = pai.worldToLocal(alvo.clone()).sub(a.position), d = Math.min(t.length(), A + B - 0.002), dir = t.normalize(), pl = polo.clone().addScaledVector(dir, -polo.dot(dir)).normalize();
  const an = Math.acos(lim((A * A + d * d - B * B) / (2 * A * d), -1, 1)), up = dir.clone().multiplyScalar(Math.cos(an)).addScaledVector(pl, Math.sin(an)).normalize(), fo = dir.clone().multiplyScalar(d).addScaledVector(up, -A).normalize();
  const base = (y: THREE.Vector3) => { const Y = y.clone().negate(), F = pl.clone().multiplyScalar(sinal), Z = F.addScaledVector(Y, -F.dot(Y)).normalize(), X = new THREE.Vector3().crossVectors(Y, Z); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)); };
  const q1 = base(up), q2 = base(fo); a.quaternion.copy(qa.slerp(q1, k)); b.quaternion.copy(qb.slerp(q1.clone().invert().multiply(q2), k)); a.updateMatrixWorld(true);
}
/** Mão (pulso) até um ponto do mundo; por padrão o cotovelo cai para baixo e para fora. */
export function alcancar(p: Pessoa, l: "E" | "D", alvo: THREE.Vector3, polo = new THREE.Vector3(l === "E" ? -0.5 : 0.5, -1, 0.3), k = 1) { const j = p.userData.juntas; dobra(j["ombro" + l], j["cotovelo" + l], 0.29, 0.245, alvo, polo, 1, k); }
/** Tornozelo até um ponto do mundo, joelho para a frente; `bico` = inclinação do pé (rad, + = bico para baixo). */
export function pisar(p: Pessoa, l: "E" | "D", alvo: THREE.Vector3, bico = 0, polo = new THREE.Vector3(0, 0.2, -1)) {
  const j = p.userData.juntas, t = j["tornozelo" + l]; dobra(j["quadril" + l], j["joelho" + l], 0.43, 0.415, alvo, polo, -1, 1);
  const q = j.joelhoE.parent && t.parent!.getWorldQuaternion(new THREE.Quaternion()).invert(), r = j.raiz.getWorldQuaternion(new THREE.Quaternion()); if (q) t.quaternion.copy(q.multiply(r)).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -bico));
}
/** Corrida: `f` em passadas (1 = dois passos). Braços a 90°, tronco à frente, fase de voo. */
export function correr(p: Pessoa, f: number, forca = 1) {
  neutro(p); const j = p.userData.juntas, w = f * Math.PI * 2;
  (["E", "D"] as const).forEach((l, i) => { const a = w + i * Math.PI, s = Math.sin(a), c = Math.cos(a), sobe = Math.max(0, c); j["quadril" + l].rotation.x = 0.20 + 0.72 * s * forca + 0.12 * sobe; j["joelho" + l].rotation.x = -0.28 - 1.35 * forca * Math.max(0, Math.sin(a + 1.25)) ** 1.6 - 0.12 * (1 - sobe); j["tornozelo" + l].rotation.x = 0.10 - 0.45 * Math.max(0, -s) * forca + 0.18 * Math.max(0, s);
    j["ombro" + l].rotation.set(-0.12 - 0.78 * s * forca, 0, (i ? 1 : -1) * 0.16); j["cotovelo" + l].rotation.set(1.55 - 0.3 * s, 0, (i ? -1 : 1) * 0.12); });
  j.coluna.rotation.set(-0.16, 0.13 * Math.sin(w), 0.02 * Math.cos(w)); j.pescoco.rotation.set(0.10, -0.11 * Math.sin(w), 0); j.raiz.position.set(0, -0.055 + 0.055 * Math.abs(Math.cos(w + 0.5)) * forca, 0);
}
