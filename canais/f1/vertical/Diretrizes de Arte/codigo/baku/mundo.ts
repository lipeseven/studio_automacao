// Baku no estilo desenho do canal: cidade de pedra dourada, Icherisheher dentro das muralhas, orla, Mar Cáspio, Torres de Chama. As
// malhas vêm de preparar_baku.py (prédios com fachada desenhada em textura de camadas); aqui entram cor, luz da noite, gente, árvores,
// refletores da pista (o modelo só trazia 25 postes), trânsito parado, barcos, nuvens e céu. A hora do dia é de palco.ts.
import * as THREE from "three";
import { FontLoader, type FontData } from "three/addons/loaders/FontLoader.js";
import { TextGeometry } from "three/addons/geometries/TextGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import FONTE_3D from "../../../src/comum/fontes3d/helvetiker_bold.typeface.json";
import type { Dados } from "./dados";

// noite = 1 cidade escura e acesa, 0 dia; festa = torcida em pé; fita = (de, até, meia largura, força) do traçado aceso no asfalto
export const U = {
  t: { value: 0 }, sCarro: { value: 0 }, noite: { value: 0 }, festa: { value: 0 }, luzP: { value: null as THREE.Texture | null }, gradeP: { value: new THREE.Vector4() },
  fach: { value: null as THREE.DataArrayTexture | null }, sol: { value: new THREE.Vector3(0, 1, 0) }, brilhoSol: { value: 1 }, fita: { value: new THREE.Vector4() },
};
const acaso = (() => { let s = 7654321; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
export const lin = (r: number, g: number, b: number) => `pow(vec3(${r.toFixed(3)}, ${g.toFixed(3)}, ${b.toFixed(3)}), vec3(2.2))`;
/** Cor do traçado aceso: a cidade é amarela e o mar é azul. */
const TRACO = "vec3(1.45, 0.012, 0.34)";
const RUIDO = "float r2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(r2(i),r2(i+vec2(1,0)),f.x),mix(r2(i+vec2(0,1)),r2(i+vec2(1,1)),f.x),f.y);}";

type Remendo = { nome: string; sd?: boolean; uvc?: boolean; attr?: string; vary?: string; vert?: string; cor?: string; emite?: string; fim?: string; /** não escurece longe da pista */ claro?: boolean };
/** Material chapado da cidade. À noite, longe dos refletores a cor cai para o azul (textura `luzP`: distância até a pista). */
export function material(o: THREE.MeshStandardMaterialParameters, r: Remendo = { nome: "liso" }) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, flatShading: true, envMapIntensity: 0, ...o });
  m.onBeforeCompile = (s) => {
    for (const k of ["t", "sCarro", "noite", "festa", "luzP", "gradeP", "sol", "brilhoSol", "fita"] as const) s.uniforms[k] = U[k];
    if (r.uvc) s.uniforms.fach = U.fach;
    const topo = `uniform float t, sCarro, noite, festa, brilhoSol; uniform sampler2D luzP; uniform vec4 gradeP, fita; uniform vec3 sol; varying vec3 vP; varying vec3 vM; ${r.sd ? "varying vec2 vSd;" : ""} ${r.uvc ? "varying vec3 vU;" : ""} ${r.vary ?? ""}\n`;
    s.vertexShader = topo + (r.sd ? "attribute vec2 sd;\n" : "") + (r.uvc ? "attribute vec3 uvc;\n" : "") + (r.attr ?? "") + s.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>\n vP = position; ${r.sd ? "vSd = sd;" : ""} ${r.uvc ? "vU = uvc;" : ""}\n${r.vert ?? ""}`)
      .replace("#include <project_vertex>", "#include <project_vertex>\n{ vec4 qM = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\n qM = instanceMatrix * qM;\n#endif\n vM = (modelMatrix * qM).xyz; }");
    s.fragmentShader = (r.uvc ? "precision highp sampler2DArray; uniform sampler2DArray fach;\n" : "") + topo + RUIDO + "\n" + s.fragmentShader
      .replace("#include <color_fragment>", `#include <color_fragment>\nfloat lpista = texture2D(luzP, (vM.xz - gradeP.xy) / gradeP.zw).r; float janela = 0.0;\n${r.cor ?? ""}\n${r.claro ? "" : "diffuseColor.rgb *= mix(vec3(1.0), mix(vec3(0.26, 0.30, 0.58), vec3(1.0), lpista), noite);"}`)
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>\n${r.emite ?? ""}`)
      .replace("#include <opaque_fragment>", `#include <opaque_fragment>\n${r.fim ?? ""}`);
  };
  m.customProgramCacheKey = () => "bk_" + r.nome;
  return m;
}
export const pinta = (g: THREE.BufferGeometry, h: string, parte = 0) => {
  const c = new THREE.Color(h), n = g.getAttribute("position").count, a = new Float32Array(n * 3), q = new Float32Array(n).fill(parte);
  for (let i = 0; i < n; i++) c.toArray(a, i * 3);
  g.setAttribute("color", new THREE.BufferAttribute(a, 3)); g.setAttribute("parte", new THREE.BufferAttribute(q, 1)); g.deleteAttribute("uv");
  return g.index ? g.toNonIndexed() : g;
};
export const junta = (l: THREE.BufferGeometry[]) => { const g = mergeGeometries(l)!; g.computeVertexNormals(); return g; };
/** Meio transparente sem mexer no alfa do quadro (ele guarda o brilho do asfalto). */
const vazado = (m: THREE.Material, o: number) => Object.assign(m, { transparent: true, opacity: o, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }) as typeof m;

