// As fotos do teste do grid, uma por segundo inteiro: `render.py teste_grid quadros 0 1 2 ...`. `k` = segundos dentro da foto
// (vai um pouco abaixo de zero nos subquadros: é o borrão de movimento).
import * as THREE from "three";
import type { Ficha } from "./carros";
import { U } from "./mundo_monza";
import type { Palco } from "./palco";
import { anda, filma, polar, type Polar } from "./rig";
import { rastro } from "./volumes";

export type Foto = { nome: string; faz: (p: Palco, k: number) => void };
const V3 = THREE.Vector3;

/** Vagas pintadas no asfalto de Monza: 8 m entre uma e outra, alternando os lados; o nariz para um palmo antes da linha. */
const vaga = (n: number) => { const linha = 17.5 - 8.04 * n, u = 17.5 - linha; return { s: linha - 3.2, d: n % 2 ? 5.7 - 0.007 * u : Math.max(-2.9, -1.0 - 0.0215 * u) }; };
const parado = (p: Palco, f: Ficha, s: number, d: number, giro = 0, esterco = 0) => anda(p, f, s, 0, d, 0, { giro, esterco });
const largada = (nome: string, faz: (p: Palco) => void, k0 = -1): Foto => ({ nome, faz: (p, k) => {
  // k0 = segundos depois da largada; cada carro reage e traciona um pouco diferente e procura espaço
  const t = k0 + k; p.grid.forEach((f, n) => { const v = vaga(n), a = 10.5 + ((n * 37) % 11) * 0.22, r = 0.05 + ((n * 53) % 7) * 0.035, u = Math.max(0, t - r), lado = (x: number) => v.d + (n % 2 ? -1 : 1) * (((n * 29) % 5) - 1.2) * 0.42 * (1 - Math.exp(-Math.max(0, x - r) * 0.55));
    if (t <= 0) parado(p, f, v.s, v.d); else anda(p, f, v.s + 0.5 * a * u * u, a * u, (x) => lado(k0 + x), k); });
  U.sCarro.value = 0; U.festa.value = 1; faz(p); } });
/** Vários carros em volta do metro s0: [carro, metros à frente, lado, velocidade relativa]. */
type Lugar = [(p: Palco) => Ficha, number, number, number?, number?];
const disputa = (nome: string, s0: number, l: Lugar[], q: Polar, o: { lado?: number; reflexo?: number; chuva?: boolean; alvo?: number; macio?: number } = {}): Foto => ({ nome, faz: (p, k) => {
  const v = p.d.naLinha(s0).v * (o.chuva ? 0.8 : 1), pos = l.map(([f, ds, d, dv = 0, giro = 0]) => { const s = s0 + ds + (v + dv) * k, c = f(p); anda(p, c, s, v + dv, d, 0, { giro }); return { s: s0 + ds, d, v: v + dv }; });
  U.sCarro.value = s0; p.e.reflexo = o.reflexo ?? 0;
  if (o.chuva) { p.e.molhado = 1; p.e.nublado = 1; p.e.dens = 2.2;
    p.spray.por(pos.flatMap((c, i) => [-0.8, 0.8].flatMap((b, j) => rastro(k + 5, (t) => { const s = c.s + c.v * (t - 5) - 1.9, e = p.d.em(s, c.d + b), n = p.d.naLinha(s); return { p: e, chao: e.y, dir: new V3(n.tx, 0, n.tz), v: c.v }; }, { dt: 0.03, vida: 0.75, tam: [0.4, 3.2], alfa: 0.34, sobe: 1.5, abre: 0.9, arrasta: 0.35, id: i * 2 + j }))), p.cam.position); }
  polar(p, s0 + v * k, o.lado ?? 0, q, { perto: 0.1, macio: o.macio }); } });
const n = (i: number) => (p: Palco) => p.grid[i], nosso = (p: Palco) => p.carro;

