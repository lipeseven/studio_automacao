// O que entra no quadro só em algumas tomadas: letreiros (na baía, no asfalto ou presos à câmera), fiscais com a bandeira amarela e o
// carro de apoio que atende quem parou.
import * as THREE from "three";
import type { Palco } from "./palco";
import { U, junta, letreiro, material, pinta } from "./mundo";
import { alcancar, correr, pessoa3D, type Pessoa } from "../../../src/comum/corpo";
import { neutro } from "../../../../comum/codigo3d/boneco";

const V3 = THREE.Vector3, AM = "#ffd02a", LA = "#d98a00";
/** Bandeira amarela lisa: pano que ondula, preso à haste (origem = mão). */
function amarela() {
  const g = new THREE.Group(), pano = new THREE.PlaneGeometry(0.95, 0.72, 20, 12).translate(0.49, 0.72, 0);
  const m = material({ color: "#ffc80a", side: THREE.DoubleSide, flatShading: false }, { nome: "amarela", claro: true, vary: "varying float vO;", vert: "vO = uv.x * 6.0 - t * 13.0 + uv.y * 1.6; transformed.z += 0.13 * uv.x * sin(vO); transformed.y += 0.05 * uv.x * sin(uv.x * 4.5 - t * 10.0);", cor: "diffuseColor.rgb *= 0.88 + 0.14 * sin(vO + 0.8);", emite: "totalEmissiveRadiance += diffuseColor.rgb * 0.12;" });
  const h = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 1.35, 8).translate(0, 0.42, 0), material({ color: "#e9e4d6" }, { nome: "haste" })), o = new THREE.Mesh(pano, m); o.castShadow = h.castShadow = true; o.frustumCulled = h.frustumCulled = false; g.add(o, h); return g;
}
/** Bandeira do Azerbaijão em relevo, no estilo dos letreiros: três faixas, crescente e estrela de oito pontas. Altura 1, borda esquerda em x = 0. */
function bandeiraAz() {
  const g = new THREE.Group(), L = 1.7, F = 0.16, mat = (c: string) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.34, roughness: 0.6, envMapIntensity: 0, side: THREE.DoubleSide });
  const poe = (q: THREE.BufferGeometry, m: THREE.Material) => { const v = q.getAttribute("position"); for (let i = 0; i < v.count; i++) { const x = v.getX(i), w = Math.sin((x / L) * Math.PI * 2); v.setY(i, v.getY(i) + 0.055 * w); v.setZ(i, v.getZ(i) + 0.05 * w); } q.computeVertexNormals(); const o = new THREE.Mesh(q, m); o.frustumCulled = false; g.add(o); };
  ["#00a5dd", "#e8203a", "#3fae2a"].forEach((c, i) => poe(new THREE.BoxGeometry(L, 1 / 3, F, 28, 1, 1).translate(L / 2, 1 / 3 - i / 3, -F / 2), mat(c)));
  const lua = new THREE.Shape(), R = 0.125, r = 0.102, dx = 0.036, x = (R * R - r * r + dx * dx) / (2 * dx), a = Math.acos(x / R), b = Math.acos((x - dx) / r), br = mat("#ffffff"), ex = { depth: 0.02, bevelEnabled: false, curveSegments: 24 };
  lua.absarc(0, 0, R, a, Math.PI * 2 - a, false); lua.absarc(dx, 0, r, Math.PI * 2 - b, b, true); poe(new THREE.ExtrudeGeometry(lua, ex).translate(L / 2 - 0.05, 0, 0.004), br);
  const es = new THREE.Shape(); for (let i = 0; i < 16; i++) { const k = (i * Math.PI) / 8, q = i % 2 ? 0.032 : 0.07; es[i ? "lineTo" : "moveTo"](Math.sin(k) * q, Math.cos(k) * q); } es.closePath(); poe(new THREE.ExtrudeGeometry(es, ex).translate(L / 2 + 0.085, 0, 0.004), br);
  return g;
}
const LIN = 13, SEG = 90;
/** Linhas de vento do vácuo: fitas finas, sempre de frente para a câmera, com traços que correm para trás. */
function vento() {
  const n = LIN * (SEG + 1) * 2, g = new THREE.BufferGeometry(), at = (nome: string, k: number) => g.setAttribute(nome, new THREE.BufferAttribute(new Float32Array(n * k), k).setUsage(THREE.DynamicDrawUsage)), id: number[] = [];
  at("position", 3); at("tang", 3); at("como", 3); // como = lado da fita, metro ao longo da linha, força
  for (let l = 0; l < LIN; l++) for (let i = 0; i < SEG; i++) { const a = (l * (SEG + 1) + i) * 2; id.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(id);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { t: U.t },
    vertexShader: "attribute vec3 tang, como; varying vec3 q; void main(){ q = como; vec4 v = viewMatrix * vec4(position, 1.0); vec3 a = mat3(viewMatrix) * tang; vec2 n = normalize(vec2(-a.y, a.x) + 1e-5); v.xy += n * como.x * (0.012 + 0.0021 * -v.z); gl_Position = projectionMatrix * v; }",
    fragmentShader: "varying vec3 q; uniform float t; void main(){ float l = fract(q.y / 7.5 + t * 3.1), d = smoothstep(0.0, 0.12, l) * smoothstep(0.78, 0.30, l); float a = q.z * (0.10 + 0.90 * d) * smoothstep(1.0, 0.45, abs(q.x)); gl_FragColor = vec4(vec3(0.50, 0.90, 1.0) * 1.15, a); }" }));
  m.frustumCulled = false; m.renderOrder = 21; return m;
}
/** Caminhonete de apoio genérica: branca e laranja, giroflex no teto. Frente em -z. */
function apoio() {
  const bx = (l: number, a: number, c: number, x: number, y: number, z: number, h: string) => pinta(new THREE.BoxGeometry(l, a, c).translate(x, y, z), h), p = [
    bx(1.96, 0.62, 5.2, 0, 0.82, 0, "#f2f4f8"), bx(1.98, 0.2, 5.22, 0, 0.74, 0, "#ff8a1e"), bx(1.8, 0.62, 1.9, 0, 1.44, -0.35, "#2c3a55"), bx(1.72, 0.08, 1.7, 0, 1.79, -0.35, "#f2f4f8"), bx(1.98, 0.42, 0.08, 0, 1.34, 2.56, "#f2f4f8"), bx(0.08, 0.42, 1.9, -0.95, 1.34, 1.6, "#f2f4f8"), bx(0.08, 0.42, 1.9, 0.95, 1.34, 1.6, "#f2f4f8"), bx(1.5, 0.5, 0.9, 0, 1.3, 1.4, "#ff8a1e"), bx(0.34, 0.16, 0.05, -0.68, 0.95, -2.61, "#fff6d8"), bx(0.34, 0.16, 0.05, 0.68, 0.95, -2.61, "#fff6d8") ];
  for (const x of [-0.92, 0.92]) for (const z of [-1.65, 1.65]) p.push(pinta(new THREE.CylinderGeometry(0.42, 0.42, 0.3, 20).rotateZ(Math.PI / 2).translate(x, 0.42, z), "#17181c"), pinta(new THREE.CylinderGeometry(0.22, 0.22, 0.32, 14).rotateZ(Math.PI / 2).translate(x, 0.42, z), "#c9ced8"));
  const g = new THREE.Group(), m = new THREE.Mesh(junta(p), material({ vertexColors: true }, { nome: "apoio" })), luz = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.14, 0.24).translate(0, 1.9, -0.35), material({ color: "#ff9a1e" }, { nome: "giroflex", claro: true, emite: "totalEmissiveRadiance += vec3(2.4, 1.0, 0.1) * step(0.5, fract(t * 1.6 + step(0.0, vP.x) * 0.5));" }));
  m.castShadow = m.receiveShadow = true; m.frustumCulled = luz.frustumCulled = false; g.add(m, luz); return g;
}
function montar(p: Palco) {
  const novo = <T extends THREE.Object3D>(o: T) => { p.cena.add(o); o.visible = false; p.soltos.push(o); return o; }, txt = (s: string, c = AM, l = LA) => novo(letreiro(s, 1, c, l));
  const fiscais = [0, 1, 2].map((i) => novo(pessoa3D({ roupa: "mecanico", base: "#ff8a1e", faixa: "#ffffff", detalhe: "#ffd02a", pele: ["#c98d68", "#a86f4c", "#d9a27c"][i], bone: i === 2 ? "#17307c" : "#ffffff", cabelo: "#2c1d16", mao: 0.75 })));
  return { pais: txt("Azerbaijão", "#ffffff", "#1f4cc4"), bandAz: novo(bandeiraAz()), vento: novo(vento()), baku: txt("BAKU"), s1: txt("VELOCIDADE NO", "#ffffff", "#1f4cc4"), s2: txt("MEIO DE MUROS", "#ffffff", "#1f4cc4"), n16: txt("2016"), n17: txt("2017"), km: txt("6,003 km"), cv: txt("20 curvas"), larg: txt("7,6 metros"), fiscais, bandeira: novo(amarela()), apoio: novo(apoio()) };
}
let feito: ReturnType<typeof montar> | null = null;
export const extras = (p: Palco) => (feito ??= montar(p));

