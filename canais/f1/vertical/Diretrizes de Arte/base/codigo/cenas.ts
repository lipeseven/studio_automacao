// As tomadas, na ordem da narração. Cada corte cai numa palavra (ver tempos_voz.json); dentro da tomada, `k` = segundos
// desde o corte e `t` = segundo do vídeo. A cidade mora em mundo.ts, os lugares fechados em sets.ts, os gráficos soltos em extras.ts.
import * as THREE from "three";
import type { Palco } from "./palco";
import { U } from "./mundo";
import type { Ficha } from "./carros";
import { alcancar, correr } from "../../../src/comum/corpo";
import { neutro } from "../../../../comum/codigo3d/boneco";
import { rolarRodas } from "../../../../comum/codigo3d/efeitos3d";
import { FLUXO, TEMPO } from "./colete";
import { CURVAS, atePorMuro, esconderExtras, extras, muro, naCamera, radiografia } from "./extras";
import { anda, clamp, corre, filma, kf, mix, polar, s2, sm, veloc } from "./rig";
import { CLIMAS, type NomeSet } from "./sets";
export { esconderExtras };

/** Como a tomada entra: `iris` e `faixa` abrem uma janela sobre a anterior, `fusao` mistura, `chicote` escorre a câmera, `clarao` pisca. */
export type Passa = { tipo: "iris" | "faixa" | "fusao" | "chicote" | "clarao"; dur: number; lado?: 1 | -1; alto?: boolean };
export type Tomada = { t: number; nome: string; faz: (p: Palco, k: number, t: number) => void; amostras?: number; passa?: Passa };
const V3 = THREE.Vector3;
type P3 = [number, number, number];
const chic = (lado: 1 | -1 = 1, alto = false): Passa => ({ tipo: "chicote", dur: 0.24, lado, alto }), iris = (dur = 0.5): Passa => ({ tipo: "iris", dur }), faixa = (lado: 1 | -1 = 1, dur = 0.45): Passa => ({ tipo: "faixa", dur, lado }), fusao = (dur = 0.4): Passa => ({ tipo: "fusao", dur });
const volta = (x: number) => { const k = clamp(x), c = 1.70158; return 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2; };

// ---------------------------------------------------------------- ajudas
/** Carro (o nosso, ou `f`) andando desde o metro s0; devolve o metro. */
function carroEm(p: Palco, s0: number, k: number, fator = 1, lado: number | ((k: number) => number) = 0, f: Ficha = p.carro) {
  const s = corre(p.d, s0, k, fator); anda(p, f, s, veloc(p.d, s0, k, fator), lado, k); if (f === p.carro) { U.sCarro.value = s; p.e.focoCarro = f.g.position.clone(); } return s;
}
/** Câmera presa ao carro: pontos no espaço dele (frente = -z, direita = +x). */
function noCarro(p: Palco, de: P3, para: P3, fov: number, f: Ficha = p.carro) {
  f.g.updateMatrixWorld(true);
  filma(p, f.g.localToWorld(new V3(...de)), f.g.localToWorld(new V3(...para)), fov, { perto: 0.05 });
}
type Chave = [number, P3, P3, number];
const K = (k: number, c: Chave[]) => {
  const o = kf(k, c.map(([t, a, b, f]) => [t, { ax: a[0], ay: a[1], az: a[2], bx: b[0], by: b[1], bz: b[2], f }] as [number, Record<string, number>]));
  return { de: [o.ax, o.ay, o.az] as P3, para: [o.bx, o.by, o.bz] as P3, fov: o.f };
};
/** Liga um cenário fechado e filma nele; `foco` = força do desfoque no plano do alvo. */
function lugar(p: Palco, n: NomeSet, clima: keyof typeof CLIMAS, k: number, c: Chave[], foco = 0) {
  p.e.dentro = true; p.sala.ligar(n, CLIMAS[clima]); const q = K(k, c), a = new V3(...q.de), b = new V3(...q.para); filma(p, a, b, q.fov, { perto: 0.02 }); p.e.lente = [a.distanceTo(b), foco];
}
/** O carro dentro de um cenário, com o nariz para `giro`; `metros` rola as rodas. */
function carroNaSala(p: Palco, n: NomeSet, giro: number, o: { z?: number; metros?: number; v?: number } = {}) {
  const f = p.carro, g = f.g; p.sala.sets[n].add(g);
  g.visible = true; g.position.set(0, 0.012, o.z ?? 0); g.quaternion.setFromAxisAngle(new V3(0, 1, 0), giro);
  g.traverse((x) => { if (x.name === "borrao") x.visible = false; }); if (o.metros !== undefined) rolarRodas(g, o.metros, o.v ?? 40);
  g.updateMatrixWorld(true); f.u.inv.value.copy(g.matrixWorld).invert();
}
/** O piso irregular: a carroceria trabalha sobre a suspensão. */
function ondula(f: Ficha, s: number, forca = 1) {
  f.g.position.y += forca * (0.016 * Math.max(0, Math.sin(s * 1.9)) + 0.009 * Math.sin(s * 4.7));
  f.g.rotateX(forca * 0.006 * Math.sin(s * 2.6)); f.g.updateMatrixWorld(true); f.u.inv.value.copy(f.g.matrixWorld).invert();
}
/** Ponto no alto: metro da pista, metros ao lado e altura acima do piso. */
const alto = (p: Palco, s: number, lado: number, h: number) => { const q = p.d.naLinha(s); return new V3(q.x - q.tz * lado, q.y + h, q.z + q.tx * lado); };
/** Câmera livre por chaves no mundo. */
const livre = (p: Palco, k: number, c: Chave[]) => { const q = K(k, c); filma(p, new V3(...q.de), new V3(...q.para), q.fov, { perto: 0.5 }); };
const vista = (p: Palco, foco: THREE.Vector3, raio: number, dens = 0.45) => { p.e.foco = foco; p.e.raioSombra = raio; p.e.dens = dens; };