const T = new THREE.Object3D();
/** Instâncias repartidas em células (só o que está no quadro é desenhado). `extra` = atributos por instância. */
function plantar(pai: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material, n: number, xz: (i: number) => [number, number], poe: (i: number, o: THREE.Object3D, c: THREE.Color) => void, extra: Record<string, [Float32Array, number]> = {}, celula = 220) {
  const cel = new Map<string, number[]>();
  for (let i = 0; i < n; i++) { const [x, z] = xz(i), k = `${Math.floor(x / celula)}_${Math.floor(z / celula)}`; (cel.get(k) ?? cel.set(k, []).get(k)!).push(i); }
  const c = new THREE.Color(), feitas: THREE.InstancedMesh[] = [];
  for (const ids of cel.values()) {
    const q = new THREE.BufferGeometry(); for (const a of Object.keys(g.attributes)) q.setAttribute(a, g.getAttribute(a)); q.setIndex(g.index);
    for (const [nome, [v, tam]] of Object.entries(extra)) { const w = new Float32Array(ids.length * tam); ids.forEach((i, j) => { for (let k = 0; k < tam; k++) w[j * tam + k] = v[i * tam + k]; }); q.setAttribute(nome, new THREE.InstancedBufferAttribute(w, tam)); }
    const im = new THREE.InstancedMesh(q, m, ids.length);
    ids.forEach((i, j) => { T.position.set(0, 0, 0); T.rotation.set(0, 0, 0); T.scale.setScalar(1); c.set("#ffffff"); poe(i, T, c); T.updateMatrix(); im.setMatrixAt(j, T.matrix); im.setColorAt(j, c); });
    im.receiveShadow = true; im.computeBoundingSphere(); im.boundingSphere!.radius += 6; pai.add(im); feitas.push(im);
  }
  return feitas;
}

let fonte3D: ReturnType<FontLoader["parse"]> | null = null;
/** Número ou palavra em 3D, centrado na origem, de pé no plano xy; face clara, lateral de outra cor. */
/** A fonte 3D não traz "ã": ele é montado com o "a" e o til dela, reduzido e subido. */
function comTil(f: FontData): FontData {
  const gl = (f as unknown as { glyphs: Record<string, { ha: number; x_min: number; x_max: number; o: string }> }).glyphs, a = gl["a"], til = gl["~"]; if (gl["ã"] || !til) return f;
  const n = til.o.trim().split(/\s+/), ys: number[] = []; let par = 0; for (const x of n) { if (Number.isNaN(Number(x))) par = 0; else if (par++ % 2) ys.push(Number(x)); }
  const e = 0.72, dx = (a.x_min + a.x_max) / 2 - (e * (til.x_min + til.x_max)) / 2, dy = 830 - e * Math.min(...ys); par = 0;
  const o = n.map((x) => { if (Number.isNaN(Number(x))) { par = 0; return x; } return String(Math.round(par++ % 2 ? Number(x) * e + dy : Number(x) * e + dx)); }).join(" ");
  return { ...f, glyphs: { ...gl, "ã": { ...a, o: `${a.o.trim()} ${o} ` } } } as unknown as FontData;
}
export function letreiro(texto: string, tam: number, cor = "#ffd02a", lado = "#d98a00", fundo = 0.22) {
  fonte3D ??= new FontLoader().parse(comTil(FONTE_3D as unknown as FontData));
  const g = new TextGeometry(texto, { font: fonte3D, size: tam, depth: tam * fundo, curveSegments: 8, bevelEnabled: true, bevelThickness: tam * 0.03, bevelSize: tam * 0.025, bevelSegments: 2 });
  g.computeBoundingBox(); const b = g.boundingBox!, base = -(b.min.y + b.max.y) / 2; g.translate(-(b.min.x + b.max.x) / 2, -(b.min.y + b.max.y) / 2, 0); g.computeBoundingBox();
  const o = new THREE.Mesh(g, [new THREE.MeshStandardMaterial({ color: cor === "#ffffff" ? "#dfe5f0" : cor, emissive: cor, emissiveIntensity: cor === "#ffffff" ? 0.2 : 0.42, roughness: 0.6, envMapIntensity: 0 }), new THREE.MeshStandardMaterial({ color: lado, emissive: lado, emissiveIntensity: 0.2, roughness: 0.6, envMapIntensity: 0 })]);
  o.frustumCulled = false; o.userData.base = base; return o; // base = altura da linha de base, com o letreiro centrado
}

const CEU = `varying vec3 vD; uniform float noite; uniform vec3 sol, a, b, c, s; ${RUIDO}
  void main() {
    vec3 n = normalize(vD); float h = max(n.y, 0.0), k = max(dot(n, sol), 0.0);
    vec3 o = mix(c, b, smoothstep(0.0, 0.17, h)); o = mix(o, a, smoothstep(0.12, 0.62, h)); o += s * (pow(k, 6.0) * 0.28 + pow(k, 60.0) * 0.6 + smoothstep(0.9990, 0.9994, k) * 9.0);
    vec2 e = vec2(atan(n.z, n.x) * 60.0, n.y * 75.0), f = fract(e) - 0.5; float q = r2(floor(e));
    o += vec3(0.9, 0.95, 1.2) * noite * step(0.955, q) * smoothstep(0.10 + 0.08 * fract(q * 57.0), 0.0, length(f)) * smoothstep(0.16, 0.4, h);
    gl_FragColor = vec4(o, 1.0);
  }`;
export type Ceu = { a: { value: THREE.Color }; b: { value: THREE.Color }; c: { value: THREE.Color }; s: { value: THREE.Color } };
export function ceu(u: Ceu) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(15000, 64, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { noite: U.noite, sol: U.sol, ...u }, vertexShader: "varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: CEU }));
  m.frustumCulled = false; m.renderOrder = -10; return m;
}

export type Partes = "torcida" | "bandeiras" | "arvores" | "refletores" | "transito" | "barcos";
export type Vivos = { grupo: THREE.Group; ceu: THREE.Group; nuvens: THREE.Mesh; mNuvens: THREE.MeshStandardMaterial; lua: THREE.Mesh; projetam: THREE.Object3D[]; partes: Record<Partes, THREE.Group>; cores: Ceu };
const CAMISAS = ["#17307c", "#2b49c8", "#ffffff", "#ffffff", "#ffcf1f", "#ffcf1f", "#e23a2e", "#ff8a1e", "#19b5a5", "#2f7de0"];

