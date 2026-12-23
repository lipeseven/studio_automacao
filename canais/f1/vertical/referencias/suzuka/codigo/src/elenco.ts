// Gente e objetos de cena: pista de testes dos anos 60 (galpão, caminhão, técnicos com cronômetro), bandeirada, luzes de
// largada, paddock e o piloto ao lado do carro parado. Bonecos articulados da biblioteca, sem marcas.
import * as THREE from "three";
import { criarPiloto } from "../../../../comum/remotion/modelos/extras";
import { acenar, andar, animar, apontar, carregar as segurar, faseDoPasso, neutro, olhar } from "../../../../comum/remotion/modelos/boneco";
import type { Dados } from "./dados";
import { U, junta, material, pinta } from "./mundo_suzuka";

export type Elenco = { grupo: THREE.Group; fixos: THREE.Group; galpao: THREE.Group; portico: THREE.Group; luzes: THREE.MeshStandardMaterial[]; tecnicos: THREE.Object3D[]; bandeira: THREE.Group; fiscal: THREE.Object3D; paddock: THREE.Object3D[]; mesas: THREE.Group; piloto: THREE.Object3D; esconder: () => void; chave: () => string };
/** Ponto no espaço da pista mesmo longe dela (d > 30): altura do terreno. */
export const longe = (d: Dados, s: number, lat: number) => { const p = d.naLinha(s), x = p.x - p.tz * lat, z = p.z + p.tx * lat; return new THREE.Vector3(x, Math.abs(lat) < 29 ? d.piso(s, lat) : d.altura(x, z), z); };
const rumo = (d: Dados, s: number) => { const p = d.naLinha(s); return Math.atan2(p.tx, p.tz); }; // +z do objeto = sentido da pista

const arruma = (o: THREE.Object3D) => { o.traverse((q) => { const m = q as THREE.Mesh; if (!m.isMesh) return; m.castShadow = m.receiveShadow = true; for (const x of Array.isArray(m.material) ? m.material : [m.material]) if (x instanceof THREE.MeshStandardMaterial) { x.envMapIntensity = 0.3; x.roughness = Math.max(0.5, x.roughness); } }); return o; };
const bx = (l: number, a: number, c: number, x: number, y: number, z: number, h: string, ry = 0, rz = 0) => pinta(new THREE.BoxGeometry(l, a, c).rotateZ(rz).rotateY(ry).translate(x, y, z), h);
const cil = (r: number, a: number, x: number, y: number, z: number, h: string, n = 14) => pinta(new THREE.CylinderGeometry(r, r, a, n).translate(x, y, z), h);