// "freia, muda de direção, acelera": metro por tempo; a freada cai na palavra
const CURVA: [number, { s: number }][] = [[48.5, { s: 1668 }], [50.6, { s: 1822 }], [52.55, { s: 1957 }], [53.4, { s: 1996 }], [54.5, { s: 2036 }], [55.4, { s: 2083 }], [56.7, { s: 2163 }], [58.5, { s: 2284 }]];
const sCurva = (t: number) => kf(t, CURVA).s;
function naCurva(p: Palco, t: number) {
  const s = sCurva(t), v = (sCurva(t + 0.05) - sCurva(t - 0.05)) / 0.1;
  anda(p, p.carro, s, v); U.sCarro.value = s; p.e.focoCarro = p.carro.g.position.clone(); ondula(p.carro, s, 0.6); return s;
}
const M0 = 2230, M1 = 2620; // reta estreita com o muro perto da direita
/** Anda rente ao muro da direita, a `vao(k)` metros entre a roda e ele. */
function rente(p: Palco, k: number, s0: number, vao: (k: number) => number, v = 66) {
  const lado = (u: number) => atePorMuro(p, s0 + v * u, M0, M1) - 1.0 - vao(u), s = s0 + v * k; anda(p, p.carro, s, v, lado, k); U.sCarro.value = s; p.e.focoCarro = p.carro.g.position.clone(); return s;
}
/** Corrida no fim de tarde: posição no metro `s`, `d` ao lado, correndo a `v` m/s. */
const RUA = 4090;

