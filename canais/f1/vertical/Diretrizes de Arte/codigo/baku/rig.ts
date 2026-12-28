// Ferramentas de filmagem: curvas por chaves, câmera polar em volta do carro, câmera de beira de pista e o carro no metro certo.
import * as THREE from "three";
import type { Dados } from "./dados";
import { assentar, type Ficha } from "./carros";
import type { Palco } from "./palco";

export const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const sm = (x: number) => { const k = clamp(x); return k * k * k * (k * (k * 6 - 15) + 10); };
export const s2 = (t: number, a: number, b: number) => sm((t - a) / (b - a));
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;

/** Curva monótona (sem passar do ponto entre chaves) de vários valores ao mesmo tempo. */
export function kf<T extends Record<string, number>>(t: number, c: [number, T][]): T {
  const n = c.length, o = {} as Record<string, number>;
  if (n === 1 || t <= c[0][0]) return c[0][1];
  if (t >= c[n - 1][0]) return c[n - 1][1];
  let i = 0; while (t > c[i + 1][0]) i++;
  const h = c[i + 1][0] - c[i][0], u = (t - c[i][0]) / h, u2 = u * u, u3 = u2 * u;
  for (const k of Object.keys(c[0][1])) {
    const v = (j: number) => c[j][1][k], incl = (j: number) => (v(j + 1) - v(j)) / (c[j + 1][0] - c[j][0]);
    const m = (j: number) => { if (j === 0 || j === n - 1) return n === 2 ? 0 : j === 0 ? incl(0) * 0.6 : incl(n - 2) * 0.6; const a = incl(j - 1), b = incl(j); return a * b <= 0 ? 0 : (2 * a * b) / (a + b); };
    o[k] = (2 * u3 - 3 * u2 + 1) * v(i) + (u3 - 2 * u2 + u) * h * m(i) + (-2 * u3 + 3 * u2) * v(i + 1) + (u3 - u2) * h * m(i + 1);
  }
  return o as T;
}
const tabs = new Map<string, Float64Array>();
/** Metro da volta k segundos depois de s0, na velocidade da linha vezes f. */
export function corre(d: Dados, s0: number, k: number, f = 1) {
  const ch = `${s0}|${f}`; let t = tabs.get(ch);
  if (!t) { t = new Float64Array(3400); let s = s0; for (let i = 0; i < 3400; i++) { t[i] = s; s += (d.naLinha(s).v * f) / 200; } tabs.set(ch, t); }
  if (k < 0) return s0 + k * d.naLinha(s0).v * f;
  const u = Math.min(k * 200, 3398), i = Math.floor(u);
  return t[i] + (t[i + 1] - t[i]) * (u - i);
}
export const veloc = (d: Dados, s0: number, k: number, f = 1) => d.naLinha(corre(d, s0, k, f)).v * f;

