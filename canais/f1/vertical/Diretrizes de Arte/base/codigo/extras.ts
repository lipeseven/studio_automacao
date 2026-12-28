// O que entra na cidade só em algumas tomadas: letreiros presos à câmera, termômetro gigante na baía, o "19" e os pinos das
// curvas, o calor dentro do cockpit, a cota entre a roda e o muro, o piloto correndo no fim de tarde.
import * as THREE from "three";
import { folga, type Palco } from "./palco";
import type { Ficha } from "./carros";
import { U, letreiro } from "./mundo";
import { pessoa3D } from "../../../src/comum/corpo";
import { colete3D } from "./colete";

const V3 = THREE.Vector3;
export const CURVAS = [442, 505, 588, 760, 965, 1250, 1796, 2015, 2203, 2631, 2777, 2835, 3043, 3583, 3860, 4322, 4379, 4640, 4715];
const luz = (c: string, f: number) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(f), toneMapped: false });
const fosco = (c: string, e = 0.25) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, emissive: c, emissiveIntensity: e, envMapIntensity: 0.2 });
const poe = (pai: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.frustumCulled = false; pai.add(o); return o; };
/** Gota em pé, com a base em y = 0 e 1 m de altura. */
export const gGota = () => new THREE.LatheGeometry([...Array(24)].map((_, i) => { const u = i / 23, y = u; return new THREE.Vector2(0.36 * Math.sin(Math.PI * Math.pow(u, 0.62)) * (1 - 0.35 * u), y); }), 40);

