// Faíscas do assoalho raspando no chão. É um momento RARO e precioso, nunca um estado do carro (regra do Felipe): uma rajada de meio
// segundo, uma ou duas no vídeo inteiro, só onde um F1 raspa de verdade: compressão, zebra atacada em velocidade ou topo de velocidade no
// fim da reta, logo antes da freada. Fora disso, nada de faísca. Na chuva quase não cabe (carro mais alto e chão molhado): no máximo uma,
// com `chuva: true`, que sai mais fraca.
//   const fa = new FaiscasEF1(); cena.add(fa.malha);
//   fa.por(t, trilho, { chao: dados, vCam, rajadas: [9.4] });     // instantes em que o assoalho toca, no tempo do vídeo
//   fa.desligar();
// O módulo segura o abuso: rajada de no máximo 0,6 s, só as duas primeiras da lista valem e abaixo de 150 km/h nada sai.
import * as THREE from "three";
import { Riscos, ac, type Chao, type Risco, type Trilho } from "./riscos";

export const DURA = 0.45, DURA_MAX = 0.6, MAX_RAJADAS = 2, V_MIN = 42; // s, s, por vídeo, m/s
/** Instante em que começa, ou instante com duração (s) e força (0 a 1). */
export type Rajada = number | { t: number; dura?: number; forca?: number };
/** Força da faísca no instante t (0 a 1): entra seca, treme e some. Serve também para a luz dela no asfalto molhado. */
export function forcaDaRajada(t: number, rajadas: Rajada[], chuva = false) {
  let f = 0;
  for (const x of rajadas.slice(0, MAX_RAJADAS)) {
    const r = typeof x === "number" ? { t: x } : x, d = Math.min(DURA_MAX, r.dura ?? DURA), a = (t - r.t) / d; if (a <= 0 || a >= 1) continue;
    f = Math.max(f, (r.forca ?? 1) * Math.min(1, a / 0.12) * Math.min(1, (1 - a) / 0.45) * (0.78 + 0.22 * Math.sin((t - r.t) * 62)));
  }
  return f * (chuva ? 0.55 : 1);
}

export class FaiscasEF1 {
  private avisou = false;
  private r = new Riscos(1400, true, 23); malha = this.r.malha;
  desligar() { this.r.por([]); }
  por(t: number, trilho: Trilho, o: { chao: Chao; rajadas: Rajada[]; /** pista molhada: rajada mais fraca */ chuva?: boolean; vCam?: THREE.Vector3; /** faíscas por segundo no máximo */ taxa?: number; /** metros atrás do centro */ sai?: number; id?: number }) {
    if (o.rajadas.length > MAX_RAJADAS && !this.avisou) { this.avisou = true; console.error(`FaiscasEF1: ${o.rajadas.length} rajadas pedidas; só as ${MAX_RAJADAS} primeiras valem (faísca é rara)`); }
    const l: Risco[] = [], dt = 1 / (o.taxa ?? 1100), vc = o.vCam ?? new THREE.Vector3(), E = 0.012, VIDA = 0.75;
    for (let i = Math.floor(t / dt); i * dt > t - VIDA; i--) {
      const t0 = i * dt, a = t - t0, h = i * 1.0 + (o.id ?? 0) * 4001, dura = 0.16 + (VIDA - 0.16) * Math.pow(ac(h, 1), 2.2); if (a > dura) continue;
      const f = forcaDaRajada(t0, o.rajadas, o.chuva); if (ac(h, 9) >= f) continue;
      const q = trilho(t0); if (q.v < V_MIN) continue; const n = o.chao.naLinha(q.s), p0 = o.chao.em(q.s - (o.sai ?? 1.5) + (ac(h, 2) - 0.5) * 0.5, q.d + (ac(h, 3) - 0.5) * 0.62), vf = q.v * (0.42 + 0.45 * ac(h, 4)), vl = (ac(h, 5) - 0.5) * 9, vy = 0.4 + 6.5 * Math.pow(ac(h, 6), 2.4), c = 1.7;
      const em = (x: number): [number, number, number] => { const u = (1 - Math.exp(-c * x)) / c; let y = 0.03 + vy * x - 4.9 * x * x; if (y < 0) { const tq = (vy + Math.sqrt(vy * vy + 0.588)) / 9.8, r = x - tq; y = Math.max(0.015, vy * 0.45 * r - 4.9 * r * r); } return [p0.x + (n.tx * vf - n.tz * vl) * u, p0.y + y, p0.z + (n.tz * vf + n.tx * vl) * u]; };
      const A = em(a), B = em(Math.max(0, a - E)), k = a / dura, e = Math.min(E, a), br = 5.5 * (1 - k * k) + 0.4;
      l.push({ x: A[0], y: A[1], z: A[2], cx: B[0] + vc.x * e, cy: B[1] + vc.y * e, cz: B[2] + vc.z * e, larg: 0.005 + 0.008 * ac(h, 7), r: br, g: br * (0.62 - 0.45 * k), b: br * Math.max(0.03, 0.26 - 0.5 * k), alfa: Math.min(1, (1 - k) * 3) });
    }
    this.r.por(l);
  }
}