/** Direção da pista suavizada em ~2*larg metros: a câmera não sacode e o carro "dança" dentro do quadro. */
export function rumoMacio(d: Dados, s: number, larg = 18) {
  let tx = 0, tz = 0, cv = 0;
  for (let k = -6; k <= 6; k++) { const q = d.naLinha(s + (k * larg) / 6); tx += q.tx; tz += q.tz; cv += q.curv / 13; }
  const L = Math.hypot(tx, tz); return { tx: tx / L, tz: tz / L, cv };
}
export type Polar = { ang: number; r: number; h: number; olha: number; oh: number; fov: number };
const q3 = new THREE.Vector3();
/** Caixa do carro na tela (x0, x1, y0, y1 em -1..1). */
export function naTela(f: Ficha, cam: THREE.Camera) {
  let x0 = 9, x1 = -9, y0 = 9, y1 = -9, atras = false;
  for (const z of f.comp) for (const x of [-f.larg, f.larg]) for (const y of [0, f.alto]) {
    q3.set(x, y, z).applyMatrix4(f.g.matrixWorld); const w = q3.clone().applyMatrix4(cam.matrixWorldInverse).z; if (w > -0.05) atras = true;
    q3.project(cam); x0 = Math.min(x0, q3.x); x1 = Math.max(x1, q3.x); y0 = Math.min(y0, q3.y); y1 = Math.max(y1, q3.y);
  }
  return { x0, x1, y0, y1, atras };
}
/** Fecha a câmera: posição, alvo, lente e (opcional) mantém os carros inteiros no quadro girando só o que faltar. */
export function filma(p: Palco, pos: THREE.Vector3, alvo: THREE.Vector3, fov: number, o: { rolar?: number; dentro?: Ficha[]; forca?: number; perto?: number; margem?: number } = {}) {
  const { cam } = p;
  cam.position.copy(pos); cam.fov = fov; cam.near = o.perto ?? 0.2; cam.far = 22000; cam.up.set(0, 1, 0);
  cam.lookAt(alvo); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
  if (o.dentro?.length) {
    let x0 = 9, x1 = -9; for (const f of o.dentro) { const c = naTela(f, cam); if (c.atras) return; x0 = Math.min(x0, c.x0); x1 = Math.max(x1, c.x1); }
    const centro = (x0 + x1) / 2, folga = Math.max(0.03, (o.margem ?? 0.88) - (x1 - x0) / 2), falta = (centro - folga * Math.tanh(centro / folga)) * (o.forca ?? 1);
    cam.rotateY(-Math.atan(falta * Math.tan((cam.fov * Math.PI) / 360) * cam.aspect));
  }
  if (o.rolar) cam.rotateZ(-o.rolar);
  cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
}
/** Câmera em torno do ponto (s, d): ang 0 = atrás, 90 = à direita, 180 = na frente; `olha` = metros à frente do ponto. */
export function polar(p: Palco, s: number, d: number, q: Polar, o: { dentro?: Ficha[]; livre?: boolean; inclina?: number; macio?: number; forca?: number; margem?: number; perto?: number } = {}) {
  const dd = p.d, m = rumoMacio(dd, s, o.macio ?? 18), c = dd.em(s, d), a = (q.ang * Math.PI) / 180;
  // câmera baixa não atravessa muro nem alambrado: o lado dela para antes do que houver no metro em que está
  let lat = Math.sin(a) * q.r; if (!o.livre) { const baixa = 1 - s2(q.h, 4.6, 6.2), [e, dr] = dd.folga(s - Math.cos(a) * q.r), [e0, d0] = dd.folga(s), alto = Math.min(dr, d0) - 0.75 - d, baixo = -Math.min(e, e0) + 0.75 - d, macia = (x: number, l: number) => l - Math.log1p(Math.exp((l - x) * 2.2)) / 2.2; const pr = -macia(-macia(lat, Math.max(alto, 0.2)), -Math.min(baixo, -0.2)); lat = mix(lat, pr, baixa); }
  const pos = new THREE.Vector3(c.x - m.tx * Math.cos(a) * q.r - m.tz * lat, c.y + q.h, c.z - m.tz * Math.cos(a) * q.r + m.tx * lat);
  if (!o.livre) pos.y = Math.max(pos.y, dd.altura(pos.x, pos.z) + 0.55);
  const oh = q.oh + (q.r < 16 ? 0.9 * Math.abs(Math.sin(a)) ** 2 : 0); // de lado, o carro desce no quadro e o cenário aparece
  const f = dd.em(s + Math.max(0, q.olha), d), alvo = q.olha >= 0 ? new THREE.Vector3(f.x, f.y + oh, f.z) : new THREE.Vector3(c.x + m.tx * q.olha, c.y + oh, c.z + m.tz * q.olha);
  p.e.velo = Math.max(p.e.velo, 0.035);
  filma(p, pos, alvo, q.fov, { ...o, rolar: clamp(m.cv * 6, -0.07, 0.07) * Math.cos(a) * (o.inclina ?? 1) });
}
/** O lado pedido, sem nunca encostar no muro (sobra pelo menos `ar` metros entre o pneu e ele). */
export const cabe = (d: Dados, s: number, lado: number, ar = 0.45) => { const [e, q] = d.folga(s), m = 1.0 + ar; return e + q < 2 * m ? (q - e) / 2 : clamp(lado, Math.min(0, -(e - m)), Math.max(0, q - m)); };
/** Carro na pista: metro, lado e, se o lado muda no tempo, o nariz acompanha. `lado(k)` em metros. */
export function anda(p: Palco, f: Ficha, s: number, v: number, lado: number | ((k: number) => number) = 0, k = 0, extra: { giro?: number; esterco?: number } = {}) {
  const dl = typeof lado === "number" ? lado : lado(k), vl = typeof lado === "number" ? 0 : (lado(k + 0.02) - lado(k - 0.02)) / 0.04;
  assentar(p.d, f, { s, d: cabe(p.d, s, dl), v, giro: Math.atan2(vl, Math.max(8, v)) * 0.9 + (extra.giro ?? 0), esterco: extra.esterco });
  p.e.foco ??= f.g.position.clone();
  return dl;
}
