// As tomadas do vídeo de Monza: cada uma começa numa palavra da narração (segundos de tempos_voz.json) e só diz onde está cada coisa.
// Até a batida (86,18) o carro é o AZUL e os rivais são do modelo antigo; o preto só passa longe, uma vez, em "a pista mergulha".
// Na batida a câmera troca de carro sem corte e daí em diante só existem o preto e os rivais novos.
import * as THREE from "three";
import { rolarRodas } from "../../../../comum/codigo3d/efeitos3d";
import { estercoDaLinha } from "../../comum/telemetria_ef1";
import { calorDoFreio } from "../../comum/efeitos_ef1/freio";
import { U } from "./mundo_monza";
import type { Ficha } from "./carros";
import { BRITA, ESCAPA, type Palco } from "./palco";
import { rastro } from "./volumes";
import { anda, clamp, filma, kf, mix, polar, rumoMacio, s2, type Polar } from "./rig";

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
/** Câmera em volta do carro, por chaves. */
/** De lado o carro é comprido para o quadro em pé: a câmera se afasta sozinha e gira o que faltar para ele não sair cortado. */
const roda = (p: Palco, s: number, d: number, k: number, c: [number, Polar][], o: Parameters<typeof polar>[4] = {}) => { const z = kf(k, c), dono = [p.azul, p.carro, p.anos20[0], p.anos50[0]].find((x) => x.g.visible); z.r *= 1 + 0.42 * Math.abs(Math.sin((z.ang * Math.PI) / 180)) ** 1.5; polar(p, s, d, z, { perto: 0.1, dentro: dono ? [dono] : [], margem: 0.9, ...o }); };
const q = (ang: number, r: number, h: number, olha: number, oh: number, fov: number): Polar => ({ ang, r, h, olha, oh, fov });
/** Câmera de helicóptero em volta do carro: longe e alta, sem borrão radial, com o eixo da pista bem suavizado. */
const voo = (p: Palco, s: number, d: number, k: number, c: [number, Polar][]) => { polar(p, s, d, kf(k, c), { macio: 70, perto: 1, inclina: 0 }); p.e.velo = 0.01; p.e.longe = 900; };
/** Contorno do trecho de que se fala: as duas bordas do asfalto acendem do metro `a` ao `b`. */
const contorno = (p: Palco, a: number, b: number, k: number, dura = 1.0, esp = 1.5) => { p.v.fita.visible = true; U.fita.value.set(a, mix(a, b, s2(k, -0.15, dura)), -esp, 0.3); };
/** O traçado inteiro visto do alto, com os trechos em destaque (sem nenhum, tudo amarelo). */
const tracado = (p: Palco, ate: number, larg: number, trechos: [number, number][] = []) => { p.v.fita.visible = ate > 0; U.fita.value.set(0, ate * (p.d.volta + 1), larg, 6); trechos.forEach(([a, b], i) => U.trechos.value[i].set(a, b)); };
/** Câmera livre por chaves: [tempo, posição, alvo, lente], em metros do mundo ou já convertidos por `em`. */
const livre = (p: Palco, k: number, c: [number, THREE.Vector3 | P3, THREE.Vector3 | P3, number][], o: Parameters<typeof filma>[4] = {}) => {
  const n = (v: THREE.Vector3 | P3) => (Array.isArray(v) ? v : v.toArray()), z = kf(k, c.map(([t, a, b, f]) => { const A = n(a), B = n(b); return [t, { ax: A[0], ay: A[1], az: A[2], bx: B[0], by: B[1], bz: B[2], f }] as [number, Record<string, number>]; }));
  filma(p, new V3(z.ax, z.ay, z.az), new V3(z.bx, z.by, z.bz), z.f, o);
};
/** Ponto [metro, lado, altura] da pista de hoje e do anel. */
const naPista = (p: Palco, s: number, l: number, h: number) => { const v = p.elenco.lugar(s, l); v.y += h; return v; };
const noAnel = (p: Palco, s: number, l: number, h: number) => { const a = p.anel, w = a.meia(s), e = a.em(s, clamp(l, -w, w)); if (Math.abs(l) > w) { const x = new V3(e.dentro.x, 0, e.dentro.z).normalize(); e.p.addScaledVector(x, l - Math.sign(l) * w); e.p.y = a.solo(s, l); } return e.p.add(new V3(0, h, 0)); };
const poeNoAnel = (p: Palco, f: Ficha, s: number, l: number) => { p.anel.assentar(f.g, s, l); f.g.visible = true; for (const r of f.giram) r.rotation.x = -((s / f.raio) % (Math.PI * 2)); f.u.inv.value.copy(f.g.matrixWorld).invert(); };
/** Câmera presa ao carro (espaço dele: frente -z, direita +x). */
const noCarro = (p: Palco, f: Ficha, k: number, c: [number, P3, P3, number][], mexe: P3 = [0, 0, 0]) => {
  const z = kf(k, c.map(([t, a, b, v]) => [t, { ax: a[0], ay: a[1], az: a[2], bx: b[0], by: b[1], bz: b[2], v }] as [number, Record<string, number>])); f.g.updateMatrixWorld(true);
  filma(p, f.g.localToWorld(new V3(z.ax + mexe[0], z.ay + mexe[1], z.az + mexe[2])), f.g.localToWorld(new V3(z.bx, z.by, z.bz)), z.v, { perto: 0.03 });
};
const foco = (p: Palco, v: THREE.Vector3 | P3, raio: number) => { p.e.foco = Array.isArray(v) ? new V3(...v) : v.clone(); p.e.raioSombra = raio; };

const semHoje = { barreiras: false, predios: false, arquibancadas: false, torcida: false, mastros: false, parque: false, casas: false, zebras: false };
const anos20 = (p: Palco) => { Object.assign(p.e, { epoca: 1, epocaCeu: 1, grao: 1, desbota: 0.5, tom: [1.34, 1.28, 1.16] }); Object.assign(p.e.partes, semHoje); U.obra.value.set(99999, 40, 1, 0); p.anel.aparencia(1); };
const anos50 = (p: Palco) => { Object.assign(p.e, { epoca: 0.55, epocaCeu: 0.55, grao: 0.8, desbota: 0.45, tom: [1.14, 1.1, 1.03] }); Object.assign(p.e.partes, semHoje, { fardos: true }); };
const anos80 = (p: Palco) => { Object.assign(p.e, { epoca: 0.38, epocaCeu: 0.38, grao: 0.6, desbota: 0.45, tom: [1.02, 1, 0.96] }); Object.assign(p.e.partes, { torcida: false, parque: false }); };
const S_TRIB = 330, L_TRIB = -13;

