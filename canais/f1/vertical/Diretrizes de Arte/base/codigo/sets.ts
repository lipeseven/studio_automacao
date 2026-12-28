// Os cenários fechados: cada um é um lugar de verdade (vestiário, academia aquecida, sauna, sala de gelo, bancada, garagem) ou
// uma maquete explicativa (camadas do tecido, corpo translúcido, papel e previsão). Cena própria, com fundo em degradê, piso que
// reflete e três luzes; a tomada liga um cenário, escolhe o clima e anima só com o tempo dela.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { agachar, andar, apontar, carregar, neutro, olhar } from "../../../../comum/codigo3d/boneco";
import { alcancar, malhar, pessoa3D, pisar, tronco, type OpcoesPessoa, type Pessoa } from "../../../src/comum/corpo";
import { capacete3D, type Capacete } from "../../../src/comum/capacete";
import { COBRE, FLUXO, TEMPO, canoCurvo, colete3D, mTubo, unidade3D } from "./colete";
import { letreiro } from "./mundo";

const NOMES = ["vazio", "vestiario", "pedal", "saunaCarro", "academia", "sauna", "gelo", "tecido", "corpo", "bancada", "papel", "previsao", "box"] as const;
export type NomeSet = (typeof NOMES)[number];
/** Clima: cor e força da luz principal, de contorno e do céu; fundo de baixo para cima; cor do piso. */
export type Clima = { luz: string; forca: number; de?: [number, number, number]; rim: string; rimF: number; cima: string; baixo: string; hemi: number; f0: string; f1: string; piso: string; raio?: number };
export const CLIMAS: Record<"estudio" | "claro" | "quente" | "frio" | "madeira" | "garagem", Clima> = {
  estudio: { luz: "#fff4e6", forca: 3.0, de: [3, 6, 4], rim: "#6f9bff", rimF: 2.2, cima: "#b9c8ff", baixo: "#5a6096", hemi: 1.15, f0: "#3f5fc4", f1: "#16255f", piso: "#3a57b4" },
  claro: { luz: "#fff6ea", forca: 2.4, de: [2.6, 6, 4], rim: "#8fb0ff", rimF: 1.8, cima: "#dfe6ff", baixo: "#8a90b8", hemi: 1.15, f0: "#8fa6e6", f1: "#3f5fc4", piso: "#7f94d4" },
  quente: { luz: "#ffe2b8", forca: 3.3, de: [-3.4, 5, 3.4], rim: "#ff8a3c", rimF: 2.8, cima: "#ffd9b0", baixo: "#b0623c", hemi: 1.15, f0: "#f6a04a", f1: "#c9502f", piso: "#c4683a" },
  madeira: { luz: "#ffdca6", forca: 2.8, de: [2.2, 5, 4.4], rim: "#ff9a4a", rimF: 1.8, cima: "#ffe2bc", baixo: "#c98a52", hemi: 1.5, f0: "#e08a3c", f1: "#8a3c1c", piso: "#a8622f" },
  frio: { luz: "#f2f8ff", forca: 3.0, de: [2.6, 6, 3.6], rim: "#7fd4ff", rimF: 2.2, cima: "#e2f2ff", baixo: "#7fa4cc", hemi: 1.35, f0: "#a9dcf6", f1: "#4a94d8", piso: "#8fc6ea" },
  garagem: { luz: "#fff8ee", forca: 2.7, de: [2.4, 7, 3.4], rim: "#7fa4ff", rimF: 2.0, cima: "#d8e2ff", baixo: "#707aa8", hemi: 1.25, f0: "#5f7fd6", f1: "#1c2f78", piso: "#6f82bc", raio: 6 },
};
type P3 = [number, number, number];
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const li = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x)), sm = (x: number) => { const k = li(x); return k * k * (3 - 2 * k); };
const volta = (x: number) => { const k = li(x), c = 1.70158; return 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2; }; // chega passando um pouco
const ac = (i: number, k = 1) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const mat = (color: string, roughness = 0.7, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness, envMapIntensity: 0.4, ...extra });
const luzM = (cor: string, f: number) => new THREE.MeshBasicMaterial({ color: new THREE.Color(cor).multiplyScalar(f), toneMapped: false });
function poe(pai: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; pai.add(o); return o; }
/** Caixa de quinas arredondadas. */
const cx = (pai: THREE.Object3D, l: number, a: number, c: number, x: number, y: number, z: number, m: THREE.Material, r = 0.02) => poe(pai, new RoundedBoxGeometry(l, a, c, 3, Math.min(r, l * 0.45, a * 0.45, c * 0.45)), m, x, y, z);
const cil = (pai: THREE.Object3D, r: number, a: number, x: number, y: number, z: number, m: THREE.Material, r2 = r) => poe(pai, new THREE.CylinderGeometry(r, r2, a, 40), m, x, y, z);
const cano = (pai: THREE.Object3D, pts: P3[], r: number, m: THREE.Material) => { const o = canoCurvo(pts.map((q) => V(...q)), r, m); pai.add(o); return o; };
const J = (p: Pessoa) => p.userData.juntas;

/** Tecido em lâmina com onda, trama e uma ponta levantada (corte das camadas). */
function lamina(l: number, p: number, esp: number, cor: string, trama: number, m2: string) {
  const g = new THREE.BoxGeometry(l, esp, p, 90, 1, 60), q = g.getAttribute("position");
  for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i), c = Math.max(0, x / l + 0.5 - 0.62) / 0.38; q.setY(i, q.getY(i) + 0.012 * Math.sin(x * 9 + z * 4) + 0.008 * Math.sin(z * 13 - x * 5) + 0.20 * c * c * (0.75 + 0.25 * Math.sin(z * 6))); q.setX(i, x - 0.12 * c * c); }
  g.computeVertexNormals(); const u = { molha: { value: 0 }, tt: TEMPO }, m = mat(cor, 0.92, { envMapIntensity: 0.15 });
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u, { cb: { value: new THREE.Color(m2) } }); s.vertexShader = "varying vec3 vT;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvT = position;");
    s.fragmentShader = "varying vec3 vT; uniform float molha, tt; uniform vec3 cb; float rt(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float nt(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(rt(i),rt(i+vec2(1,0)),f.x),mix(rt(i+vec2(0,1)),rt(i+vec2(1,1)),f.x),f.y);}\n" + s.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
      { vec2 q = vT.xz * ${trama.toFixed(1)}; vec2 f = fract(q) - 0.5; float cruz = mod(floor(q.x) + floor(q.y), 2.0); float fio = cruz > 0.5 ? f.x : f.y; diffuseColor.rgb = mix(cb, diffuseColor.rgb, smoothstep(0.48, 0.30, abs(fio))) * (0.90 + 0.14 * cruz);
        float n = nt(vT.xz * 7.0) * 0.7 + nt(vT.xz * 17.0) * 0.3; diffuseColor.rgb *= mix(1.0, 0.52, smoothstep(1.02 - molha * 1.05, 1.10 - molha * 1.05, n + 0.05)); }`); };
  m.customProgramCacheKey = () => "lamina" + trama; const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; o.userData.u = u; return o;
}
/** Bloco de pele em corte: superfície com poros, camadas na lateral. */
function pele(l: number, p: number, a: number) {
  const m = mat("#d79a74", 0.55), o = new THREE.Mesh(new RoundedBoxGeometry(l, a, p, 6, 0.05), m), u = { quenteP: { value: 0 }, tt: TEMPO };
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = "varying vec3 vT; varying vec3 nT;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvT = position; nT = normal;");
    s.fragmentShader = "varying vec3 vT, nT; uniform float quenteP, tt;\n" + s.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
      { float h = vT.y / ${a.toFixed(3)} + 0.5, on = 0.02 * sin(vT.x * 14.0 + vT.z * 9.0); if (nT.y < 0.55) { h += on; diffuseColor.rgb = h > 0.86 ? diffuseColor.rgb * 0.92 : h > 0.42 ? vec3(0.80, 0.30, 0.24) : vec3(0.86, 0.55, 0.22); if (abs(h - 0.86) < 0.012 || abs(h - 0.42) < 0.014) diffuseColor.rgb = vec3(0.95, 0.70, 0.52); }
        else { vec2 q = vT.xz * 9.0; vec2 c = fract(q + 0.5 * step(1.0, mod(q.yx, 2.0))) - 0.5; diffuseColor.rgb *= 1.0 - 0.35 * smoothstep(0.10, 0.05, length(c)); } }`)
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1.0, 0.26, 0.03) * quenteP * (0.35 + 0.25 * sin(vT.y * 40.0 - tt * 7.0 + vT.x * 5.0));"); };
  m.customProgramCacheKey = () => "pele"; o.castShadow = o.receiveShadow = true; o.userData.u = u; return o;
}
/** Folhagem simples em vaso. */
function planta(pai: THREE.Object3D, x: number, z: number, a = 1) { const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(a); pai.add(g); cil(g, 0.2, 0.36, 0, 0.18, 0, mat("#f3efe4", 0.6), 0.15); for (let i = 0; i < 11; i++) { const f = poe(g, new THREE.SphereGeometry(1, 14, 10).scale(0.085, 0.42, 0.018), mat(i % 2 ? "#2f9a5e" : "#3fb573", 0.6)); f.geometry.translate(0, 0.42, 0); f.position.y = 0.34; f.rotation.set(0.25 + 0.55 * ac(i), i * 2.4, 0, "YXZ"); } return g; }