function montar(p: Palco) {
  const c = p.cena, novo = <T extends THREE.Object3D>(o: T) => { c.add(o); return o; };
  const t1 = novo(letreiro("SINGAPURA", 1, "#ffd02a", "#d97f0a", 0.22)), t2 = novo(letreiro("CALOR EXTREMO", 1, "#ff8a30", "#c23a12", 0.22)), t60 = novo(letreiro("60 °C", 1, "#ff9a2e", "#d23c10", 0.24)), n25 = novo(letreiro("2025", 1, "#ffd02a", "#e08a00", 0.24)), n19 = novo(letreiro("19", 1, "#ffd02a", "#e08a00", 0.24));
  // termômetro: haste de vidro com escala, bulbo e coluna laranja (origem no pé)
  const termo = novo(new THREE.Group()); poe(termo, new THREE.SphereGeometry(9.4, 40, 28), new THREE.MeshStandardMaterial({ color: "#f1f5ff", roughness: 0.12, transparent: true, opacity: 0.30, envMapIntensity: 0.9 }), 0, 9, 0); poe(termo, new THREE.CapsuleGeometry(5.6, 74, 12, 40), new THREE.MeshStandardMaterial({ color: "#f1f5ff", roughness: 0.12, transparent: true, opacity: 0.26, envMapIntensity: 0.9 }), 0, 52, 0);
  poe(termo, new THREE.SphereGeometry(7.4, 40, 28), luz("#ff6a1c", 1.25), 0, 9, 0); const coluna = poe(termo, new THREE.CylinderGeometry(3, 3, 1, 32).translate(0, 0.5, 0), luz("#ff7a22", 1.3), 0, 12, 0); for (let i = 0; i < 12; i++) poe(termo, new THREE.BoxGeometry(i % 3 ? 3.4 : 6, 0.9, 0.9), fosco("#ffffff", 0.7), i % 3 ? 7.6 : 8.8, 24 + i * 5.2, 0);
  const gota = novo(new THREE.Group()); poe(gota, gGota(), new THREE.MeshStandardMaterial({ color: "#3f9dff", emissive: "#1560d8", emissiveIntensity: 0.75, roughness: 0.08, envMapIntensity: 1.1 })); 
  const pinos = novo(new THREE.Group()); for (const s of CURVAS) { const q = p.d.naLinha(s), g = new THREE.Group(); g.position.set(q.x, q.y, q.z); pinos.add(g); poe(g, new THREE.SphereGeometry(15, 32, 20), fosco("#ffffff", 0.3), 0, 62, 0); poe(g, new THREE.ConeGeometry(9, 44, 32).rotateX(Math.PI), fosco("#ffc814", 0.7), 0, 28, 0); poe(g, new THREE.SphereGeometry(8, 24, 16), fosco("#1f4cc4", 0.5), 0, 66, 0).scale.setScalar(1.35); }
  // calor preso no cockpit: volume que brilha mais no miolo, sem fumaça
  const calor = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32).scale(0.40, 0.42, 0.80), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.FrontSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { f: { value: 0 }, t: { value: 0 } },
    vertexShader: "varying vec3 n, v, q; void main(){ q = position; vec4 p = modelViewMatrix * vec4(position, 1.0); n = normalize(normalMatrix * normal); v = normalize(-p.xyz); gl_Position = projectionMatrix * p; }", fragmentShader: "varying vec3 n, v, q; uniform float f, t; void main(){ float k = pow(max(dot(normalize(n), normalize(v)), 0.0), 1.7); float o = 0.85 + 0.15 * sin(q.y * 16.0 - t * 5.0 + sin(q.z * 7.0 + t) * 1.5); gl_FragColor = vec4(vec3(1.35, 0.42, 0.05) * k * o * f, 0.0); }" })); calor.frustumCulled = false; calor.renderOrder = 6; novo(calor);
  // cota da roda ao muro: duas travas e a barra
  const cota = novo(new THREE.Group()), mc = luz("#ffc814", 1.7); const barra = poe(cota, new THREE.BoxGeometry(1, 0.05, 0.05), mc), tr = [-1, 1].map(() => poe(cota, new THREE.BoxGeometry(0.05, 0.34, 0.05), mc));
  const corredor = novo(pessoa3D({ roupa: "atleta", base: "#f3f5fb", faixa: "#ffc814", detalhe: "#1f4cc4", cabelo: "#2c1d16", faixaCabeca: "#ffc814", mao: 0.7 })), parceiro = novo(pessoa3D({ roupa: "atleta", base: "#1f4cc4", faixa: "#ffffff", detalhe: "#ffc814", pele: "#8a5a3c", cabelo: "#1a1210", bone: "#ffc814", mao: 0.7 }));
  const garrafa = novo(new THREE.Group()); const plast = new THREE.MeshStandardMaterial({ color: "#dff2ff", roughness: 0.08, transparent: true, opacity: 0.38, envMapIntensity: 1 }); poe(garrafa, new THREE.LatheGeometry([[0, 0], [0.034, 0], [0.037, 0.01], [0.037, 0.06], [0.033, 0.08], [0.037, 0.10], [0.037, 0.155], [0.022, 0.18]].map(([a, b]) => new THREE.Vector2(a, b)), 36), plast); const agua = poe(garrafa, new THREE.CylinderGeometry(0.031, 0.031, 1, 28).translate(0, 0.5, 0), fosco("#2f9bff", 0.55), 0, 0.006, 0); poe(garrafa, new THREE.CylinderGeometry(0.024, 0.026, 0.026, 28), fosco("#ffc814", 0.25), 0, 0.19, 0); poe(garrafa, new THREE.CylinderGeometry(0.008, 0.011, 0.03, 20), fosco("#ffffff", 0.3), 0, 0.216, 0);
  // o colete por fora do piloto translúcido, dentro do carro
  const coleteC = colete3D(); coleteC.scale.set(1.07, 1, 1.09); coleteC.position.set(0, -0.92, 0); p.carro.dono!.userData.juntas.coluna.add(coleteC);
  const todos: THREE.Object3D[] = [t1, t2, t60, n19, n25, termo, gota, pinos, calor, cota, corredor, parceiro, garrafa, coleteC];
  for (const l of [t1, t2, t60, n25, n19]) (l.material as THREE.MeshStandardMaterial[]).forEach((m, i) => (m.emissiveIntensity = i ? 0.2 : 0.42));
  n25.castShadow = false; todos.forEach((o) => (o.visible = false));
  return { n2025: (_: Palco) => n25, t1, t2, t60, n19, termo, coluna, gota, pinos, calor, cota, barra, tr, corredor, parceiro, garrafa, agua, coleteC, todos };
}
let feito: ReturnType<typeof montar> | null = null;
export const extras = (p: Palco) => (feito ??= montar(p));
export const esconderExtras = () => { for (const m of muros.values()) m.malha.visible = false; if (feito) for (const o of feito.todos) o.visible = false; };