// ---------------------------------------------------------------- a batida, em plano-sequência (86,18 a 103,74)
const T_ESCAPA = 91.44, T_BATE = 98.52, T_PASSA = 100.18;
/** Tempo da ação a partir da traseira escapando: normal na aproximação, câmera lenta na escapada e na batida, normal de novo com o preto. */
let relogio: { de: number; h: number; T: Float64Array } | null = null;
function acao(p: Palco, t: number) {
  if (!relogio) {
    const h = 1 / 240, de = 85.5, n = Math.ceil((106 - de) / h), i0 = Math.round((T_ESCAPA - de) / h), i1 = Math.round((T_BATE - de) / h);
    const faz = (x: number) => { const T = new Float64Array(n + 1); for (let i = 0; i < n; i++) T[i + 1] = T[i] + h * kf(de + (i + 0.5) * h, [[90.7, { r: 1 }], [92.0, { r: mix(x, 1, 0.25) }], [93.4, { r: x }], [97.6, { r: x }], [T_BATE, { r: 0.3 }], [98.75, { r: 0.2 }], [99.25, { r: 0.26 }], [99.95, { r: 1 }]]).r; return T; };
    let a = 0.05, b = 1; for (let i = 0; i < 30; i++) { const m = (a + b) / 2, T = faz(m); if (T[i1] - T[i0] > p.fuga.bateEm) b = m; else a = m; }
    const T = faz((a + b) / 2), z = T[i0]; relogio = { de, h, T: T.map((x) => x - z) };
  }
  const u = clamp((t - relogio.de) / relogio.h, 0, relogio.T.length - 1.001), i = Math.floor(u); return relogio.T[i] + (relogio.T[i + 1] - relogio.T[i]) * (u - i);
}
const voltaA = (a: number, de = -60) => { let x = ((a * 180) / Math.PI - de) % 360; if (x < 0) x += 360; return x + de; };
const batida: Tomada["faz"] = (p, _k, t) => {
  const { fuga: f, d } = p, a = acao(p, t), chao = (x: number, z: number) => d.altura(x, z), s = p.tel.corre(ESCAPA, Math.min(a, 0));
  // o azul: na linha até a traseira sair; depois quem manda é a escapada
  if (a <= 0) conduz(p, p.azul, s, 0);
  else { const e = f.em(a), v = e.kmh / 3.6; conduz(p, p.azul, ESCAPA, 0); rolarRodas(p.azul.g, 0, v > 3 ? 30 : 0); p.azul.g.traverse((o) => { if (o.name === "borrao") o.visible = e.kmh > 30; }); f.assentar(p.azul.g, a, chao); p.batida.por(a); p.barreira.por(a); p.brita.por(a); p.azul.u.inv.value.copy(p.azul.g.matrixWorld).invert(); }
  // os antigos à frente seguem e saem de quadro
  if (a < 2.2) tropa(p, ESCAPA, a, [[p.rivais[0], 0.36, 1.2], [p.rivais[3], 0.72, 0.2]]);
  // o preto e os rivais novos chegam pela pista
  const sP = 5414, atraso = acao(p, T_PASSA); if (t > 97) { conduz(p, p.carro, p.tel.corre(sP, a - atraso), 1.6); tropa(p, sP, a - atraso, [[p.grid[0], -0.55, 0.4], [p.grid[1], -1.0, 3.4]]); }
  // câmera A: em volta do azul; o eixo sai da direção da pista e vira o da barreira
  const m = rumoMacio(d, a <= 0 ? s : ESCAPA), gira = s2(t, 90.9, 93.6), ang0 = Math.atan2(m.tz, m.tx); let ang1 = Math.atan2(f.ao.z, f.ao.x); while (ang1 - ang0 > Math.PI) ang1 -= 2 * Math.PI; while (ang1 - ang0 < -Math.PI) ang1 += 2 * Math.PI;
  const an = mix(ang0, ang1, gira), fr = new V3(Math.cos(an), 0, Math.sin(an)), di = new V3(-fr.z, 0, fr.x), base = a <= 0 ? p.azul.g.position.clone() : f.em(Math.min(a, f.bateEm)).p; base.y = chao(base.x, base.z);
  const c = kf(t, [[86.18, { a: -46, n: 4, h: 24, o: 26, y: 0, fov: 54 }], [88.8, { a: -30, n: 5, h: 12, o: 16, y: 0.3, fov: 54 }], [91.3, { a: -19, n: 7, h: 6.2, o: 6, y: 0.5, fov: 55 }], [93.5, { a: -14, n: 11, h: 4.6, o: 2, y: 0.5, fov: 55 }], [95.6, { a: -2, n: 18, h: 4.2, o: 0.6, y: 0.6, fov: 54 }], [97.2, { a: 9, n: 16, h: 3.6, o: 0.4, y: 0.6, fov: 53 }], [T_BATE, { a: 7, n: 14, h: 3.2, o: 1.1, y: 0.7, fov: 55 }], [99.8, { a: 7.6, n: 12, h: 2.8, o: 1.5, y: 0.9, fov: 57 }]]);
  const pa = base.clone().addScaledVector(fr, c.a).addScaledVector(di, c.n); pa.y = chao(pa.x, pa.z) + c.h; const alvoA = base.clone().addScaledVector(fr, c.o); alvoA.y += c.y;
  const bum = t > T_BATE ? 0.10 * Math.exp(-(t - T_BATE) * 5) : 0; pa.y += bum * Math.sin(t * 90); pa.addScaledVector(fr, bum * Math.sin(t * 73));
  if (t < 99.32) { foco(p, base, 420); p.e.longe = 900; filma(p, pa, alvoA, c.fov, { rolar: clamp(m.cv * 5, -0.05, 0.05) * (1 - gira) }); p.e.velo = 0.03 * (1 - gira); }
  else { // câmera B: larga o azul, encontra o preto chegando, deixa passar e vai atrás dele
    // o preto é a estrela: a câmera o pega chegando, anda com ele de três quartos e fecha de lado, no lado do sol, parada no logo
    const x = p.carro.g.position, mb = rumoMacio(d, p.tel.corre(sP, a - atraso)), fb = new V3(mb.tx, 0, mb.tz), db = new V3(-mb.tz, 0, mb.tx), kb = s2(t, 99.45, 100.85);
    const L = kf(t, [[99.5, { a: 17, n: -7.5, h: 1.7, o: 0.8, y: 0.6, f: 52 }], [100.8, { a: 9.2, n: -5.6, h: 1.35, o: 0.6, y: 0.6, f: 50 }], [101.6, { a: 4.6, n: -7.4, h: 1.1, o: 0.2, y: 0.6, f: 48 }], [102.15, { a: -0.1, n: -7.4, h: 0.95, o: -0.1, y: 0.6, f: 45 }], [103.74, { a: -0.1, n: -7.4, h: 0.95, o: -0.1, y: 0.6, f: 45 }]]);
    const pb = x.clone().addScaledVector(fb, L.a).addScaledVector(db, L.n); pb.y = x.y + L.h;
    const pos = pa.clone().lerp(pb, kb), alvoB = x.clone().addScaledVector(fb, L.o * kb); alvoB.y += L.y; const th = (v: THREE.Vector3) => { const r = v.clone().sub(pos); return voltaA(Math.atan2(r.dot(f.normal), r.dot(f.ao))); }, w = s2(t, 99.32, 99.92), g = (mix(th(alvoA), th(alvoB), w) * Math.PI) / 180, dist = (v: THREE.Vector3) => Math.hypot(v.x - pos.x, v.z - pos.z), ta = (alvoA.y - pos.y) / dist(alvoA), tb = (alvoB.y - pos.y) / Math.max(1, dist(alvoB));
    const alvo = pos.clone().addScaledVector(f.ao, Math.cos(g) * 10).addScaledVector(f.normal, Math.sin(g) * 10); alvo.y = pos.y + mix(ta, tb, w) * 10;
    foco(p, w > 0.5 ? x : base, 420); p.e.longe = 900; filma(p, pos, alvo, mix(c.fov, L.f, w)); p.e.velo = 0.02 * kb * (1 - s2(t, 101, 102)); p.e.reflexo = w > 0.5 ? 1 : 0; 
  }
  if (a > 0) { // o rastro da peça comum some na cor da areia: mais quatro, um por roda, altos o bastante para aparecer contra o muro
    const roda_ = (x: number, z: number, id: number, tam: [number, number], alfa: number) => rastro(a, (q0) => { const e = f.em(q0), pt = e.p.clone().addScaledVector(e.rumo, z).add(new V3(-e.rumo.z * x, 0, e.rumo.x * x)), ch = chao(pt.x, pt.z); pt.y = ch; const v = e.v.length(); return { p: pt, chao: ch, dir: e.v.clone().normalize(), v }; }, { dt: 0.026, vida: 1.1, tam, alfa, sobe: 1.5, abre: 1.6, arrasta: 0.45, de: BRITA, ate: f.bateEm, id });
    p.poeira.por([...f.poeira(a, chao, BRITA), ...roda_(0.8, -1.9, 1, [0.55, 3.0], 0.62), ...roda_(-0.8, -1.9, 2, [0.55, 3.0], 0.62), ...roda_(0.8, 1.5, 3, [0.35, 1.7], 0.45)], p.cam.position); } // depois da câmera: a ordem das nuvens é a deste quadro
  if (t > 100) { p.batida.desligar(); p.azul.g.visible = false; } // já atrás da câmera: nada do azul volta ao quadro
  U.sCarro.value = t < 99.6 ? s : p.tel.corre(sP, a - atraso);
};