export const TOMADAS: Tomada[] = [
  // ================================================================ a cidade iluminada
  { t: 0, nome: "1 abertura aérea", amostras: 10, faz: (p, k) => {
    const s = carroEm(p, 4655, k, 0.9), e = extras(p), fim = alto(p, s + mix(46, 6.5, s2(k, 2.2, 3.95)), 3.5, 1.25), m = sm(k / 3.75);
    const pos = new V3(300, 165, 640).lerp(fim, m); pos.y = mix(165, fim.y, sm((k - 0.35) / 3.3)); const alvo = new V3(610, 20, 190).lerp(p.carro.g.position.clone().setY(p.carro.g.position.y + 0.6), sm((k - 0.5) / 2.5));
    filma(p, pos, alvo, mix(60, 52, m), { perto: 0.3 }); vista(p, p.carro.g.position.clone(), 260, 0.8);
    naCamera(p, e.t1, 0, 0.56, 0.80, volta((k - 0.05) / 0.5), 0.35 * (1 - sm(k / 1.2)) - 0.05 * k); naCamera(p, e.t2, 0, 0.42, 0.74, volta((k - 2.86) / 0.4), -0.3 * (1 - sm((k - 2.8) / 0.7))); } },
  { t: 4.08, nome: "2 travelling lateral", passa: chic(1), faz: (p, k) => {
    const s = carroEm(p, 60, k, 0.75); p.e.molhado = 0.8;
    polar(p, s, 0, kf(k, [[0, { ang: -70, r: 9.8, h: 0.7, olha: 0.3, oh: 0.95, fov: 63 }], [2.9, { ang: -114, r: 9.2, h: 0.85, olha: 0.2, oh: 0.95, fov: 62 }]]), { dentro: [p.carro], perto: 0.1 }); } },
  { t: 7.02, nome: "3 aproxima do cockpit", faz: (p, k) => {
    carroEm(p, 190, k, 0.7); p.e.molhado = 0.6;
    const c = K(k, [[0, [3.6, 1.3, -5.2], [0, 0.6, -0.6], 48], [2.8, [1.1, 1.22, -1.75], [0, 0.80, -0.14], 40]]); noCarro(p, c.de, c.para, c.fov); } },
  { t: 9.78, nome: "3b sauna em volta do carro", passa: faixa(1, 0.4), faz: (p, k, t) => {
    lugar(p, "saunaCarro", "madeira", k, [[0, [-3.7, 1.6, 7.4], [0.25, 0.85, 0.2], 53], [2.3, [-2.7, 2.2, 6.3], [0.3, 0.95, 0.1], 53]]); const m = 26 * k; p.sala.anima.saunaCarro(t, k, -m); carroNaSala(p, "saunaCarro", Math.PI, { metros: m, v: 26 }); p.carro.g.position.y += 0.006 * Math.sin(k * 31); } },
  { t: 12.06, nome: "4 o sol se põe, o calor fica", passa: iris(0.55), faz: (p, k, t) => {
    const e = extras(p); U.dia.value = 1 - s2(k, 0.9, 2.4); U.sol.value.set(-0.75, mix(0.125, -0.10, s2(k, 0.1, 1.75)), 0.62).normalize(); U.janelas.value = mix(0.45, 1, s2(k, 0.6, 2.0));
    livre(p, k, [[0, [735, 34, 350], [360, 44, 640], 56], [2.6, [690, 30, 372], [380, 46, 610], 54], [5.0, [650, 26, 396], [395, 48, 588], 52]]); vista(p, new V3(480, -12, 520), 420, 0.35);
    e.termo.visible = true; e.termo.position.set(462, -14, 512); e.termo.scale.setScalar(0.92); e.termo.lookAt(p.cam.position.x, -14, p.cam.position.z); e.termo.rotateY(-0.05); const n = volta((t - 14.5) / 0.6), pulsa = 1.6 * Math.sin(k * 4); e.coluna.scale.y = mix(22, 64, n) + pulsa * n;
    const g = volta((t - 15.06) / 0.5); e.gota.visible = g > 0.01; e.gota.position.set(505, 4 + 2 * Math.sin(k * 2.2), 548); e.gota.scale.set(30, 40, 30).multiplyScalar(Math.max(0.001, g)); } },
  { t: 16.98, nome: "5 calor preso no cockpit", passa: chic(-1), amostras: 10, faz: (p, k, t) => {
    const e = extras(p); carroEm(p, 1300, k, 0.62); const f = s2(t, 17.6, 18.5), q = 0.75 + 0.25 * Math.sin(k * 3.2);
    radiografia(p, p.carro, t, { fant: mix(1, 0.24, f), calor: f * q });
    const c = K(k, [[0, [-3.6, 1.6, -4.4], [0, 0.6, -0.3], 48], [2.2, [-2.5, 1.35, -2.6], [0, 0.72, -0.25], 46], [5.2, [-1.9, 1.5, -2.9], [0, 0.98, -0.2], 48]]); noCarro(p, c.de, c.para, c.fov);
    naCamera(p, e.t60, 0, 0.83, 0.46, volta((t - 20.3) / 0.45), 0.28 * (1 - s2(t, 20.3, 21.3)) - 0.10); } },
  // ================================================================ o equipamento, peça por palavra
  { t: 22.16, nome: "6a macacão antichamas", passa: faixa(-1), faz: (p, k, t) => {
    lugar(p, "vestiario", "claro", k, [[0, [0.75, 1.1, 3.7], [0, 1.08, 0], 46], [1.9, [0.35, 1.05, 3.3], [0, 1.12, 0], 44], [3.6, [-0.25, 1.4, 2.1], [0, 1.38, 0], 42]], 14); p.sala.anima.vestir(t, { v: 1.02 * s2(t, 23.15, 24.75), z: s2(t, 24.75, 25.65), olha: 1 }); } },
  { t: 25.72, nome: "6b luvas", passa: chic(1), faz: (p, k) => { carroEm(p, 60, k, 0.5); if (p.carro.halo) p.carro.halo.visible = false; noCarro(p, [0.36 - 0.12 * k, 1.10, -0.16], [0.0, 0.575, -0.60], 48); p.e.lente = [0.76, 16]; } },
  { t: 26.42, nome: "6c botas", passa: chic(1), faz: (p, k, t) => { lugar(p, "pedal", "claro", k, [[0, [1.35, 0.75, 0.0], [0, 0.25, 0.50], 40], [0.7, [1.12, 0.62, 0.05], [0, 0.24, 0.52], 40]], 12); p.sala.anima.pedal(t, s2(k, 0.12, 0.42)); } },
  { t: 27.02, nome: "6d capacete", passa: chic(1), faz: (p, k, t) => { lugar(p, "vestiario", "claro", k, [[0, [0.42, 1.86, 1.55], [0, 1.80, 0], 42], [0.9, [0.16, 1.74, 1.25], [0, 1.68, 0], 40]], 14); p.sala.anima.vestir(t, { v: 1.05, z: 1, c: 0.12 + k / 0.62 }); } },
  { t: 27.8, nome: "6e no limite", passa: chic(1), faz: (p, k) => {
    const s = carroEm(p, 2420, k, 0.85); ondula(p.carro, s, 0.5); const c = K(k, [[0, [-0.80, 1.17, -1.55], [0, 0.82, -0.12], 36], [1.0, [-1.2, 1.2, -2.1], [0, 0.78, -0.2], 42], [2.3, [-2.5, 1.25, -5.4], [0, 0.6, -0.6], 50], [3.5, [-2.4, 1.5, -7.0], [0, 0.6, -0.6], 50]]); noCarro(p, c.de, c.para, c.fov); p.e.velo = 0.04; } },
  // ================================================================ Marina Bay
  { t: 31.22, nome: "7 curva fechada e sobe", amostras: 10, passa: chic(-1), faz: (p, k) => {
    const s = carroEm(p, 3495, k, 0.6);
    polar(p, s, 0, kf(k, [[0, { ang: -9, r: 7.4, h: 1.7, olha: 4, oh: 0.9, fov: 56 }], [1.9, { ang: 2, r: 8.0, h: 1.9, olha: 5, oh: 0.9, fov: 57 }], [3.2, { ang: 10, r: 13, h: 5, olha: 8, oh: 1, fov: 58 }], [5.9, { ang: 20, r: 46, h: 42, olha: 36, oh: 3, fov: 62 }]]), { dentro: k < 3 ? [p.carro] : undefined, livre: k > 2.2, forca: 1 - s2(k, 2.2, 3) }); p.e.raioSombra = 170; } },
  { t: 37.04, nome: "8a o coração da cidade", passa: fusao(0.35), faz: (p, k) => {
    carroEm(p, 3700, k, 0.9); livre(p, k, [[0, [900, 330, 610], [150, -60, 40], 56], [2.9, [770, 285, 560], [140, -50, 60], 54]]); vista(p, new V3(300, -12, 120), 700, 0.3); p.v.fita.visible = true; U.fita.value.set(0, p.d.volta * sm(k / 2.2), 4.2, 1.2); } },
  { t: 39.74, nome: "8b rua entre muros", passa: chic(1, true), faz: (p, k, t) => {
    const s = carroEm(p, 2245, k, 0.72); muro(p, M0, M1).malha.visible = true; U.muros.value.set(s - 60, s - 10 + 260 * s2(t, 41.0, 42.2), 0.92 * s2(t, 40.95, 41.2), 0);
    polar(p, s, 0, kf(k, [[0, { ang: 24, r: 8.0, h: 2.6, olha: 8, oh: 0.9, fov: 62 }], [2.7, { ang: -14, r: 8.6, h: 1.25, olha: 7, oh: 0.9, fov: 62 }]]), { dentro: [p.carro] }); } },
  { t: 42.36, nome: "8c curvas em sequência", passa: chic(-1), faz: (p, k) => { const s = carroEm(p, 2705, k, 1.0); ondula(p.carro, s, 0.4); noCarro(p, [0, 1.50, 1.15], [0, 0.45, -7], 70); p.e.velo = 0.05; } },
  { t: 43.6, nome: "8d asfalto irregular", passa: chic(1), faz: (p, k) => {
    const s = 690 + 30 * k; anda(p, p.carro, s, 60, 0.8); ondula(p.carro, s * 1.3, 1.9); U.sCarro.value = s; p.e.focoCarro = p.carro.g.position.clone();
    p.v.fita.visible = true; U.fita.value.set(s - 40, s + 12, 0.055, 0.035); const c = K(k, [[0, [-3.7, 0.62, -4.5], [-0.35, 0.36, -1.35], 40], [2.3, [-3.0, 0.42, -3.6], [-0.4, 0.36, -1.4], 40]]); noCarro(p, c.de, c.para, c.fov); } },
  { t: 45.86, nome: "8e dezenove curvas", passa: iris(0.5), amostras: 10, faz: (p, k, t) => {
    const e = extras(p); livre(p, k, [[0, [1210, 860, 40], [-70, 0, 26], 58], [2.8, [1090, 980, 30], [-50, 0, 26], 57]]); vista(p, new V3(0, -12, 30), 900, 0.12); p.v.fita.visible = true; U.fita.value.set(0, p.d.volta, 7, 2); p.e.molhado = 0;
    e.pinos.visible = true; e.pinos.children.forEach((g, i) => { const q = volta((t - 46.15 - i * 0.075) / 0.3); g.scale.setScalar(Math.max(0.001, q)); g.visible = q > 0; g.position.y = p.d.naLinha(CURVAS[i]).y + 3 * Math.sin(t * 4 + i); });
    naCamera(p, e.n19, 0, 0.84, 0.30, volta((t - 47.05) / 0.4), 0.4 * (1 - s2(t, 47, 47.9)) - 0.1); } },
  { t: 48.6, nome: "8f freia, vira, acelera", passa: chic(1, true), amostras: 10, faz: (p, _k, t) => { // plano-sequência: sobe da nuca, vira para a frente na freada, volta para trás na retomada
    const s = naCurva(p, t), z = U.zona.value, a = (x: number) => s2(t, x, x + 0.25);
    z[0].set(1922, 1994, 1, a(52.45) * (1 - s2(t, 55.6, 56.2))); z[1].set(1994, 2050, 2, a(53.35) * (1 - s2(t, 56.4, 57))); z[2].set(2050, 2150, 3, a(54.35) * (1 - s2(t, 57.2, 57.8)));
    if (t > 55.5) z[0].set(2166, 2200, 1, a(55.7)); if (t > 56.6) { z[1].set(2200, 2250, 2, a(56.7)); z[2].set(2250, 2330, 3, a(57.4)); }
    p.e.velo = 0.03; polar(p, s, 0, kf(t, [[48.5, { ang: 0, r: 6.6, h: 2.3, olha: 9, oh: 0.6, fov: 64 }], [50.6, { ang: -22, r: 7.2, h: 1.7, olha: 6, oh: 0.8, fov: 62 }], [52.2, { ang: 26, r: 9.5, h: 4.4, olha: 9, oh: 0.3, fov: 60 }], [53.6, { ang: 44, r: 10.5, h: 5.2, olha: 6, oh: 0.3, fov: 58 }], [55.0, { ang: 14, r: 9.5, h: 4.0, olha: 10, oh: 0.4, fov: 60 }], [58.1, { ang: -8, r: 14, h: 7.2, olha: 14, oh: 0.3, fov: 60 }]]), { dentro: [p.carro], macio: 28 }); } },
  // ================================================================ o corpo
  { t: 58.06, nome: "9a camadas e suor", passa: iris(0.5), faz: (p, k, t) => {
    lugar(p, "tecido", "estudio", k, [[0, [3.2, 2.3, 2.9], [0, 0.95, 0], 46], [2.6, [1.5, 1.75, 4.0], [-0.05, 1.12, 0], 46], [4.8, [0.5, 1.15, 3.0], [-0.1, 1.04, 0], 42], [6.9, [-0.7, 1.12, 2.7], [-0.1, 1.05, 0], 40]], 10);
    p.sala.anima.tecido(t, { abre: 0.08 + 0.92 * s2(t, 58.5, 60.6), sua: s2(t, 60.4, 62.6), m: 0.75 * s2(t, 62.2, 64.6), quente: 0.7 * s2(t, 58.4, 59.2) }); } },
  { t: 64.66, nome: "9b perde líquido, acumula calor", passa: faixa(1), faz: (p, k, t) => { lugar(p, "corpo", "estudio", k, [[0, [0.4, 1.2, 4.7], [0, 1.08, 0], 40], [3.1, [-0.5, 1.45, 3.9], [0, 1.26, 0], 40]]); p.sala.anima.corpo(t, mix(0.92, 0.42, s2(t, 65.2, 66.6)), s2(t, 66.3, 67.3), 0.35 - 0.22 * k); } },
  { t: 67.6, nome: "9c precisa continuar", passa: chic(-1), faz: (p, k, t) => {
    const s = carroEm(p, 2560, k, 0.8); ondula(p.carro, s, 0.6); p.carro.dono!.userData.ajuste.suor.value = 0.8; p.carro.casco!.userData.calor.value = 0.35;
    const c = K(k, [[0, [1.15, 1.17, -1.80], [0, 0.82, -0.1], 34], [1.4, [0.95, 1.22, -1.65], [0, 0.82, -0.12], 33], [3.0, [-0.62, 1.55, -0.95], [0.0, 0.70, -0.36], 44]]); noCarro(p, c.de, c.para, c.fov); void t; } },
  { t: 70.48, nome: "9d rente ao muro", passa: chic(1), faz: (p, k, t) => {
    const e = extras(p), vao = (u: number) => mix(3.0, 0.42, sm(u / 1.9)), s = rente(p, k, 2262, vao); muro(p, M0, M1).malha.visible = true; U.muros.value.set(s - 60, s - 10 + 90 * s2(t, 72.4, 73.2), 0.9 * s2(t, 72.35, 72.6), 0); p.e.velo = 0.03;
    const g = p.carro.g, c = K(k, [[0, [-3.4, 2.0, 7.2], [0.4, 0.5, -3], 52], [2.1, [0.2, 1.05, 5.8], [1.05, 0.55, -2], 50], [4.4, [0.55, 0.66, 5.1], [1.1, 0.55, -1.5], 48]]); noCarro(p, c.de, c.para, c.fov);
    const u = s2(t, 71.5, 71.9); if (u > 0) { const x0 = 0.98, x1 = x0 + vao(k); e.cota.visible = true; e.cota.position.copy(g.localToWorld(new V3((x0 + x1) / 2, 0.42, 1.6))); e.cota.quaternion.copy(g.quaternion); e.barra.scale.x = Math.max(0.01, (x1 - x0) * u); e.tr[0].position.x = (-(x1 - x0) / 2) * u; e.tr[1].position.x = ((x1 - x0) / 2) * u; } } },
  // ================================================================ a preparação
  { t: 74.82, nome: "10a corrida no calor", passa: iris(0.55), amostras: 10, faz: (p, k) => correrNaRua(p, k) },
  { t: 81.6, nome: "10b hidratação", passa: chic(1), faz: (p, k, t) => {
    const e = extras(p), q = e.corredor, o = p.d.em(RUA + 60, 2.5), c = p.d.naLinha(RUA + 60); U.dia.value = 1; U.janelas.value = 0.4; p.e.tom = [1.14, 1.02, 0.84]; neutro(q); q.visible = true; q.position.copy(o); q.rotation.set(0, Math.atan2(c.tx, c.tz), 0); q.userData.ajuste.suor.value = 0.85; const u = s2(k, 0.05, 0.5), j = q.userData.juntas; j.pescoco.rotation.x = 0.30 * u; j.coluna.rotation.x = 0.04 + 0.02 * Math.sin(t * 6); q.updateMatrixWorld(true);
    const boca = j.pescoco.localToWorld(new V3(0, 0.106, -0.118)), dir = new V3(-0.25, mix(-0.2, 0.62, u), 0.75).normalize().applyQuaternion(q.quaternion), base = boca.clone().addScaledVector(dir, 0.232).add(new V3(0, -0.28 * (1 - u), 0)); e.garrafa.visible = true; e.garrafa.position.copy(base); e.garrafa.quaternion.setFromUnitVectors(new V3(0, 1, 0), dir.clone().negate()); e.agua.scale.y = mix(0.15, 0.07, s2(k, 0.5, 1.5));
    alcancar(q, "D", base.clone().addScaledVector(dir, -0.10).add(new V3(-0.055, -0.035, 0).applyQuaternion(q.quaternion)), new V3(0.9, -0.6, 0.1));
    const cam = q.localToWorld(new V3(0.85 - 0.2 * k, 1.66, 1.35 - 0.1 * k)), al = q.localToWorld(new V3(-0.03, 1.68, 0.10)); filma(p, cam, al, 40, { perto: 0.05 }); p.e.focoCarro = o.clone(); p.e.lente = [cam.distanceTo(al), 10]; p.e.molhado = 0.15; p.e.foco = o; } },
  { t: 83.08, nome: "10c esforço no calor", passa: faixa(-1), faz: (p, k, t) => { lugar(p, "academia", "quente", k, [[0, [-3.1, 1.25, 3.2], [0.15, 0.85, 0.15], 46], [1.6, [-2.1, 0.85, 3.4], [0.2, 0.85, 0.2], 46], [3.2, [-0.6, 1.35, 3.5], [0.25, 1.0, 0.15], 44]], 8); p.sala.anima.bicicleta(k + 1); void t; } },
  { t: 86.24, nome: "10d sauna", passa: iris(0.5), faz: (p, k) => { lugar(p, "sauna", "madeira", k, [[0, [1.6, 1.8, 3.9], [-0.5, 0.95, -0.9], 50], [2.6, [0.7, 1.5, 2.8], [-0.6, 1.2, -1.0], 48], [4.6, [-0.4, 1.45, 1.9], [-0.45, 1.42, -1.1], 48], [6.1, [-1.2, 1.5, 1.45], [-0.4, 1.50, -1.1], 47]], 6); p.sala.anima.sauna(k); } },
  { t: 92.28, nome: "10e toalha gelada", passa: faixa(1), faz: (p, k, t) => { lugar(p, "gelo", "frio", k, [[0, [0.95, 1.3, 2.7], [0, 0.95, -0.3], 42], [2.3, [0.35, 1.35, 1.9], [0, 1.08, -0.3], 42]], 8); p.sala.anima.toalha(t, k - 0.9); } },
  { t: 94.54, nome: "10f banho de gelo", passa: chic(1, true), faz: (p, k, t) => { lugar(p, "gelo", "frio", k, [[0, [1.5, 2.2, 3.0], [0, 0.72, 0], 46], [2.7, [0.5, 1.75, 2.6], [0, 0.85, 0], 44]], 6); p.sala.anima.banho(t, k); } },
  // ================================================================ 2025
  { t: 97.14, nome: "11 um passo além", passa: iris(0.5), faz: (p, k, t) => { const e = extras(p); lugar(p, "bancada", "claro", k, [[0, [0.9, 1.9, 4.2], [0.12, 1.40, 0], 42], [1.6, [0.35, 1.7, 3.8], [0.1, 1.42, 0], 42], [3.9, [-0.55, 1.42, 2.1], [-0.33, 1.28, 0], 40]], 8); p.sala.anima.bancada(t, 0); naSala(p, e.n2025(p)); const u = volta((t - 97.82) / 0.45); const o = e.n2025(p); o.visible = u > 0.01; o.position.set(0.1, 2.80 + 0.9 * s2(t, 99.1, 99.9), -1.0); o.rotation.set(0, 0.35 * (1 - s2(t, 97.8, 98.8)), 0); o.scale.setScalar(Math.max(0.001, 0.38 * u)); } },
  { t: 100.92, nome: "12a comunicado", passa: faixa(-1), faz: (p, k, t) => { lugar(p, "papel", "estudio", k, [[0, [2.4, 2.0, 4.4], [0, 1.45, 0], 38], [2.6, [-0.7, 1.65, 3.9], [0, 1.45, 0], 38], [4.2, [0.1, 1.25, 3.1], [0, 1.17, 0], 38], [6.0, [0.65, 1.15, 2.95], [0, 1.17, 0], 38]]); p.sala.anima.papel(t, s2(t, 104.1, 105.3)); } },
  { t: 106.8, nome: "12b acima de 31 graus", passa: chic(1), faz: (p, k, t) => { lugar(p, "previsao", "estudio", k, [[0, [1.1, 0.9, 3.6], [-0.1, 0.7, 0], 44], [2.4, [0.6, 1.65, 4.0], [0, 1.15, 0], 44], [4.9, [-0.45, 1.95, 3.9], [0, 1.35, 0], 42]]); p.sala.anima.previsao(t, kf(t, [[106.8, { u: 0.06 }], [108.6, { u: 0.48 }], [109.5, { u: 0.72 }], [111.6, { u: 1 }]]).u, (t - 109.40) / 0.4); } },
  { t: 111.56, nome: "13 instalam no carro", passa: faixa(1), amostras: 10, faz: (p, k, t) => {
    lugar(p, "box", "garagem", k, [[0, [1.9, 2.4, 6.1], [0, 1.0, 0], 52], [2.6, [0.9, 2.4, 5.2], [-0.1, 0.9, 0], 48], [4.9, [0.5, 2.35, 4.2], [0, 0.78, 0], 45]]); carroNaSala(p, "box", Math.PI); p.sala.anima.box(t, clamp((k - 0.9) / 1.9)); const f = s2(k, 0.5, 1.3); p.carro.u.fantasma.value = f > 0 ? mix(0.95, 0.30, f) : 0; p.carro.u.corFantasma.value.set("#8fb8ff"); } },
  { t: 116.44, nome: "14a colete, bomba, reservatório", passa: iris(0.5), faz: (p, k, t) => {
    lugar(p, "bancada", "claro", k, [[0, [-0.95, 1.55, 2.0], [-0.34, 1.30, 0], 40], [2.2, [-0.45, 1.35, 1.35], [-0.34, 1.24, 0], 40], [3.9, [0.25, 1.35, 1.75], [0.15, 1.05, 0.05], 42], [5.8, [0.75, 1.42, 1.85], [0.38, 1.05, 0.05], 42]], 10); p.sala.anima.bancada(t, s2(t, 120.4, 121.4), s2(t, 118.7, 120.3)); } },
  { t: 122.16, nome: "14b tubos junto ao corpo", passa: chic(-1), faz: (p, k, t) => {
    if (t < 123.14) { lugar(p, "bancada", "claro", k, [[0, [-0.75, 1.30, 0.62], [-0.40, 1.20, 0.08], 36], [1, [-0.35, 1.24, 0.55], [-0.36, 1.18, 0.08], 36]], 16); p.sala.anima.bancada(t, 1); }
    else { const u = t - 123.14; lugar(p, "tecido", "estudio", u, [[0, [1.5, 1.5, 3.3], [0, 0.78, 0], 40], [1.2, [1.1, 1.25, 2.9], [0, 0.72, 0], 40]], 8); FLUXO.value = 1; p.sala.anima.tecido(t, { abre: 0, tubos: 0.5 + 0.5 * s2(u, -0.1, 0.45), quente: 0.9 }); } } },
  { t: 124.32, nome: "14c o cockpit continua quente", passa: iris(0.45), amostras: 10, faz: (p, k, t) => { carroEm(p, 1300, k, 0.6); radiografia(p, p.carro, t, { fant: 0.24, calor: 0.85 + 0.15 * Math.sin(k * 3.2) }); const c = K(k, [[0, [3.4, 1.9, -3.6], [0, 0.6, -0.3], 48], [2.4, [2.3, 1.7, -2.6], [0, 0.66, -0.3], 46]]); noCarro(p, c.de, c.para, c.fov); } },
  { t: 126.7, nome: "14d o colete no piloto", passa: faixa(1), faz: (p, k, t) => { lugar(p, "vestiario", "claro", k, [[0, [0.9, 1.4, 2.6], [0, 1.40, 0], 46], [1.4, [0.2, 1.32, 2.0], [0, 1.46, 0], 48], [2.8, [-0.35, 1.3, 2.6], [0, 1.40, 0], 45]], 12); p.sala.anima.vestir(t, { v: 1.02 * s2(t, 128.1, 129.3), z: 0, col: clamp((t - 126.75) / 0.55), olha: 0.6 }); } },
  { t: 129.4, nome: "14e dentro do carro", passa: fusao(0.35), amostras: 10, faz: (p, k, t) => { carroEm(p, 1300, k + 5, 0.6); TEMPO.value = t; FLUXO.value = 1; radiografia(p, p.carro, t, { fant: 0.24, calor: 0.7, frio: s2(k, 0.1, 0.7), colete: true }); const c = K(k, [[0, [2.0, 1.6, -2.4], [0, 0.66, -0.3], 44], [1.9, [1.25, 1.5, -2.2], [0, 0.66, -0.3], 42]]); noCarro(p, c.de, c.para, c.fov); } },
  { t: 131.22, nome: "15a um desafio diferente", passa: chic(1), amostras: 10, faz: (p, k) => { const s = carroEm(p, 3935, k, 0.8); polar(p, s, 0, kf(k, [[0, { ang: -152, r: 8.2, h: 1.3, olha: 0, oh: 1.0, fov: 56 }], [3.2, { ang: -118, r: 7.9, h: 2.0, olha: 0, oh: 1.8, fov: 60 }]]), { dentro: [p.carro] }); } },
  { t: 134.32, nome: "15b da asa ao cockpit", passa: faixa(-1), faz: (p, k, t) => { // plano-sequência: a tecnologia (asa, lateral) e, no fim, quem está dentro
    lugar(p, "box", "garagem", k, [[0, [1.6, 0.75, 5.2], [-0.1, 0.45, 2.4], 46], [2.2, [3.1, 1.0, 3.7], [0, 0.6, 1.0], 48], [4.0, [2.6, 1.6, 2.5], [0, 0.75, 0.3], 46], [7.4, [0.62, 1.40, 1.72], [0, 0.88, 0.08], 38]], 5); carroNaSala(p, "box", Math.PI); p.sala.anima.box(t, -1, true); p.carro.casco!.userData.corre.value = 0.2 * t; p.carro.casco!.rotation.y = 0.32 * s2(t, 139.0, 140.2); } },
  // ================================================================ duas horas sem perder a precisão
  { t: 141.62, nome: "16a Marina Bay", passa: chic(-1), amostras: 10, faz: (p, k) => { const s = carroEm(p, 3130, k, 0.72); polar(p, s, 0, kf(k, [[0, { ang: 4, r: 30, h: 17, olha: 18, oh: 1, fov: 58 }], [2.8, { ang: 18, r: 10.5, h: 3.2, olha: 5, oh: 0.9, fov: 58 }]]), { livre: true, dentro: k > 1 ? [p.carro] : undefined }); } },
  { t: 144.4, nome: "16b muros", passa: chic(1), faz: (p, k) => { const s = rente(p, k, 2420, () => 0.5); muro(p, M0, M1).malha.visible = true; U.muros.value.set(s - 30, s + 110, 0.9, 0); p.e.velo = 0.04; const c = K(k, [[0, [-1.0, 1.2, 6.2], [1.0, 0.6, -3], 56], [0.9, [-0.5, 1.0, 5.6], [1.0, 0.6, -3], 56]]); noCarro(p, c.de, c.para, c.fov); } },
  { t: 145.22, nome: "16c curvas", passa: chic(-1), faz: (p, k) => { const s = carroEm(p, 2768, k, 1.0); ondula(p.carro, s, 0.5); noCarro(p, [0, 1.42, 0.9], [0, 0.5, -6], 72); p.e.velo = 0.05; } },
  { t: 145.94, nome: "16d adversários", passa: chic(1), faz: (p, k) => {
    const s = carroEm(p, 210, k, 0.8, 1.7); carroEm(p, 206.5, k, 0.84, -1.7, p.claro); p.e.focoCarro = alto(p, s - 2, 0, 0); p.e.raioCarro = 11; polar(p, s - 1.5, 0, kf(k, [[0, { ang: 168, r: 10.5, h: 1.5, olha: 0, oh: 0.6, fov: 50 }], [1.1, { ang: 158, r: 9.6, h: 1.1, olha: 0, oh: 0.6, fov: 50 }]]), { dentro: [p.carro, p.claro] }); } },
  { t: 146.88, nome: "16e quase duas horas", passa: chic(-1), faz: (p, k, t) => {
    const s = carroEm(p, 3330, k, 0.8); ondula(p.carro, s, 0.7); p.carro.dono!.userData.ajuste.suor.value = 0.9; p.carro.casco!.userData.calor.value = 0.5 * s2(t, 149.3, 149.9); const c = K(k, [[0, [-1.25, 1.14, -2.0], [0, 0.80, -0.12], 38], [2.0, [-0.95, 1.18, -1.65], [0, 0.82, -0.1], 33], [3.8, [0.95, 1.62, -1.0], [0, 0.72, -0.40], 44]]); noCarro(p, c.de, c.para, c.fov); } },
  { t: 150.56, nome: "16f precisão", passa: chic(1), faz: (p, k, t) => { const s = carroEm(p, 700, k, 0.72); p.v.fita.visible = true; U.fita.value.set(s + 1.2, s + 1.2 + 95 * s2(t, 150.6, 151.8), 0.09, 0.05); polar(p, s, 0, kf(k, [[0, { ang: -20, r: 8.5, h: 3.4, olha: 9, oh: 0.3, fov: 60 }], [1.8, { ang: 12, r: 8.0, h: 2.4, olha: 9, oh: 0.4, fov: 60 }]]), { dentro: [p.carro] }); } },
  // ================================================================ a última volta: ao lado do carro, até o piloto, e sobe sobre Marina Bay
  { t: 152.34, nome: "17 última volta", passa: fusao(0.4), amostras: 10, faz: (p, k) => {
    const s = carroEm(p, 4842, k, 0.52); p.e.molhado = 0.8; const g = p.carro.g; g.updateMatrixWorld(true);
    const c = K(k, [[0, [-9.2, 1.0, -1.2], [0, 1.05, 0.2], 64], [2.3, [-7.2, 1.2, -4.0], [0, 0.95, -0.1], 58], [4.8, [-1.35, 1.2, -1.75], [0, 0.80, -0.1], 42], [5.7, [-1.45, 1.3, -2.0], [0, 0.80, -0.1], 42], [7.3, [-3.2, 5.0, -13], [0, 1.6, 1], 50], [9.0, [-4.2, 10.5, -23], [0, 3.6, 9], 54]]), a = g.localToWorld(new V3(...c.de)), b = g.localToWorld(new V3(...c.para));
    filma(p, a, b, c.fov, { perto: 0.2 }); vista(p, g.position.clone(), mix(140, 300, s2(k, 5.5, 8)), 0.8); U.festa.value = 1; p.v.fita.visible = k > 5.4; U.fita.value.set(s - 420 * s2(k, 5.5, 8.2), s - 3.2, 0.5, 0.06); } },
];

