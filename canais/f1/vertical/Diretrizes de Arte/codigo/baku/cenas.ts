// As tomadas, na ordem da narração. Cada corte cai numa palavra (ver tempos_voz.json); dentro da tomada, `k` = segundos desde o
// corte e `t` = segundo do vídeo. A cidade mora em mundo.ts, os carros em carros.ts, letreiros e fiscais em extras.ts.
import * as THREE from "three";
import { SOL, type Palco } from "./palco";
import { U } from "./mundo";
import { assentarLivre, type Ficha } from "./carros";
import { balanca, corrida, extras, fiscal, naCamera, noAsfalto, noMar, pais, vacuo } from "./extras";
import { anda, cabe, clamp, corre, filma, kf, mix, polar, rumoMacio, s2, sm, veloc } from "./rig";
import { rastro } from "./volumes";

/** Como a tomada entra: `faixa` e `iris` abrem uma janela sobre a anterior (`av` = avanço próprio, para a tela dividida), `fusao` mistura, `chicote` escorre a câmera. */
export type Passa = { tipo: "iris" | "faixa" | "fusao" | "chicote" | "clarao"; dur: number; lado?: 1 | -1; alto?: boolean; av?: (k: number) => number };
export type Tomada = { t: number; nome: string; faz: (p: Palco, k: number, t: number) => void; amostras?: number; passa?: Passa };
const V3 = THREE.Vector3;
type P3 = [number, number, number];
type Chave = [number, P3, P3, number];
type Metros = [number, { s: number }][];
const chic = (lado: 1 | -1 = 1, alto = false): Passa => ({ tipo: "chicote", dur: 0.24, lado, alto }), fusao = (dur = 0.4): Passa => ({ tipo: "fusao", dur });
const salta = (x: number) => { const k = clamp(x), c = 1.70158; return 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2; };
const VOLTA = 5955.3;

// ---------------------------------------------------------------- ajudas
/** Carro andando desde o metro s0; devolve o metro. */
function carroEm(p: Palco, s0: number, k: number, fator = 1, lado: number | ((k: number) => number) = 0, f: Ficha = p.carro) {
  const s = corre(p.d, s0, k, fator); anda(p, f, s, veloc(p.d, s0, k, fator), lado, k); if (f === p.carro) U.sCarro.value = s % VOLTA; return s;
}
/** Carro num metro dado por uma função do tempo (freada, curva lenta); a roda gira com a velocidade de verdade. */
function carroNo(p: Palco, metro: (t: number) => number, t: number, lado: number | ((t: number) => number) = 0, f: Ficha = p.carro, extra: { giro?: number; esterco?: number } = {}) {
  const s = metro(t), v = Math.max(0, (metro(t + 0.02) - metro(t - 0.02)) / 0.04); anda(p, f, s, Math.min(v, 90), typeof lado === "number" ? lado : (k) => lado(k), t, extra); if (f === p.carro) U.sCarro.value = s % VOLTA; return { s, v };
}
const por = (c: Metros) => (t: number) => kf(t, c).s;
const K = (k: number, c: Chave[]) => { const o = kf(k, c.map(([t, a, b, f]) => [t, { ax: a[0], ay: a[1], az: a[2], bx: b[0], by: b[1], bz: b[2], f }] as [number, Record<string, number>])); return { de: new V3(o.ax, o.ay, o.az), para: new V3(o.bx, o.by, o.bz), fov: o.f }; };
/** Câmera presa ao carro: pontos no espaço dele (frente = -z, direita = +x). */
function noCarro(p: Palco, k: number, c: Chave[], f: Ficha = p.carro, o: { perto?: number; rolar?: number; dentro?: Ficha[] } = {}) { f.g.updateMatrixWorld(true); const q = K(k, c); filma(p, f.g.localToWorld(q.de), f.g.localToWorld(q.para), q.fov, { perto: 0.05, ...o }); }
/** Câmera livre por chaves no mundo. */
const livre = (p: Palco, k: number, c: Chave[], perto = 1) => { const q = K(k, c); filma(p, q.de, q.para, q.fov, { perto }); };
const vista = (p: Palco, foco: THREE.Vector3, raio: number, dens = 0.45, nuvens = true) => { p.e.foco = foco; p.e.raioSombra = raio; p.e.dens = dens; p.e.nuvens = nuvens; };
/** Ponto do mundo no metro `s`, `d` metros à direita e `h` acima do chão. */
function vai(p: Palco, s: number, d: number, h: number): P3 { const q = p.d.naLinha(s), x = q.x - q.tz * d, z = q.z + q.tx * d; return [x, (Math.abs(d) < 28 ? p.d.piso(s, d) : p.d.altura(x, z)) + h, z]; }
/** Câmera que corre pela própria pista, `ds` metros à frente (ou atrás) do carro: cabe no corredor sem encostar em parede. */
function naPista(p: Palco, s: number, k: number, c: [number, { ds: number; d: number; h: number; ao: number; ah: number; fov: number }][], perto = 0.1, ad = 0) {
  const o = kf(k, c), m = s + o.ds, a = new V3(); let w = 0; for (let i = -5; i <= 5; i++) { const g = Math.exp(-((i / 2.6) ** 2)), q = p.d.em(m + i * 0.8, cabe(p.d, m + i * 0.8, o.d, -0.45)); a.addScaledVector(q, g); w += g; } a.divideScalar(w); a.y += o.h;
  const b = p.d.em(s + o.ao, ad); b.y += o.ah; filma(p, a, b, o.fov, { perto });
}
/** Aparência de arquivo: menos cor, grão, tom quente. */
const arquivo = (p: Palco, f: number) => Object.assign(p.e, { epoca: 0.62 * f, grao: 0.8 * f, desbota: 0.42 * f, tom: [mix(1, 1.18, f), mix(1, 1.13, f), mix(1, 1.04, f)] as [number, number, number] });
/** Geração anterior do carro: sem halo e, em 2016, mais estreita. */
const semHalo = (f: Ficha, larg = 1) => { if (f.halo) f.halo.visible = false; f.g.scale.x = larg; f.g.updateMatrixWorld(true); f.u.inv.value.copy(f.g.matrixWorld).invert(); };
/** Vários carros em fila; `lista` = [ficha, metros atrás do primeiro, lado]. Devolve o metro do primeiro e centra a sombra neles. */
function pelotao(p: Palco, s: number, v: number, lista: [Ficha, number, number][], raio: number) {
  const c = new V3(); for (const [f, atras, lado] of lista) { anda(p, f, s - atras, v, lado); c.add(f.g.position); } c.divideScalar(lista.length); p.e.foco = c.clone(); p.e.focoCarro = c; p.e.raioCarro = raio; return s;
}
const pedra = (p: Palco, raio = 150) => { p.e.luz = SOL.PEDRA; p.e.raioSombra = raio; };