// ---------------------------------------------------------------- a primeira variante (freada, calor e disputa)
const FREIA = 836;
let calor: ((t: number) => number) | null = null;

export const TOMADAS: Tomada[] = [
  // ------------------------------------------------ abertura
  { t: 0, nome: "01 o contorno de Monza", faz: (p, k) => { tracado(p, s2(k, 0.05, 2.9), 13); p.e.dens = 0.16; foco(p, [230, 40, 0], 1500);
    livre(p, k, [[0, [60, 1560, 2050], [150, 40, -40], 56], [3.66, [-40, 1290, 1880], [130, 40, -20], 54]]); } },
  { t: 3.66, nome: "02 a pista corta o parque", faz: (p, k) => { const s0 = 2290; tropa(p, s0, k, [[p.azul, 0, 0], [p.rivais[0], 0.5, 1.5], [p.rivais[2], -0.55, 2.5]]); const x = p.azul.g.position; U.sCarro.value = p.tel.corre(s0, k);
    livre(p, k, [[0, [x.x - 105, x.y + 92, x.z + 62], [x.x + 25, x.y, x.z - 32], 50], [1.7, [x.x - 74, x.y + 66, x.z + 52], [x.x + 18, x.y, x.z - 24], 50]]); p.e.dens = 0.7; p.e.longe = 900; } },
  { t: 5.30, nome: "03 pé embaixo na reta", faz: (p, k) => { const s0 = 150; tropa(p, s0, k, [[p.azul, 0, 0.4], [p.rivais[1], 0.3, 4.6], [p.rivais[3], -0.3, 5.2], [p.rivais[5], 0.7, 1.4]]); const s = p.tel.corre(s0, k); U.sCarro.value = s; voo(p, s, 2, k, [[0, q(8, 54, 24, 60, 0, 50)], [2.9, q(-4, 40, 16, 70, 0, 50)]]); } },
  { t: 8.10, nome: "04 a reta de trás", faz: (p, k) => { const s0 = 4330; tropa(p, s0, k, [[p.azul, 0, 0], [p.rivais[2], -0.4, 3.6], [p.rivais[4], 0.5, 3.4]]); const s = p.tel.corre(s0, k); U.sCarro.value = s; voo(p, s, 0, k, [[0, q(-52, 66, 36, 14, 0, 50)], [2.4, q(-24, 58, 28, 30, 0, 50)]]); } },
  { t: 10.48, nome: "05 essa é Monza", faz: (p, k) => { const s0 = 5275, s = p.tel.corre(s0, k); tropa(p, s0, k, [[p.azul, 0, 0.6], [p.rivais[1], 0.62, 3.2], [p.rivais[4], 1.1, 1.4], [p.rivais[0], -0.5, 2.4]]); U.sCarro.value = s;
    p.v.letras.position.set(-346, 57, 800); p.v.letras.rotation.y = 0.05; p.e.letras = true; p.e.longe = 900;
    livre(p, k, [[0, [-330, 74, 1150], [-392, 40, 800], 58], [1.9, [-352, 62, 1010], [-388, 40, 720], 56], [3.6, naPista(p, 5440, -3, 17), naPista(p, 5640, 1, 1), 54]]); p.e.foco = naPista(p, 5560, 0, 0); } },
  { t: 14.00, nome: "07 a reta termina na freada", faz: (p, k) => { const t0 = 1.64, s0 = p.tel.corre(FREIA, -t0); tropa(p, s0, k, [[p.azul, 0, 0.2], [p.rivais[1], 0.4, 3.4], [p.rivais[4], -0.45, 3.2]]); const s = p.tel.corre(s0, k); U.sCarro.value = s; voo(p, s, 1, k, [[0, q(4, 52, 27, 80, 0, 52)], [2.7, q(26, 34, 16, 34, 0, 52)]]); } },
  { t: 16.68, nome: "08 lado a lado, sem vencedor", faz: (p, k) => { const s0 = 700; tropa(p, s0, k, [[p.azul, 0, 0.4], [p.rivais[0], 0.012, 3.4], [p.rivais[2], -0.36, 1.2], [p.rivais[5], -0.62, 3.8]]); const s = p.tel.corre(s0, k); U.sCarro.value = s; voo(p, s, 1.8, k, [[0, q(186, 36, 13, 0, 0, 48)], [3.5, q(214, 25, 11, 0, 0, 48)]]); } },
  // ------------------------------------------------ 1922
  { t: 20.18, nome: "10 a volta no tempo", faz: (p, k) => { const s0 = 60; conduz(p, p.azul, p.tel.corre(s0, k), 0.4); const w = k - 1.0; p.azul.u.fantasma.value = 0; U.sCarro.value = p.tel.corre(s0, k);
    livre(p, k, [[0, naPista(p, 40, 9, 9), naPista(p, 330, 1, 2), 58], [2.8, naPista(p, 86, 7, 17), naPista(p, 420, 1, 0), 58]]); foco(p, naPista(p, 300, 0, 0), 420);
    if (w > 0) { const o = naPista(p, 60, 0, 0), R = 12 + 560 * Math.pow(w / 1.7, 1.7); U.onda.value.set(o.x, o.z, R, 1); const g = s2(w, 0.35, 1.5); p.e.epocaCeu = g; p.e.grao = g; p.e.desbota = 0.5 * g; p.e.tom = [mix(1, 1.34, g), mix(1, 1.28, g), mix(1, 1.16, g)]; if (R > 420) Object.assign(p.e.partes, { torcida: false }); } } },
  { t: 22.92, nome: "11 cento e dez dias", faz: (p, k, t) => { anos20(p); const pr = s2(k, -0.6, 2.35); p.elenco.porTribuna(S_TRIB, L_TRIB, pr, false); p.elenco.obra(S_TRIB, L_TRIB, k, t); U.obra.value.set(mix(S_TRIB - 26, S_TRIB + 70, clamp(k / 2.2)), 40, 1, 0);
    livre(p, k, [[0, naPista(p, S_TRIB - 17, -4.4, 1.5), naPista(p, S_TRIB + 1, -12, 2.4), 58], [2.2, naPista(p, S_TRIB - 14, -3.0, 2.2), naPista(p, S_TRIB + 1, -12.4, 2.8), 58]]); foco(p, naPista(p, S_TRIB, L_TRIB, 0), 160); p.e.nuvens = true; } },
  { t: 25.06, nome: "12 o autódromo pronto", faz: (p, k) => { anos20(p); p.elenco.porTribuna(S_TRIB, L_TRIB, 1, true); const s0 = S_TRIB - 40, v = 30; p.anos20.forEach((f, i) => anda(p, f, s0 + v * k - [0, 7.5, 16][i], v, [0.6, 3.4, 1.6][i])); const s = s0 + v * k; U.sCarro.value = s; roda(p, s, 1.4, k, [[0, q(154, 20, 4.5, 0, 1.6, 52)], [3.2, q(124, 17, 6, 0, 1.4, 52)]]); p.e.raioSombra = 220; } },
  { t: 28.26, nome: "13 o circuito entre as árvores", faz: (p, k) => { anos20(p); p.elenco.porTribuna(S_TRIB, L_TRIB, 1, true); const s0 = S_TRIB + 10, v = 30; p.anos20.forEach((f, i) => anda(p, f, s0 + v * k - [0, 9, 20][i], v, [0.6, 3.0, 1.6][i])); const s = s0 + v * k; U.sCarro.value = s;
    livre(p, k, [[0, naPista(p, s0 - 22, 7, 7), naPista(p, s0 + 60, 0, 1), 56], [2.5, naPista(p, s0 - 18, 16, 58), naPista(p, s0 + 230, 10, 0), 54]]); foco(p, naPista(p, s0 + 60, 0, 0), 420); } },
  { t: 30.94, nome: "14 a ambição", faz: (p, k) => { anos20(p); const s0 = 1330, v = 34; p.anos20.forEach((f, i) => anda(p, f, s0 + v * k - [0, 8, 17][i], v, [-0.6, -3.4, -1.6][i])); const s = s0 + v * k; voo(p, s, -0.6, k, [[0, q(26, 26, 10, 10, 0.4, 54)], [2.6, q(14, 32, 14, 14, 0, 54)]]); } },
  { t: 32.94, funde: 0.45, nome: "15 de volta a hoje", faz: (p, k) => { const s0 = 1398; tropa(p, s0, k, [[p.azul, 0, -0.6], [p.rivais[1], 0.4, -2.4]]); const s = p.tel.corre(s0, k); U.sCarro.value = s; const g = 1 - s2(k, 0.1, 0.9); Object.assign(p.e, { grao: g * 0.8, desbota: 0.4 * g, epocaCeu: 0.7 * g }); voo(p, s, -0.6, k, [[0, q(14, 32, 14, 14, 0, 54)], [1.1, q(18, 36, 17, 18, 0, 54)]]); } },
  // ------------------------------------------------ 1950 a hoje
  { t: 33.98, nome: "16 1950", faz: (p, k) => { anos50(p); p.elenco.porTribuna(S_TRIB, L_TRIB, 1, true); const s0 = S_TRIB - 92, v = 36; p.anos50.forEach((f, i) => anda(p, f, s0 + v * k - [0, 5.5, 12, 18.5, 26][i], v, [1.0, 4.4, 2.0, 5.2, 1.4][i])); const s = s0 + v * k; U.sCarro.value = s; roda(p, s - 4, 2.6, k, [[0, q(168, 27, 6, 0, 1.4, 50)], [3.6, q(140, 19, 4.6, 0, 1.2, 52)]]); p.e.raioSombra = 220; } },
  { t: 37.60, nome: "17 a temporada inaugural", faz: (p, k) => { anos50(p); const s0 = 1260, v = 40; p.anos50.forEach((f, i) => anda(p, f, s0 + v * k - [0, 6, 13, 20, 28][i], v, [-0.4, -3.4, -1.0, -4.0, -1.8][i])); const s = s0 + v * k; voo(p, s - 8, -1.6, k, [[0, q(-8, 50, 27, 22, 0, 52)], [2.4, q(-20, 42, 20, 18, 0, 52)]]); } },
  { t: 39.96, nome: "18 casa do GP da Itália", faz: (p, k) => { const s0 = 90, v = 62, l: [Ficha, number, number][] = [[p.anos50[0], 0, 1.2], [p.anos60[0], 9, 4.4], [p.anos80[0], 18, 1.4], [p.anos80[1], 27, 4.8], [p.azul, 36, 1.4]]; for (const [f, ds, la] of l) anda(p, f, s0 + ds + v * k, v, la); const alvo = kf(k, [[0, { x: 1 }], [3.7, { x: 36 }]]).x, s = s0 + v * k + alvo; U.sCarro.value = s; roda(p, s, 2.8, k, [[0, q(148, 17, 4.2, 0, 1.2, 54)], [2.0, q(138, 16, 4.6, 0, 1.0, 54)], [3.9, q(150, 15, 4, 0, 1.0, 54)]], { dentro: [] }); } },
  { t: 43.92, nome: "19 a exceção", faz: (p, k, t) => { anos80(p); p.elenco.porFechada(); p.elenco.guardas(t); const s = p.elenco.S80; livre(p, k, [[0, naPista(p, s - 15, 1.4, 1.15), naPista(p, s + 6, 2.4, 1.2), 52], [2.9, naPista(p, s - 12, 1.8, 1.5), naPista(p, s + 8, 2.4, 1.2), 52]]); foco(p, naPista(p, s, 0, 0), 420); } },
  { t: 46.80, nome: "20 sem corrida em casa", faz: (p, k, t) => { anos80(p); p.elenco.porFechada(); p.elenco.guardas(t); const s = p.elenco.S80; livre(p, k, [[0, naPista(p, s + 12, 9, 3.2), naPista(p, s - 40, 0, 1.5), 58], [1.95, naPista(p, s + 16, 13, 12), naPista(p, s - 60, -2, 1), 58]]); foco(p, naPista(p, s, 0, 0), 420); } },
  // ------------------------------------------------ o traçado
  { t: 48.68, nome: "21 cinco mil setecentos e noventa e três metros", faz: (p, k) => { tracado(p, s2(k, 0.35, 3.5), 17); p.e.nuvens = false; p.e.dens = mix(0.12, 0.02, s2(k, 0, 1.4)); foco(p, [230, 40, 0], 1500);
    livre(p, k, [[0, [120, 1900, 1500], [205, 40, 20], 54], [1.9, [215, 3820, -330], [214, 40, -380], 50], [4.9, [215, 3740, -340], [214, 40, -388], 50]]); p.elenco.porMarcos((i) => (k - 3.5 - i * 0.085) / 0.3, 40); } },
  { t: 53.56, nome: "22 não se deixe enganar", faz: (p, k) => { tracado(p, 1, mix(17, 11, s2(k, 0, 2))); p.e.nuvens = false; p.e.dens = 0.05; foco(p, [230, 40, 0], 1500); // a mesma vista, sem corte: os marcos somem e a câmera desce para a reta principal
    livre(p, k, [[0, [215, 3740, -340], [214, 40, -388], 50], [2.3, [-250, 1050, 1250], [-250, 40, 120], 52]]); p.elenco.porMarcos(() => 1 - k / 0.35, 40); } },
  { t: 55.78, nome: "23 longas acelerações", faz: (p, k) => { const s0 = 130; tropa(p, s0, k, [[p.azul, 0, 0.4], [p.rivais[1], 0.5, 4], [p.rivais[4], 1.0, 1.4]]); const s = p.tel.corre(s0, k); U.sCarro.value = s; contorno(p, 0, 830, k, 1.6); voo(p, s, 3, k, [[0, q(6, 92, 52, 90, 0, 52)], [2.6, q(-3, 74, 38, 100, 0, 52)]]); } },
  { t: 58.24, nome: "24 a curva grande", faz: (p, k) => { const s0 = 1330; tropa(p, s0, k, [[p.azul, 0, 0], [p.rivais[3], 0.45, -2.4], [p.rivais[5], -0.5, -2.2]]); const s = p.tel.corre(s0, k); U.sCarro.value = s; contorno(p, 1130, 1760, k, 1.2, 4); livre(p, k, [[0, [-262, 300, -380], [-196, 45, -770], 54], [1.9, [-240, 285, -430], [-170, 45, -800], 54]]); foco(p, [-180, 45, -840], 600); p.e.longe = 900; } },
  { t: 60.14, nome: "25 a chicane obriga a frear", faz: (p, k) => { const s0 = p.tel.corre(2068, -0.75); tropa(p, s0, k, [[p.azul, 0, 0], [p.rivais[0], 0.6, 0], [p.rivais[2], -0.7, 0]]); const s = p.tel.corre(s0, k); U.sCarro.value = s; contorno(p, 1980, 2240, k, 1.0); livre(p, k, [[0, naPista(p, 1975, 26, 58), naPista(p, 2110, 0, 0), 50], [2.8, naPista(p, 2000, 24, 44), naPista(p, 2128, 0, 0), 50]]); foco(p, naPista(p, 2110, 0, 0), 420); p.e.longe = 900; } },
  // ------------------------------------------------ a primeira variante
  { t: 62.88, nome: "26 a primeira variante", faz: (p, k) => { const s0 = FREIA - 20; tropa(p, s0, k, [[p.azul, 0, 0.3], [p.rivais[1], 0.4, 3], [p.rivais[4], -0.45, 3.2]]); U.sCarro.value = 900; p.e.longe = 900; contorno(p, 780, 1040, k, 0.8); livre(p, k, [[0, naPista(p, 1030, 22, 74), naPista(p, 880, 3, 0), 48], [1.4, naPista(p, 1020, 20, 60), naPista(p, 890, 3, 0), 48]]); foco(p, naPista(p, 900, 0, 0), 420); } },
  { t: 64.18, nome: "27 fim da reta principal", faz: (p, k) => { const s0 = p.tel.corre(FREIA, -3.2); tropa(p, s0, k, [[p.azul, 0, 0.3], [p.rivais[1], 0.5, 3.2], [p.rivais[4], -0.55, 3.4]]); const s = p.tel.corre(s0, k); U.sCarro.value = s; voo(p, s, 1.5, k, [[0, q(2, 74, 36, 80, 0, 52)], [2.0, q(10, 27, 7.5, 30, 0.5, 54)], [3.2, q(16, 27, 9, 26, 0.4, 54)]]); faisca(p, s0, k, 66.2 - 64.18, 0.3); } },
  { t: 67.32, nome: "28 a chicane inteira", faz: (p, k) => { const s0 = p.tel.corre(FREIA, -0.05); tropa(p, s0, k, [[p.azul, 0, 0], [p.rivais[1], 0.62, 0.2], [p.rivais[4], -0.66, 0.2], [p.rivais[2], -1.25, 0], [p.rivais[5], -1.9, 0.2]]); U.sCarro.value = p.tel.corre(s0, k); p.e.longe = 900; livre(p, k, [[0, naPista(p, 1040, 24, 44), naPista(p, 880, 2, 0), 42], [2.6, naPista(p, 1046, 22, 38), naPista(p, 915, 2, 0), 44], [4.4, naPista(p, 1056, 20, 32), naPista(p, 950, 2, 0), 50]]); foco(p, naPista(p, 900, 0, 0), 420); } },
  { t: 71.72, nome: "30 quem freia por último", faz: (p, k) => { const s0 = 620; tropa(p, s0, k, [[p.azul, 0, 0.4], [p.rivais[0], -0.018, 3.5], [p.rivais[3], 0.5, 1.8], [p.rivais[5], -0.5, 1.8]]); const s = p.tel.corre(s0, k); U.sCarro.value = s; voo(p, s, 1.9, k, [[0, q(5, 40, 19, 40, 0, 50)], [2.8, q(14, 32, 13, 24, 0, 50)]]); } },
  // ------------------------------------------------ a volta, até a Parabolica
  { t: 74.44, nome: "31 a pista mergulha no parque", faz: (p, k) => { // a única passagem do preto antes da batida: ao fundo, sozinho no asfalto entre as árvores, atrás do azul
    const s0 = 1240; tropa(p, s0, k, [[p.azul, 0, 0], [p.rivais[1], 0.5, -2.2]]); const s = p.tel.corre(s0, k); conduz(p, p.carro, p.tel.corre(s0, k - 0.85), -1.6); p.e.foco = p.azul.g.position.clone(); U.sCarro.value = s; voo(p, s, 0, k, [[0, q(186, 30, 9, 0, 1.5, 44)], [2.6, q(172, 34, 12, 0, 1.5, 44)]]); p.e.dens = 1.8; } },
  { t: 77.02, nome: "32 entre árvores", faz: (p, k) => { const s0 = 1640; tropa(p, s0, k, [[p.azul, 0, 0], [p.rivais[3], 0.6, -2]]); const s = p.tel.corre(s0, k); U.sCarro.value = s; voo(p, s, 0, k, [[0, q(8, 100, 72, 40, 0, 52)], [1.5, q(2, 88, 60, 50, 0, 52)]]); } },
  { t: 78.50, nome: "33 as curvas de Lesmo", faz: (p, k) => { const s0 = 2418; tropa(p, s0, k, [[p.azul, 0, 0], [p.rivais[0], -0.6, 1]]); const s = p.tel.corre(s0, k); U.sCarro.value = s; contorno(p, 2430, 2960, k, 0.9, 4.2); livre(p, k, [[0, [742, 335, -590], [782, 45, -940], 52], [1.5, [752, 320, -615], [786, 45, -950], 52]]); foco(p, [800, 45, -960], 600); p.e.longe = 900; } },
  { t: 79.96, nome: "34 a Variante Ascari", faz: (p, k) => { const s0 = p.tel.corre(3862, -0.35); tropa(p, s0, k, [[p.azul, 0, 0], [p.rivais[2], 0.7, 0.4], [p.rivais[4], -0.7, 0.4]]); U.sCarro.value = p.tel.corre(s0, k); contorno(p, 3780, 4190, k, 1.1); livre(p, k, [[0, naPista(p, 4170, 18, 84), naPista(p, 3985, 0, 0), 52], [2.3, naPista(p, 4160, 18, 66), naPista(p, 4000, 0, 0), 52]]); foco(p, naPista(p, 3990, 0, 0), 420); p.e.longe = 900; } },
  { t: 82.22, nome: "35 a Curva Alboreto", faz: (p, k) => { const s0 = 4930; tropa(p, s0, k, [[p.azul, 0, 0], [p.rivais[0], 0.36, 1.2], [p.rivais[3], 0.72, 0.2]]); U.sCarro.value = p.tel.corre(s0, k); contorno(p, 4900, 5560, k, 2.2, 3.8); livre(p, k, [[0, [-262, 300, 660], [-268, 37, 985], 60], [3.96, [-280, 225, 715], [-276, 37, 990], 60]]); foco(p, [-270, 37, 950], 600); p.e.longe = 900; } },
  { t: 86.18, nome: "36 a batida", faz: batida },
  // ------------------------------------------------ o anel
  { t: 103.74, nome: "38 as estruturas do antigo anel", faz: (p, k) => { livre(p, k, [[0, noAnel(p, 716, -14, 1.8), noAnel(p, 738, -6, 2.6), 70], [2.8, noAnel(p, 728, -12.5, 2.6), noAnel(p, 750, -5.5, 2.8), 70]]); foco(p, noAnel(p, 735, 0, 0), 160); } },
  { t: 106.48, nome: "39 correndo a parede", faz: (p, k) => { const s = 470 + 52 * k; livre(p, 0, [[0, noAnel(p, s, 3.2, 1.5), noAnel(p, s + 26, -1.2, 1.6), 74]]); foco(p, noAnel(p, s, 0, 0), 160); p.e.velo = 0.03; } },
  { t: 108.06, nome: "40 a inclinação", faz: (p, k) => { livre(p, k, [[0, noAnel(p, 628, 17, 2.0), noAnel(p, 652, -3, 1.4), 60], [2.1, noAnel(p, 640, 15, 2.6), noAnel(p, 668, -4, 1.2), 60]]); foco(p, noAnel(p, 655, 0, 0), 160); } },
  { t: 110.10, nome: "41 a curva de concreto do alto", faz: (p, k) => { livre(p, k, [[0, noAnel(p, 2700, 6, 74), noAnel(p, 2850, 0, 0), 54], [2.3, noAnel(p, 2735, 5, 60), noAnel(p, 2885, 0, 0), 54]]); foco(p, noAnel(p, 2905, 0, 0), 420); } },
  { t: 112.42, nome: "42 quando se corria ali", faz: (p, k) => { p.anel.aparencia(1); Object.assign(p.e, { epoca: 0.5, epocaCeu: 0.5, grao: 0.7, desbota: 0.4, tom: [1.1, 1.06, 1.0] }); Object.assign(p.e.partes, { parque: false, torcida: false }); const s0 = 430, v = 52, s = s0 + v * k; poeNoAnel(p, p.anos60[0], s, -1.6); poeNoAnel(p, p.anos50[0], s - 7, 0.6); poeNoAnel(p, p.anos50[3], s - 15, -2.2);
    const x = p.anos60[0].g.position; livre(p, k, [[0, noAnel(p, s + 30, 6, 5), noAnel(p, s + 1, -1, 1), 52], [1.75, noAnel(p, s + 27, 5.5, 7), noAnel(p, s, -1, 1), 52]]); foco(p, x, 160); p.e.velo = 0.03; } },
  { t: 114.04, nome: "43 dez quilômetros", faz: (p, k) => { p.anel.fita(0, s2(k, 0.1, 3.7) * (p.anel.comprimento + 1), 17, { porCima: true }); p.e.nuvens = false; p.e.dens = mix(0.25, 0.02, s2(k, 0, 1.2)); foco(p, [230, 40, 0], 1500); livre(p, k, [[0, [-500, 1500, 1900], [190, 40, 60], 54], [1.6, [205, 3880, -290], [214, 40, -340], 50], [4.7, [215, 3800, -300], [214, 40, -340], 50]]); } },
  { t: 118.70, nome: "44 fora de uso", faz: (p, k) => { livre(p, k, [[0, noAnel(p, 860, 2, 44), noAnel(p, 740, 0, 0), 54], [1.9, noAnel(p, 842, 2, 34), noAnel(p, 725, 0, 0), 54]]); foco(p, noAnel(p, 740, 0, 0), 420); } },
  { t: 120.52, nome: "45 subindo o concreto até o céu", faz: (p, k) => { livre(p, k, [[0, noAnel(p, 742, 4.6, 0.9), noAnel(p, 752, -2, 1.0), 66], [1.5, noAnel(p, 746, 1.0, 1.3), noAnel(p, 757, -6, 2.6), 66], [2.6, noAnel(p, 748, -2.0, 1.7), noAnel(p, 758, -9, 14), 66]]); foco(p, noAnel(p, 752, 0, 0), 160); } },
  { t: 122.50, funde: 0.4, nome: "46 debaixo da ponte do anel", faz: (p, k) => { const s0 = p.tel.corre(3552, -1.75); tropa(p, s0, k, [[p.carro, 0, -0.4], [p.grid[2], 0.6, 0.6]]); const s = p.tel.corre(s0, k); U.sCarro.value = s; voo(p, s, -0.4, k, [[0, q(2, 30, 8, 30, 1.5, 54)], [1.5, q(0, 24, 2.6, 30, 1.6, 56)], [2.2, q(0, 22, 1.4, 30, 1.6, 56)], [2.8, q(0, 22, 1.5, 30, 1.6, 56)]]); } },
  { t: 125.24, nome: "47 a busca pela velocidade", faz: (p, k) => { const s0 = 4400; tropa(p, s0, k, [[p.carro, 0, 0], [p.grid[0], -0.4, 3.4], [p.grid[3], -0.8, 1]]); const s = p.tel.corre(s0, k); U.sCarro.value = s; voo(p, s, 0, k, [[0, q(-28, 74, 40, 20, 0, 50)], [3.5, q(-10, 56, 26, 40, 0, 50)]]); } },
  // ------------------------------------------------ a engenharia, sem aula
  { t: 128.78, nome: "48 correr rápido", faz: (p, k) => { const s0 = 340; tropa(p, s0, k, [[p.carro, 0, 0.4], [p.grid[1], 0.35, 3.6], [p.grid[4], -0.4, 4.2]]); const s = p.tel.corre(s0, k); U.sCarro.value = s; p.e.reflexo = 1; voo(p, s, 1.4, k, [[0, q(172, 27, 6.5, 0, 1, 50)], [3.3, q(196, 21, 5, 0, 1, 50)]]); } },
  { t: 132.08, nome: "49 poucas curvas, retas longas", faz: (p, k) => { tracado(p, 1, 13, [[5480, 5760], [0, 830], [2990, 3790], [4200, 5020]]); if (k < 0.75) U.trechos.value.forEach((x) => { const m = x.x; x.set(m, mix(m + 1, x.y, s2(k, 0, 0.75))); }); p.e.dens = 0.12; foco(p, [230, 40, 0], 1500); livre(p, k, [[0, [240, 1660, 1990], [150, 40, -50], 56], [2.3, [200, 1580, 1930], [145, 40, -40], 56]]); } },
  { t: 134.34, nome: "50 volante: as marchas subindo", faz: (p, k, t, qd) => { const s0 = 1030, s = p.tel.corre(s0, k), e = conduz(p, p.carro, s, 0); p.carro.ef1!.userData.cockpit!(e, p.tel.em(p.tel.corre(s0, qd - 134.34))); p.carro.capacete!.visible = false; U.sCarro.value = s; tropa(p, s0, k, [[p.grid[1], 0.55, 0.4]]); const a = 0.0012; noCarro(p, p.carro, k, [[0, [0, 0.83, -0.35], [0, 0.690, -0.80], 80], [2.3, [0, 0.84, -0.39], [0, 0.668, -0.80], 71]], [a * Math.sin(t * 71), a * Math.sin(t * 93 + 1), 0]); } },
  { t: 136.64, nome: "50b cortando o ar", faz: (p, k) => { const s0 = 3000; tropa(p, s0, k, [[p.carro, 0, 0], [p.grid[4], 0.42, 3.2]]); const s = p.tel.corre(s0, k); U.sCarro.value = s; p.e.reflexo = 1; voo(p, s, 0, k, [[0, q(192, 34, 12, 0, 0.5, 50)], [2.6, q(168, 24, 8, 0, 0.5, 50)]]); } },
  { t: 139.20, nome: "51 estabilidade", faz: (p, k) => { const s0 = p.tel.corre(3868, -0.3); tropa(p, s0, k, [[p.carro, 0, 0], [p.grid[0], 0.6, 0.2], [p.grid[4], -0.65, 0.2]]); const x = p.carro.g.position; U.sCarro.value = p.tel.corre(s0, k); livre(p, k, [[0, naPista(p, 3985, 34, 26), [x.x, x.y, x.z], 48], [1.9, naPista(p, 4005, 30, 18), [x.x, x.y, x.z], 46]]); foco(p, naPista(p, 3960, 0, 0), 420); p.e.longe = 900; } },
  { t: 141.02, nome: "52 freio em brasa", faz: (p, k) => { const s0 = p.tel.corre(FREIA, 0.45), s = p.tel.corre(s0, k); conduz(p, p.carro, s, 0); U.sCarro.value = s; brilha(p, s0, k); p.e.reflexo = 1; noCarro(p, p.carro, k, [[0, [1.95, 0.62, -2.75], [0.62, 0.36, -1.72], 46], [0.75, [1.75, 0.55, -2.5], [0.66, 0.35, -1.72], 42]]); } },
  { t: 141.72, nome: "53 contornar as chicanes", faz: (p, k) => { const s0 = 880; tropa(p, s0, k, [[p.carro, 0, 0], [p.grid[1], -0.7, 0.2], [p.grid[3], 0.7, 0.2]]); const s = p.tel.corre(s0, k); U.sCarro.value = s; voo(p, s, 0, k, [[0, q(164, 34, 16, 0, 0, 50)], [1.4, q(150, 30, 13, 0, 0, 50)]]); } },
  // ------------------------------------------------ os tifosi
  { t: 143.04, nome: "54 algo que transforma Monza", faz: (p, k) => { U.festa.value = 0.6; const s0 = 60; tropa(p, s0, k, [[p.carro, 0, 0.4], [p.grid[0], -0.4, 3.6], [p.grid[1], 0.45, 2.8], [p.grid[2], -0.8, 1.6]]); const s = p.tel.corre(s0, k); U.sCarro.value = s; livre(p, k, [[0, naPista(p, 120, 8, 4), naPista(p, 200, -22, 7), 58], [3.5, naPista(p, 190, 8, 9), naPista(p, 290, -26, 8), 58]]); foco(p, naPista(p, 60, 0, 0), 420); } },
  { t: 146.46, nome: "55 os tifosi", faz: (p, k, t) => { U.festa.value = 1; const st = p.elenco.setor(300, 6, -1); p.elenco.festa(st, t); perto(p, st, k, [[0, 8.0, 2.0, 1.9, 42], [1.1, 7.0, 1.2, 1.9, 42]]); } },
  { t: 147.52, nome: "56 arquibancadas de vermelho", faz: (p, k) => { U.festa.value = 1; U.sCarro.value = 420; livre(p, k, [[0, naPista(p, 250, 8, 13), naPista(p, 380, -30, 7), 54], [2.1, naPista(p, 300, 7, 10), naPista(p, 430, -30, 8), 52]]); foco(p, naPista(p, 350, 0, 0), 420); } },
  { t: 149.58, nome: "57 bandeiras e paixão", faz: (p, k, t) => { U.festa.value = 1; const st = p.elenco.setor(420, 8, -1); p.elenco.festa(st, t); perto(p, st, k, [[0, 12.5, -3.2, 3.2, 46], [2.7, 9.6, 1.0, 2.6, 44]]); } },
  { t: 152.20, nome: "58 o circuito inteiro pulsa", faz: (p, k) => { U.festa.value = 1; const s0 = 40; tropa(p, s0, k, [[p.carro, 0, 0.4], [p.grid[0], -0.4, 3.6], [p.grid[1], 0.45, 2.8], [p.grid[2], -0.8, 1.4], [p.grid[3], 0.85, 3.8], [p.grid[4], -1.2, 3.2], [p.grid[5], -1.6, 1]]); const s = p.tel.corre(s0, k); U.sCarro.value = s; voo(p, s, 1.2, k, [[0, q(166, 46, 12, 0, 3, 54)], [3.0, q(188, 40, 18, 0, 2, 56)]]); } },
  // ------------------------------------------------ fecho
  { t: 155.22, nome: "59 velocidade", faz: (p, k) => { const s0 = 4560; tropa(p, s0, k, [[p.carro, 0, 0], [p.grid[3], -0.4, 3.4]]); const s = p.tel.corre(s0, k); U.sCarro.value = s; voo(p, s, 0, k, [[0, q(64, 58, 26, 10, 0, 50)], [1.5, q(48, 50, 21, 16, 0, 50)]]); } },
  { t: 156.72, nome: "60 história", faz: (p, k) => { livre(p, k, [[0, noAnel(p, 1130, 4.4, 1.0), noAnel(p, 1142, -3, 1.6), 70], [0.6, noAnel(p, 1133, 3.8, 1.1), noAnel(p, 1145, -3.4, 1.8), 70]]); foco(p, noAnel(p, 1140, 0, 0), 160); } },
  { t: 157.22, nome: "61 emoção", faz: (p, k, t) => { U.festa.value = 1; const st = p.elenco.setor(560, 7, -1); p.elenco.festa(st, t); perto(p, st, k, [[0, 7.6, 1.8, 1.9, 40], [1, 6.8, 1.0, 1.9, 40]]); } },
  { t: 158.16, nome: "62 o passado ao lado do presente", faz: (p, k) => { const s0 = p.tel.corre(3520, -1.2); tropa(p, s0, k, [[p.carro, 0, -0.4], [p.grid[1], 0.6, 0.8], [p.grid[2], -0.6, 0.4], [p.grid[4], -1.15, -1]]); U.sCarro.value = 3520; livre(p, k, [[0, [196, 54, -356], [268, 44, -394], 62], [1.4, [186, 60, -352], [266, 44, -394], 60], [2.96, [160, 86, -338], [262, 43, -396], 58]]); foco(p, [266, 44, -394], 300); } },
  { t: 161.12, nome: "63 cada vez mais rápido", faz: (p, k) => { const s0 = 3150; tropa(p, s0, k, [[p.carro, 0, -0.2], [p.grid[0], 0.5, 1.6], [p.grid[5], -0.5, 1.8]]); const s = p.tel.corre(s0, k); U.sCarro.value = s; voo(p, s, -0.2, k, [[0, q(6, 60, 30, 50, 0, 50)], [2.7, q(-8, 42, 17, 60, 0, 50)]]); } },
  { t: 163.84, nome: "64 você encararia?", faz: (p, k) => { const s0 = 5600, s = p.tel.corre(s0, k); conduz(p, p.carro, s, 0.6); if (k < 7) { tropa(p, s0, k, [[p.grid[0], -0.5, 3.4], [p.grid[1], 0.6, 3]]); } U.sCarro.value = s; U.festa.value = 0.7; const x = p.carro.g.position, sobe = s2(k, 1.9, 4.6), c = p.d.em(s - 24, 2.4), z = kf(k, [[1.9, { x: -384, y: 70, z: 600, ax: -368, ay: 40, az: 250, f: 58 }], [4.2, { x: -372, y: 150, z: 640, ax: -330, ay: 40, az: 120, f: 56 }], [8.4, { x: 20, y: 1420, z: 1930, ax: 135, ay: 40, az: -70, f: 56 }]]);
    const pos = new V3(c.x, c.y + 8.5, c.z).lerp(new V3(z.x, z.y, z.z), sobe), alvo = new V3(x.x, x.y + 0.9, x.z - 6).lerp(new V3(z.ax, z.ay, z.az), sobe); p.e.velo = 0.03 * (1 - sobe); p.e.reflexo = k < 2 ? 1 : 0; p.e.dens = mix(1, 0.22, s2(k, 3, 7)); const longe = k > 4.4; if (k > 4.6) tracado(p, s2(k, 4.6, 7.4), 11); foco(p, longe ? [230, 40, 0] : x, longe ? 1500 : 420); p.e.focoCarro = x.clone(); p.e.longe = 900; filma(p, pos, alvo, mix(60, z.f, sobe)); } },
];