function naSala(p: Palco, o: THREE.Object3D) { if (o.parent !== p.sala.cena) p.sala.cena.add(o); }
/** Fim de tarde, asfalto quente: o piloto e um parceiro correm no próprio circuito; a câmera sai do tênis e termina de frente. */
function correrNaRua(p: Palco, k: number) {
  const e = extras(p), v = 3.9, s = RUA + v * k, c = p.d.naLinha(s), giro = Math.atan2(c.tx, c.tz); U.dia.value = 1; U.janelas.value = 0.4; p.e.tom = [1.14, 1.02, 0.84]; p.e.molhado = 0.12;
  [[e.corredor, 1.6, 0, 1.36], [e.parceiro, 3.0, 1.5, 1.42]].forEach((x, i) => { const [q, d, atras, cad] = x as [typeof e.corredor, number, number, number]; const o = p.d.em(s - atras, d); correr(q, k * cad + i * 0.23, 0.9); q.visible = true; q.position.copy(o); q.rotation.set(0, giro, 0); q.userData.ajuste.suor.value = clamp(0.35 + k * 0.07); });
  const o = p.d.em(s, 2.0), la = new V3(-c.tz, 0, c.tx), fr = new V3(c.tx, 0, c.tz), q = kf(k, [[0, { f: 3.4, l: -0.9, h: 0.38, y: 0.75, v: 46 }], [2.2, { f: 4.2, l: -1.9, h: 0.8, y: 1.05, v: 46 }], [4.4, { f: 4.4, l: -1.0, h: 1.25, y: 1.05, v: 46 }], [6.9, { f: 4.0, l: 0.9, h: 1.6, y: 1.12, v: 46 }]]);
  const pos = o.clone().addScaledVector(fr, q.f).addScaledVector(la, q.l), al = o.clone(); pos.y += q.h; al.y += q.y; filma(p, pos, al, q.v, { perto: 0.05 }); p.e.foco = o.clone(); p.e.focoCarro = o.clone(); p.e.raioCarro = 5;
}