/** Galpão de testes: madeira creme, telhado de zinco em duas águas, portão aberto; ao lado, caminhão, tambores e pneus. */
function galpao60() {
  const g = new THREE.Group(), p: THREE.BufferGeometry[] = [], creme = "#e9dfc6", verde = "#4d6f60", zinco = "#a3acb2";
  // frente voltada para -x (pista); comprimento em z
  p.push(bx(0.2, 4.4, 5, -4, 2.2, -5.5, creme), bx(0.2, 4.4, 5, -4, 2.2, 5.5, creme), bx(0.2, 1.1, 6, -4, 3.85, 0, creme), bx(0.2, 4.4, 16, 4, 2.2, 0, creme), bx(8, 4.4, 0.2, 0, 2.2, -8, creme), bx(8, 4.4, 0.2, 0, 2.2, 8, creme));
  p.push(bx(0.24, 0.5, 16.1, -4.02, 0.45, 0, verde), bx(0.26, 0.28, 16.1, -4.03, 4.3, 0, verde));
  for (const z of [-6.6, -4.4, 4.4, 6.6]) p.push(bx(0.1, 1.2, 1.4, -4.12, 2.4, z, "#6f8794"), bx(0.14, 0.1, 1.6, -4.14, 3.05, z, "#ffffff"), bx(0.14, 0.1, 1.6, -4.14, 1.75, z, "#ffffff"), bx(0.14, 1.3, 0.08, -4.14, 2.4, z, "#ffffff"));
  for (let k = 0; k < 24; k++) for (const s of [-1, 1]) p.push(bx(4.75, 0.09, 0.72, s * 2.15, 5.25, -8.3 + k * 0.722, k % 2 ? zinco : "#96a0a7", 0, -s * 0.36));
  p.push(bx(7.4, 0.05, 15.4, 0, 0.03, 0, "#8c8f94"), bx(0.5, 0.9, 4, 3.2, 0.45, -3, "#8a6742"), bx(0.6, 0.07, 4.2, 3.2, 0.93, -3, "#a57e52"));
  const pneu = (x: number, y: number, z: number) => pinta(new THREE.TorusGeometry(0.25, 0.1, 8, 18).rotateX(Math.PI / 2).translate(x, y, z), "#212329");
  for (const [x, z, n] of [[-5.2, -3.9, 4], [-5.1, -4.8, 3], [-5.6, 4.4, 5]]) for (let k = 0; k < n; k++) p.push(pneu(x, 0.11 + k * 0.2, z));
  for (const [x, z, h] of [[-4.9, 6.6, "#b0432f"], [-4.8, 7.3, "#3f6f8f"], [-5.4, 7.0, "#c79a3a"]] as [number, number, string][]) p.push(cil(0.29, 0.88, x, 0.44, z, h), cil(0.3, 0.04, x, 0.6, z, "#e6e1d2"), cil(0.3, 0.04, x, 0.3, z, "#e6e1d2"));
  // caminhão de carroceria de madeira
  const T = (l: number, a: number, c: number, x: number, y: number, z: number, h: string) => p.push(bx(l, a, c, x + 0.5, y, z + 13.4, h));
  T(2.1, 1.0, 1.4, 0, 1.0, 3.0, "#5f8f8a"); T(2.0, 0.85, 1.1, 0, 1.9, 2.6, "#5f8f8a"); T(1.8, 0.6, 1.14, 0, 1.92, 2.62, "#8ba3ad"); T(2.1, 0.1, 1.2, 0, 2.36, 2.6, "#efe8d4"); T(2.2, 0.16, 4, 0, 1.02, 0, "#7a5a3a"); for (const s of [-1, 1]) for (const y of [1.3, 1.6]) T(0.06, 0.2, 4, s * 1.07, y, 0, "#9c7549"); T(2.2, 0.55, 0.06, 0, 1.42, -2, "#9c7549");
  for (const s of [-1, 1]) for (const z of [2.9, -1.2]) p.push(pinta(new THREE.CylinderGeometry(0.42, 0.42, 0.26, 18).rotateZ(Math.PI / 2).translate(0.5 + s * 0.92, 0.42, 13.4 + z), "#212329"), pinta(new THREE.CylinderGeometry(0.2, 0.2, 0.28, 12).rotateZ(Math.PI / 2).translate(0.5 + s * 0.92, 0.42, 13.4 + z), "#e6e1d2"));
  // biruta
  p.push(cil(0.06, 7, -4.6, 3.5, -9.6, "#f2efe6"), pinta(new THREE.CylinderGeometry(0.14, 0.34, 1.7, 10).rotateZ(Math.PI / 2 - 0.25).translate(-3.7, 6.7, -9.6), "#d8643a"));
  const m = new THREE.Mesh(junta(p), material({ vertexColors: true, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; g.add(m);
  return g;
}
function portico() {
  const g = new THREE.Group(), p: THREE.BufferGeometry[] = [], luzes: THREE.MeshStandardMaterial[] = [];
  p.push(bx(0.35, 7.2, 0.35, -10.5, 3.6, 0, "#2a3140"), bx(0.35, 7.2, 0.35, 10.5, 3.6, 0, "#2a3140"), bx(21.4, 0.9, 0.4, 0, 6.9, 0, "#2a3140"), bx(3.6, 1.0, 0.5, 0, 6.0, 0.05, "#14171f"));
  const m = new THREE.Mesh(junta(p), material({ vertexColors: true })); m.castShadow = true; g.add(m);
  for (let k = 0; k < 4; k++) { const mt = material({ color: "#3a1210", emissive: "#ff2a16", emissiveIntensity: 0, roughness: 0.4 }); luzes.push(mt); const o = new THREE.Mesh(new THREE.CircleGeometry(0.3, 24).rotateY(Math.PI).translate(-1.2 + k * 0.8, 6.0, -0.22), mt); g.add(o); }
  return { g, luzes };
}
/** Bandeira quadriculada de pano, presa a uma haste (origem = mão). */
function quadriculada() {
  const g = new THREE.Group(), pano = new THREE.PlaneGeometry(1.7, 1.15, 24, 14).translate(0.88, 0.62, 0);
  const m = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.9, envMapIntensity: 0.25 });
  m.onBeforeCompile = (s) => {
    s.uniforms.t = U.t;
    s.vertexShader = "uniform float t; varying vec2 vQ;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvQ = uv; transformed.z += 0.26 * uv.x * sin(uv.x * 6.0 - t * 13.0 + uv.y * 1.6); transformed.y += 0.10 * uv.x * sin(uv.x * 4.5 - t * 10.0);");
    s.fragmentShader = "varying vec2 vQ;\n" + s.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.rgb = mod(floor(vQ.x * 9.0) + floor(vQ.y * 6.0), 2.0) < 0.5 ? vec3(0.012) : vec3(0.93);");
  };
  const o = new THREE.Mesh(pano, m); o.castShadow = true; o.frustumCulled = false;
  const h = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.75, 8).translate(0, 0.45, 0), material({ color: "#e9e4d6" })); h.castShadow = true;
  g.add(o, h);
  return g;
}

