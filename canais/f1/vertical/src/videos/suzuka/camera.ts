// Câmera do take: um voo contínuo. Começa no alto (letras, S inteiro, roda-gigante), mergulha até o carro, corre ao lado dele
// com a arquibancada levantando ao fundo e termina atrás, subindo para revelar a roda-gigante. Em torno do carro ela é
// polar (ângulo, raio, altura): nunca cruza o carro no caminho entre duas posições.
import * as THREE from "three";
import type { Dados } from "./dados";

export const S_INI = 1078, VEL = 1.1; // metro da volta no quadro 0; 1,1 = velocidade da linha do modelo (61-67 m/s) vezes 1,1
type Chave = { t: number; ang: number; r: number; h: number; olha: number; oh: number; fov: number };
// ang: 0 = atrás, 90 = à direita do carro, 180 = na frente; olha = metros à frente do carro; oh = altura do alvo
export const CHAVES: Chave[] = [
  { t: 0.0, ang: 10, r: 26, h: 12, olha: 6, oh: 1.0, fov: 60 },
  { t: 2.2, ang: 14, r: 14, h: 5.0, olha: 5, oh: 1.0, fov: 60 },
  { t: 3.3, ang: 34, r: 10.6, h: 2.2, olha: 2.2, oh: 1.0, fov: 60 },
  { t: 4.6, ang: 90, r: 12.6, h: 1.15, olha: 0.2, oh: 2.1, fov: 57 },
  { t: 5.9, ang: 150, r: 9.6, h: 1.2, olha: -0.3, oh: 2.0, fov: 56 },
  { t: 7.1, ang: 70, r: 12.6, h: 1.8, olha: 0.5, oh: 2.1, fov: 58 },
  { t: 8.1, ang: 6, r: 9.6, h: 2.8, olha: 6, oh: 2.0, fov: 62 },
  { t: 8.95, ang: -25, r: 12.2, h: 3.3, olha: 3, oh: 3.4, fov: 61 },
  { t: 9.6, ang: -54, r: 15.5, h: 4.0, olha: 1, oh: 4.2, fov: 60 },
];
const INI = { p: new THREE.Vector3(846, 14, 318), a: new THREE.Vector3(640, -26, 110), fov: 66 };
const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const sm = (x: number) => { const k = clamp(x); return k * k * k * (k * (k * 6 - 15) + 10); };

/** Catmull-Rom monótona no tempo (sem passar do ponto entre chaves). */
function curva(k: keyof Chave, t: number) {
  const c = CHAVES, n = c.length;
  if (t <= c[0].t) return c[0][k];
  if (t >= c[n - 1].t) return c[n - 1][k];
  let i = 0;
  while (t > c[i + 1].t) i++;
  const incl = (j: number) => (c[j + 1][k] - c[j][k]) / (c[j + 1].t - c[j].t);
  const m = (j: number) => { if (j === 0 || j === n - 1) return 0; const a = incl(j - 1), b = incl(j); return a * b <= 0 ? 0 : (2 * a * b) / (a + b); };
  const h = c[i + 1].t - c[i].t, u = (t - c[i].t) / h, u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * c[i][k] + (u3 - 2 * u2 + u) * h * m(i) + (-2 * u3 + 3 * u2) * c[i + 1][k] + (u3 - u2) * h * m(i + 1);
}

let tab: Float64Array | null = null;
/** Metro da volta no segundo t (integra a velocidade de verdade da linha). */
export function metroEm(d: Dados, t: number) {
  if (!tab) { tab = new Float64Array(2400); let s = S_INI; for (let i = 0; i < 2400; i++) { tab[i] = s; s += (d.naLinha(s).v * VEL) / 200; } }
  const u = clamp((t + 0.5) * 200, 0, 2398), i = Math.floor(u);
  return tab[i] + (tab[i + 1] - tab[i]) * (u - i) - (tab[100] - S_INI);
}

export function filmar(d: Dados, cam: THREE.PerspectiveCamera, t: number) {
  const s = metroEm(d, t), c = d.naLinha(s);
  // direção suavizada em ~36 m: a câmera não sacode e o carro "dança" dentro do quadro ao trocar de lado
  let tx = 0, tz = 0, cv = 0;
  for (let k = -6; k <= 6; k++) { const q = d.naLinha(s + k * 3); tx += q.tx; tz += q.tz; cv += q.curv / 13; }
  const L = Math.hypot(tx, tz); tx /= L; tz /= L;
  const a = (curva("ang", t) * Math.PI) / 180, r = curva("r", t), dx = -tx * Math.cos(a) - tz * Math.sin(a), dz = -tz * Math.cos(a) + tx * Math.sin(a);
  const p = new THREE.Vector3(c.x + dx * r, 0, c.z + dz * r);
  p.y = Math.max(c.y + curva("h", t), d.altura(p.x, p.z) + 0.7);
  const f = d.naLinha(s + Math.max(0, curva("olha", t))), o = curva("olha", t);
  const alvo = o >= 0 ? new THREE.Vector3(f.x, f.y + curva("oh", t), f.z) : new THREE.Vector3(c.x + tx * o, c.y + curva("oh", t), c.z + tz * o);
  // mergulho: do ponto fixo no alto para a câmera do carro
  const m = sm((t - 0.15) / 2.75), mo = sm((t - 0.3) / 1.9);
  const ini = INI.p.clone().add(new THREE.Vector3(-26, 3, -22).multiplyScalar(t * 0.6));
  p.lerpVectors(ini, p.clone(), m);
  alvo.lerpVectors(INI.a, alvo.clone(), mo);
  cam.position.copy(p);
  cam.fov = INI.fov + (curva("fov", t) - INI.fov) * m;
  cam.near = clamp((p.y - c.y) * 0.08, 0.25, 3);
  cam.far = 12000;
  // inclina para dentro da curva, como drone de corrida
  const rolar = clamp(cv * 7, -0.075, 0.075) * sm((t - 1.2) / 1.6) * Math.cos(a);
  cam.up.set(0, 1, 0);
  cam.lookAt(alvo);
  // o carro inteiro no quadro, sempre: gira a câmera só o que faltar, em curva suave (sem degrau)
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld(true);
  let x0 = 9, x1 = -9;
  for (const e of [-2.8, 2.8]) for (const l of [-0.95, 0.95]) for (const y of [0, 1]) {
    const q = new THREE.Vector3(c.x + c.tx * e - c.tz * l, c.y + y, c.z + c.tz * e + c.tx * l).project(cam);
    x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x);
  }
  const centro = (x0 + x1) / 2, folga = Math.max(0.03, 0.88 - (x1 - x0) / 2);
  const falta = (centro - folga * Math.tanh(centro / folga)) * sm((t - 1.7) / 0.9);
  cam.rotateY(-Math.atan(falta * Math.tan((cam.fov * Math.PI) / 360) * cam.aspect));
  cam.rotateZ(-rolar);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld(true);
  return { s, c };
}