export function montarMundo(d: Dados): Vivos {
  const g = new THREE.Group(), projetam: THREE.Object3D[] = [], novo = () => { const q = new THREE.Group(); g.add(q); return q; };
  const partes: Vivos["partes"] = { torcida: novo(), bandeiras: novo(), arvores: novo(), refletores: novo(), transito: novo(), barcos: novo() };

  // ---------------------------------------------------------------- mapa de luz: 1 perto da pista, 0 na cidade escura
  { const [x0, z0, passo, W, H] = d.grade, C = 2, w = Math.ceil(W / C), h = Math.ceil(H / C), dist = new Float32Array(w * h).fill(1e9), p = passo * C;
    for (let s = 0; s < d.volta; s += 4) { const q = d.naLinha(s), i0 = Math.round((q.x - x0) / p), j0 = Math.round((q.z - z0) / p); for (let j = Math.max(0, j0 - 18); j <= Math.min(h - 1, j0 + 18); j++) for (let i = Math.max(0, i0 - 18); i <= Math.min(w - 1, i0 + 18); i++) { const e = Math.hypot(x0 + i * p - q.x, z0 + j * p - q.z); if (e < dist[j * w + i]) dist[j * w + i] = e; } }
    const b = new Uint8Array(w * h * 4); for (let i = 0; i < w * h; i++) { const e = Math.max(0, dist[i] - 11); b[i * 4] = Math.round(255 * Math.exp(-Math.pow(e / 30, 2))); b[i * 4 + 3] = 255; }
    const tx = new THREE.DataTexture(b, w, h); tx.magFilter = tx.minFilter = THREE.LinearFilter; tx.needsUpdate = true; U.luzP.value = tx; U.gradeP.value.set(x0 - p / 2, z0 - p / 2, w * p, h * p); }

  const duplo = THREE.DoubleSide;
  const malha = (nome: string, m: THREE.Material, sombra = false, y = 0, pai: THREE.Object3D = g) => { for (const ge of d.geo[nome] ?? []) { const o = new THREE.Mesh(ge, m); o.receiveShadow = true; o.position.y = y; if (sombra) projetam.push(o); pai.add(o); } };
  // luzes de rua e de casa espalhadas no chão escuro da cidade
  const RUAS = `{ vec2 q = vM.xz / 19.0; float l = step(0.80, r2(floor(q))) * smoothstep(0.15, 0.03, length(fract(q) - 0.5)); totalEmissiveRadiance += vec3(1.0, 0.60, 0.22) * l * 1.7 * noite * (1.0 - lpista) + diffuseColor.rgb * vec3(1.0, 0.72, 0.45) * 0.22 * noite; }`;

  // ---------------------------------------------------------------- chão, ruas e pista
  malha("longe", material({ vertexColors: true, side: duplo, flatShading: false }, { nome: "longe", cor: "diffuseColor.rgb *= 0.90 + 0.2 * vn(vM.xz * 0.008);", emite: RUAS }));
  malha("chao", material({ side: duplo, flatShading: false }, { nome: "chao", cor: `{ float q = vn(vM.xz * 0.05) * 0.6 + vn(vM.xz * 0.6) * 0.4; diffuseColor.rgb = mix(${lin(0.36, 0.62, 0.27)}, ${lin(0.47, 0.72, 0.32)}, smoothstep(0.3, 0.7, q)); }`, emite: "totalEmissiveRadiance += diffuseColor.rgb * 0.12 * noite;" }));
  malha("piso", material({ vertexColors: true, side: duplo, flatShading: false }, { nome: "piso", cor: `diffuseColor.rgb *= 0.92 + 0.14 * vn(vM.xz * 0.35); { vec2 lj = abs(fract(vM.xz / 2.4) - 0.5); float d0 = distance(cameraPosition, vM); diffuseColor.rgb *= 1.0 - 0.10 * step(0.484, max(lj.x, lj.y)) * (1.0 - smoothstep(25.0, 60.0, d0)); }`, emite: RUAS }));
  // asfalto de rua: trilho de borracha, remendos, emendas seladas e juntas; à noite, claro sob os refletores
  malha("pista", material({ flatShading: false, side: duplo, roughness: 0.82 }, { nome: "pista", sd: true,
    cor: `{ float dd = vSd.y; float trilho = exp(-pow((dd - 0.8) / 0.55, 2.0)) + exp(-pow((dd + 0.8) / 0.55, 2.0)), larga = exp(-pow(dd / 3.2, 2.0));
      float fios = vn(vec2(dd * 9.0, vSd.x * 0.06)) * 0.6 + vn(vec2(dd * 23.0, vSd.x * 0.16)) * 0.4, dc = distance(cameraPosition, vM), perto = 1.0 - smoothstep(30.0, 110.0, dc);
      vec3 base = mix(${lin(0.425, 0.43, 0.465)}, ${lin(0.345, 0.355, 0.395)}, larga) * (0.90 + 0.20 * fios) * (1.0 - 0.30 * trilho * (0.75 + 0.5 * fios));
      vec2 rq = vec2(vSd.x / 11.0, dd / 3.4 + 7.0), rf = fract(rq); float re = r2(floor(rq)); float dentro = step(0.76, re) * step(0.5 - 0.42 * fract(re * 31.0) - 0.06, 0.5 - abs(rf.x - 0.5)) * step(0.08, rf.y) * step(rf.y, 0.92);
      base *= 1.0 - (0.10 + 0.16 * fract(re * 71.0)) * dentro * (re > 0.90 ? -0.8 : 1.0);
      float sela = 0.03 + dc * 0.0012, em1 = 1.0 - smoothstep(sela, sela * 1.8, abs(dd - 2.35 - 0.10 * sin(vSd.x * 0.23) - 0.3 * vn(vec2(vSd.x * 0.12, 1.0)))), em2 = 1.0 - smoothstep(sela, sela * 1.8, abs(fract(vSd.x / 23.0 + 0.006 * dd) * 23.0 - 11.5 - 0.35 * vn(vec2(dd * 0.9, floor(vSd.x / 23.0)))));
      base *= 1.0 - 0.42 * max(em1, em2) * perto; base *= 1.0 + 0.16 * (vn(vP.xz * 38.0) - 0.5) * (1.0 - smoothstep(4.0, 16.0, dc));
      base *= mix(1.0, 0.86 + 0.26 * exp(-pow((fract(vSd.x / 21.0) - 0.5) * 21.0 / 7.0, 2.0)), noite);
      diffuseColor.rgb = base; }`,
    emite: `{ float a = abs(vSd.y); totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.93, 0.80) * 1.5 * noite * lpista;
      if (fita.w > 0.001 && vSd.x > fita.x && vSd.x < fita.y) { float b = smoothstep(fita.z, fita.z * 0.8, a), p = exp(-(fita.y - vSd.x) / 70.0) * step(fita.y, ${(d.volta - 8).toFixed(1)}); diffuseColor.rgb *= 1.0 - 0.85 * b * fita.w; totalEmissiveRadiance += mix(${TRACO}, vec3(2.8, 2.2, 2.6), p) * b * fita.w; } }`,
    fim: "gl_FragColor.a = 1.0 - (0.30 + 0.35 * vn(vP.xz * 0.12)) * noite;" }));
  malha("linha", material({ vertexColors: true, side: duplo, flatShading: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }, { nome: "linha", sd: true, cor: `diffuseColor.rgb *= 0.80 + 0.20 * vn(vP.xz * 1.6); if (fita.w > 0.001 && vSd.x < fita.y && abs(vSd.y) < fita.z) diffuseColor.rgb = mix(diffuseColor.rgb, ${TRACO} * 0.8, fita.w);`, emite: "totalEmissiveRadiance += diffuseColor.rgb * 0.25 * noite;" }), false, 0.012);
  malha("zebra", material({ vertexColors: true, side: duplo, flatShading: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }, { nome: "zebra", emite: "totalEmissiveRadiance += diffuseColor.rgb * 0.2 * noite;" }), false, 0.008);
  // ---------------------------------------------------------------- barreiras: o azul do modelo ganha a faixa do canal, sem marca
  malha("muro", material({ vertexColors: true, side: duplo }, { nome: "muro", sd: true, cor: `if (vColor.b > vColor.r * 2.2) { float k = fract(vSd.x / 30.0); diffuseColor.rgb = k < 0.62 ? ${lin(0.11, 0.22, 0.56)} : k < 0.66 ? ${lin(1.0, 0.80, 0.10)} : k < 0.96 ? ${lin(0.95, 0.96, 0.99)} : ${lin(1.0, 0.80, 0.10)}; } else diffuseColor.rgb *= 0.94 + 0.10 * vn(vP.xz * 0.8 + vP.y);`, emite: "totalEmissiveRadiance += diffuseColor.rgb * 0.14 * noite;" }), true);
  malha("metal", material({ vertexColors: true, side: duplo, roughness: 0.5 }, { nome: "metal", emite: "totalEmissiveRadiance += diffuseColor.rgb * 0.08 * noite;" }), true);
  malha("cerca", vazado(material({ vertexColors: true, side: duplo }, { nome: "cerca" }), 0.17));
  malha("arquibancada", material({ vertexColors: true, side: duplo }, { nome: "arq", emite: "totalEmissiveRadiance += diffuseColor.rgb * 0.10 * noite;" }), true);
  malha("painel", material({ vertexColors: true, side: duplo }, { nome: "painel", cor: `if (vColor.g > vColor.r * 1.4 && vColor.g > vColor.b * 1.2) diffuseColor.rgb = ${lin(0.11, 0.22, 0.56)};` }), true);
  malha("bandeirinhas", material({ vertexColors: true, side: duplo }, { nome: "bandeirinhas", vert: "transformed.x += 0.05 * sin(t * 5.0 + position.z * 1.3 + position.x); transformed.z += 0.06 * sin(t * 4.1 + position.x * 1.1);", emite: "totalEmissiveRadiance += diffuseColor.rgb * 0.15;" }), true);
  malha("luz", material({ vertexColors: true, side: duplo }, { nome: "luz", emite: "totalEmissiveRadiance += vColor.rgb * (0.10 + 1.8 * noite);" }));
  malha("torre_tv", material({ vertexColors: true, side: duplo }, { nome: "torre_tv", emite: "totalEmissiveRadiance += mix(vec3(0.35, 0.10, 0.75), vec3(0.10, 0.35, 0.95), 0.5 + 0.5 * sin(vM.y * 0.05 - t * 1.4)) * 0.8 * noite;" }), true);

  // ---------------------------------------------------------------- prédios, muralha e casas: fachada desenhada, janelas que acendem
  const ACENDE = (forca: number, cel: string) => `{ float quem = r2(floor(vU.xy * ${cel}) + floor(vU.z + 0.5) * 7.3 + floor(vM.xz / 23.0)); vec3 tom = quem > 0.90 ? vec3(0.62, 0.85, 1.0) : vec3(1.0, 0.66, 0.28);
      totalEmissiveRadiance += (janela * step(0.52, quem) * tom * (0.55 + 0.7 * fract(quem * 17.0)) * ${forca.toFixed(2)} + (1.0 - janela) * diffuseColor.rgb * vec3(1.0, 0.66, 0.34) * (0.16 + 0.42 * lpista)) * noite; }`;
  const FACHADA = `if (vU.z > -0.5) { vec4 q = texture(fach, vec3(vU.xy, floor(vU.z + 0.5))); janela = q.a; float lu = dot(q.rgb, vec3(0.3, 0.6, 0.1)); diffuseColor.rgb = max(vec3(0.0), mix(vec3(lu), q.rgb, 1.12)); }`;
  malha("predio", material({ vertexColors: true, side: duplo }, { nome: "predio", uvc: true, cor: `${FACHADA} if (vM.y > 22.0 && abs(vM.x - 331.0) < 22.0 && abs(vM.z + 376.0) < 14.0 && diffuseColor.r > 2.5 * diffuseColor.g) discard; /* letreiro de um hotel real */`, emite: ACENDE(1.25, "vec2(6.0, 11.0)") }), true);
  malha("muralha", material({ vertexColors: true, side: duplo }, { nome: "muralha", uvc: true, cor: `${FACHADA} janela = 0.0; diffuseColor.rgb *= mix(vec3(0.92, 0.88, 0.84), vec3(1.10, 1.06, 0.98), vn(vec2(vM.x + vM.z, vM.y * 1.6) * 0.7));`, emite: "totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.62, 0.28) * 0.75 * noite;" }), true);
  malha("recorte", material({ vertexColors: true, side: duplo }, { nome: "recorte", uvc: true, cor: "if (vU.z > -0.5) { vec4 q = texture(fach, vec3(vU.xy, floor(vU.z + 0.5))); if (q.a < 0.4) discard; diffuseColor.rgb = q.rgb; }" }));
  malha("cidade", material({ vertexColors: true, side: duplo }, { nome: "cidade", uvc: true, cor: "if (vU.z > -0.5) { vec4 q = texture(fach, vec3(vU.xy, floor(vU.z + 0.5))); diffuseColor.rgb *= q.rgb; janela = q.a; }", emite: ACENDE(1.7, "vec2(4.0, 4.0)") }), true);
  // Torres de Chama: vidro azul de dia; à noite, a fachada de luzes que imita fogo
  { const y0 = d.extras.torres[0].base, alt = d.extras.torres[0].topo - y0;
    malha("torres", material({ vertexColors: true, side: duplo, roughness: 0.22, envMapIntensity: 0.8 }, { nome: "torres", cor: `{ float f = fract((vM.y - ${y0.toFixed(1)}) / 7.0); diffuseColor.rgb *= 0.86 + 0.24 * step(0.14, f); }`,
      emite: `{ float h = clamp((vM.y - ${y0.toFixed(1)}) / ${alt.toFixed(1)}, 0.0, 1.0), an = (vM.x + vM.z) * 0.045; float fg = vn(vec2(an, vM.y * 0.022 - t * 1.5)) * 0.62 + vn(vec2(an * 2.3 + 4.0, vM.y * 0.05 - t * 2.6)) * 0.38; float ch = smoothstep(0.24, 0.72, fg + 0.42 * (1.0 - h));
        totalEmissiveRadiance += mix(vec3(0.75, 0.06, 0.02), mix(vec3(1.5, 0.34, 0.03), vec3(1.9, 1.05, 0.22), smoothstep(0.55, 0.95, ch)), ch) * (0.35 + 0.65 * ch) * noite; diffuseColor.rgb *= 1.0 - 0.75 * noite; }` }), true); }

  // ---------------------------------------------------------------- água: mar com ondas chapadas, esteira do sol e, à noite, as luzes esticadas
  // luzes que o mar devolve: Torres de Chama (largas, cor de fogo) e os refletores e postes da orla, com uma ou outra fachada azul ou rosa
  const lz = d.extras.torres.map((q) => [q.x, q.z, 26, 1.1]), tm = lz.map(() => [1.5, 0.46, 0.07]);
  for (let i = 0; i < 26; i++) { const q = d.naLinha((4020 + i * 81) % d.volta); lz.push([q.x, q.z, 5.5 + 5 * ((i * 0.618) % 1), 0.42 + 0.5 * ((i * 0.37) % 1)]); tm.push(i % 9 === 4 ? [0.30, 0.62, 1.15] : i % 9 === 7 ? [1.15, 0.30, 0.42] : [1.2, 0.72, 0.27]); }
  const LUZES = `const int N_LUZ = ${lz.length}; const vec4 luzes[N_LUZ] = vec4[N_LUZ](${lz.map((q) => `vec4(${q.map((v) => v.toFixed(3)).join()})`).join()}); const vec3 tons[N_LUZ] = vec3[N_LUZ](${tm.map((q) => `vec3(${q.map((v) => v.toFixed(3)).join()})`).join()});`;
  const MAR = { vary: LUZES, cor: `{ float o = vn(vec2(vM.x * 0.045 + t * 0.12, vM.z * 0.05)) * 0.6 + vn(vM.xz * 0.15 - t * 0.15) * 0.4; vec3 raso = mix(${lin(0.10, 0.47, 0.64)}, ${lin(0.20, 0.62, 0.74)}, smoothstep(0.25, 0.75, o)); diffuseColor.rgb = mix(raso, mix(${lin(0.10, 0.20, 0.50)}, ${lin(0.14, 0.27, 0.60)}, smoothstep(0.2, 0.8, vn(vec2(vM.x * 0.02 + t * 0.05, vM.z * 0.02)))), noite); }`,
    emite: `{ vec3 ver = cameraPosition - vM; float dist = length(ver.xz); float onda = vn(vec2(vM.x * 0.09 + t * 0.5, vM.z * 0.09 - t * 0.35)) * 0.55 + vn(vM.xz * 0.31 + t * 0.8) * 0.45;
      vec3 refl = vec3(0.0); if (noite > 0.01) { // reflexo das luzes: uma coluna por luz, no plano câmera-luz, quebrada em pinceladas deitadas que ondulam
        vec2 c0 = cameraPosition.xz, v = vM.xz - c0; float px = max(fwidth(vM.x), fwidth(vM.z));
        for (int i = 0; i < N_LUZ; i++) { vec2 r = luzes[i].xy - c0; float D = length(r); vec2 e = r / D; float al = dot(v, e); if (al < 1.0 || al > D) continue;
          float f = al / D, q = D - al, la = dot(v, vec2(-e.y, e.x)), w = luzes[i].z * (0.7 + 0.7 * f) + q * 0.012, L = luzes[i].z > 20.0 ? 17.0 : 13.0;
          float lin = q / L + 0.16 * sin(la * 0.11 + t * 1.1 + float(i)), id = floor(lin), fy = fract(lin) - 0.5, a1 = r2(vec2(id, float(i) * 3.7)), a2 = r2(vec2(id * 1.3 + 5.0, float(i))), a3 = r2(vec2(float(i) + 9.0, id * 0.7));
          float x0 = (a1 - 0.5) * w * 1.1 + 0.22 * w * sin(t * 1.3 + a2 * 6.283), meia = w * (0.30 + 0.85 * a2 * a2), el = length(vec2((la - x0) / meia, fy / (0.26 + 0.18 * a3))), bo = clamp(px / L * 2.6, 0.12, 0.9);
          float traco = smoothstep(1.0 + bo * 0.5, 1.0 - bo, el) * step(0.16, a3) * (0.72 + 0.28 * sin(t * 1.7 + a1 * 6.283)), medio = 0.42 * exp(-la * la / (w * w * 0.6));
          refl += tons[i] * mix(medio, traco, 1.0 - smoothstep(0.30, 0.62, px / L)) * smoothstep(0.25, 0.92, f) * luzes[i].w; } }
      float cobre = clamp(max(refl.r, max(refl.g, refl.b)) * 1.4, 0.0, 1.0) * noite; diffuseColor.rgb *= 1.0 - 0.85 * cobre; refl = min(refl, vec3(1.5));
      totalEmissiveRadiance += (diffuseColor.rgb * 0.35 + refl) * noite;
      float az = max(0.0, dot(normalize(-ver.xz), normalize(sol.xz))); totalEmissiveRadiance += vec3(1.0, 0.78, 0.46) * brilhoSol * pow(az, 26.0) * smoothstep(0.50, 0.68, onda) * smoothstep(60.0, 900.0, dist) * 1.3;
      float crista = smoothstep(0.70, 0.78, onda) * (1.0 - smoothstep(500.0, 1600.0, dist)); totalEmissiveRadiance += vec3(0.10, 0.16, 0.18) * crista * (1.0 - noite); }` };
  malha("mar", material({ side: duplo, flatShading: false }, { nome: "mar", claro: true, ...MAR }));
  { const alem = new THREE.Mesh(new THREE.RingGeometry(2500, 14000, 64).rotateX(-Math.PI / 2), material({ flatShading: false, side: duplo }, { nome: "mar", claro: true, ...MAR })); alem.position.set(1500, d.extras.mar - 14, 6000); g.add(alem); }
  malha("agua", material({ color: "#4bb6d6", roughness: 0.15, envMapIntensity: 0.7, side: duplo }, { nome: "agua", emite: "totalEmissiveRadiance += vec3(0.10, 0.45, 0.70) * 0.6 * noite;" }), false, 0.02);

  // ---------------------------------------------------------------- torcida (a de Suzuka: levanta quando o carro passa)
  const corpo = junta([
    pinta(new THREE.CylinderGeometry(0.15, 0.21, 0.5, 6).translate(0, 0.62, 0), "#ffffff", 1), pinta(new THREE.BoxGeometry(0.3, 0.38, 0.24).translate(0, 0.19, 0.02), "#26304a"),
    pinta(new THREE.IcosahedronGeometry(0.125, 0).translate(0, 1.01, 0), "#edbf97"), pinta(new THREE.ConeGeometry(0.15, 0.13, 6).translate(0, 1.11, 0), "#ffffff", 3),
    pinta(new THREE.BoxGeometry(0.07, 0.46, 0.07).translate(-0.2, 1.0, 0.02), "#edbf97", 2), pinta(new THREE.BoxGeometry(0.07, 0.46, 0.07).translate(0.2, 1.0, 0.02), "#edbf97", 2) ]);
  const N = d.torcida.length / 5, est = new Float32Array(N * 3); for (let i = 0; i < N; i++) est.set([acaso(), acaso(), d.torcida[i * 5 + 4]], i * 3);
  const mT = material({ vertexColors: true }, { nome: "torcida", claro: true, attr: "attribute float parte; attribute vec3 est;\n", vary: "varying float vParte; varying vec2 vE;",
    vert: `vParte = parte; vE = est.xy; float dif = est.z - sCarro; float fe = smoothstep(-95.0, -5.0, dif) * (1.0 - smoothstep(25.0, 130.0, dif)); fe = max(max(fe, 0.30 * step(0.72, est.y)), smoothstep(0.0, 0.4, festa - 0.6 * est.y));
      float pulo = abs(sin(t * (6.0 + est.y * 3.0) + est.x * 6.2831)); if (parte > 1.5 && parte < 2.5) { transformed.y = mix(0.66 + (transformed.y - 1.0) * 0.6, transformed.y + 0.12, fe); transformed.x += sign(transformed.x) * (transformed.y - 0.8) * 0.45 * fe * sin(t * 9.0 + est.x * 20.0); }
      transformed.y += fe * (0.22 + 0.26 * pulo); transformed.x += 0.07 * sin(t * 2.4 + est.x * 6.28) * (0.4 + fe);`,
    cor: `if (vParte < 0.5) diffuseColor.rgb = ${lin(0.17, 0.20, 0.36)}; else if (vParte > 1.5 && vParte < 2.5) diffuseColor.rgb = ${lin(0.90, 0.70, 0.56)}; else if (vParte > 2.5) diffuseColor.rgb = vE.y < 0.4 ? vec3(0.95) : vE.y < 0.65 ? ${lin(1.0, 0.80, 0.12)} : ${lin(0.15, 0.27, 0.66)};`,
    emite: "totalEmissiveRadiance += (diffuseColor.rgb * 0.10 + vec3(2.6) * step(0.9988, r2(vec2(vE.x * 91.0, floor(t * 8.0 + vE.y * 50.0))))) * noite;" });
  plantar(partes.torcida, corpo, mT, N, (i) => [d.torcida[i * 5], d.torcida[i * 5 + 2]], (i, o, c) => {
    const [x, y, z, a, s] = d.torcida.subarray(i * 5, i * 5 + 5); o.position.set(x, y, z); o.rotation.y = a + (acaso() - 0.5) * 0.5; o.scale.setScalar(1.02 + acaso() * 0.22);
    const setor = Math.floor(s / 26) * 7 + Math.floor(y / 2.2); c.set(CAMISAS[(acaso() < 0.62 ? ((setor * 13) % 10 + 10) % 10 : Math.floor(acaso() * 10))]);
  }, { est: [est, 3] }, 110);

  // ---------------------------------------------------------------- bandeiras: a do Azerbaijão e panos nas cores do canal
  const mPano = (nome: string, amp: number) => material({ side: duplo }, { nome, claro: true, attr: "attribute float fase;\n", vary: "varying vec2 vF; varying float vFase;",
    vert: `vF = uv; vFase = fase; transformed.z += ${amp.toFixed(2)} * uv.x * sin(uv.x * 7.0 - t * 9.0 + fase * 6.28 + uv.y); transformed.y += ${(amp * 0.4).toFixed(2)} * uv.x * sin(uv.x * 5.0 - t * 7.0 + fase * 9.0);`,
    cor: `if (vFase < 0.5) { diffuseColor.rgb = vF.y > 0.667 ? ${lin(0.0, 0.62, 0.82)} : vF.y > 0.333 ? ${lin(0.90, 0.10, 0.20)} : ${lin(0.20, 0.62, 0.24)}; vec2 q = (vF - vec2(0.47, 0.5)) * vec2(2.0, 1.0); float cr = step(length(q), 0.115) * step(0.095, length(q - vec2(0.035, 0.0))), es = step(length(q - vec2(0.13, 0.0)), 0.045); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.93), max(cr, es)); }
      else if (vFase > 0.8) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.92), step(0.36, vF.y) * step(vF.y, 0.64));`, emite: "totalEmissiveRadiance += diffuseColor.rgb * (0.05 + 0.15 * noite);" });
  { const vistas = new Set<string>(), B = d.extras.bandeiras.filter((b) => { const k = [b.x, b.y, b.z].map((v) => Math.round(v)).join(); if (vistas.has(k)) return false; vistas.add(k); return true; });
    const pano = new THREE.PlaneGeometry(1, 1, 12, 4).translate(0.5, 0, 0); pano.deleteAttribute("normal"); pano.computeVertexNormals();
    // em pé no mastro: a maior medida vira o comprimento do pano; giro do vento, igual para todas
    plantar(partes.bandeiras, pano, mPano("pano", 0.12), B.length, (i) => [B[i].x, B[i].z], (i, o, c) => { const b = B[i], L = Math.max(b.larg, b.alt) * 0.9; o.rotation.y = -0.45; o.position.set(b.x - L * 0.45, b.y, b.z - L * 0.2); o.scale.set(L, L * 0.55, L); c.set(CAMISAS[i % 6]); }, { fase: [Float32Array.from(B, (b) => (b.pais.startsWith("Azerb") ? 0.1 + 0.3 * acaso() : 0.55 + 0.45 * acaso())), 1] }); }
  { const maos = Array.from({ length: N }, (_, i) => i).filter(() => acaso() < 0.022), xzT = (i: number): [number, number] => [d.torcida[maos[i] * 5], d.torcida[maos[i] * 5 + 2]], pano = new THREE.PlaneGeometry(1.35, 0.85, 10, 4).translate(0.68, 2.5, 0); pano.deleteAttribute("normal"); pano.computeVertexNormals();
    const lugar = (i: number, o: THREE.Object3D) => { const q = d.torcida.subarray(maos[i] * 5, maos[i] * 5 + 5); o.position.set(q[0], q[1] + 0.3, q[2]); };
    plantar(partes.torcida, pano, mPano("pano_mao", 0.2), maos.length, xzT, (i, o, c) => { lugar(i, o); o.rotation.y = -0.45 + (acaso() - 0.5) * 0.8; c.set(CAMISAS[Math.floor(acaso() * 6)]); }, { fase: [Float32Array.from(maos, () => acaso()), 1] });
    plantar(partes.torcida, new THREE.CylinderGeometry(0.025, 0.025, 2.2, 5).translate(0, 1.85, 0), material({ color: "#e9ecf3" }), maos.length, xzT, (i, o) => lugar(i, o)); }

  // ---------------------------------------------------------------- árvores
  const bola = (r: number, x: number, y: number, z: number, h: string) => pinta(new THREE.IcosahedronGeometry(r, 2).scale(1, 0.82, 1).translate(x, y, z), h), tronco = (r: number, a: number, h = "#6b4a36") => pinta(new THREE.CylinderGeometry(r * 0.6, r, a, 7).translate(0, a / 2, 0), h);
  const larga = (a: string, b: string, c: string) => junta([tronco(0.035, 0.5), bola(0.29, 0, 0.66, 0, a), bola(0.21, 0.19, 0.56, 0.08, b), bola(0.20, -0.17, 0.57, -0.1, b), bola(0.19, 0.03, 0.85, 0.03, c), bola(0.18, -0.05, 0.55, 0.19, a), bola(0.14, 0.13, 0.76, -0.13, c), bola(0.13, -0.16, 0.74, 0.10, c)]);
  const especies = [larga("#3f8f42", "#37803d", "#5cab50"), larga("#5f9d3f", "#528c3a", "#84b952")], A = d.arvores, nA = A.length / 5;
  const mArv = material({ vertexColors: true }, { nome: "arvore", vert: "vec3 pI = instanceMatrix[3].xyz; float bal = max(0.0, transformed.y - 0.3); transformed.x += bal * 0.05 * sin(t * 1.9 + pI.x * 0.31 + transformed.y * 3.0); transformed.z += bal * 0.04 * sin(t * 2.6 + pI.z * 0.4);", emite: "totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.9, 0.6) * (0.06 + 0.30 * lpista) * noite;" });
  especies.forEach((ge, e) => { const l = Array.from({ length: nA }, (_, i) => i).filter((i) => (A[i * 5 + 4] > 1 ? 1 : 0) === e);
    projetam.push(...plantar(partes.arvores, ge, mArv, l.length, (i) => [A[l[i] * 5], A[l[i] * 5 + 2]], (i, o, c) => { const h = A[l[i] * 5 + 3], q = h * (0.72 + acaso() * 0.16); o.position.set(A[l[i] * 5], A[l[i] * 5 + 1], A[l[i] * 5 + 2]); o.scale.set(q, h, q); o.rotation.y = acaso() * 6.28; c.setHSL(0.02 * acaso(), 0.04, 0.82 + acaso() * 0.18); })); });

  // ---------------------------------------------------------------- refletores da pista: um a cada 34 m, alternando o lado, atrás do muro
  { const l: { p: THREE.Vector3; a: number }[] = []; let k = 0;
    for (let s = 8; s < d.volta - 10; s += 34) { if (s > 2625 && s < 2745) continue; for (const lado of [k % 2 ? 1 : -1, k % 2 ? -1 : 1]) { const f = d.folga(s)[lado > 0 ? 1 : 0]; if (f > 15) continue; const p = d.em(s, lado * (f + 1.0)), q = d.naLinha(s); l.push({ p, a: Math.atan2(q.x - p.x, q.z - p.z) }); break; } k++; }
    const poste = junta([pinta(new THREE.CylinderGeometry(0.09, 0.17, 12, 8).translate(0, 6, 0), "#aeb7cc"), pinta(new THREE.BoxGeometry(2.7, 0.14, 0.2).translate(0, 12, 0), "#8d97b4"), pinta(new THREE.BoxGeometry(2.5, 0.5, 0.35).rotateX(0.5).translate(0, 12.25, 0.1), "#39456f")]);
    const lamp = mergeGeometries([-0.92, -0.31, 0.31, 0.92].map((x) => new THREE.CircleGeometry(0.2, 14).rotateX(0.5).translate(x, 12.13, 0.33)))!, xz = (i: number): [number, number] => [l[i].p.x, l[i].p.z], poe = (i: number, o: THREE.Object3D) => { o.position.copy(l[i].p); o.position.y -= 0.2; o.rotation.y = l[i].a; };
    plantar(partes.refletores, poste, material({ vertexColors: true }, { nome: "poste" }), l.length, xz, poe);
    const mL = material({ color: "#f4f7ff", side: duplo }, { nome: "lampada", claro: true, emite: "totalEmissiveRadiance += vec3(3.4, 3.2, 2.7) * noite;" }); plantar(partes.refletores, lamp, mL, l.length, xz, poe);
    // halo de cada refletor: de longe, o traçado inteiro vira um colar de luzes
    const halo = new THREE.InstancedBufferGeometry(); halo.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); halo.setIndex([0, 1, 2, 0, 2, 3]); halo.setAttribute("onde", new THREE.InstancedBufferAttribute(Float32Array.from(l.flatMap(({ p }) => [p.x, p.y + 12, p.z])), 3)); halo.instanceCount = l.length;
    const h = new THREE.Mesh(halo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { noite: U.noite },
      vertexShader: "attribute vec3 onde; varying vec2 q; varying float f; void main(){ q = position.xy; vec4 v = viewMatrix * vec4(onde, 1.0); float r = clamp(-v.z * 0.0085, 0.9, 11.0); f = smoothstep(3.0, 40.0, -v.z); v.xy += position.xy * r; gl_Position = projectionMatrix * v; }", fragmentShader: "varying vec2 q; varying float f; uniform float noite; void main(){ float l = length(q); if (l > 1.0) discard; gl_FragColor = vec4(vec3(1.0, 0.90, 0.68) * (pow(1.0 - l, 3.0) * 1.1 + smoothstep(0.22, 0.0, l) * 1.6) * noite * f, 0.0); }" }));
    h.frustumCulled = false; h.renderOrder = 6; partes.refletores.add(h); }

  // ---------------------------------------------------------------- trânsito parado nas ruas fechadas
  { const C = d.extras.carros, lata = junta([pinta(new THREE.BoxGeometry(1.78, 0.62, 4.2).translate(0, 0.58, 0), "#ffffff"), pinta(new THREE.CylinderGeometry(0.86, 1.18, 0.56, 4, 1).rotateY(Math.PI / 4).scale(0.98, 1, 1.45).translate(0, 1.16, 0.15), "#2c3a55"), pinta(new THREE.BoxGeometry(1.24, 0.07, 1.7).translate(0, 1.46, 0.15), "#ffffff"), ...[-1, 1].flatMap((x) => [-1.3, 1.3].map((z) => pinta(new THREE.CylinderGeometry(0.33, 0.33, 0.24, 14).rotateZ(Math.PI / 2).translate(x * 0.82, 0.33, z), "#17181c")))]);
    projetam.push(...plantar(partes.transito, lata, material({ vertexColors: true }, { nome: "lata" }), C.length, (i) => [C[i][0], C[i][2]], (i, o, c) => { o.position.set(C[i][0], C[i][1] - 0.62, C[i][2]); o.rotation.y = Math.atan2(C[i][3], C[i][4]); c.set(["#f2f4f8", "#2f5fae", "#c9ced8", "#e9c24a", "#3a4358", "#f2f4f8", "#8fb3c9", "#d8dbe2"][Math.floor(acaso() * 8)]); })); }
  // barcos na baía
  { const vela = (() => { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(0, 11); s.lineTo(4.6, 0); s.closePath(); const t2 = new THREE.Shape(); t2.moveTo(-0.4, 0.6); t2.lineTo(-0.4, 9); t2.lineTo(-3.2, 0.6); t2.closePath(); return junta([pinta(new THREE.CylinderGeometry(1.5, 0.7, 1.4, 4, 1).rotateY(Math.PI / 4).scale(3.2, 1, 1).translate(0, 0.5, 0), "#ffffff"), pinta(new THREE.BoxGeometry(6.4, 0.25, 2.1).translate(0, 1.2, 0), "#c08a55"), pinta(new THREE.CylinderGeometry(0.08, 0.1, 13, 6).translate(0, 6.8, 0), "#e9ecf3"), pinta(new THREE.ShapeGeometry(s).translate(0.1, 2, 0), "#ffffff"), pinta(new THREE.ShapeGeometry(t2).translate(-0.1, 1.6, 0), "#ffd02a")]); })();
    const pos = Array.from({ length: 34 }, () => [150 + acaso() * 1500, 260 + acaso() * 1500, acaso() * 6.28] as const).filter(([x, z]) => z > 330 - 0.35 * x);
    plantar(partes.barcos, vela, material({ vertexColors: true, side: duplo }, { nome: "vela", vert: "vec3 pI = instanceMatrix[3].xyz; transformed.y += 0.25 * sin(t * 1.3 + pI.x); transformed.x += transformed.y * 0.05 * sin(t * 0.9 + pI.z);", emite: "totalEmissiveRadiance += diffuseColor.rgb * 0.22 * noite;" }), pos.length, (i) => [pos[i][0], pos[i][1]], (i, o) => { o.position.set(pos[i][0], d.extras.mar, pos[i][1]); o.rotation.y = pos[i][2]; o.scale.setScalar(1.2 + (i % 3) * 0.5); }, {}, 700); }

  // ---------------------------------------------------------------- nuvens, lua, céu
  const abobada = new THREE.Group(), cores: Ceu = { a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, c: { value: new THREE.Color() }, s: { value: new THREE.Color() } }; abobada.add(ceu(cores)); g.add(abobada);
  const nuv: THREE.BufferGeometry[] = []; for (let k = 0; k < 32; k++) { const a = acaso() * 6.283, r = 3600 + acaso() * 3200, y = 900 + acaso() * 1200, e = 110 + acaso() * 170; for (let j = 0; j < 6; j++) nuv.push(new THREE.IcosahedronGeometry(e * (0.55 + acaso() * 0.6), 1).scale(1.5, 0.5, 1).translate(Math.cos(a) * r + (j - 2.5) * e * 0.85 * -Math.sin(a), y + acaso() * e * 0.32, Math.sin(a) * r + (j - 2.5) * e * 0.85 * Math.cos(a))); }
  const mNuvens = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 1, flatShading: true, emissive: "#b9d3f5", emissiveIntensity: 0.62, envMapIntensity: 0 }), nuvens = new THREE.Mesh(mergeGeometries(nuv)!, mNuvens); nuvens.frustumCulled = false; g.add(nuvens);
  const lua = new THREE.Mesh(new THREE.CircleGeometry(420, 48), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { noite: U.noite }, vertexShader: "varying vec2 q; void main(){ q = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `varying vec2 q; uniform float noite; ${RUIDO} void main(){ float l = length(q), m = smoothstep(0.50, 0.485, l), cr = smoothstep(0.45, 0.6, vn(q * 4.0 + 3.0)); vec3 c = mix(vec3(1.25, 1.15, 0.9), vec3(0.95, 0.86, 0.72), cr); float hal = exp(-max(l - 0.48, 0.0) * 7.0) * 0.35 * smoothstep(1.0, 0.8, l); gl_FragColor = vec4(m > 0.0 ? mix(vec3(0.9, 0.8, 0.95), c, m) : vec3(0.9, 0.8, 0.95), max(m, hal) * noite); }` }));
  lua.position.set(-5200, 4300, -7600); lua.lookAt(0, 0, 0); lua.renderOrder = -9; abobada.add(lua);
  return { grupo: g, ceu: abobada, nuvens, mNuvens, lua, projetam, partes, cores };
}