/** Rajada rara do assoalho no fim da reta (uma no vídeo). */
function faisca(p: Palco, s0: number, k: number, em: number, lado: number) { p.faiscas.por(k, (x) => { const s = p.tel.corre(s0, x); return { s, d: lado, v: p.tel.em(s).v }; }, { chao: p.d, rajadas: [{ t: em, dura: 0.5 }], vCam: new V3().copy(p.d.em(p.tel.corre(s0, k + 0.01), 0)).sub(p.d.em(p.tel.corre(s0, k - 0.01), 0)).divideScalar(0.02) }); }
/** Disco em brasa na freada da primeira variante: a temperatura vem da velocidade medida desde antes da freada. */
function brilha(p: Palco, s0: number, k: number) { calor ??= calorDoFreio((x) => p.tel.em(p.tel.corre(FREIA, x)).v, -2, 6); const t = tempoDesde(p, s0) + k; p.brasa.por(calor(t), p.tel.em(p.tel.corre(FREIA, t)).v); }
const tempoDesde = (p: Palco, s: number) => { let a = -3, b = 6; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (p.tel.corre(FREIA, m) < s) a = m; else b = m; } return (a + b) / 2; };
/** Câmera de frente para um setor da arquibancada: [tempo, distância, lado, altura, lente]. */
function perto(p: Palco, st: ReturnType<Palco["elenco"]["setor"]>, k: number, c: [number, number, number, number, number][]) { const z = kf(k, c.map(([t, r, l, h, f]) => [t, { r, l, h, f }] as [number, Record<string, number>])); const o = st.c.clone(), pos = o.clone().addScaledVector(st.fora, z.r).addScaledVector(st.ao, z.l); pos.y += z.h; o.y += 1.25; filma(p, pos, o, z.f); foco(p, st.c, 160); }

export const qual = (t: number) => { let i = 0; while (i < TOMADAS.length - 1 && t >= TOMADAS[i + 1].t - 1e-6) i++; return i; };