// ---------------------------------------------------------------- metros por tempo
const RETA: Metros = [[45.32, { s: 4990 }], [48.42, { s: 5270 }], [51.42, { s: 5560 }], [54.9, { s: 5905 }], [56.4, { s: 6047 }], [57.5, { s: 6126 }], [58.5, { s: 6163 }], [59.6, { s: 6192 }], [61.7, { s: 6268 }]];
const sLider = por(RETA), sHeroi = (t: number) => sLider(t) - kf(t, [[45.3, { g: 34 }], [48.4, { g: 27 }], [51.4, { g: 17 }], [54.4, { g: 8.6 }], [55.6, { g: 6.6 }], [57.0, { g: 2.2 }], [58.4, { g: 0.6 }], [61.7, { g: 0.2 }]]).g;
const dLider = (t: number) => kf(t, [[45, { d: -1 }], [48.4, { d: -4.4 }], [51.0, { d: -4.2 }], [52.4, { d: -1.6 }], [55.2, { d: 0.6 }], [56.8, { d: 1.6 }], [58.3, { d: 3.3 }], [59.6, { d: 3.4 }], [61.7, { d: 2.4 }]]).d, dHeroi = (t: number) => kf(t, [[45, { d: -1 }], [48.4, { d: -4.4 }], [51.0, { d: -4.2 }], [52.4, { d: -1.6 }], [54.7, { d: 0.0 }], [56.0, { d: -1.9 }], [57.6, { d: -1.2 }], [58.4, { d: 0.0 }], [61.7, { d: -0.6 }]]).d;
const sEntra = por([[6.9, { s: 2566 }], [8.6, { s: 2620 }], [9.6, { s: 2642 }], [10.44, { s: 2656 }], [12.2, { s: 2688 }], [14.4, { s: 2737 }]]);
const sSobe = por([[65.1, { s: 2478 }], [67.0, { s: 2560 }], [68.6, { s: 2614 }], [70.0, { s: 2642 }], [71.5, { s: 2668 }], [73.4, { s: 2704 }], [75.8, { s: 2762 }]]);
const sSai = por([[102.4, { s: 2788 }], [103.6, { s: 2822 }], [105.7, { s: 2938 }]]);
const sAlto = por([[105.6, { s: 3225 }], [107.0, { s: 3350 }], [108.4, { s: 3500 }], [109.2, { s: 3578 }], [109.8, { s: 3616 }], [110.3, { s: 3638 }]]);
const ESCAPE = 1404; // daqui o carro segue reto, para dentro da área de escape da curva 3
const sFalha = (t: number) => kf(t, [[125.2, { m: 1262 }], [126.4, { m: 1360 }], [127.4, { m: 1424 }], [128.4, { m: 1458 }], [129.4, { m: 1475 }], [130.4, { m: 1479 }], [131.2, { m: 1479.5 }]]).m;
function noEscape(p: Palco, t: number) {
  const m = sFalha(t), v = (sFalha(t + 0.02) - sFalha(t - 0.02)) / 0.04; if (m < ESCAPE) { anda(p, p.carro, m, v * (t > 126.5 ? 0.25 : 1), 0); U.sCarro.value = m; return m; }
  const q = p.d.naLinha(ESCAPE), k = m - ESCAPE; assentarLivre(p.d, p.carro, { x: q.x + q.tx * k, z: q.z + q.tz * k, tx: q.tx, tz: q.tz, metros: m, v: t < 128.2 ? v * 0.25 : v, esterco: -0.18 * s2(t, 126.8, 127.4) }); p.e.foco ??= p.carro.g.position.clone(); U.sCarro.value = m; return m;
}
/** Ponto do mundo em relação ao carro parado: `f` à frente, `l` à direita. */
const doParado = (p: Palco, f: number, l: number, h = 0) => { const q = p.d.naLinha(ESCAPE), m = 1479.5 - ESCAPE, x = q.x + q.tx * (m + f) - q.tz * l, z = q.z + q.tz * (m + f) + q.tx * l; return new V3(x, p.d.altura(x, z) + h, z); };