export function montarElenco(d: Dados): Elenco {
  const grupo = new THREE.Group(), fixos = new THREE.Group(); grupo.add(fixos);
  const galpao = galpao60(); { const s = 205, p = longe(d, s, 25); galpao.position.copy(p); galpao.rotation.y = rumo(d, s) + Math.PI; } // -x do galpão olha para a pista
  // a pista fica à esquerda do galpão (d menor): conferido no quadro
  const pt = portico(); { const s = 322, p = longe(d, s, 5); pt.g.position.copy(p); pt.g.rotation.y = rumo(d, s); }
  fixos.add(galpao, pt.g);
  const gente = (o: Parameters<typeof criarPiloto>[0]) => { const p = arruma(criarPiloto(o)); grupo.add(p); return p; };
  const tecnicos = [0, 1, 2, 3, 4].map((k) => gente({ traje: "bone", macacao: ["#f2eee2", "#e6e0cf", "#f2eee2", "#8fa3a0", "#f2eee2"][k], detalhe: "#4d6f60", faixa: "#4d6f60", bone: ["#4d6f60", "#efe8d4", "#4d6f60", "#efe8d4", "#b0432f"][k] }));
  const fiscal = gente({ traje: "bone", macacao: "#f2f2ee", detalhe: "#ff8a1e", faixa: "#ff8a1e", bone: "#f2f2ee" }), bandeira = quadriculada(); grupo.add(bandeira);
  const cores: [string, string][] = [["#1d3f9e", "#ffc814"], ["#e9ecf2", "#1d3f9e"], ["#b2352c", "#ffffff"], ["#2f7a5b", "#ffffff"], ["#2a303c", "#ffc814"], ["#d97a34", "#2a303c"], ["#1d3f9e", "#ffffff"], ["#e9ecf2", "#b2352c"], ["#5f7fa8", "#ffffff"], ["#2a303c", "#4fb3a5"]];
  const paddock = cores.map(([a, b]) => gente({ traje: "bone", macacao: a, detalhe: b, faixa: b, bone: b }));
  const piloto = gente({ traje: "capacete", macacao: "#b2352c", detalhe: "#f1ead9", faixa: "#f1ead9", capacete: "#f4f4f2" });
  // paddock: barracas claras, caixas de pneus e carrinhos
  const mesas = new THREE.Group(), pm: THREE.BufferGeometry[] = [];
  for (let k = 0; k < 6; k++) { const z = k * 9 - 22, h = ["#ffffff", "#1d3f9e", "#ffc814"][k % 3]; for (const s of [-1, 1]) for (const e of [-1, 1]) pm.push(bx(0.09, 2.6, 0.09, 6.5 + s * 1.9, 1.3, z + e * 2.4, "#e4e8ef")); pm.push(pinta(new THREE.ConeGeometry(3.5, 1.2, 4).rotateY(Math.PI / 4).translate(6.5, 3.2, z), h)); for (let j = 0; j < 4; j++) pm.push(pinta(new THREE.TorusGeometry(0.26, 0.13, 8, 18).rotateX(Math.PI / 2).translate(5.6 + (k % 2) * 1.4, 0.14 + j * 0.27, z + 0.6), "#1c1e24"), pinta(new THREE.TorusGeometry(0.31, 0.02, 6, 24).rotateX(Math.PI / 2).translate(5.6 + (k % 2) * 1.4, 0.27 + j * 0.27, z + 0.6), ["#e0343a", "#f2c232", "#f2f0ea"][(k + j) % 3])); pm.push(bx(1.1, 0.9, 0.6, 7.3, 0.45, z - 1, h === "#ffffff" ? "#1d3f9e" : "#e9ecf2")); }
  const mm = new THREE.Mesh(junta(pm), material({ vertexColors: true, side: THREE.DoubleSide })); mm.castShadow = mm.receiveShadow = true; mesas.add(mm); fixos.add(mesas);
  const tudo = [galpao, pt.g, ...tecnicos, fiscal, bandeira, ...paddock, piloto, mesas];
  const esconder = () => { for (const o of tudo) o.visible = false; pt.luzes.forEach((m) => (m.emissiveIntensity = 0)); };
  esconder();
  return { grupo, fixos, galpao, portico: pt.g, luzes: pt.luzes, tecnicos, bandeira, fiscal, paddock, mesas, piloto, esconder, chave: () => [galpao, pt.g, mesas].map((o) => +o.visible).join("") + mesas.position.x.toFixed(0) };
}

/** Põe um boneco no chão, olhando para o rumo `ang` (0 = +z). */
export function pessoa(p: THREE.Object3D, onde: THREE.Vector3, ang: number) { p.visible = true; neutro(p); p.position.copy(onde); p.rotation.set(0, ang, 0); p.updateMatrixWorld(true); }
/** Fiscal com a quadriculada em movimento de oito na beira da pista. */
export function bandeirada(e: Elenco, onde: THREE.Vector3, ang: number, t: number) {
  pessoa(e.fiscal, onde, ang);
  acenar(e.fiscal, t, "dir", 1);
  e.fiscal.updateMatrixWorld(true);
  const m = (e.fiscal.userData.juntas as Record<string, THREE.Object3D>).pulsoD.getWorldPosition(new THREE.Vector3());
  e.bandeira.visible = true; e.bandeira.position.copy(m); e.bandeira.rotation.set(0, 0, 0); e.bandeira.rotateY(ang + Math.PI * 0.15); e.bandeira.rotateZ(0.35 + Math.sin(t * 6.5) * 0.55); e.bandeira.rotateX(Math.cos(t * 6.5) * 0.25);
}
export { acenar, andar, animar, apontar, faseDoPasso, olhar, rumo, segurar };
