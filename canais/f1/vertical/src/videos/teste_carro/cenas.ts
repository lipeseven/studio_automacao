// Teste do carro novo na pista: só tomadas de carro. Dentro da tomada, `k` = segundos desde o corte. PROVAS são as fotos
// (render.py teste_carro quadros 0 1 2 --provas): carro parado, um ângulo por segundo inteiro.
import * as THREE from "three";
import VIDEO from "./video.json";
import type { Palco } from "./palco";
import { U } from "./mundo";
import type { Ficha } from "./carros";
import { anda, corre, filma, kf, mix, polar, s2, veloc, type Polar } from "./rig";

/** Como a tomada entra: `iris` e `faixa` abrem uma janela sobre a anterior, `fusao` mistura, `chicote` escorre a câmera, `clarao` pisca. */
export type Passa = { tipo: "iris" | "faixa" | "fusao" | "chicote" | "clarao"; dur: number; lado?: 1 | -1; alto?: boolean };
export type Tomada = { t: number; nome: string; faz: (p: Palco, k: number, t: number) => void; amostras?: number; passa?: Passa };
const V3 = THREE.Vector3;
type P3 = [number, number, number];
type Chave = [number, P3, P3, number];
const chic = (lado: 1 | -1 = 1): Passa => ({ tipo: "chicote", dur: 0.24, lado });

function carroEm(p: Palco, s0: number, k: number, fator = 1, lado: number | ((k: number) => number) = 0, f: Ficha = p.carro) {
  const s = corre(p.d, s0, k, fator); anda(p, f, s, veloc(p.d, s0, k, fator), lado, k); if (f === p.carro) { U.sCarro.value = s; p.e.focoCarro = f.g.position.clone(); } return s;
}
const K = (k: number, c: Chave[]) => {
  const o = kf(k, c.map(([t, a, b, f]) => [t, { ax: a[0], ay: a[1], az: a[2], bx: b[0], by: b[1], bz: b[2], f }] as [number, Record<string, number>]));
  return { de: [o.ax, o.ay, o.az] as P3, para: [o.bx, o.by, o.bz] as P3, fov: o.f };
};
/** Câmera presa ao carro: pontos no espaço dele (frente = -z, direita = +x). */
function noCarro(p: Palco, k: number, c: Chave[], f: Ficha = p.carro) {
  const q = K(k, c); f.g.updateMatrixWorld(true); filma(p, f.g.localToWorld(new V3(...q.de)), f.g.localToWorld(new V3(...q.para)), q.fov, { perto: 0.05 });
}
const orbita = (k: number, c: [number, Polar][]) => kf(k, c);