/** Dupla parada lado a lado, vista de cima em três quartos; capacetes; roda de perto. */
const RETA = 330;
const olhar = (p: Palco, s: number, de: [number, number, number], para: [number, number, number], fov: number) => { const e = (q: [number, number, number]) => p.d.em(s + q[0], q[1]).add(new V3(0, q[2], 0)); filma(p, e(de), e(para), fov, { perto: 0.05 }); };
const dupla = (e: number): Foto => ({ nome: `dupla ${e}`, faz: (p) => { parado(p, p.duplas[e][0], RETA, 3.2); parado(p, p.duplas[e][1], RETA - 3.4, 6.4); olhar(p, RETA, [6.4, -0.9, 3.1], [-1.4, 4.7, 0.35], 40); } });
const capacete = (e: number, k: number): Foto => ({ nome: `capacete ${e}.${k}`, faz: (p) => { parado(p, p.duplas[e][k], RETA, 3.2); olhar(p, RETA, [1.75, 2.05, 1.86], [0.30, 3.22, 0.78], 24); } });
const pneu = (i: number): Foto => ({ nome: `pneu ${i}`, faz: (p) => { parado(p, p.pneus[i], RETA, 3.2, 0, 0.42); olhar(p, RETA, [3.55, 0.65, 0.62], [1.72, 2.36, 0.36], 27); } });
const perfil = (e: number): Foto => ({ nome: `perfil ${e}`, faz: (p) => { parado(p, p.duplas[e][0], RETA, 6.6); olhar(p, RETA, [0, -1.4, 1.0], [0, 6.6, 0.55], 62); } });

export const FOTOS: Foto[] = [
  largada("grid parado de frente", (p) => olhar(p, 17, [15, 1.4, 3.4], [-22, 1.9, 0.6], 50)),
  largada("grid parado do alto", (p) => olhar(p, 17, [36, 13, 24], [-60, 0.5, 0], 46)),
  largada("largada de frente", (p) => olhar(p, 17, [39, 1.2, 2.2], [0, 1.9, 0.1], 46), 2.3),
  largada("largada por tras", (p) => olhar(p, 17, [-150, 1.2, 6.5], [-70, 1.6, 0], 50), 1.6),
  disputa("ultrapassagem na reta", 560, [[nosso, 1.6, 0.2, 5], [n(3), 0, 3.0], [n(8), -8.5, 3.4], [n(1), -10, 0.2, 1], [n(12), -18, 2.6], [n(6), -26, 0.8], [n(15), -35, 2.8]], { ang: 163, r: 12.5, h: 2.5, olha: 0, oh: 0.7, fov: 56 }, { lado: 1.2, reflexo: 1 }),
  disputa("ultrapassagem por tras", 560, [[nosso, 1.6, 0.2, 5], [n(3), 5, 3.0], [n(8), 14, 2.4], [n(1), 24, 0.4], [n(12), 35, 2.6], [n(6), 45, 0.8]], { ang: -9, r: 8.5, h: 2.7, olha: 16, oh: 0.6, fov: 58 }, { lado: 1.4, reflexo: 1 }),
  disputa("disputa na chicane", 925, [[nosso, 2, 0.3], [n(10), 0.2, -2.6], [n(2), 10, -2.9], [n(7), 11.8, 0.1], [n(18), 20.5, -1.2], [n(13), 29, -0.6], [n(9), -8, -1.0], [n(16), -14.5, -2.6], [n(20), -21, -0.8]], { ang: 157, r: 11, h: 3.8, olha: 0, oh: 0.35, fov: 56 }, { lado: -1.2, reflexo: 1 }),
  disputa("disputa na chicane do alto", 935, [[nosso, 2, 0.3], [n(10), 0.2, -2.6], [n(2), 10, -2.9], [n(7), 11.8, 0.1], [n(18), 20.5, -1.2], [n(13), 29, -0.6], [n(9), -8, -1.0], [n(16), -14.5, -2.6], [n(20), -21, -0.8], [n(0), 39, 0.2], [n(21), -27, 0.4]], { ang: 196, r: 34, h: 24, olha: 0, oh: 0, fov: 50 }, { lado: 1.2 }),
  disputa("chuva na reta", 480, [[(p) => p.pneus[5], 0, 0.4], [(p) => p.pneus[6], -7, 3.4], [(p) => p.pneus[7], -14, 0.8], [(p) => p.pneus[8], -21, 0.2], [(p) => p.pneus[9], -29, 3.0]], { ang: 158, r: 10.5, h: 1.7, olha: 0, oh: 0.8, fov: 58 }, { lado: 1.5, chuva: true }),
  { nome: "chuva pneus de perto", faz: (p) => { p.e.molhado = 1; p.e.nublado = 1; parado(p, p.pneus[5], RETA, 3.2, 0, 0.3); parado(p, p.pneus[6], RETA + 2.2, 0.2, 0, 0.3); olhar(p, RETA, [5.4, 6.6, 0.75], [1.9, 3.2, 0.42], 42); } },
  ...Array.from({ length: 11 }, (_, e) => dupla(e)),
  ...Array.from({ length: 22 }, (_, i) => capacete(i >> 1, i & 1)),
  ...Array.from({ length: 5 }, (_, i) => pneu(i)),
  ...Array.from({ length: 11 }, (_, e) => perfil(e)),
];