const q = new THREE.Quaternion();
/** Prende um letreiro à câmera: x, y em frações da tela (-1..1), a `dist` metros, com `larg` = fração da largura do quadro. */
export function naCamera(p: Palco, o: THREE.Mesh, x: number, y: number, larg: number, k: number, giro = 0, dist = 6) {
  if (k <= 0) { o.visible = false; return; }
  const h = Math.tan((p.cam.fov * Math.PI) / 360) * dist, w = h * p.cam.aspect, b = o.geometry.boundingBox!, e = ((2 * w * larg) / (b.max.x - b.min.x)) * k;
  o.visible = true; o.position.set(x * w, y * h, -dist).applyMatrix4(p.cam.matrixWorld); o.quaternion.copy(p.cam.quaternion).multiply(q.setFromEuler(new THREE.Euler(0.05, giro, 0))); o.scale.setScalar(Math.max(1e-4, e)); o.castShadow = false;
}
/** Letreiro de pé na água: `alto` = altura das letras (m), centro a `y` metros do mar, virado para `rumo`, subindo da água com `k`. */
export function noMar(p: Palco, o: THREE.Mesh, onde: THREE.Vector3, y: number, alto: number, k: number, rumo: number) {
  if (k <= 0) return; const b = o.geometry.boundingBox!, e = alto / (b.max.y - b.min.y); o.visible = true; o.castShadow = false; o.scale.setScalar(e); o.position.set(onde.x, p.d.extras.mar + y - (1 - k) * (y + alto), onde.z); o.rotation.set(0, rumo, 0);
}
/** Bandeira e nome do país em cima do título, na mesma margem esquerda dele. `cap` = altura das maiúsculas em relação às do título. */
export function pais(p: Palco, onde: THREE.Vector3, y: number, alto: number, k: number, rumo: number, cap = 0.27) {
  if (k <= 0) return; const e = extras(p), bt = e.baku.geometry.boundingBox!, u = alto / (bt.max.y - bt.min.y), v = u * cap, bp = e.pais.geometry.boundingBox!, X = new V3(Math.cos(rumo), 0, -Math.sin(rumo)), esq = bt.min.x * u, topo = y + alto / 2, linha = topo + alto * 0.13, hc = alto * cap, hb = hc * 1.16, desce = (1 - k) * (y + alto * 1.6);
  const poe = (o: THREE.Object3D, x: number, h: number, s: number) => { o.visible = true; o.scale.setScalar(s); o.position.copy(onde).addScaledVector(X, x).setY(p.d.extras.mar + h - desce); o.rotation.set(0, rumo, 0); };
  poe(e.bandAz, esq, linha + hc / 2, hb); poe(e.pais, esq + hb * 1.7 + hc * 0.5 - bp.min.x * v, linha - (e.pais.userData.base as number) * v, v); e.pais.castShadow = false; ((e.pais.material as unknown as THREE.MeshStandardMaterial[])[0]).emissiveIntensity = 0.42;
}
const ma = (x: number) => { const q = Math.min(1, Math.max(0, x)); return q * q * (3 - 2 * q); };
/** Vácuo: o ar se abre no carro da frente, fecha atrás dele e envolve o de trás. Metro e lado dos dois carros; `f` = força 0..1. */
export function vacuo(p: Palco, sf: number, df: number, st: number, dt: number, f: number, t: number) {
  if (f <= 0) return; const o = extras(p).vento, P = o.geometry.getAttribute("position") as THREE.BufferAttribute, G = o.geometry.getAttribute("tang") as THREE.BufferAttribute, C = o.geometry.getAttribute("como") as THREE.BufferAttribute, a = sf + 5.5, b = st - 5.5, eixo: { p: THREE.Vector3; x: number; z: number; s: number }[] = [];
  for (let i = 0; i <= SEG; i++) { const s = a + ((b - a) * i) / SEG, q = p.d.naLinha(s); eixo.push({ p: p.d.em(s, df + (dt - df) * ma((sf - s) / Math.max(1, sf - st))), x: -q.tz, z: q.tx, s }); }
  const pt = new V3(), an = new V3(), tg = new V3();
  for (let l = 0; l < LIN; l++) { const g = -0.12 + (l / (LIN - 1)) * (Math.PI + 0.24), cx = Math.cos(g), cy = Math.max(0, Math.sin(g)), fora = l % 3 === 0 ? 1.28 : 1, lin: THREE.Vector3[] = [];
    for (let i = 0; i <= SEG; i++) { const { p: c, x, z, s } = eixo[i], cor = (m: number, r: number) => Math.exp(-(((s - m) / r) ** 2));
      const naF = cor(sf + 0.4, 4.6), naT = cor(st + 0.3, 4.4), meio = ma((sf - 2 - s) / 3) * ma((s - st - 3) / 3), ond = 0.07 * meio * Math.sin(s * 0.55 + t * 8 + l * 1.7);
      const rx = 0.78 + 0.62 * naF + 0.62 * naT, ry = 0.80 + 0.62 * naF + 0.58 * naT; lin.push(new V3(c.x + x * (cx * rx * fora + ond), c.y + 0.24 + cy * ry * fora + ond * 0.6, c.z + z * (cx * rx * fora + ond))); }
    for (let i = 0; i <= SEG; i++) { pt.copy(lin[i]); an.copy(lin[Math.max(0, i - 1)]); tg.copy(lin[Math.min(SEG, i + 1)]).sub(an).normalize(); const j = (l * (SEG + 1) + i) * 2, u = i / SEG, forca = f * ma(u / 0.10) * ma((1 - u) / 0.14) * (l % 3 === 0 ? 0.55 : 0.88);
      for (const k of [0, 1]) { P.setXYZ(j + k, pt.x, pt.y, pt.z); G.setXYZ(j + k, tg.x, tg.y, tg.z); C.setXYZ(j + k, k ? 1 : -1, a - eixo[i].s + l * 2.9 - 1000, forca); } } }
  P.needsUpdate = G.needsUpdate = C.needsUpdate = true; o.visible = true;
}
/** Letreiro deitado no asfalto no metro `s`, com `larg` metros de uma ponta à outra; quem vem de frente para o carro lê de pé. */
export function noAsfalto(p: Palco, o: THREE.Mesh, s: number, d: number, larg: number, k: number, incl = 0.0) {
  if (k <= 0) return; const b = o.geometry.boundingBox!, e = larg / (b.max.x - b.min.x), c = p.d.naLinha(s), a = p.d.em(s, d), frente = p.d.em(s + 1.5, d), tras = p.d.em(s - 1.5, d);
  // x das letras = esquerda do carro; y = para trás da pista (o topo da letra fica do lado do carro); z = para cima
  const X = new V3(c.tz, 0, -c.tx), Y = tras.sub(frente).normalize(), Z = new V3().crossVectors(X, Y).normalize(); if (Z.y < 0) Z.negate();
  o.visible = true; o.castShadow = o.receiveShadow = true; o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, new V3().crossVectors(X, Y))); if (incl) o.rotateX(incl); o.scale.set(e * k, e * k, e); o.position.copy(a).addScaledVector(Z, 0.03 + Math.sin(incl) * e * 0.4);
}
/** Fiscal no chão, no ponto do mundo, olhando para `ang` (0 = +z). */
export function fiscal(p: Palco, i: number, onde: THREE.Vector3, ang: number, pose: (f: Pessoa) => void = () => {}) {
  const f = extras(p).fiscais[i]; f.visible = true; neutro(f); f.position.copy(onde); f.rotation.set(0, ang, 0); f.updateMatrixWorld(true); pose(f); f.updateMatrixWorld(true); return f;
}
export const corrida = (f: Pessoa, passos: number, forca = 0.75) => correr(f, passos, forca);
/** Balança a bandeira amarela com a mão direita, em oito. */
export function balanca(p: Palco, f: Pessoa, t: number) {
  const w = t * 6.2, a = f.rotation.y, lado = new V3(Math.cos(a), 0, -Math.sin(a)), fr = new V3(Math.sin(a), 0, Math.cos(a)), mao = f.position.clone().addScaledVector(lado, -0.42 - 0.13 * Math.sin(w)).addScaledVector(fr, 0.30 + 0.05 * Math.cos(w)).setY(f.position.y + 1.50 + 0.07 * Math.sin(w * 2));
  alcancar(f, "D", mao); f.updateMatrixWorld(true); const m = (f.userData.juntas.pulsoD as THREE.Object3D).getWorldPosition(new V3()), b = extras(p).bandeira;
  b.visible = true; b.position.copy(m); b.rotation.set(0, a + Math.PI, 0); b.rotateZ(0.25 + 0.6 * Math.sin(w)); b.rotateX(0.22 * Math.cos(w));
}
export { U };