export type Sala = ReturnType<typeof montarSala>;
export function montarSala(env: THREE.Texture, r: THREE.WebGLRenderer) {
  const cena = new THREE.Scene(); cena.environment = env;
  const hemi = new THREE.HemisphereLight(), chave = new THREE.DirectionalLight(), rim = new THREE.DirectionalLight(), frente = new THREE.DirectionalLight("#ffffff", 0.5); frente.position.set(0, 1.5, 6);
  chave.castShadow = true; chave.shadow.mapSize.set(4096, 4096); chave.shadow.radius = 3.5; chave.shadow.bias = -0.0002; chave.shadow.normalBias = 0.012; rim.position.set(-4, 3.5, -4.5); cena.add(hemi, chave, chave.target, rim, frente);
  // fundo infinito: degradê e piso que some nele
  const uf = { f0: { value: new THREE.Color() }, f1: { value: new THREE.Color() } }, fundo = uf.f0.value;
  const ceu = new THREE.Mesh(new THREE.SphereGeometry(70, 40, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: uf, vertexShader: "varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: "varying vec3 d; uniform vec3 f0, f1; void main(){ float h = normalize(d).y; gl_FragColor = vec4(mix(f0, f1, smoothstep(0.0, 0.62, h)), 1.0); }" })); cena.add(ceu);
  const mPiso = mat("#ffffff", 0.75, { envMapIntensity: 0.1 }); mPiso.onBeforeCompile = (s) => { Object.assign(s.uniforms, uf); s.vertexShader = "varying vec3 vW;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvW = (modelMatrix * vec4(position, 1.0)).xyz;"); s.fragmentShader = "varying vec3 vW; uniform vec3 f0;\n" + s.fragmentShader.replace("#include <opaque_fragment>", "#include <opaque_fragment>\n{ float k = smoothstep(4.5, 17.0, length(vW.xz)); gl_FragColor = vec4(mix(gl_FragColor.rgb, f0, k), mix(0.45, 1.0, k)); }"); };
  const piso = new THREE.Mesh(new THREE.CircleGeometry(60, 64).rotateX(-Math.PI / 2), mPiso); piso.position.y = -0.002; piso.receiveShadow = true; cena.add(piso);
  const sets = Object.fromEntries(NOMES.map((n) => { const q = new THREE.Group(); cena.add(q); return [n, q]; })) as Record<NomeSet, THREE.Group>;
  const gente = (pai: THREE.Object3D, o: OpcoesPessoa) => { const p = pessoa3D(o); pai.add(p); return p; };
  const respira = (p: Pessoa, t: number, f = 1, v = 2.2) => { const j = J(p); j.coluna.rotation.x += 0.012 * f * Math.sin(t * v); j.pescoco.rotation.x += 0.02 * f * Math.sin(t * v + 0.7); j.pescoco.rotation.y += 0.05 * f * Math.sin(t * 0.9); };
  const cromo = mat("#c7d0e6", 0.22, { metalness: 0.75, envMapIntensity: 0.9 }), escuro = mat("#252d4c", 0.55), branco = mat("#f3f5fb", 0.5), amarelo = mat("#ffc814", 0.5), azul = mat("#1f4cc4", 0.45);

  // ================================================================ vestiário: armários abertos, banco, prateleira de capacetes
  const vs = sets.vestiario;
  for (let k = -3; k <= 3; k++) { const x = k * 1.02, z = -1.9; cx(vs, 0.96, 2.5, 0.06, x, 1.25, z - 0.28, mat(k % 2 ? "#2a4aa8" : "#2f55c0", 0.7)); for (const s of [-1, 1]) cx(vs, 0.05, 2.5, 0.6, x + s * 0.485, 1.25, z, branco); cx(vs, 1.02, 0.06, 0.62, x, 2.5, z, branco); cx(vs, 1.02, 0.12, 0.62, x, 0.06, z, branco); cx(vs, 0.92, 0.04, 0.5, x, 1.98, z, branco); cx(vs, 0.86, 0.025, 0.03, x, 2.45, z + 0.27, luzM("#fff0cc", 2.2));
    if (k % 2 === 0) { const c = capacete3D(k === 0 ? {} : { base: "#ffffff", faixa: "#ffc814", escuro: k < 0 ? "#1a3a9c" : "#d8362f" }); c.position.set(x, 1.95, z + 0.02); c.rotation.y = Math.PI + 0.35 * k * 0.4; vs.add(c); } else { cano(vs, [[x - 0.3, 1.9, z], [x + 0.3, 1.9, z]], 0.012, cromo); for (let i = 0; i < 3; i++) { const q = cx(vs, 0.07, 0.95, 0.42, x - 0.2 + i * 0.2, 1.36, z, mat(["#1d3f9e", "#f3f5fb", "#ffc814"][i], 0.9), 0.03); q.rotation.y = 0.1 * (i - 1); } } }
  cx(vs, 4.4, 0.07, 0.42, 0, 0.46, -1.05, mat("#e9c48f", 0.55)); for (const x of [-1.9, 0, 1.9]) cx(vs, 0.07, 0.44, 0.36, x, 0.22, -1.05, cromo);
  const baixo = gente(vs, { roupa: "camada", semCabeca: true }), traje = gente(vs, { roupa: "macacao", cabelo: "#2c1d16" }), coleteV = colete3D(); coleteV.position.y = -0.92; J(baixo).coluna.add(coleteV);
  const capV = capacete3D(); J(traje).pescoco.add(capV);

  // ================================================================ pedais: o fundo do cockpit em corte
  const pd = sets.pedal, carbono = mat("#55639a", 0.45, { envMapIntensity: 0.6 });
  cx(pd, 1.5, 0.05, 3.2, 0, 0.0, 0.2, carbono); cx(pd, 0.06, 0.6, 3.2, -0.42, 0.3, 0.2, azul, 0.03); cx(pd, 0.9, 0.62, 0.06, 0, 0.3, 1.02, mat("#3a4676", 0.6)); for (let i = 0; i < 4; i++) cano(pd, [[-0.36 + i * 0.03, 0.1 + i * 0.09, -0.9], [-0.37, 0.12 + i * 0.09, 0.4], [-0.3 + i * 0.05, 0.12 + i * 0.09, 1.0]], 0.012, mat(["#ffc814", "#f3f5fb", "#3f8cff", "#e2453a"][i], 0.4));
  const pedalG = [-0.12, 0.12].map((x) => { const q = new THREE.Group(); q.position.set(x, 0.05, 0.62); pd.add(q); cx(q, 0.13, 0.17, 0.022, 0, 0.21, 0, mat("#dfe5f5", 0.3, { metalness: 0.5 }), 0.012); for (let i = 0; i < 5; i++) cx(q, 0.11, 0.012, 0.012, 0, 0.15 + i * 0.03, -0.014, escuro, 0.004); cx(q, 0.03, 0.2, 0.03, 0, 0.08, 0.012, cromo, 0.008); cil(q, 0.022, 0.18, 0, 0, 0.012, cromo).rotation.z = Math.PI / 2; const mo = cil(q, 0.018, 0.2, 0, 0.14, 0.12, amarelo); mo.rotation.x = Math.PI / 2; return q; });
  const pernas = gente(pd, { roupa: "macacao", semCabeca: true });

  // ================================================================ o carro dentro de uma sauna: tábuas que se montam em volta dele
  const sc = sets.saunaCarro, tabuas: { o: THREE.Mesh; p: THREE.Vector3; de: THREE.Vector3; a: number; gi: number }[] = [], mads = ["#d99a5c", "#cf8c4e", "#e0a669", "#c98549"].map((c) => mat(c, 0.7));
  const tabua = (l: number, a: number, c: number, x: number, y: number, z: number, de: P3, a0: number) => { const o = cx(sc, l, a, c, 0, 0, 0, mads[tabuas.length % 4], 0.02); tabuas.push({ o, p: V(x, y, z), de: V(...de), a: a0, gi: ac(tabuas.length) - 0.5 }); };
  for (let k = 0; k < 13; k++) { tabua(0.09, 0.2, 7.4, 2.15, 0.12 + k * 0.215, 0, [6, 2.5, 0], 0.25 + k * 0.045); tabua(4.4, 0.2, 0.09, 0, 0.12 + k * 0.215, -3.75, [0, 3, -7], 0.15 + k * 0.045); }
  for (let k = 0; k < 6; k++) tabua(0.15, 0.06, 7.2, 1.98 - k * 0.17, 0.5 + (k > 2 ? 0 : 0.42), 0, [5, 4, 0], 0.7 + k * 0.05);
  const estufa = new THREE.Group(); sc.add(estufa); const mkEstufa = (g: THREE.Group) => { cx(g, 0.62, 0.62, 0.55, 0, 0.31, 0, escuro, 0.05); for (let i = 0; i < 5; i++) cx(g, 0.5, 0.025, 0.02, 0, 0.14 + i * 0.09, 0.28, luzM("#ff7a22", 1.7)); for (let i = 0; i < 46; i++) { const a = i * 2.4, q = Math.sqrt(i / 46) * 0.25; const p = poe(g, new THREE.IcosahedronGeometry(0.055 + 0.03 * ac(i), 1), mat("#7a6258", 0.95, { emissive: "#ff5a18", emissiveIntensity: i % 3 === 0 ? 0.8 : 0.12 }), Math.cos(a) * q, 0.65 + (i % 4) * 0.028, Math.sin(a) * q); p.rotation.set(i, i * 2, 0); } }; mkEstufa(estufa);
  const pistaS = new THREE.Group(); sc.add(pistaS); const ripas = [...Array(46)].map((_, i) => cx(pistaS, 8.8, 0.06, 0.29, 0, -0.03, i * 0.3, mads[i % 4], 0.015));
  const lampS = cx(sc, 1.6, 0.05, 0.05, 0, 2.62, -3.6, luzM("#ffdc9a", 2.4));

  // ================================================================ academia aquecida: bicicleta, treinadora, painéis de calor
  const am = sets.academia;
  cx(am, 9, 4.6, 0.1, 0, 2.3, -3.0, mat("#f0a35c", 0.9)); for (let k = -10; k <= 10; k++) cx(am, 0.12, 4.6, 0.07, k * 0.42, 2.3, -2.92, mat(k % 2 ? "#e58f45" : "#eb9a50", 0.85), 0.03);
  for (const x of [-1.75, 1.75]) { cx(am, 1.15, 1.75, 0.16, x, 1.75, -2.78, mat("#5a2c22", 0.6), 0.06); for (let j = 0; j < 9; j++) { const q = cil(am, 0.028, 0.98, x, 1.08 + j * 0.167, -2.66, luzM(j % 2 ? "#ff8a30" : "#ff6d1c", 1.9)); q.rotation.z = Math.PI / 2; } }
  cx(am, 3.4, 0.05, 2.6, 0, 0.02, 0.05, mat("#7a3428", 0.9), 0.02); cx(am, 3.5, 0.03, 2.7, 0, 0.012, 0.05, mat("#ffc814", 0.8), 0.01); planta(am, -2.7, -2.2, 1.35); planta(am, 2.85, -2.1, 1.2);
  for (let i = 0; i < 4; i++) { const b = poe(am, new THREE.SphereGeometry(0.16 + 0.05 * (i % 2), 28, 20), mat(["#ffc814", "#1f4cc4", "#f3f5fb", "#e2453a"][i], 0.6), -0.7 + i * 0.44, 0.18 + 0.05 * (i % 2), -2.35); b.name = "bola"; }
  const bici = new THREE.Group(); am.add(bici); const quadro = mat("#1f4cc4", 0.3);
  cx(bici, 0.56, 0.07, 0.12, 0, 0.055, -0.55, escuro); cx(bici, 0.56, 0.07, 0.12, 0, 0.055, 0.85, escuro); cx(bici, 0.09, 0.06, 1.4, 0, 0.1, 0.15, escuro);
  const volante = new THREE.Group(); volante.position.set(0, 0.42, 0.62); bici.add(volante); cil(volante, 0.30, 0.05, 0, 0, 0, mat("#e9edf8", 0.25, { metalness: 0.4 })).rotation.z = Math.PI / 2; for (let k = 0; k < 6; k++) { const q = cx(volante, 0.056, 0.10, 0.03, 0, 0, 0, amarelo, 0.01); q.position.set(0, 0.2 * Math.cos(k * 1.047), 0.2 * Math.sin(k * 1.047)); q.rotation.x = k * 1.047; } const aro = poe(volante, new THREE.TorusGeometry(0.30, 0.03, 12, 56), escuro); aro.rotation.y = Math.PI / 2;
  cano(bici, [[0, 0.12, -0.35], [0, 0.55, -0.24], [0, 0.93, -0.16]], 0.034, quadro); cano(bici, [[0, 0.5, -0.24], [0, 0.42, 0.12], [0, 0.42, 0.6]], 0.04, quadro); cano(bici, [[0, 0.42, 0.6], [0, 0.8, 0.5], [0, 1.12, 0.46]], 0.034, quadro); cano(bici, [[0, 0.6, -0.23], [0, 0.78, 0.2], [0, 0.95, 0.48]], 0.034, quadro);
  const selim = poe(bici, new THREE.SphereGeometry(1, 28, 18).scale(0.095, 0.035, 0.15), escuro, 0, 0.945, -0.17); void selim; cano(bici, [[-0.24, 1.14, 0.66], [-0.24, 1.15, 0.46], [0, 1.13, 0.44], [0.24, 1.15, 0.46], [0.24, 1.14, 0.66]], 0.018, escuro); cx(bici, 0.17, 0.12, 0.03, 0, 1.24, 0.5, escuro, 0.02).rotation.x = -0.5; cx(bici, 0.14, 0.09, 0.012, 0, 1.243, 0.482, luzM("#3fe0c4", 1.1), 0.01).rotation.x = -0.5;
  const pedivela = new THREE.Group(); pedivela.position.set(0, 0.40, 0.10); bici.add(pedivela); cil(pedivela, 0.09, 0.03, 0.05, 0, 0, cromo).rotation.z = Math.PI / 2; const manivela = [-1, 1].map((s) => cx(pedivela, 0.022, 0.19, 0.03, s * 0.085, 0, 0, cromo, 0.008)), pedal = [-1, 1].map((s) => cx(bici, 0.10, 0.025, 0.10, s * 0.145, 0, 0, escuro, 0.01));
  const ciclista = gente(am, { roupa: "atleta", base: "#f3f5fb", faixa: "#ffc814", detalhe: "#1f4cc4", cabelo: "#2c1d16", faixaCabeca: "#ffc814", mao: 0.85 }), treinadora = gente(am, { roupa: "atleta", base: "#1f4cc4", faixa: "#ffffff", detalhe: "#ffc814", pele: "#8a5a3c", cabelo: "#1a1210", bone: "#ffc814" });
  const tablet = new THREE.Group(); am.add(tablet); cx(tablet, 0.24, 0.17, 0.014, 0, 0, 0, escuro, 0.012); cx(tablet, 0.215, 0.145, 0.004, 0, 0, 0.008, luzM("#dff2ff", 1.0), 0.003); for (let i = 0; i < 7; i++) cx(tablet, 0.02, 0.03 + 0.012 * i, 0.003, -0.085 + i * 0.028, -0.045 + 0.006 * i, 0.0115, luzM("#ff8a30", 1.2), 0.002);

  // ================================================================ sauna: três paredes de tábua, dois degraus de banco, estufa
  const sa = sets.sauna;
  for (let k = 0; k < 14; k++) { cx(sa, 4.6, 0.205, 0.08, 0, 0.1 + k * 0.21, -1.75, mads[(k * 3) % 4]); cx(sa, 0.08, 0.205, 4.4, -2.3, 0.1 + k * 0.21, 0.45, mads[(k * 3 + 1) % 4]); cx(sa, 0.08, 0.205, 4.4, 2.3, 0.1 + k * 0.21, 0.45, mads[(k * 3 + 2) % 4]); }
  for (let k = 0; k < 16; k++) cx(sa, 0.27, 0.05, 4.6, -2.1 + k * 0.28, -0.02, 0.4, mads[(k * 5) % 4], 0.012);
  for (let k = 0; k < 4; k++) { cx(sa, 3.3, 0.05, 0.135, -0.55, 0.96, -1.58 + k * 0.155, mads[2], 0.015); cx(sa, 3.3, 0.05, 0.135, -0.55, 0.47, -0.95 + k * 0.155, mads[0], 0.015); } for (let k = 0; k < 3; k++) { cx(sa, 3.3, 0.1, 0.04, -0.55, 0.55 + k * 0.13, -1.0, mads[1], 0.012); cx(sa, 3.3, 0.1, 0.04, -0.55, 0.08 + k * 0.13, -0.42, mads[3], 0.012); }
  const est2 = new THREE.Group(); est2.position.set(1.65, 0, -1.2); sa.add(est2); mkEstufa(est2);
  const lum = new THREE.Group(); lum.position.set(-1.55, 2.2, -1.66); sa.add(lum); cx(lum, 0.36, 0.5, 0.05, 0, 0, 0, luzM("#ffe2a4", 2.0)); for (let i = 0; i < 6; i++) cx(lum, 0.44, 0.035, 0.09, 0, -0.22 + i * 0.09, 0.07, mads[1], 0.01);
  const balde = new THREE.Group(); balde.position.set(1.05, 0, 0.15); sa.add(balde); cil(balde, 0.17, 0.27, 0, 0.145, 0, mads[2], 0.14); for (const y of [0.07, 0.23]) { const q = poe(balde, new THREE.TorusGeometry(0.155 + y * 0.09, 0.009, 8, 40), cromo, 0, y, 0); q.rotation.x = Math.PI / 2; } cil(balde, 0.155, 0.01, 0, 0.262, 0, mat("#4fb8f0", 0.1)); cano(balde, [[0.03, 0.2, 0], [0.12, 0.5, 0.05], [0.2, 0.68, 0.08]], 0.014, mads[3]);
  for (let i = 0; i < 2; i++) { const q = poe(sa, new THREE.CylinderGeometry(0.075, 0.075, 0.42, 28), mat(i ? "#ffc814" : "#f3f5fb", 1), 0.62 + i * 0.05, 1.06 + i * 0.13, -1.33); q.rotation.z = Math.PI / 2; }
  const suado = gente(sa, { roupa: "atleta", base: "#f3f5fb", faixa: "#ffc814", detalhe: "#1f4cc4", mao: 0.3, sapato: "#c98d68", sola: "#c98d68" }), suado2 = gente(sa, { roupa: "atleta", base: "#1f4cc4", faixa: "#ffffff", detalhe: "#ffc814", pele: "#8a5a3c", cabelo: "#1a1210", sapato: "#8a5a3c", sola: "#8a5a3c" });

  // ================================================================ recuperação no gelo: azulejo claro, banheira, toalha
  const ge = sets.gelo, az = mat("#d8f0fb", 0.35), az2 = mat("#bfe4f5", 0.35);
  for (let i = -7; i <= 7; i++) for (let k = 0; k < 7; k++) cx(ge, 0.575, 0.575, 0.05, i * 0.6, 0.3 + k * 0.6, -2.0, (i * 3 + k * 5) % 4 === 0 ? az2 : az, 0.03);
  cx(ge, 3.2, 0.07, 0.06, 0, 2.95, -1.93, luzM("#ffffff", 2.0)); cx(ge, 9, 0.06, 0.05, 0, 1.52, -1.95, amarelo);
  const tina = new THREE.Group(); ge.add(tina); const louca = mat("#f7fbff", 0.18, { envMapIntensity: 0.7, side: THREE.DoubleSide });
  poe(tina, new THREE.LatheGeometry([[0.0, 0.03], [0.62, 0.03], [0.70, 0.10], [0.76, 0.70], [0.80, 0.74], [0.80, 0.78], [0.74, 0.79], [0.69, 0.74], [0.63, 0.13], [0.0, 0.10]].map(([a, b]) => new THREE.Vector2(a, b)), 72), louca); const cinta = poe(tina, new THREE.CylinderGeometry(0.748, 0.733, 0.13, 72, 1, true), mat("#1f4cc4", 0.4, { side: THREE.DoubleSide }), 0, 0.45, 0); cinta.scale.set(1.004, 1, 1.004);
  const agua = poe(tina, new THREE.CircleGeometry(0.685, 64).rotateX(-Math.PI / 2), mat("#3fb0ee", 0.05, { transparent: true, opacity: 0.72, envMapIntensity: 1.1, emissive: "#0c4a86", emissiveIntensity: 0.35 }), 0, 0.665, 0); agua.castShadow = false;
  const gelos = [...Array(46)].map((_, i) => { const o = cx(tina, 0.085 + 0.03 * ac(i), 0.075, 0.085 + 0.025 * ac(i, 2), 0, 0.67, 0, mat("#f2fbff", 0.1, { transparent: true, opacity: 0.9, emissive: "#6fc4f0", emissiveIntensity: 0.35, envMapIntensity: 0.9 }), 0.016); const a = i * 2.4, q = 0.17 + 0.47 * Math.sqrt(i / 46); o.userData.p = [Math.cos(a) * q, Math.sin(a) * q]; return o; });
  const banhista = gente(ge, { roupa: "atleta", base: "#1f4cc4", faixa: "#ffc814", detalhe: "#ffffff", mao: 0.4 });
  const banco = new THREE.Group(); ge.add(banco); cx(banco, 1.1, 0.08, 0.42, 0, 0.46, 0, mat("#e9c48f", 0.5), 0.03); for (const x of [-0.45, 0.45]) cx(banco, 0.07, 0.43, 0.34, x, 0.215, 0, cromo);
  // toalha moldada nos ombros: casca do tronco por fora, mais as duas pontas na frente
  const ftr = tronco("camada"), dobra = (p: P3) => 0.004 * Math.sin(p[0] * 70 + Math.sin(p[1] * 25)) + 0.003 * Math.sin(p[1] * 60);
  const gToalha = malhar((p) => { const ax = Math.abs(p[0]), casca = Math.abs(ftr(p) - 0.024 + dobra(p)) - 0.009, frente = p[2] < 0.02; const dentro = frente ? Math.max(0.072 - ax + 0.35 * Math.max(0, p[1] - 1.42), ax - 0.170, 1.10 - p[1] + 0.02 * Math.sin(p[0] * 40)) : Math.max(1.27 - p[1] + 0.25 * ax, ax - 0.20); const gola = Math.hypot(p[0], p[2] - 0.0) < 0.078 ? 1 : -1; return Math.max(casca, dentro, gola, p[1] - 1.55); }, [-0.24, 1.06, -0.2], [0.24, 1.58, 0.2], 0.0075);
  const uT = { molha: { value: 0 } }, mToalha = mat("#fbfdff", 1, { side: THREE.DoubleSide, envMapIntensity: 0.1 }); mToalha.onBeforeCompile = (s) => { s.vertexShader = "varying vec3 vT;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvT = position;"); s.fragmentShader = "varying vec3 vT;\n" + s.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\nif (vT.z < 0.03 && ((vT.y > 1.13 && vT.y < 1.15) || (vT.y > 1.165 && vT.y < 1.175))) diffuseColor.rgb = vec3(0.02, 0.2, 0.75); diffuseColor.rgb *= 0.93 + 0.1 * fract(sin(dot(floor(vT * 260.0), vec3(12.9, 78.2, 37.7))) * 43758.5);"); }; void uT;
  const toalha = poe(J(banhista).coluna, gToalha, mToalha, 0, -0.92, 0); toalha.frustumCulled = false;
  const pilha = new THREE.Group(); ge.add(pilha); cx(pilha, 0.6, 0.62, 0.45, 0, 0.31, 0, mat("#e8f4fb", 0.5), 0.04); for (let i = 0; i < 4; i++) cx(pilha, 0.46, 0.075, 0.33, 0, 0.665 + i * 0.078, 0, mat(i % 2 ? "#ffc814" : "#ffffff", 1), 0.035);

  // ================================================================ tecido: pele, roupa de baixo e macacão em camadas afastadas
  const te = sets.tecido, bloco = pele(1.9, 1.3, 0.34); bloco.position.y = 0.55; te.add(bloco);
  const cam1 = lamina(1.75, 1.22, 0.022, "#f4f6fc", 46, "#c9d2ea"), cam2 = lamina(1.62, 1.14, 0.028, "#ffc814", 34, "#d99a0c"), cam3 = lamina(1.5, 1.06, 0.034, "#2a5ad8", 26, "#17378f"); te.add(cam1, cam2, cam3);
  const mGota = mat("#4fb4ff", 0.05, { envMapIntensity: 1.0, emissive: "#0f63d0", emissiveIntensity: 0.6 }), gGota = new THREE.SphereGeometry(0.026, 20, 16), gotas = [...Array(54)].map(() => { const o = new THREE.Mesh(gGota, mGota); o.castShadow = true; te.add(o); return o; });
  const tubosP = new THREE.Group(); te.add(tubosP); const mP = mTubo(5); for (let k = 0; k < 5; k++) { const z = -0.46 + k * 0.23, o = canoCurvo([V(-1.0, 0, z), V(-0.4, 0.008, z), V(0.3, -0.006, z), V(1.0, 0, z)].map((q) => (k % 2 ? V(-q.x, q.y, q.z) : q)), 0.042, mP); tubosP.add(o); if (k < 4) { const s = k % 2 ? -1 : 1; tubosP.add(canoCurvo([V(s * 1.0, 0, z), V(s * 1.09, 0, z + 0.03), V(s * 1.13, 0, z + 0.115), V(s * 1.09, 0, z + 0.2), V(s * 1.0, 0, z + 0.23)], 0.042, mTubo(1))); } }

  // ================================================================ corpo translúcido: água que desce, calor que sobe
  const co = sets.corpo, vidro = gente(co, { roupa: "camada", cabelo: null }), aro3 = [0.95, 1.25, 1.55].map((q, i) => { const o = poe(co, new THREE.TorusGeometry(q * 0.62, 0.008, 8, 90), luzM(i === 1 ? "#ffc814" : "#8fb4ff", 1.3), 0, 0.012, 0); o.rotation.x = Math.PI / 2; o.castShadow = false; return o; }); cil(co, 0.52, 0.05, 0, 0.0, 0, mat("#f3f5fb", 0.4), 0.56);
  const pingos = [...Array(26)].map(() => { const o = new THREE.Mesh(gGota, mGota); co.add(o); return o; });

  // ================================================================ bancada: colete no busto, bomba e reservatório térmico
  const bc = sets.bancada;
  cx(bc, 9, 3.6, 0.1, 0, 1.8, -1.9, mat("#4a6cd0", 0.85)); for (let i = -9; i <= 9; i++) for (let k = 0; k < 6; k++) { const q = cil(bc, 0.012, 0.02, i * 0.3, 1.15 + k * 0.3, -1.845, mat("#3553ac", 0.8)); q.rotation.x = Math.PI / 2; q.castShadow = false; }
  cx(bc, 9, 0.05, 0.05, 0, 2.95, -1.82, luzM("#fff0cc", 2.2)); for (const [x, h] of [[-1.3, 0.34], [-1.12, 0.42], [1.35, 0.4], [1.55, 0.3]] as const) { cano(bc, [[x, 2.35, -1.82], [x, 2.35 - h, -1.8]], 0.016, cromo); cx(bc, 0.07, 0.14, 0.03, x, 2.35 - h, -1.8, x < 0 ? amarelo : mat("#e2453a", 0.5), 0.02); } cx(bc, 1.3, 0.05, 0.3, 0.95, 1.55, -1.7, branco); for (let i = 0; i < 4; i++) cx(bc, 0.24, 0.17, 0.22, 0.5 + i * 0.3, 1.665, -1.7, mat(["#ffc814", "#f3f5fb", "#1f4cc4", "#ffc814"][i], 0.6), 0.025);
  cx(bc, 3.4, 0.08, 1.15, 0, 0.84, 0, mat("#eef1fa", 0.35), 0.03); cx(bc, 3.3, 0.02, 1.05, 0, 0.885, 0, mat("#33417a", 0.7), 0.008); for (const x of [-1.5, 1.5]) for (const z of [-0.45, 0.45]) cx(bc, 0.07, 0.82, 0.07, x, 0.41, z, cromo);
  const manequim = new THREE.Group(); manequim.position.set(-0.36, 0.10, 0); manequim.rotation.y = Math.PI; bc.add(manequim); poe(manequim, malhar((p) => Math.max(ftr(p) + 0.003, 0.985 - p[1], p[1] - 1.55), [-0.24, 0.96, -0.18], [0.24, 1.57, 0.18], 0.011), mat("#8e9bd0", 0.7)); cil(manequim, 0.024, 0.18, 0, 0.88, 0, cromo); cil(manequim, 0.15, 0.03, 0, 0.81, 0, escuro); poe(manequim, new THREE.SphereGeometry(0.06, 28, 18).scale(1, 0.6, 1), cromo, 0, 1.56, 0.012);
  const colB = colete3D(); manequim.add(colB); const uniB = unidade3D(); uniB.position.set(0.28, 0.895, 0.08); bc.add(uniB);
  // mangueiras: ida (fria), ligação entre bomba e reservatório, volta
  const mang = [cano(bc, [[-0.19, 1.13, 0.045], [-0.10, 1.03, 0.10], [0.0, 0.935, 0.22], [0.12, 0.93, 0.24], [0.24, 0.955, 0.17], [0.27, 0.97, 0.145]], 0.0135, mTubo(6)), cano(bc, [[0.345, 0.965, 0.10], [0.42, 0.98, 0.14], [0.50, 0.965, 0.13], [0.545, 0.96, 0.09]], 0.0135, mTubo(3)), cano(bc, [[0.60, 1.0, 0.0], [0.50, 0.93, -0.12], [0.2, 0.92, -0.22], [-0.05, 0.94, -0.18], [-0.20, 1.13, -0.03]], 0.0135, mTubo(8))];

  // ================================================================ o comunicado: prancheta com o papel desenhado em canvas (sem carimbo, sem logo)
  const pa = sets.papel, tela = document.createElement("canvas"); tela.width = 1500; tela.height = 2100; const tex = new THREE.CanvasTexture(tela); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const folhaG = new THREE.Group(); folhaG.position.y = 1.4; pa.add(folhaG); cx(folhaG, 1.42, 1.98, 0.05, 0, 0.02, -0.04, mat("#b8793f", 0.6), 0.05); cx(folhaG, 0.5, 0.11, 0.06, 0, 0.965, 0.01, mat("#8f9cc4", 0.6), 0.03); cx(folhaG, 0.2, 0.1, 0.05, 0, 1.03, 0.0, mat("#8f9cc4", 0.6), 0.03);
  const gF = new THREE.PlaneGeometry(1.25, 1.75, 30, 40), pF = gF.getAttribute("position"); for (let i = 0; i < pF.count; i++) { const x = pF.getX(i) / 0.625, y = pF.getY(i) / 0.875; pF.setZ(i, 0.035 * Math.max(0, x * 0.6 - y * 0.8 - 0.75) ** 2 + 0.002); } gF.computeVertexNormals();
  poe(folhaG, new THREE.PlaneGeometry(1.25, 1.75), mat("#dcd8cc", 0.9), 0.015, -0.03, -0.004); poe(folhaG, gF, mat("#ffffff", 0.85, { map: tex, envMapIntensity: 0.1 }), 0, -0.02, 0.002);
  const caneta = new THREE.Group(); pa.add(caneta); cil(caneta, 0.014, 0.34, 0, 0.21, 0, mat("#e2453a", 0.35)); cil(caneta, 0.014, 0.05, 0, 0.02, 0, mat("#ffd9b0", 0.6), 0.003);
  let feito = ""; const documento = (hz: number) => {
    const ch = hz.toFixed(3); if (ch === feito) return; feito = ch; const c = tela.getContext("2d")!, L = 1500;
    c.fillStyle = "#faf8f1"; c.fillRect(0, 0, L, 2100); c.fillStyle = "#17307c"; c.fillRect(0, 0, L, 60); c.fillStyle = "#ffc814"; c.fillRect(0, 60, L, 14);
    c.fillStyle = "#121a3a"; c.textAlign = "center"; c.font = "900 84px 'Segoe UI', sans-serif"; c.fillText("2025 SINGAPORE", L / 2, 240); c.fillText("GRAND PRIX", L / 2, 340); c.fillRect(120, 400, L - 240, 7);
    const linhas = (y: number, n: number) => { c.fillStyle = "#c4c6d2"; for (let i = 0; i < n; i++) { c.beginPath(); c.roundRect(120, y + i * 62, i === n - 1 ? 760 : L - 240 - ((i * 137) % 110), 22, 11); c.fill(); } };
    linhas(490, 5); const k = sm(hz * 1.5); c.fillStyle = "#ffd9d4"; c.beginPath(); c.roundRect(100, 880, L - 200, 330, 26); c.fill(); c.fillStyle = "#dc2c20"; c.save(); c.beginPath(); c.roundRect(100, 880, L - 200, 330, 26); c.clip(); c.fillRect(100, 880, (L - 200) * k, 330); c.restore();
    c.font = "900 168px 'Segoe UI', sans-serif"; c.fillStyle = "#8a1d16"; c.fillText("HEAT HAZARD", L / 2, 1105); c.save(); c.beginPath(); c.rect(100, 880, (L - 200) * k, 330); c.clip(); c.fillStyle = "#ffffff"; c.fillText("HEAT HAZARD", L / 2, 1105); c.restore(); linhas(1330, 6); linhas(1780, 4); tex.needsUpdate = true; };

  // ================================================================ previsão: a curva do índice de calor cruza a linha dos 31 °C
  const pv = sets.previsao, N = 90, curvaP = (u: number) => 0.35 + 1.75 * sm(u * 0.92 + 0.02) ** 1.15 + 0.05 * Math.sin(u * 15), LX = 1.3, Y31 = 1.42;
  const uP = { ate: { value: 0 }, y31: { value: Y31 } }, posC: number[] = [], idC: number[] = []; for (let i = 0; i <= N; i++) { const u = i / N, x = -LX / 2 + LX * u, y = curvaP(u); for (const [yy, z] of [[0, 0.10], [y, 0.10], [y, -0.10], [0, -0.10]]) posC.push(x, yy, z); if (i) { const a = (i - 1) * 4, b = i * 4; for (let k = 0; k < 3; k++) idC.push(a + k, b + k, a + k + 1, b + k, b + k + 1, a + k + 1); } }
  const gC = new THREE.BufferGeometry(); gC.setAttribute("position", new THREE.Float32BufferAttribute(posC, 3)); gC.setIndex(idC); const gC2 = gC.toNonIndexed(); gC2.computeVertexNormals();
  const mC = mat("#3f7cf0", 0.45, { side: THREE.DoubleSide }); mC.onBeforeCompile = (s) => { Object.assign(s.uniforms, uP); s.vertexShader = "varying vec3 vT;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvT = position;"); s.fragmentShader = "varying vec3 vT; uniform float ate, y31;\n" + s.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>\nfloat uu = vT.x / ${LX.toFixed(2)} + 0.5; if (uu > ate) discard; float qn = vT.y > y31 ? 1.0 : 0.0; diffuseColor.rgb = mix(mix(vec3(0.03, 0.16, 0.62), vec3(0.16, 0.45, 1.0), clamp(vT.y / y31, 0.0, 1.0)), mix(vec3(1.0, 0.36, 0.02), vec3(1.0, 0.16, 0.03), clamp((vT.y - y31) / 0.7, 0.0, 1.0)), qn); diffuseColor.rgb *= 0.92 + 0.08 * step(0.5, fract(uu * 12.0));`).replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * mix(0.12, 0.65, qn);"); }; mC.customProgramCacheKey = () => "curva31";
  poe(pv, gC2, mC, 0, 0.12, 0); cx(pv, LX + 0.35, 0.1, 0.55, 0, 0.05, 0, branco, 0.04); for (let i = 0; i <= 12; i++) cx(pv, 0.012, 0.03, 0.12, -LX / 2 + (LX * i) / 12, 0.115, 0.17, amarelo, 0.004);
  const linha31 = new THREE.Group(); linha31.position.set(0, Y31 + 0.12, 0); pv.add(linha31); const tracos = [...Array(17)].map((_, i) => cx(linha31, 0.06, 0.020, 0.26, -0.74 + i * 0.0925, 0, 0, luzM("#ffffff", 0.95), 0.008)); const ponta = poe(pv, new THREE.SphereGeometry(0.05, 32, 24), luzM("#fff2c8", 1.4)), n31 = letreiro("31 °C", 0.235, "#ffc23a", "#d9781a", 0.2); pv.add(n31); (n31.material as THREE.MeshStandardMaterial[]).forEach((m) => (m.emissiveIntensity = 0.28));

  // ================================================================ garagem: painéis, luz de teto, armários, pneus, mecânicos
  const bx = sets.box;
  for (const [x, g] of [[-6.4, 1], [6.4, 1]] as const) for (let k = -3; k <= 5; k++) { const q = cx(bx, 1.36, 3.7, 0.08, x * g, 1.85, k * 1.4 - 0.5, mat(k % 2 ? "#e4eaf8" : "#f1f4fc", 0.6), 0.02); q.rotation.y = Math.PI / 2; }
  for (let k = -5; k <= 5; k++) cx(bx, 1.36, 3.7, 0.08, k * 1.4, 1.85, 6.4, mat(k % 2 ? "#dfe6f6" : "#edf1fb", 0.6), 0.02); cx(bx, 13, 0.55, 0.05, 0, 3.0, 6.33, azul, 0.01); cx(bx, 13, 0.07, 0.06, 0, 2.66, 6.32, amarelo, 0.01);
  for (let k = -4; k <= 4; k++) cx(bx, 1.36, 3.7, 0.08, k * 1.4, 1.85, -4.9, mat(k % 2 ? "#e4eaf8" : "#f1f4fc", 0.6), 0.02); cx(bx, 13, 0.55, 0.05, 0, 3.0, -4.83, azul, 0.01); cx(bx, 13, 0.07, 0.06, 0, 2.66, -4.82, amarelo, 0.01);
  for (const x of [-3.1, 0, 3.1]) { cx(bx, 0.34, 0.07, 7.4, x, 4.25, -0.8, branco); cx(bx, 0.24, 0.02, 7.2, x, 4.205, -0.8, luzM("#ffffff", 2.3), 0.008); } for (const z of [-3.6, -0.6, 2.4]) cx(bx, 8.2, 0.09, 0.09, 0, 4.36, z, cromo);
  for (let k = -3; k <= 3; k++) { if (Math.abs(k) < 1) continue; cx(bx, 1.1, 1.0, 0.6, k * 1.22, 0.52, -4.4, k % 2 ? azul : mat("#2f55c0", 0.45), 0.03); cx(bx, 1.14, 0.05, 0.64, k * 1.22, 1.045, -4.4, branco); for (let j = 0; j < 4; j++) cx(bx, 0.6, 0.025, 0.03, k * 1.22, 0.2 + j * 0.23, -4.085, cromo, 0.008); }
  for (const x of [-2.9, 2.9]) { cx(bx, 1.25, 0.76, 0.06, x, 1.9, -4.75, escuro, 0.03); cx(bx, 1.15, 0.66, 0.01, x, 1.9, -4.715, luzM("#153a7c", 1.0), 0.004); for (let j = 0; j < 3; j++) { const pts: P3[] = [...Array(9)].map((_, i) => [x - 0.5 + i * 0.125, 1.72 + j * 0.17 + 0.07 * Math.sin(i * (1.1 + j * 0.5) + x), -4.705]); cano(bx, pts, 0.008, luzM(["#ffc814", "#5fe0ff", "#ff8a5a"][j], 1.5)); } }
  const mPneu = mat("#23262f", 0.85); for (const [x, z] of [[-3.9, -2.2], [3.9, -2.4], [3.9, -1.5]]) for (let j = 0; j < 3; j++) { const q = poe(bx, new THREE.LatheGeometry([[0.24, -0.16], [0.32, -0.17], [0.355, -0.12], [0.36, 0], [0.355, 0.12], [0.32, 0.17], [0.24, 0.16]].map(([a, b]) => new THREE.Vector2(a, b)), 48), j % 2 ? mat("#2f55c0", 0.9) : mPneu, x, 0.18 + j * 0.35, z); q.material = j === 1 ? mat("#ffc814", 0.9) : mPneu; const a = poe(bx, new THREE.TorusGeometry(0.29, 0.012, 8, 48), amarelo, x, 0.355 + j * 0.35, z); a.rotation.x = Math.PI / 2; cil(bx, 0.235, 0.24, x, 0.18 + j * 0.35, z, cromo); }
  for (const x of [-1.75, 1.75]) cx(bx, 0.07, 0.006, 8.5, x, 0.002, 0, mat("#ffc814", 0.7), 0.002); for (const z of [-3.6, 3.9]) cx(bx, 3.57, 0.006, 0.07, 0, 0.002, z, mat("#ffc814", 0.7), 0.002);
  const mec = [["#26356e", "#8a5a3c"], ["#26356e", "#e2b08c"], ["#26356e", "#c98d68"], ["#26356e", "#6b432c"]].map(([b, p], i) => gente(bx, { roupa: "mecanico", base: b, pele: p, bone: i % 2 ? "#ffc814" : "#1d3f9e", cabelo: "#1a1210" }));
  const unidade = unidade3D(); bx.add(unidade); const carrinho = new THREE.Group(); bx.add(carrinho); cx(carrinho, 0.75, 0.05, 0.5, 0, 0.82, 0, branco); cx(carrinho, 0.7, 0.55, 0.45, 0, 0.5, 0, azul, 0.03); for (let j = 0; j < 3; j++) cx(carrinho, 0.5, 0.02, 0.02, 0, 0.32 + j * 0.17, 0.235, cromo, 0.006); for (const [x, z] of [[-0.3, -0.18], [0.3, -0.18], [-0.3, 0.18], [0.3, 0.18]]) { const q = cil(carrinho, 0.075, 0.05, x, 0.08, z, escuro); q.rotation.z = Math.PI / 2; }

  // ---------------------------------------------------------------- animação de cada lugar (só depende do tempo dado)
  const assento = (p: Pessoa, x: number, y: number, z: number, giro = 0) => { neutro(p); p.position.set(x, 0, z); p.rotation.set(0, giro, 0); J(p).raiz.position.y = y - 0.92; p.updateMatrixWorld(true); };
  const doMundo = (p: Pessoa, x: number, y: number, z: number) => p.localToWorld(V(x, y, z));
  const mesmaPose = (de: Pessoa, para: Pessoa) => { para.position.copy(de.position); para.rotation.copy(de.rotation); for (const k of Object.keys(J(de))) { J(para)[k].position.copy(J(de)[k].position); J(para)[k].quaternion.copy(J(de)[k].quaternion); } };
  const anima = {
    /** Vestiário: `v` macacão subindo, `z` zíper, `c` capacete descendo, `col` colete chegando (0 = sem colete). */
    vestir: (t: number, o: { v: number; z?: number; c?: number; col?: number; olha?: number }) => {
      TEMPO.value = t; const { v, z = 0, c = 0, col = 0, olha = 0 } = o, j = J(traje); neutro(traje); traje.position.set(0, 0, 0); traje.rotation.set(0, 0, 0);
      j.ombroE.rotation.z = -0.24; j.ombroD.rotation.z = 0.24; j.cotoveloE.rotation.x = 0.25; j.cotoveloD.rotation.x = 0.25; j.pescoco.rotation.x = -0.16 * olha; respira(traje, t); traje.updateMatrixWorld(true);
      const sobe = z > 0 && z < 1 ? Math.min(1, z * 6, (1 - z) * 5) : 0; if (sobe > 0) { const y = 1.03 + 0.42 * z, p = doMundo(traje, -0.02, y - 0.04, 0.20); alcancar(traje, "D", p, undefined, sm(sobe)); }
      if (c > 0 && c < 1.4) { const k = sm(c), a = sm(1.4 - c) * 1.0, y = 1.70 + 0.55 * (1 - k); void y; void a; capV.position.y = 0.0 + 0.55 * (1 - k) + 0.01; }
      capV.visible = c > 0; if (c >= 1.4) capV.position.y = 0.01; capV.rotation.y = 0;
      traje.userData.ajuste.veste.value = v; traje.userData.ajuste.ziper.value = z; traje.userData.malha.visible = v > 0.01; baixo.visible = v < 0.999; mesmaPose(traje, baixo); for (const l of ["E", "D"]) { traje.userData.maos[l].visible = v > 0.45; baixo.userData.maos[l].visible = v <= 0.45; } traje.userData.pes.forEach((q) => (q.visible = v > 0.08)); baixo.userData.pes.forEach((q) => (q.visible = v <= 0.08));
      coleteV.visible = col > 0; const e = 1 - volta(col); coleteV.position.set(0, -0.92 + 0.75 * e, -0.15 * e); COBRE.value = v > 0 ? v * 1.62 : -9; FLUXO.value = sm((col - 0.9) * 10);
    },
    /** Bota no pedal: `k` 0..1 = quanto afunda. */
    pedal: (t: number, k: number) => {
      const p = pernas; neutro(p); p.position.set(0, 0, 0); p.rotation.set(0, 0, 0); J(p).raiz.position.set(0, -0.62, -0.17); J(p).coluna.rotation.x = 0.9; p.updateMatrixWorld(true); pedalG[1].rotation.x = 0.30 * k; pedalG[0].rotation.x = 0.05 + 0.02 * Math.sin(t * 5);
      for (const [l, x, a] of [["E", 0.12, 0.05], ["D", -0.12, 0.30 * k]] as const) pisar(p, l, V(x, 0.155 - 0.02 * a, 0.50 + 0.22 * a), -0.92 + a * 0.9, V(0, 1, -0.3)); },
    saunaCarro: (t: number, k: number, corre: number) => { for (const q of tabuas) { const u = volta((k - q.a) / 0.42), g = 1 - u; q.o.position.copy(q.p).lerp(q.de, g); q.o.rotation.set(0.9 * g * q.gi, 0.6 * g * q.gi, 1.2 * g * q.gi); q.o.visible = k > q.a; } ripas.forEach((o, i) => { o.position.z = ((((i * 0.3 + corre) % 13.8) + 13.8) % 13.8) - 3.9; }); const e = volta((k - 1.0) / 0.4); estufa.position.set(-1.72, 0.4 * (1 - e), -2.7); estufa.scale.setScalar(Math.max(0.001, li(e, 0, 1.1))); lampS.visible = k > 1; void t; },
    bicicleta: (t: number) => {
      const p = ciclista, w = t * 8.2, j = J(p); assento(p, 0, 1.0, -0.16); j.raiz.position.x = 0.012 * Math.sin(w); j.coluna.rotation.set(-0.72 + 0.02 * Math.sin(w * 2), 0, 0.03 * Math.sin(w)); j.pescoco.rotation.x = 0.42 + 0.04 * Math.sin(w); p.updateMatrixWorld(true);
      volante.rotation.x = w * 2.6; pedivela.rotation.x = w; manivela.forEach((m, i) => { m.position.y = (i ? 1 : -1) * 0.085; });
      (["D", "E"] as const).forEach((l, i) => { const a = w + (i ? Math.PI : 0), y = 0.40 - 0.17 * Math.cos(a) * 1, z = 0.10 - 0.17 * Math.sin(a), s = i ? 1 : -1; pedal[i].position.set(s * 0.145, y, z); pisar(p, l, V(s * 0.115, y + 0.095, z - 0.055), 0.12 + 0.16 * Math.sin(a)); alcancar(p, l, V(s * 0.235, 1.195, 0.40), V(i ? -0.7 : 0.7, -0.9, 0.2)); });
      pedivela.children.forEach((q) => void q); p.userData.ajuste.suor.value = li(0.35 + t * 0.12, 0, 0.9);
      const q = treinadora; neutro(q); q.position.set(1.12, 0, 0.55); q.rotation.set(0, -2.05, 0); respira(q, t, 1.4); q.updateMatrixWorld(true); J(q).pescoco.rotation.x = -0.12 + 0.2 * Math.max(0, Math.sin(t * 1.6)); const m = doMundo(q, 0, 1.12, 0.30); tablet.position.copy(m); tablet.rotation.set(-0.7, q.rotation.y + Math.PI, 0, "YXZ"); alcancar(q, "E", doMundo(q, 0.13, 1.08, 0.24)); if (Math.sin(t * 1.6) > -0.2) alcancar(q, "D", doMundo(q, -0.08 + 0.05 * Math.sin(t * 5), 1.17, 0.22)); else alcancar(q, "D", doMundo(q, -0.13, 1.08, 0.24)); },
    sauna: (t: number) => {
      const a = suado; assento(a, -0.35, 1.075, -1.18); J(a).coluna.rotation.x = -0.42 + 0.03 * Math.sin(t * 2.4); J(a).pescoco.rotation.x = -0.05 - 0.22 * sm((Math.sin(t * 0.8 - 0.6) + 0.3) * 0.8); a.updateMatrixWorld(true); for (const [l, s] of [["E", 1], ["D", -1]] as const) { pisar(a, l, doMundo(a, s * 0.15, 0.58, 0.47)); } a.updateMatrixWorld(true);
      const pega = sm((t - 3.0) / 0.5) * sm((4.9 - t) / 0.5); alcancar(a, "E", doMundo(a, 0.12, 1.13, 0.36)); alcancar(a, "D", doMundo(a, -0.12, 1.13, 0.36).lerp(doMundo(a, -0.03 + 0.05 * Math.sin(t * 5), 1.70, 0.30), pega), V(0.8, -0.7, 0.1)); a.userData.ajuste.suor.value = li(0.5 + t * 0.09);
      const b = suado2; assento(b, -1.45, 0.585, -0.6, 0.35); J(b).coluna.rotation.x = 0.20 + 0.03 * Math.sin(t * 2.1 + 1); J(b).pescoco.rotation.x = 0.22 + 0.05 * Math.sin(t * 1.1); b.updateMatrixWorld(true); for (const [l, s] of [["E", 1], ["D", -1]] as const) { pisar(b, l, doMundo(b, s * 0.17, 0.10, 0.44)); alcancar(b, l, doMundo(b, s * 0.17, 0.66, 0.34)); } b.userData.ajuste.suor.value = li(0.6 + t * 0.06); },
    toalha: (t: number, k: number) => { tina.visible = false; banco.visible = true; toalha.visible = true; pilha.visible = true; pilha.position.set(-0.95, 0, -0.75); banco.position.set(0, 0, -0.35);
      const p = banhista, e = 1 - volta((k - 0.15) / 0.7), alivio = sm((k - 0.8) / 0.7); assento(p, 0, 0.60, -0.35); J(p).coluna.rotation.x = -0.30 + 0.34 * alivio + 0.02 * Math.sin(t * 3); J(p).pescoco.rotation.x = -0.25 + 0.55 * alivio; p.updateMatrixWorld(true); for (const [l, s] of [["E", 1], ["D", -1]] as const) { pisar(p, l, doMundo(p, s * 0.18, 0.095, 0.44)); }
      toalha.position.set(0, -0.92 + 0.30 * e, 0.42 * e); J(p).coluna.updateMatrixWorld(true); const c = J(p).coluna; for (const [l, s] of [["E", -1], ["D", 1]] as const) alcancar(p, l, c.localToWorld(V(s * 0.125, 0.24, -0.17)), V(s * 0.9, -0.8, 0.1), sm((k - 0.5) / 0.5)); p.userData.ajuste.suor.value = 0.75; },
    banho: (t: number, k: number) => { tina.visible = true; banco.visible = false; toalha.visible = false; pilha.visible = true; pilha.position.set(-1.35, 0, -0.9);
      const p = banhista, u = sm((k - 0.1) / 0.85), treme = 0.004 * Math.sin(t * 60) * sm((k - 0.9) / 0.2) * sm((2.4 - k) / 0.6); assento(p, treme, 0.98 - 0.70 * u, -0.22); J(p).coluna.rotation.x = 0.05 + 0.22 * u + 0.02 * Math.sin(t * 5); J(p).pescoco.rotation.x = 0.1 + 0.25 * sm((k - 1.2) / 0.6); p.updateMatrixWorld(true);
      for (const [l, s] of [["E", 1], ["D", -1]] as const) { pisar(p, l, V(s * 0.14, 0.24, 0.40)); alcancar(p, l, V(s * 0.72, 0.83, 0.02 - 0.05 * u), V(l === "E" ? -1 : 1, -0.4, 0.5)); }
      const on = Math.exp(-Math.max(0, k - 0.45) * 1.6) * sm((k - 0.35) / 0.2); gelos.forEach((o, i) => { let [x, z] = o.userData.p as number[]; const dx = x, dz = z + 0.12, d = Math.hypot(dx, dz * 0.9), mi = 0.24 * u; if (d < mi + 0.1) { const f = (mi + 0.1) / Math.max(d, 0.02); x = dx * f; z = dz * f - 0.12; } const R = Math.hypot(x, z); if (R > 0.6) { x *= 0.6 / R; z *= 0.6 / R; } o.position.set(x, 0.655 + 0.012 * Math.sin(t * 3 + i * 1.7) + on * 0.07 * Math.abs(Math.sin(i * 2.1 + k * 9)), z); o.rotation.set(0.5 * Math.sin(i * 3.1 + t * 0.7), i + t * 0.15, 0.4 * Math.sin(i * 1.7 + t)); }); agua.position.y = 0.60 + 0.055 * u; p.userData.ajuste.suor.value = 0.4; },
    /** Camadas: `abre` afasta, `sua` solta suor, `m` encharca; `tubos` troca o macacão pela serpentina. */
    tecido: (t: number, o: { abre: number; sua?: number; m?: number; tubos?: number; quente?: number }) => {
      TEMPO.value = t; const { abre, sua = 0, m = 0, tubos = 0, quente = 0 } = o, base = 0.72; cam1.visible = true; cam1.position.set(-0.04, base + 0.035 + 0.18 * abre, 0.02); cam2.visible = cam3.visible = tubos < 0.5; cam2.position.set(-0.10, base + 0.07 + 0.37 * abre, -0.02); cam3.position.set(-0.17, base + 0.11 + 0.56 * abre, -0.06); [cam1, cam2, cam3].forEach((c, i) => { c.rotation.z = 0.015 * Math.sin(t * 1.4 + i); c.position.y += 0.008 * Math.sin(t * 1.8 + i * 1.1); });
      cam1.userData.u.molha.value = m; cam2.userData.u.molha.value = m * 0.35; bloco.userData.u.quenteP.value = quente; tubosP.visible = tubos > 0.01; if (tubos > 0.5) { cam1.visible = false; tubosP.position.y = base + 0.052 + 0.7 * (1 - volta((tubos - 0.5) * 2)); }
      const teto = cam1.position.y - 0.045; gotas.forEach((g, i) => { g.visible = sua > ac(i, 3); const c = (t * (0.42 + 0.25 * ac(i, 4)) + ac(i, 5)) % 1, x = -0.82 + 1.5 * ac(i, 1), z = -0.54 + 1.08 * ac(i, 2), y0 = base + 0.012; let y = y0, e = 1, a = 1; if (c < 0.25) { e = sm(c / 0.25); } else if (c < 0.6) { y = y0 + (teto - y0) * sm((c - 0.25) / 0.35); a = 1.25; } else { y = teto; a = 1 - 0.7 * sm((c - 0.6) / 0.12); e = 1 + 0.9 * sm((c - 0.6) / 0.12); if (c > 0.85) e *= sm((1 - c) / 0.15); } g.position.set(x, y, z); g.scale.set(e / Math.sqrt(a), e * a, e / Math.sqrt(a)); });
    },
    corpo: (t: number, agua1: number, calor: number, giro: number) => { neutro(vidro); vidro.position.set(0, 0.025, 0); vidro.rotation.y = giro; J(vidro).ombroE.rotation.z = -0.32; J(vidro).ombroD.rotation.z = 0.32; respira(vidro, t, 1.5, 4.2); vidro.updateMatrixWorld(true); const a = vidro.userData.ajuste; a.vidro.value = 1; a.tempo.value = t; a.corpoAgua.value = agua1; a.corpoCalor.value = calor; aro3.forEach((o, i) => o.scale.setScalar(1 + 0.05 * Math.sin(t * 2.4 - i * 0.9)));
      pingos.forEach((g, i) => { const c = (t * 0.75 + ac(i)) % 1, an = ac(i, 2) * 6.283, y0 = 0.5 + 1.1 * ac(i, 3), rr = 0.17 + 0.06 * ac(i, 4) + 0.1 * c; g.visible = calor > 0.02; g.position.set(Math.cos(an) * rr * 1.25, Math.max(0.05, y0 - 1.1 * c * c), Math.sin(an) * rr); g.scale.set(0.5, 0.8 + c * 0.4, 0.5).multiplyScalar(li(c * 6) * li((1 - c) * 6)); }); },
    bancada: (t: number, fluxo: number, liga = 1) => { TEMPO.value = t; FLUXO.value = fluxo; uniB.userData.rotor.rotation.y = t * 9 * (fluxo > 0 ? 1 : 0); uniB.userData.agua.scale.y = 1 + 0.02 * Math.sin(t * 4); mang.forEach((m, i) => { const g = m.geometry, n = g.index!.count; g.setDrawRange(0, Math.floor((n * sm(liga * 3 - i)) / 6) * 6); }); manequim.rotation.y = Math.PI + 0.05 * Math.sin(t * 0.8); },
    papel: (t: number, hz: number) => { documento(hz); folhaG.rotation.set(-0.05, 0.05 * Math.sin(t * 0.7), 0.006 * Math.sin(t)); caneta.visible = hz > 0 && hz < 1; caneta.position.set(-0.55 + 1.12 * sm(hz * 1.5), 1.29 + 0.02 * Math.sin(hz * 30), 0.03); caneta.rotation.set(0.7, 0, -0.45); },
    previsao: (t: number, k: number, n: number) => { uP.ate.value = k; const y = curvaP(k); ponta.position.set(-LX / 2 + LX * k, y + 0.12, 0); ponta.scale.setScalar(1 + 0.12 * Math.sin(t * 9)); tracos.forEach((o, i) => o.scale.setScalar(Math.max(0.001, volta((t * 0 + k * 4 - i * 0.08) / 0.5)))); n31.visible = n > 0.01; n31.position.set(-0.27, Y31 + 0.12 + 0.22, 0.06); n31.scale.setScalar(Math.max(0.001, volta(n))); },
    /** Garagem: `inst` leva a bomba e o reservatório para dentro do carro (menos de 0 = não aparece). */
    box: (t: number, inst = -1, livre = false) => {
      unidade.visible = inst >= 0; const u = sm(inst); unidade.position.set(-1.33 * (1 - u) + 0.10 * u, 1.1 + (0.36 - 1.1) * u + 0.55 * Math.sin(Math.PI * u), 0.27 - 0.79 * u); unidade.scale.setScalar(1.25 - 0.25 * u); unidade.rotation.set(0, 1.35 * (1 - u) + 0.15 * Math.sin(t), 0); unidade.userData.rotor.rotation.y = t * 9;
      carrinho.position.set(-2.6, 0, 1.3); carrinho.rotation.y = 0.5;
      const [a, b, c, d] = mec, lg: [number, number, number][] = livre ? [[-2.1, 1.7, 2.2], [2.0, -2.3, -0.9], [-2.0, -1.4, 1.2], [2.9, -1.0, -1.7]] : [[-1.75, 0.0, 1.35], [1.75, -2.0, -0.8], [-2.1, -2.0, 0.9], [2.1, -0.4, -1.5]];
      mec.forEach((m, i) => { neutro(m); m.position.set(lg[i][0], 0, lg[i][1]); m.rotation.set(0, lg[i][2], 0); m.updateMatrixWorld(true); });
      if (inst >= 0 && inst < 1) { carregar(a, 1); a.updateMatrixWorld(true); const s = sm((inst - 0.25) * 2); alcancar(a, "E", doMundo(a, 0.12, 1.12, 0.38 + 0.12 * s)); alcancar(a, "D", doMundo(a, -0.12, 1.12, 0.38 + 0.12 * s)); } else olhar(a, 0.25 * Math.sin(t * 1.2), 0.2); agachar(b, 0.85 + 0.05 * Math.sin(t * 2.4)); if (livre) { apontar(c, "dir", 0.75 + 0.2 * Math.sin(t * 1.7), -0.45); } else { olhar(c, 0.2 * Math.sin(t * 1.4), 0.25); alcancar(c, "D", doMundo(c, -0.1, 1.2 + 0.05 * Math.sin(t * 3), 0.35)); } andar(d, t * 0.0, 0.0001); olhar(d, 0.3 * Math.sin(t * 1.1 + 1), 0.15); alcancar(d, "E", doMundo(d, 0.1, 1.05 + 0.04 * Math.sin(t * 2.6), 0.42)); [a, c, d].forEach((m, i) => respira(m, t + i * 1.3)); },
  };
  const esconder = () => { for (const n of NOMES) sets[n].visible = false; FLUXO.value = 0; COBRE.value = -9; piso.visible = true; };
  const ligar = (n: NomeSet, c: Clima) => {
    sets[n].visible = true; chave.color.set(c.luz); chave.intensity = c.forca; chave.position.set(...(c.de ?? [3, 6, 4])); rim.color.set(c.rim); rim.intensity = c.rimF; hemi.color.set(c.cima); hemi.groundColor.set(c.baixo); hemi.intensity = c.hemi; uf.f0.value.set(c.f0); uf.f1.value.set(c.f1); mPiso.color.set(c.piso);
    const R = c.raio ?? 3.2, k = chave.shadow.camera; if (k.right !== R) { Object.assign(k, { left: -R, right: R, top: R, bottom: -R, near: 0.5, far: 20 }); k.updateProjectionMatrix(); } chave.target.position.set(0, 0.8, 0); return sets[n];
  };
  r.initTexture(tex); esconder();
  return { cena, chave, sets, fundo, piso, esconder, ligar, anima, capV: capV as Capacete, traje, vidro };
}