const VOLTA: Tomada[] = [
  { t: 0, nome: "1 frente, a câmera dá a volta", faz: (p, k) => {
    const s = carroEm(p, 60, k, 0.8); p.e.molhado = 0.7;
    polar(p, s, 0, orbita(k, [[0, { ang: 176, r: 7.6, h: 0.8, olha: 0.1, oh: 0.62, fov: 46 }], [4.4, { ang: 131, r: 7.6, h: 1.5, olha: 0.1, oh: 0.5, fov: 54 }]]), { dentro: [p.carro], perto: 0.1 }); } },
  { t: 4.4, nome: "2 de lado", passa: chic(1), faz: (p, k) => {
    const s = carroEm(p, 85, k, 0.7); p.e.molhado = 0.8;
    polar(p, s, 0, orbita(k, [[0, { ang: -74, r: 7.6, h: 0.8, olha: 0.1, oh: 0.85, fov: 72 }], [3.4, { ang: -106, r: 7.4, h: 0.95, olha: 0.1, oh: 0.8, fov: 70 }]]), { dentro: [p.carro], perto: 0.1 }); } },
  { t: 7.8, nome: "3 o volante: esquerda, direita, esquerda", passa: chic(-1), faz: (p, k) => {
    const s = 398 + 37 * k; anda(p, p.carro, s, 37); U.sCarro.value = s; p.e.focoCarro = p.carro.g.position.clone(); // sequência das curvas 1, 2 e 3
    noCarro(p, k, [[0, [0.46, 1.72, -0.02], [0.03, 0.66, -0.98], 54], [5.4, [0.34, 1.78, 0.02], [0.03, 0.66, -0.98], 50]]); } },
  { t: 13.2, nome: "4 freia e vira", passa: chic(1), faz: (p, k) => {
    const c: [number, { s: number }][] = [[0, { s: 1905 }], [0.9, { s: 1966 }], [1.8, { s: 2005 }], [2.9, { s: 2046 }], [3.9, { s: 2094 }], [5, { s: 2163 }]], m = (u: number) => kf(u, c).s, s = m(k), v = (m(k + 0.05) - m(k - 0.05)) / 0.1;
    anda(p, p.carro, s, v); U.sCarro.value = s; p.e.focoCarro = p.carro.g.position.clone();
    polar(p, s, 0, orbita(k, [[0, { ang: 142, r: 8, h: 2.8, olha: 0, oh: 0.5, fov: 56 }], [2.2, { ang: 98, r: 6.6, h: 4.8, olha: 0, oh: 0.3, fov: 70 }], [4.6, { ang: 38, r: 8.4, h: 2.4, olha: 0.4, oh: 0.6, fov: 52 }]]), { dentro: [p.carro], perto: 0.1 }); } },
  { t: 17.8, nome: "5 passa o carro azul", passa: chic(-1), amostras: 9, faz: (p, k) => {
    const sa = -75 + 58 * k, sn = sa - 6 + mix(0, 12.5, s2(k, 0, 5.4)), v = 62; anda(p, p.azul, sa, 58, -1.5); anda(p, p.carro, sn, v, 1.35); U.sCarro.value = sn;
    const meio = mix(sa, sn, 0.55); p.e.focoCarro = p.d.em(meio, 0); p.e.raioCarro = 11; p.e.foco = p.d.em(meio, 0);
    polar(p, meio, mix(0, 1.1, s2(k, 3, 5)), orbita(k, [[0, { ang: -6, r: 13.5, h: 2.6, olha: 0.5, oh: 0.5, fov: 52 }], [1.4, { ang: -36, r: 11.5, h: 4.2, olha: 0.3, oh: 0.3, fov: 60 }], [2.7, { ang: -90, r: 8.2, h: 5.2, olha: 0, oh: 0.1, fov: 74 }], [4.0, { ang: -146, r: 11.5, h: 3.6, olha: 0, oh: 0.3, fov: 60 }], [5.4, { ang: -172, r: 15, h: 1.8, olha: 0, oh: 0.6, fov: 50 }]]), { perto: 0.1 }); } },
  { t: 23.2, nome: "6 roda e lateral de perto", passa: chic(1), faz: (p, k) => {
    carroEm(p, -90, k, 0.75); noCarro(p, k, [[0, [2.75, 0.62, -3.0], [0.75, 0.42, -1.3], 42], [2.9, [2.9, 0.80, 1.0], [0.6, 0.44, 0.35], 46]]); } },
  { t: 26.1, nome: "7 traseira indo embora", passa: chic(-1), faz: (p, k) => {
    const s = carroEm(p, 4300, k, 0.8); p.e.molhado = 0.65;
    polar(p, s, 0, orbita(k, [[0, { ang: -32, r: 5.6, h: 1.0, olha: 0.3, oh: 0.6, fov: 50 }], [2.2, { ang: -6, r: 7.4, h: 1.7, olha: 2.5, oh: 0.7, fov: 54 }], [3.7, { ang: 2, r: 12, h: 3.4, olha: 8, oh: 0.9, fov: 56 }]]), { dentro: [p.carro], perto: 0.1 }); } },
];

// ---------------------------------------------------------------- teste do reflexo (video.json com "reflexo": true)
export const DURACAO_REFLEXO = 9.8;
const andando = (p: Palco, s0: number, v: number, k: number) => { const s = s0 + v * k; anda(p, p.carro, s, v); U.sCarro.value = s; p.e.focoCarro = p.carro.g.position.clone(); p.e.molhado = 0.7; return s; };
const REFLEXO: Tomada[] = [
  { t: 0, nome: "R1 viseira sob a passarela e os refletores", faz: (p, k) => { andando(p, 1428, 60, k); noCarro(p, k, [[0, [0.85, 1.18, -2.0], [0, 0.80, -0.34], 27], [3.6, [0.45, 1.22, -2.1], [0, 0.80, -0.34], 25]]); } },
  { t: 3.6, nome: "R2 lateral de perto", passa: chic(1), faz: (p, k) => { andando(p, -120, 62, k); noCarro(p, k, [[0, [3.1, 1.0, -2.6], [0.2, 0.62, -0.6], 44], [3, [3.2, 1.15, 0.9], [0.2, 0.60, 0.2], 46]]); } },
  { t: 6.6, nome: "R3 por cima do bico", passa: chic(-1), faz: (p, k) => { andando(p, 1410, 62, k); noCarro(p, k, [[0, [1.5, 2.1, -4.6], [0, 0.5, -0.9], 42], [3.2, [-1.3, 2.3, -4.4], [0, 0.5, -0.9], 42]]); } },
];
export const TOMADAS = VIDEO.reflexo ? REFLEXO : VOLTA;