const q = new THREE.Quaternion();
/** Prende um letreiro à câmera: x, y em frações da tela (-1..1), a `dist` metros, com `larg` = fração da largura do quadro. */
export function naCamera(p: Palco, o: THREE.Mesh, x: number, y: number, larg: number, k: number, giro = 0, dist = 6) {
  if (k <= 0) { o.visible = false; return; }
  const h = Math.tan((p.cam.fov * Math.PI) / 360) * dist, w = h * p.cam.aspect, b = o.geometry.boundingBox!, e = ((2 * w * larg) / (b.max.x - b.min.x)) * k;
  o.visible = true; o.position.set(x * w, y * h, -dist).applyMatrix4(p.cam.matrixWorld); o.quaternion.copy(p.cam.quaternion).multiply(q.setFromEuler(new THREE.Euler(0.05, giro, 0))); o.scale.setScalar(Math.max(1e-4, e)); o.castShadow = false;
}
/** Carroceria vira fantasma e mostra o piloto translúcido com o calor em volta. */
export function radiografia(p: Palco, f: Ficha, t: number, o: { fant: number; calor: number; frio?: number; colete?: boolean }) {
  const e = extras(p), a = f.dono!.userData.ajuste; f.u.fantasma.value = o.fant > 0.99 ? 0 : o.fant; f.u.corFantasma.value.set("#8fb8ff"); const m = 1 - Math.min(1, Math.max(0, (o.fant - 0.3) / 0.7));
  a.vidro.value = m; a.corpoAgua.value = -0.1; a.corpoCalor.value = 1.6 * o.calor; a.corpoFrio.value = o.frio ?? 0; a.tempo.value = t; f.casco!.userData.calor.value = 0.5 * o.calor * m;
  f.g.updateMatrixWorld(true); e.calor.visible = o.calor > 0; e.calor.position.copy(f.g.localToWorld(new V3(0, 0.55, -0.35))); e.calor.quaternion.copy(f.g.quaternion); if (e.calor.parent !== f.g.parent && f.g.parent) f.g.parent.add(e.calor); (e.calor.material as THREE.ShaderMaterial).uniforms.f.value = 0.55 * o.calor; (e.calor.material as THREE.ShaderMaterial).uniforms.t.value = t; e.coleteC.visible = !!o.colete;
}

/** O muro de verdade, medido por raio a partir da pista (os dois lados, a cada 3 m), com uma faixa que acende rente a ele. */
const PASSO = 3, muros = new Map<string, { malha: THREE.Mesh; dist: [Float32Array, Float32Array]; s0: number }>();
export function muro(p: Palco, s0: number, s1: number) {
  const ch = `${s0}|${s1}`, ja = muros.get(ch); if (ja) return ja;
  const n = Math.ceil((s1 - s0) / PASSO) + 1, dist: [Float32Array, Float32Array] = [new Float32Array(n), new Float32Array(n)], pos: number[] = [], m: number[] = [], ind: number[] = [];
  ([-1, 1] as const).forEach((l, q) => { const b = Float32Array.from({ length: n }, (_, i) => folga(p, s0 + i * PASSO, l)); for (let i = 0; i < n; i++) dist[q][i] = Math.min(b[i], b[Math.max(0, i - 1)], b[Math.min(n - 1, i + 1)]);
    for (let i = 0; i < n; i++) { const s = s0 + i * PASSO, e = p.d.em(s, l * Math.max(0, Math.min(30, b[i]) - 0.06)), k = pos.length / 3; for (const h of [0.08, 1.02]) { pos.push(e.x, e.y + h, e.z); m.push(s, h); } if (i && b[i] < 15 && b[i - 1] < 15 && Math.abs(b[i] - b[i - 1]) < 1.6) ind.push(k - 2, k - 1, k, k - 1, k + 1, k); } });
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("m", new THREE.Float32BufferAttribute(m, 2)); g.setIndex(ind);
  const malha = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { mu: U.muros },
    vertexShader: "attribute vec2 m; varying vec2 q; void main(){ q = m; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: "varying vec2 q; uniform vec4 mu; void main(){ if (q.x < mu.x || q.x > mu.y) discard; float cr = exp(-(mu.y - q.x) / 12.0), b = smoothstep(0.94, 0.98, q.y) + smoothstep(0.16, 0.12, q.y); gl_FragColor = vec4(vec3(1.35, 0.72, 0.03) * (0.85 + 1.2 * cr + 0.7 * b), mu.z * (0.80 + 0.2 * b)); }" }));
  malha.frustumCulled = false; malha.renderOrder = 4; p.cena.add(malha); const r = { malha, dist, s0 }; muros.set(ch, r); return r;
}
/** Metros da linha ideal até o muro da direita, alisado. */
export function atePorMuro(p: Palco, s: number, s0: number, s1: number) { const { dist } = muro(p, s0, s1), v = dist[1], u = (s - s0) / PASSO; let a = 0, w = 0; for (let i = -8; i <= 8; i++) { const k = Math.max(0, Math.min(v.length - 1, u + i)), j = Math.floor(k), f = k - j, x = v[j] * (1 - f) + v[Math.min(v.length - 1, j + 1)] * f, g = Math.exp(-((i / 4) ** 2)); a += Math.min(x, 9) * g; w += g; } return a / w; }
