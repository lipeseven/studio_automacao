// O que entra no quadro só em algumas tomadas: letreiros (presos à câmera ou de pé no terreno) e os 19 pinos das curvas.
import * as THREE from "three";
import type { Palco } from "./palco";
import { letreiro } from "./mundo";

/** As 19 curvas da pista de hoje, em metros da volta. */
export const CURVAS = [380, 1051, 1110, 1185, 2415, 2490, 2610, 3050, 3230, 3740, 3900, 4400, 4560, 4890, 5150, 5900, 6150, 6690, 6730];
const poe = (pai: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material, y = 0) => { const o = new THREE.Mesh(g, m); o.position.y = y; o.frustumCulled = false; pai.add(o); return o; };
const fosco = (c: string, e = 0.25) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, emissive: c, emissiveIntensity: e, envMapIntensity: 0.2 });
const AM = "#ffd02a", LA = "#d98a00";
function montar(p: Palco) {
  const novo = <T extends THREE.Object3D>(o: T) => { p.cena.add(o); return o; };
  const spa = novo(letreiro("SPA", 1, AM, LA)), s1 = novo(letreiro("A MONTANHA-RUSSA", 1, "#ffffff", "#1f4cc4")), s2 = novo(letreiro("DA FÓRMULA 1", 1, "#ffffff", "#1f4cc4"));
  const n21 = novo(letreiro("1921", 1, AM, LA)), n50 = novo(letreiro("1950", 1, AM, LA)), km = novo(letreiro("7,004 km", 1, AM, LA)), cv = novo(letreiro("19 CURVAS", 1, AM, LA));
  const nomes = ["Francorchamps", "Malmedy", "Stavelot"].map((n) => novo(letreiro(n, 1, "#ffffff", "#17307c", 0.12)));
  const pinos = novo(new THREE.Group()); for (const s of CURVAS) { const q = p.hoje.naLinha(s), g = new THREE.Group(); g.position.set(q.x, q.y, q.z); pinos.add(g); poe(g, new THREE.ConeGeometry(11, 52, 28).rotateX(Math.PI), fosco("#ffc814", 0.6), 30); poe(g, new THREE.SphereGeometry(18, 32, 20), fosco("#dfe5f0", 0.05), 70); poe(g, new THREE.SphereGeometry(10, 24, 16), fosco("#1f4cc4", 0.5), 80); }
  const marcas = [0, 1, 2].map(() => { const g = novo(new THREE.Group()); poe(g, new THREE.CylinderGeometry(0.012, 0.012, 1, 10).translate(0, 0.5, 0), fosco("#ffffff", 0.7)); poe(g, new THREE.SphereGeometry(0.045, 20, 14), fosco("#ffc814", 0.8)); return g; });
  const todos: THREE.Object3D[] = [spa, s1, s2, n21, n50, km, cv, ...nomes, pinos, ...marcas]; todos.forEach((o) => (o.visible = false));
  return { spa, s1, s2, n21, n50, km, cv, nomes, pinos, marcas, todos };
}
let feito: ReturnType<typeof montar> | null = null;
export const extras = (p: Palco) => (feito ??= montar(p));
export const esconderExtras = () => { if (feito) for (const o of feito.todos) o.visible = false; };

const q = new THREE.Quaternion();
/** Prende um letreiro à câmera: x, y em frações da tela (-1..1), a `dist` metros, com `larg` = fração da largura do quadro. */
export function naCamera(p: Palco, o: THREE.Mesh, x: number, y: number, larg: number, k: number, giro = 0, dist = 6) {
  if (k <= 0) { o.visible = false; return; }
  const h = Math.tan((p.cam.fov * Math.PI) / 360) * dist, w = h * p.cam.aspect, b = o.geometry.boundingBox!, e = ((2 * w * larg) / (b.max.x - b.min.x)) * k;
  o.visible = true; o.position.set(x * w, y * h, -dist).applyMatrix4(p.cam.matrixWorld); o.quaternion.copy(p.cam.quaternion).multiply(q.setFromEuler(new THREE.Euler(0.05, giro, 0))); o.scale.setScalar(Math.max(1e-4, e)); o.castShadow = false;
}
/** Letreiro de pé no terreno: `alto` = altura das letras (m), virado para a câmera só no eixo vertical, subindo do chão com `k`. */
export function noChao(p: Palco, o: THREE.Mesh, onde: THREE.Vector3, alto: number, k: number, giro = 0) {
  if (k <= 0) { o.visible = false; return; } const b = o.geometry.boundingBox!, e = alto / (b.max.y - b.min.y);
  o.visible = true; o.castShadow = true; o.scale.setScalar(e); o.position.set(onde.x, onde.y + alto * (k - 0.5) - 0.2, onde.z); o.rotation.set(0, Math.atan2(p.cam.position.x - onde.x, p.cam.position.z - onde.z) + giro, 0);
}
/** Nome de lugar visto do alto: bola no terreno, haste e o nome, sempre do mesmo tamanho na tela. */
export function placaDeLugar(p: Palco, i: number, lugar: THREE.Vector3, k: number, larg = 0.4) {
  const onde = lugar.clone().lerp(p.cam.position, 0.15); // no mesmo ponto da tela, mas acima dos morros
  const e = extras(p), n = e.nomes[i], m = e.marcas[i]; if (k <= 0) return; const d = p.cam.position.distanceTo(onde), u = d * Math.tan((p.cam.fov * Math.PI) / 360), up = new THREE.Vector3(0, 1, 0).applyQuaternion(p.cam.quaternion);
  const na = onde.clone().applyMatrix4(p.cam.matrixWorldInverse), borda = Math.max(0, 0.88 - larg), cx = na.x / (u * p.cam.aspect), foge = (THREE.MathUtils.clamp(cx, -borda, borda) - cx) * u * p.cam.aspect; // o nome não sai do quadro
  if (Math.abs(cx) > 1.2 || na.z > 0) return; m.visible = true; m.position.copy(onde); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), up); m.scale.setScalar(u * 0.16 * k); const b = n.geometry.boundingBox!; n.visible = true; n.castShadow = false; n.quaternion.copy(p.cam.quaternion); n.scale.setScalar((2 * u * p.cam.aspect * larg * k) / (b.max.x - b.min.x)); n.position.copy(onde).addScaledVector(up, u * 0.21 * k).addScaledVector(new THREE.Vector3(1, 0, 0).applyQuaternion(p.cam.quaternion), foge);
}