// ---------------------------------------------------------------- fotos
type Foto = { de: P3; para: P3; fov: number; f?: "carro" | "azul"; s?: number; est?: number; dupla?: boolean };
const foto = (nome: string, o: Foto): Tomada => ({ t: 0, nome, faz: (p) => {
  const s = o.s ?? 130, f = p[o.f ?? "carro"]; U.sCarro.value = s;
  if (o.dupla) { anda(p, p.carro, s, 0, -1.25, 0, { esterco: 0 }); anda(p, p.azul, s, 0, 1.25, 0, { esterco: 0 }); p.e.raioCarro = 8; p.e.focoCarro = p.d.em(s, 0); } else { anda(p, f, s, 0, 0, 0, { esterco: o.est ?? 0 }); p.e.focoCarro = f.g.position.clone(); }
  p.e.molhado = 0.6; f.g.updateMatrixWorld(true); filma(p, f.g.localToWorld(new V3(...o.de)), f.g.localToWorld(new V3(...o.para)), o.fov, { perto: 0.05 });
} });
const ANG: [string, P3, P3, number][] = [["frente 3/4", [3.7, 1.8, -7.0], [0.05, 0.45, -0.55], 48], ["lado", [-7.4, 1.0, -0.25], [0, 0.75, -0.25], 74], ["traseira 3/4", [-3.7, 1.9, 6.8], [0, 0.5, 0.1], 48], ["cima", [0.6, 10.4, -1.2], [0, 0, -0.25], 46], ["frente baixa", [0, 0.55, -6.6], [0, 0.6, 0], 34]];
export const PROVAS: Tomada[] = [
  ...ANG.map(([n, a, b, f]) => foto(n, { de: a, para: b, fov: f, est: n === "frente 3/4" ? -0.25 : 0 })),
  foto("halo", { de: [0.35, 2.05, 0.85], para: [0, 0.75, -0.75], fov: 46 }), foto("capacete", { de: [1.15, 1.35, -2.0], para: [0, 0.82, -0.35], fov: 38 }), foto("roda", { de: [2.4, 0.65, -2.6], para: [0.8, 0.36, -1.69], fov: 36 }),
  ...ANG.map(([n, a, b, f]) => foto(n + " azul", { de: a, para: b, fov: f, f: "azul", est: n === "frente 3/4" ? -0.25 : 0 })),
  ...([["equipe e carro", [0.35, 1.7, -8.8], [-0.1, 0.9, -1.4], 58], ["equipe de perto", [0.5, 1.5, -7.9], [0, 0.98, -3.6], 50]] as [string, P3, P3, number][]).map(([n, a, b, f], perto): Tomada => ({ t: 0, nome: n, faz: (p) => {
    const c = p.carro; anda(p, c, 130, 0, 0, 0, { esterco: 0 }); U.sCarro.value = 130; p.e.focoCarro = c.g.position.clone(); p.e.molhado = 0.6; c.g.updateMatrixWorld(true);
    ((perto ? [[0, -3.95, 0], [0.72, -3.7, -0.2], [-0.74, -3.7, 0.2]] : [[1.5, -2.5, -0.15], [-1.3, -3.2, 0.15], [-1.6, -0.9, 0.1]]) as P3[]).forEach(([x, z, giro], i) => { const g = p.bonecos[i]; g.visible = true; g.position.copy(c.g.localToWorld(new V3(x, -0.012, z))); g.quaternion.copy(c.g.quaternion).multiply(new THREE.Quaternion().setFromAxisAngle(new V3(0, 1, 0), giro)); });
    filma(p, c.g.localToWorld(new V3(...a)), c.g.localToWorld(new V3(...b)), f, { perto: 0.05 }); } })),
  foto("juntos frente", { de: [2.9, 2.5, -9.4], para: [1.45, 0.4, -0.4], fov: 52, dupla: true }), foto("juntos cima", { de: [1.25, 11.5, -0.3], para: [1.25, 0, -0.29], fov: 42, dupla: true }), foto("juntos tras", { de: [-0.6, 2.5, 9.2], para: [1.05, 0.4, 0.3], fov: 52, dupla: true }),
  foto("perfil do cockpit", { de: [4.2, 0.95, -0.45], para: [0, 0.82, -0.45], fov: 50 }),
  ...[0.45, 0.3, 0.15, 0, -0.15, -0.3, -0.45].map((e) => foto(`volante ${e}`, { de: [0.42, 1.75, -0.15], para: [0, 0.6, -0.72], fov: 46, est: e })),
  ...[0.3, 0, -0.3].map((e) => foto(`volante frente ${e}`, { de: [0.95, 1.5, -2.2], para: [0, 0.68, -0.55], fov: 34, est: e })),
  ...([[0, 1.45], [0, 2.6], [1, 0.8], [1, 2.3], [2, 0.7], [2, 1.75]] as const).flatMap(([n, k]) => [0, 1].map((r): Tomada => ({ t: 0, nome: `reflexo ${n} ${k} ${r}`, faz: (p) => { p.e.reflexo = r; REFLEXO[n].faz(p, k, k); } }))),
];