export const TOMADAS: Tomada[] = [
  // ================================================================ abertura à noite: a baía, o traçado aceso, o mergulho
  { t: 0, nome: "1 abertura noturna", amostras: 10, faz: (p, k) => {
    p.e.hora = 2; const s = carroEm(p, 4935, k, 0.92, -2.6), e = extras(p), m = sm((k - 1.5) / 1.65), g = p.carro.g.position, c = rumoMacio(p.d, s), a = (150 * Math.PI) / 180, r = 10;
    const fim = new V3(g.x + (-c.tx * Math.cos(a) - c.tz * Math.sin(a)) * r, g.y + 2.5, g.z + (-c.tz * Math.cos(a) + c.tx * Math.sin(a)) * r), ini = new V3(1230 - 105 * k, 345 - 16 * k, 325 - 12 * k), pos = ini.lerp(fim, m); pos.y += 24 * Math.sin(Math.PI * m) * m + 19 * (1 - Math.exp(-(1 - m) * 48));
    filma(p, pos, new V3(-620, 40, 222).lerp(g.clone().setY(g.y + 0.9), sm((k - 1.72) / 1.18)), mix(60, 56, m), { perto: 0.3 }); p.e.foco = g.clone(); p.e.focoCarro = g.clone(); p.e.raioSombra = 260; p.e.dens = mix(0.45, 0.9, m);
    const onde = new V3(395, 0, 275), rumo = 1.42, some = 1 - clamp((k - 1.55) / 0.25) ** 2; /* o título mergulha no mar antes de a câmera passar por ele */ noMar(p, e.baku, onde, 142, 100, salta((k + 0.35) / 0.5) * some, rumo); pais(p, onde, 142, 100, salta((k + 0.35) / 0.5) * some, rumo); noMar(p, e.s1, onde, 66, 33, salta((k - 0.6) / 0.35) * some, rumo); noMar(p, e.s2, onde, 22, 33, salta((k - 0.8) / 0.35) * some, rumo); } },
  { t: 3.2, nome: "2 a mais de 300", passa: fusao(0.45), amostras: 12, faz: (p, k) => {
    const s = carroEm(p, 5035, k, 1.08, -4.6); polar(p, s, -4.6, kf(k, [[0, { ang: 158, r: 9.4, h: 1.0, olha: 0, oh: 0.8, fov: 58 }], [1.6, { ang: 104, r: 9.8, h: 0.7, olha: 0, oh: 0.7, fov: 60 }], [3.8, { ang: 24, r: 8.0, h: 1.0, olha: 7, oh: 1.2, fov: 68 }]]), { dentro: [p.carro], perto: 0.1 }); p.e.velo = 0.05 + 0.02 * k; } },
  { t: 6.94, nome: "3 na mesma volta", passa: chic(1), faz: (p, k, t) => { pedra(p); const { s } = carroNo(p, sEntra, t); naPista(p, s, k, [[0, { ds: -9.5, d: -1.6, h: 2.3, ao: 9, ah: 2.6, fov: 62 }], [2.0, { ds: -9, d: 0, h: 2.0, ao: 10, ah: 3.6, fov: 64 }], [3.5, { ds: -8, d: 0.5, h: 1.7, ao: 8, ah: 2.6, fov: 64 }]]); } },
  { t: 10.44, nome: "4 trecho estreito", passa: chic(-1), amostras: 10, faz: (p, k, t) => { pedra(p); const { s } = carroNo(p, sEntra, t); naPista(p, s, k, [[0, { ds: 9.0, d: 0.8, h: 0.75, ao: 0, ah: 1.7, fov: 58 }], [2.2, { ds: 7.6, d: -0.4, h: 0.65, ao: 0, ah: 1.5, fov: 60 }], [3.9, { ds: 8.4, d: 0.5, h: 1.1, ao: 0, ah: 1.3, fov: 58 }]]); } },
  // ================================================================ essa é Baku: um voo só, da reta ao miolo antigo
  { t: 14.3, nome: "5 voo sobre a cidade", passa: fusao(0.4), amostras: 8, faz: (p, k) => {
    livre(p, k, [[0, [1480, 380, 330], [150, 0, -330], 56], [3.4, [1010, 200, -190], [120, 0, -330], 58], [5.6, vai(p, 5880, 38, 112), vai(p, 5400, 40, 0), 62], [8.0, vai(p, 5230, 45, 105), vai(p, 4800, 20, 0), 62], [9.6, [-370, 150, 190], [-820, 10, 70], 58], [11.8, [-545, 235, 520], [-860, 5, 40], 58]], 2);
    vista(p, new V3(0, 0, -100), 1350, 0.2); for (const [i, f] of [p.carro, p.branco, p.amarelo, p.marinho].entries()) carroEm(p, 5420 - i * 46, k * 0.8, 1, 0, f); p.e.foco = k < 7 ? new V3(300, 0, -300) : new V3(-600, 0, 100); p.e.raioSombra = 1150; p.e.focoCarro = p.carro.g.position.clone(); p.e.raioCarro = 160; } },
  // ================================================================ 2016 e 2017
  { t: 25.94, nome: "6a 2016", passa: chic(-1), faz: (p, k, t) => {
    arquivo(p, s2(t, 25.94, 27.3)); const s = corre(p.d, 5862, k, 0.50), v = veloc(p.d, 5862, k, 0.50); pelotao(p, s, v, [[p.amarelo, 0, -0.9], [p.branco, 13, 1.2], [p.marinho, 27, -0.6]], 28); for (const f of [p.amarelo, p.branco, p.marinho]) semHalo(f, 0.91); U.sCarro.value = s % VOLTA; U.festa.value = 0.35;
    livre(p, k, [[0, vai(p, 5985, 3.6, 1.2), vai(p, 5880, 0, 2.6), 26], [2.2, vai(p, 5996, 3.8, 1.4), vai(p, 5940, 0, 2.2), 36], [4.0, vai(p, 6010, 4.0, 1.7), vai(p, 5985, 0, 1.4), 54]], 0.2); naCamera(p, extras(p).n16, 0, 0.35, 0.5, salta((t - 28.62) / 0.4), 0.3 * (1 - s2(t, 28.6, 29.5)) - 0.08); } },
  { t: 29.88, nome: "6b Grande Prêmio da Europa", passa: chic(1), faz: (p, k) => {
    arquivo(p, 1); const s = corre(p.d, 640, k, 0.85), v = veloc(p.d, 640, k, 0.85); pelotao(p, s, v, [[p.amarelo, 0, -0.8], [p.branco, 9, 1.4], [p.marinho, 19, -0.4]], 22); for (const f of [p.amarelo, p.branco, p.marinho]) semHalo(f, 0.91);
    polar(p, s, 0, kf(k, [[0, { ang: -172, r: 13, h: 2.0, olha: -5, oh: 2.6, fov: 58 }], [2.6, { ang: -156, r: 15, h: 3.8, olha: -6, oh: 2.4, fov: 60 }]]), { macio: 30 }); } },
  { t: 32.4, nome: "7 2017 e hoje", passa: chic(-1), amostras: 10, faz: (p, k, t) => { // o carro de 2017 vira o de hoje no mesmo quadro
    arquivo(p, 1 - s2(t, 33.7, 35.2)); const s = corre(p.d, 5130, k, 0.95), v = veloc(p.d, 5130, k, 0.95), w = s2(t, 33.78, 34.7), z = mix(-3, 3, w); anda(p, p.amarelo, s, v, -4.4); semHalo(p.amarelo); anda(p, p.carro, s, v, -4.4); U.sCarro.value = s;
    if (w <= 0) p.carro.g.visible = false; else if (w >= 1) p.amarelo.g.visible = false; else { for (const u of [p.amarelo.u, p.amarelo.uP!]) u.corte.value.set(z, -1); for (const u of [p.carro.u, p.carro.uP!]) u.corte.value.set(z, 1); }
    polar(p, s, -4.4, kf(k, [[0, { ang: 132, r: 9.6, h: 1.5, olha: 0, oh: 1.1, fov: 56 }], [1.7, { ang: 92, r: 9.8, h: 1.1, olha: 0, oh: 1.0, fov: 59 }], [3.5, { ang: 42, r: 8.2, h: 1.7, olha: 4, oh: 1.2, fov: 62 }]]), { dentro: [w < 0.5 ? p.amarelo : p.carro] });
    naCamera(p, extras(p).n17, 0, 0.38, 0.5, salta((t - 32.42) / 0.35) * (1 - s2(t, 33.55, 33.8)), 0.25 * (1 - s2(t, 32.4, 33.2)) - 0.06); } },
  // ================================================================ o traçado inteiro
  { t: 35.82, nome: "8 6,003 km e 20 curvas", passa: fusao(0.35), amostras: 7, faz: (p, k, t) => {
    const e = extras(p); for (const o of [e.km, e.cv]) { const [f, l] = o.material as unknown as THREE.MeshStandardMaterial[]; f.color.setRGB(0.55, 0.33, 0.01); f.emissiveIntensity = 0.3; l.color.setRGB(0.32, 0.13, 0); } /* sol de frente: sem estourar */ livre(p, k, [[0, [-1850, 560, 1080], [-900, 0, 220], 54], [2.2, [-1900, 1450, 1250], [-420, 0, 60], 54], [4.8, [-1420, 2050, 1000], [-170, 0, -40], 54]], 3); vista(p, new V3(-150, 0, -50), 1350, 0.08, false); U.fita.value.set(0, p.d.volta * sm((t - 35.6) / 3.7), mix(12, 17, s2(k, 0.5, 2.5)), 1);
    const troca = 1 - s2(t, 39.1, 39.4); naCamera(p, e.km, 0, 0.36, 0.76, salta((t - 36.84) / 0.4) * troca, 0.3 * (1 - s2(t, 36.8, 37.8)) - 0.05); naCamera(p, e.cv, 0, 0.36, 0.78, salta((t - 39.44) / 0.38), -0.3 * (1 - s2(t, 39.4, 40.2)) + 0.05); } },
  { t: 40.52, nome: "9a aberta", passa: chic(1, true), faz: (p, k) => { const s = carroEm(p, 5150, k, 1.05); polar(p, s, 0, kf(k, [[0, { ang: 14, r: 34, h: 19, olha: 26, oh: 0, fov: 58 }], [2.4, { ang: 6, r: 12, h: 4.0, olha: 16, oh: 1.0, fov: 62 }], [4.9, { ang: 0, r: 8.6, h: 2.1, olha: 11, oh: 1.7, fov: 64 }]]), { dentro: [p.carro], macio: 30 }); p.e.velo = 0.05; } },
  { t: 44.06, nome: "9b o contraste", passa: { tipo: "faixa", dur: 0.42, lado: 1 }, faz: (p, k) => { pedra(p); const s = carroNo(p, (x) => 2646 + 17 * (x - 44.06), 44.06 + k).s; naPista(p, s, k, [[0, { ds: -8.6, d: 0, h: 2.1, ao: 11, ah: 1.9, fov: 64 }], [1.3, { ds: -7.6, d: 0, h: 1.8, ao: 11, ah: 2.1, fov: 64 }]]); } },
  // ================================================================ a reta em plano contínuo: orla, vácuo, freada, lado a lado
  { t: 45.32, nome: "10 a reta da orla", passa: chic(-1, true), amostras: 10, faz: (p, _k, t) => {
    const l = carroNo(p, sLider, t, dLider, p.branco), h = carroNo(p, sHeroi, t, dHeroi), g = l.s - h.s; U.festa.value = 0.35; const meio = p.carro.g.position.clone().lerp(p.branco.g.position, 0.5); p.e.focoCarro = meio; p.e.raioCarro = 6 + g * 0.62; p.e.foco = meio.clone();
    const c = h.s + g * kf(t, [[45.3, { w: 0.5 }], [48.7, { w: 0.4 }], [50.0, { w: 0.03 }], [51.6, { w: 0.06 }], [55, { w: 0.4 }], [57, { w: 0.5 }]]).w;
    polar(p, c, dHeroi(t), kf(t, [[45.32, { ang: -34, r: 78, h: 44, olha: 26, oh: 0, fov: 58 }], [47.0, { ang: -14, r: 50, h: 21, olha: 20, oh: 0, fov: 58 }], [48.6, { ang: 19, r: 25, h: 6.5, olha: 10, oh: 0.8, fov: 58 }], [50.0, { ang: 70, r: 11.5, h: 1.6, olha: 1, oh: 1.0, fov: 62 }], [51.4, { ang: 40, r: 10.5, h: 1.6, olha: 6, oh: 1.0, fov: 62 }], [53.2, { ang: 4, r: 8.8, h: 1.9, olha: 13, oh: 1.0, fov: 62 }], [54.6, { ang: -14, r: 11, h: 3.4, olha: 14, oh: 0.6, fov: 61 }], [55.6, { ang: -78, r: 12, h: 4.0, olha: 0, oh: 0.3, fov: 64 }], [56.7, { ang: -156, r: 13, h: 4.4, olha: 0, oh: 0.6, fov: 60 }], [58.4, { ang: -176, r: 13, h: 4.8, olha: 0, oh: 0.5, fov: 58 }], [60.0, { ang: -186, r: 12, h: 4.0, olha: 0, oh: 0.6, fov: 58 }], [61.7, { ang: -180, r: 11, h: 3.2, olha: -1, oh: 0.9, fov: 60 }]]), { dentro: t < 47.4 ? undefined : t < 53.8 ? [p.carro] : [p.carro, p.branco], forca: t < 53.8 ? s2(t, 47.4, 48.4) * (1 - s2(t, 52.9, 53.75)) : s2(t, 53.8, 54.8), livre: t < 49, macio: 26, inclina: 0.6 });
    p.e.velo = 0.02 + 0.05 * clamp((l.v - 60) / 40); vacuo(p, l.s, dLider(t), h.s, dHeroi(t), s2(t, 51.0, 51.8) * (1 - s2(t, 54.6, 55.3)), t); } },
  // ================================================================ mais algumas curvas... e o aperto
  { t: 61.58, nome: "11a curva 2", passa: chic(1), faz: (p, k) => { const s = carroEm(p, 536, k, 0.95); polar(p, s, 0, { ang: 8 - 14 * k, r: 10, h: 2.6, olha: 8, oh: 0.9, fov: 60 }, { dentro: [p.carro] }); } },
  { t: 62.46, nome: "11b curva 4", passa: chic(-1), faz: (p, k) => { const s = carroEm(p, 1640, k, 0.95); polar(p, s, 0, { ang: 160 + 12 * k, r: 10, h: 2.6, olha: 0, oh: 0.9, fov: 60 }, { dentro: [p.carro] }); } },
  { t: 63.12, nome: "11c curva 7", passa: chic(1), faz: (p, k) => { const s = carroEm(p, 2415, k, 0.95); polar(p, s, 0, { ang: 14 - 12 * k, r: 9, h: 2.4, olha: 10, oh: 1.2, fov: 62 }, { dentro: [p.carro] }); } },
  { t: 64.14, nome: "12 vem o aperto", faz: (p, k, t) => { pedra(p); const s = carroNo(p, (x) => 2652 + 10.5 * (x - 64.14) + 2.5 * Math.max(0, x - 64.14) ** 2, t).s; const a = vai(p, 2670.5, 0.4, 0.42), b = p.d.em(s, 0); filma(p, new V3(...a), new V3(b.x, b.y + 1.5, b.z), 50, { perto: 0.05 }); } },
  { t: 65.1, nome: "13 chega à Cidade Velha", passa: chic(-1), amostras: 9, faz: (p, k, t) => { // plano-sequência: atrás do carro na subida, depois sobe e mostra as muralhas
    pedra(p, 260); const { s } = carroNo(p, sSobe, t); polar(p, s, 0, kf(k, [[0, { ang: 4, r: 8.8, h: 2.0, olha: 12, oh: 1.9, fov: 62 }], [2.2, { ang: 0, r: 10, h: 2.8, olha: 16, oh: 2.6, fov: 63 }], [3.7, { ang: -4, r: 24, h: 18, olha: 22, oh: 2, fov: 60 }], [5.2, { ang: -14, r: 40, h: 40, olha: 34, oh: 0, fov: 58 }], [6.4, { ang: -22, r: 46, h: 48, olha: 40, oh: 0, fov: 56 }]]), { livre: k > 2.6, macio: 34, dentro: k < 3 ? [p.carro] : undefined, forca: 1 - s2(k, 2.2, 3), inclina: 0.5 }); } },
  { t: 71.38, nome: "14 entre as curvas 8 e 10", passa: chic(1), faz: (p, k, t) => { pedra(p, 200); carroNo(p, sSobe, t); const o = kf(k, [[0, { s: 2722, d: -17, h: 23, f: 52 }], [2.2, { s: 2730, d: -14, h: 21, f: 54 }], [4.4, { s: 2744, d: -13, h: 21, f: 56 }]]), g = p.carro.g.position; filma(p, new V3(...vai(p, o.s, o.d, o.h)), g.clone().setY(g.y + 0.6), o.f, { perto: 0.5 }); } },
  { t: 75.7, nome: "15 7,6 metros", passa: chic(-1), amostras: 10, faz: (p, k, t) => { // o número deitado no asfalto vai de um muro ao outro; o carro, em escala, chega nele
    pedra(p, 120); const s = carroNo(p, por([[75.6, { s: 2662 }], [77.7, { s: 2672 }], [80.4, { s: 2676.6 }]]), t).s, [e, q] = p.d.folga(2684); naPista(p, 2684, k, [[0, { ds: 10.5, d: 0, h: 9.4, ao: -8, ah: 0.6, fov: 58 }], [2.2, { ds: 9.6, d: 0, h: 8.4, ao: -4.5, ah: 0.2, fov: 60 }], [4.6, { ds: 8.8, d: 0, h: 7.8, ao: -4.0, ah: 0.2, fov: 60 }]]); noAsfalto(p, extras(p).larg, 2682.6, (q - e) / 2 - 0.8, 5.8, salta((t - 77.74) / 0.4), 0.0); void s; } },
  { t: 80.24, nome: "16 pense nisso", passa: chic(1), amostras: 10, faz: (p, k, t) => { pedra(p, 120); const s = carroNo(p, (x) => 2652 + 11.5 * (x - 80.24), t).s; naPista(p, s, k, [[0, { ds: 6.6, d: -0.5, h: 0.5, ao: 0, ah: 1.5, fov: 60 }], [2.2, { ds: 6.0, d: 0.4, h: 0.45, ao: 0, ah: 1.3, fov: 62 }], [4.3, { ds: 6.8, d: 0, h: 0.6, ao: 0, ah: 1.2, fov: 60 }]], 0.05); } },
  { t: 84.48, nome: "17 entre barreiras e muralhas", passa: chic(-1), amostras: 10, faz: (p, k, t) => { pedra(p, 120); carroNo(p, (x) => 2674 + 11 * (x - 84.48), t, (x) => -0.1 + 0.55 * Math.exp(-(((x - 86.05) / 0.7) ** 2))); noCarro(p, k, [[0, [-1.42, 1.0, 3.5], [-1.32, 0.35, -1.2], 58], [2.0, [-1.45, 0.62, 3.0], [-1.28, 0.42, -2.4], 58], [3.7, [-1.45, 1.45, 4.6], [-0.35, 0.5, -3.4], 62]]); } },
  { t: 88.06, nome: "18 muito pouco espaço", passa: chic(1), faz: (p, k, t) => { pedra(p, 120); const s = carroNo(p, (x) => 2660 + 12.5 * (x - 88.06), t).s, c = p.d.em(s + 1.5, 0), m = rumoMacio(p.d, s, 14); filma(p, new V3(c.x - m.tx * 2.2, c.y + 14 - k * 0.8, c.z - m.tz * 2.2), new V3(c.x, c.y, c.z), 50, { perto: 0.3 }); } },
  // ================================================================ circuito de rua: barreiras, asfalto, margem
  { t: 90.54, nome: "19 não é só ali", passa: chic(-1), faz: (p, k) => { const s = carroEm(p, 1948, k, 0.95); polar(p, s, 0, kf(k, [[0, { ang: 18, r: 10, h: 3.0, olha: 9, oh: 0.9, fov: 61 }], [2.9, { ang: -10, r: 9, h: 2.2, olha: 10, oh: 1.0, fov: 62 }]]), { dentro: [p.carro] }); } },
  { t: 93.42, nome: "20 circuito de rua", passa: chic(1, true), faz: (p, k) => { const s = carroEm(p, 760, k, 0.7); polar(p, s, 0, kf(k, [[0, { ang: -172, r: 9, h: 1.4, olha: 0, oh: 1.8, fov: 60 }], [1.9, { ang: -182, r: 19, h: 9, olha: -8, oh: 2.4, fov: 62 }]]), { dentro: [p.carro], macio: 30 }); } },
  { t: 95.26, nome: "21 barreiras próximas", passa: chic(-1), amostras: 12, faz: (p, k) => { carroEm(p, 1185, k, 0.75, 1.1); noCarro(p, k, [[0, [1.28, 0.95, 4.2], [1.05, 0.4, -1.0], 54], [1.6, [1.30, 0.62, 3.6], [1.1, 0.42, -2.0], 56]]); } },
  { t: 96.84, nome: "22 asfalto irregular", passa: chic(1, true), amostras: 12, faz: (p, k) => { // rente ao chão: remendos e emendas passam por baixo da lente; o carro vem de trás, quica e vai embora
    const s0 = 880, c = s0 + 15 * k + 1.2 * k * k, s = corre(p.d, s0 - 40, k, 0.58); anda(p, p.carro, s, 50, 1.4); p.carro.g.position.y += 0.012 + 0.014 * Math.sin(s * 1.9) + 0.008 * Math.sin(s * 4.7); p.carro.g.rotateX(0.0035 * Math.sin(s * 2.3)); p.carro.g.updateMatrixWorld(true); p.carro.u.inv.value.copy(p.carro.g.matrixWorld).invert(); U.sCarro.value = s;
    livre(p, k, [[0, vai(p, c, -1.5, 0.75), vai(p, c + 3.2, -0.6, 0), 60], [0.9, vai(p, c, -1.5, 0.5), vai(p, c + 6, -0.2, 0), 62], [2.7, vai(p, c, -1.5, 0.55), vai(p, c + 14, 0.6, 0.7), 62]], 0.05); p.e.focoCarro = p.carro.g.position.clone(); p.e.foco = p.d.em(c + 10, 0); } },
  { t: 99.5, nome: "23 a correção", passa: chic(-1), amostras: 10, faz: (p, k) => { // a traseira escapa, o carro chega perto do muro e volta, sem tocar
    const s0 = 1010, fa = 0.72, giro = (u: number) => -0.15 * Math.exp(-(((u - 0.8) / 0.30) ** 2)) + 0.075 * Math.exp(-(((u - 1.4) / 0.26) ** 2)) - 0.03 * Math.exp(-(((u - 1.9) / 0.22) ** 2)), lado = (u: number) => 1.75 * Math.exp(-(((u - 1.25) / 0.62) ** 2)), s = corre(p.d, s0, k, fa); anda(p, p.carro, s, 58, lado, k, { giro: giro(k), esterco: -giro(k) * 2.4 }); U.sCarro.value = s;
    const on = (l: number) => (u: number) => { const q = k + u - 99.5 - k, m = p.d.em(corre(p.d, s0, q, fa) - 1.9, lado(q) + l), c = p.d.naLinha(corre(p.d, s0, q, fa)); return { p: m, chao: m.y, dir: new V3(c.tx, 0, c.tz), v: 10 }; };
    p.fumaca.por([-0.8, 0.8].flatMap((l, i) => rastro(99.5 + k, on(l), { dt: 0.016, vida: 0.8, tam: [0.25, 1.5], alfa: 0.24, sobe: 0.5, abre: 0.5, arrasta: 0.3, de: 100.05, ate: 101.05, id: i })), p.cam.position);
    polar(p, s, lado(k) * 0.5, kf(k, [[0, { ang: -24, r: 9.6, h: 2.2, olha: 5, oh: 0.8, fov: 58 }], [1.3, { ang: -10, r: 8.8, h: 1.9, olha: 7, oh: 0.8, fov: 60 }], [3.1, { ang: 4, r: 9.4, h: 2.3, olha: 12, oh: 1.2, fov: 62 }]]), { dentro: [p.carro] }); } },
  // ================================================================ a pista volta a se abrir
  { t: 102.5, nome: "24a sai da parte antiga", passa: chic(1), amostras: 10, faz: (p, k, t) => { p.e.raioSombra = 220; const { s } = carroNo(p, sSai, t); polar(p, s, 0, kf(k, [[0, { ang: 6, r: 8.4, h: 1.8, olha: 9, oh: 1.2, fov: 60 }], [1.6, { ang: 2, r: 9.4, h: 2.5, olha: 14, oh: 1.3, fov: 62 }], [2.35, { ang: 1, r: 10, h: 2.8, olha: 18, oh: 1.6, fov: 63 }], [3.3, { ang: -4, r: 15, h: 8.5, olha: 32, oh: 1.5, fov: 65 }]]), { dentro: [p.carro], macio: 28 }); } },
  { t: 105.68, nome: "24b acelera e freia", passa: chic(-1), amostras: 10, faz: (p, _k, t) => { const { s, v } = carroNo(p, sAlto, t); polar(p, s, 0, kf(t, [[105.68, { ang: -34, r: 9, h: 1.7, olha: 5, oh: 1.0, fov: 60 }], [107.2, { ang: -6, r: 9.2, h: 2.0, olha: 13, oh: 1.1, fov: 64 }], [108.6, { ang: -4, r: 10, h: 2.6, olha: 16, oh: 0.9, fov: 64 }], [110.2, { ang: -34, r: 12, h: 4.2, olha: 5, oh: 0.6, fov: 58 }]]), { dentro: [p.carro], macio: 28 }); p.e.velo = 0.03 + 0.05 * clamp((v - 50) / 50); } },
  { t: 110.18, nome: "24c de volta à reta", passa: chic(1), amostras: 10, faz: (p, k) => { const s = carroEm(p, 4408, k, 1.1); polar(p, s, 0, kf(k, [[0, { ang: -8, r: 9.4, h: 2.2, olha: 12, oh: 1.2, fov: 62 }], [1.2, { ang: -6, r: 16, h: 7.5, olha: 26, oh: 0.8, fov: 62 }], [2.7, { ang: -10, r: 36, h: 21, olha: 60, oh: 0, fov: 60 }]]), { dentro: [p.carro], macio: 34, livre: k > 0.8 }); p.e.velo = 0.05; } },
  // ================================================================ o acerto: os dois mundos na mesma tela
  { t: 112.78, nome: "25a reta", passa: chic(-1), amostras: 8, faz: (p, k) => { const s = carroEm(p, 5080, k, 1.05, -4.6); polar(p, s, -4.6, kf(k, [[0, { ang: 96, r: 9.8, h: 1.1, olha: 0, oh: 0.1, fov: 60 }], [1.0, { ang: 92, r: 10.2, h: 1.3, olha: 0, oh: -2.0, fov: 62 }], [3.3, { ang: 78, r: 10.2, h: 1.4, olha: 0, oh: -2.2, fov: 62 }]]), { dentro: [p.carro] }); } },
  { t: 113.84, nome: "25b tela dividida", passa: { tipo: "faixa", dur: 2.2, lado: 1, av: (k) => 0.5 * sm(k / 0.5) }, amostras: 8, faz: (p, k, t) => { pedra(p, 150); const s = carroNo(p, (x) => 2652 + 15 * (x - 113.84), t).s; naPista(p, s, k, [[0, { ds: -8.4, d: 0, h: 3.4, ao: 5, ah: 3.4, fov: 62 }], [2.2, { ds: -7.6, d: 0, h: 3.0, ao: 5, ah: 3.4, fov: 62 }]]); } },
  { t: 116.0, nome: "26 veloz na reta", passa: chic(1), amostras: 12, faz: (p, k) => { const s = carroEm(p, 5030, k, 1.12, -4.6); polar(p, s, -4.6, kf(k, [[0, { ang: 152, r: 8.6, h: 0.75, olha: 0, oh: 0.7, fov: 57 }], [1.9, { ang: 112, r: 9.4, h: 0.6, olha: 0, oh: 0.6, fov: 60 }], [3.8, { ang: 28, r: 7.6, h: 1.2, olha: 6, oh: 1.0, fov: 68 }]]), { dentro: [p.carro], perto: 0.1 }); p.e.velo = 0.06; } },
  { t: 119.72, nome: "27 aderência", passa: chic(-1), amostras: 10, faz: (p, k) => { const s0 = 1622, s = corre(p.d, s0, k, 0.72), c = p.d.naLinha(s + 1).curv; anda(p, p.carro, s, veloc(p.d, s0, k, 0.72), 0, k, { esterco: -Math.sign(c) * 0.42 * (1 - Math.exp(-Math.abs(c) * 60)) }); U.sCarro.value = s; noCarro(p, k, [[0, [-2.5, 0.75, -3.5], [-0.55, 0.42, -1.2], 44], [1.6, [-2.3, 0.5, -3.1], [-0.5, 0.42, -1.1], 46], [3.0, [-2.9, 1.1, -3.4], [-0.3, 0.5, -0.4], 52]]); } },
  { t: 122.66, nome: "28 lentas e estreitas", passa: chic(1), amostras: 9, faz: (p, k, t) => { pedra(p, 180); const s = carroNo(p, (x) => 2690 + 28 * (x - 122.66) + 3 * Math.max(0, x - 122.66) ** 2, t).s; polar(p, s, 0, kf(k, [[0, { ang: 8, r: 9, h: 8.5, olha: 5, oh: 0, fov: 58 }], [2.6, { ang: -8, r: 12, h: 10, olha: 9, oh: 0, fov: 58 }]]), { dentro: [p.carro], macio: 16, livre: true }); } },
  // ================================================================ um pequeno erro
  { t: 125.2, nome: "29 passa reto", passa: chic(-1), amostras: 10, faz: (p, k, t) => { // trava as rodas, não faz a curva 3 e segue reto pela área de escape, sem tocar em nada
    noEscape(p, t); const g = p.carro.g, w = (u: number) => { const a = p.d.naLinha(Math.min(sFalha(u), ESCAPE)), m = Math.max(0, sFalha(u) - ESCAPE); return { x: a.x + a.tx * m, z: a.z + a.tz * m, a }; };
    p.fumaca.por([-0.8, 0.8].flatMap((l, i) => rastro(t, (u) => { const { x, z, a } = w(u), px = x + a.tx * 1.4 - a.tz * l, pz = z + a.tz * 1.4 + a.tx * l, y = p.d.altura(px, pz); return { p: new V3(px, y, pz), chao: y, dir: new V3(a.tx, 0, a.tz), v: 14 }; }, { dt: 0.018, vida: 1.5, tam: [0.3, 2.6], alfa: 0.30, sobe: 0.9, abre: 0.7, arrasta: 0.35, de: 126.35, ate: 128.1, id: i })), p.cam.position);
    noCarro(p, k, [[0, [-3.0, 2.2, 7.8], [0, 0.9, -5], 58], [1.4, [-6.6, 2.0, 1.5], [0, 0.6, -0.6], 60], [2.6, [-5.0, 1.7, -6.8], [0, 0.6, 0.3], 56], [4.2, [-2.6, 1.5, -7.4], [0, 0.7, 0.6], 52]], p.carro, { dentro: [p.carro] }); void g; } },
  { t: 129.3, nome: "30a um carro parado", passa: chic(1), faz: (p, k, t) => {
    noEscape(p, t); const e = extras(p), q = p.d.naLinha(ESCAPE), rumo = Math.atan2(q.tx, q.tz); e.apoio.visible = true; e.apoio.position.copy(doParado(p, 11, -4.2)); e.apoio.rotation.y = rumo + 0.5; const vai1 = 5.4 - 1.7 * k, vai2 = 5.9 - 1.7 * k;
    fiscal(p, 0, doParado(p, vai1, 2.6), rumo + Math.PI + 0.25, (f) => corrida(f, t * 1.45)); fiscal(p, 1, doParado(p, vai2, -2.3), rumo + Math.PI - 0.25, (f) => corrida(f, t * 1.4 + 0.4)); const a = doParado(p, -9.4 + 0.6 * k, 4.4, 2.5 - 0.2 * k), b = doParado(p, -0.4, -0.5, 0.9); filma(p, a, b, 52, { perto: 0.1, dentro: [p.carro] }); p.e.focoCarro = doParado(p, 2, 0, 0.5); p.e.raioCarro = 15; p.e.foco = p.e.focoCarro.clone(); } },
  { t: 130.72, nome: "30b bandeira amarela", passa: chic(-1), faz: (p, k, t) => { // o fiscal avisa na beira da pista; o carro que vem atrás já tirou o pé
    const s0 = 1322, q = p.d.naLinha(s0), rumo = Math.atan2(q.tx, q.tz), d = p.d.folga(s0)[1], pe = p.d.em(s0, d - 0.55); const s = corre(p.d, s0 - 44, k, 0.42); anda(p, p.branco, s, 22, -2.4); const f = fiscal(p, 2, pe, rumo + Math.PI + 0.25); balanca(p, f, t);
    const a = vai(p, s0 - 5.2 + 0.5 * k, d - 2.6, 1.35), b = f.position.clone(); b.y += 1.55; filma(p, new V3(...a), b, 50, { perto: 0.05 }); p.e.focoCarro = pe.clone().lerp(p.branco.g.position, 0.5); p.e.raioCarro = 26; p.e.foco = pe.clone(); } },
  { t: 131.48, nome: "30c disputa no lugar errado", passa: chic(1), faz: (p, k) => { // dois carros para um trecho em que só passa um
    pedra(p, 160); const s = 2560 + 40 * k - 4.5 * k * k; pelotao(p, s, 34, [[p.carro, 0, -3.3], [p.amarelo, 1.6 + 1.6 * k, mix(0.35, 0.2, k / 1.7)]], 9); naPista(p, s, k, [[0, { ds: 11, d: -2.0, h: 2.6, ao: -1, ah: 0.8, fov: 54 }], [1.8, { ds: 9.5, d: -2.4, h: 2.0, ao: -1, ah: 0.8, fov: 58 }]], 0.1, -1.6); } },
  { t: 133.2, nome: "31 muda o rumo da corrida", passa: chic(-1), faz: (p, k) => { // todos lentos, em fila, atrás do mesmo problema
    const s = corre(p.d, 1040, k, 0.30); pelotao(p, s, 22, [[p.branco, 0, 0.9 * Math.sin(k * 1.9)], [p.carro, 8.6 - 0.5 * k, 0.9 * Math.sin(k * 1.9 + 1.4)], [p.amarelo, 17.2 - 1.0 * k, 0.9 * Math.sin(k * 1.9 + 2.8)], [p.marinho, 26 - 1.6 * k, 0.9 * Math.sin(k * 1.9 + 4.0)]], 24);
    polar(p, s - 6, 0, kf(k, [[0, { ang: 168, r: 15, h: 2.2, olha: -4, oh: 1.2, fov: 56 }], [2.9, { ang: 180, r: 24, h: 11, olha: -8, oh: 0, fov: 56 }]]), { macio: 40 }); } },
  // ================================================================ a precisão decide
  { t: 136.04, nome: "32 cockpit", passa: chic(1), amostras: 10, faz: (p, k) => { const s = carroEm(p, 1130, k, 0.95); p.carro.casco!.rotation.y = 0.10 * Math.sin(k * 1.6); noCarro(p, k, [[0, [1.25, 1.24, -1.9], [0, 0.76, -0.20], 38], [1.4, [0.62, 1.20, -1.62], [0, 0.74, -0.22], 36], [2.5, [0.72, 1.36, -1.60], [0, 0.66, -0.30], 38]]); void s; } },
  { t: 138.5, nome: "33 a precisão decide", passa: chic(-1), amostras: 10, faz: (p, k, t) => { // o ápice da curva 8: a roda de dentro a um palmo do muro
    pedra(p, 120); const s = carroNo(p, (x) => 2634 + 24 * (x - 138.5) + 1.5 * (x - 138.5) ** 2, t).s; const q = p.d.em(s, 0); livre(p, k, [[0, vai(p, 2673, 1.6, 0.6), [q.x, q.y + 1.0, q.z], 40], [1.9, vai(p, 2676, 1.2, 0.7), [q.x, q.y + 0.8, q.z], 54]], 0.05); } },
  // ================================================================ a pergunta: o carro vai embora, o sol se põe, a cidade acende
  { t: 140.36, nome: "34 teria coragem", passa: fusao(0.45), amostras: 10, faz: (p, k) => {
    p.e.luz = SOL.POENTE; p.e.hora = kf(k, [[0, { h: 1 }], [2.2, { h: 1.12 }], [8.0, { h: 1.88 }]]).h; const s = carroEm(p, 4560, k, 1.0), q = rumoMacio(p.d, s, 40), g = p.carro.g.position, m = s2(k, 1.9, 7.4), perto = new V3(g.x - q.tx * 9.5 - q.tz * 1.6, g.y + 2.2 + 5 * s2(k, 1, 3), g.z - q.tz * 9.5 + q.tx * 1.6), longe = new V3(-1040 - 14 * k, 620 + 16 * k, 640 + 14 * k), pos = perto.lerp(longe, m);
    filma(p, pos, new V3(g.x + q.tx * 12, g.y + 1.2, g.z + q.tz * 12).lerp(new V3(-60, 0, -230), s2(k, 2.4, 6.4)), mix(62, 56, m), { perto: 0.3 }); p.e.foco = m < 0.12 ? g.clone() : new V3(-150, 0, 0); p.e.raioSombra = m < 0.12 ? 300 : 1250; p.e.focoCarro = g.clone(); p.e.dens = mix(0.9, 0.35, m); U.fita.value.set(-10, p.d.volta + 10, 8, 0.42 * s2(k, 3.6, 6.2)); } },
];
