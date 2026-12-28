// Spa no nosso estilo (cor chapada, facetas): a pista e o parque de hoje, o vale das Ardenas de verdade em volta (relevo, bosques e
// vilas do mapa), a estrada do traçado antigo, a torcida, as bandeiras e o céu. O que é de hoje some nas cenas de época.
import * as THREE from "three";
import { FontLoader, type FontData } from "three/addons/loaders/FontLoader.js";
import { TextGeometry } from "three/addons/geometries/TextGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import FONTE_3D from "../../../src/comum/fontes3d/helvetiker_bold.typeface.json";
import type { Dados, Vale } from "./dados";
import { PALETA } from "./luz";

// t = tempo; sCarro = metro do carro (a torcida reage); onda = (x, z, raio, ligada): o que é de hoje afunda por onde ela passa;
// molhado = asfalto espelhado no quadro todo; chuva = (x, z, raio, força) do setor em que chove; antigo = pintura de hoje vira grama
// e a estrada velha aparece; terra = 1 estrada de terra batida, 0 asfalto velho; fita = (de, até, meia largura, altura)
export const U = { t: { value: 0 }, sCarro: { value: 0 }, onda: { value: new THREE.Vector4(0, 0, 0, 0) }, molhado: { value: 0 }, festa: { value: 0 }, antigo: { value: 0 }, terra: { value: 1 }, chuva: { value: new THREE.Vector4(0, 0, 1, 0) }, fita: { value: new THREE.Vector4(0, 0, 0, 0) }, fitaA: { value: new THREE.Vector4(0, 0, 0, 0) }, /** trecho da fita antiga que já se recolheu */ falta: { value: new THREE.Vector2(0, 0) } };
const acaso = (() => { let s = 1234567; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
const cor = (h: string) => new THREE.Color(h);
const srgb = (r: number, g: number, b: number) => `pow(vec3(${r.toFixed(3)}, ${g.toFixed(3)}, ${b.toFixed(3)}), vec3(2.2))`;
const ZONA_ = "float zona(vec2 p){ return chuva.w * (1.0 - smoothstep(chuva.z * 0.90, chuva.z * 1.0, distance(p, chuva.xy) + 14.0 * sin(p.x * 0.031 + p.y * 0.017))); } float ant(vec2 p){ return max(antigo, onda.w * step(8.0, onda.z - distance(p, onda.xy))); }";

export const ZONA = ZONA_.slice(0, ZONA_.indexOf(" float ant("));

type Remendo = { attr?: string; vert?: string; vary?: string; frag?: string; nome: string; some?: boolean; fim?: string };
const AFUNDA = `\n{ vec3 oP = transformed;\n#ifdef USE_INSTANCING\n oP = instanceMatrix[3].xyz;\n#endif\n transformed.y -= onda.w * smoothstep(0.0, 26.0, onda.z - distance(oP.xz, onda.xy)) * 40.0; }`;
const RUIDO = "float r2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(r2(i),r2(i+vec2(1,0)),f.x),mix(r2(i+vec2(0,1)),r2(i+vec2(1,1)),f.x),f.y);}";
/** Material chapado com trechos de shader: `vert` mexe em `transformed`, `frag` mexe em `diffuseColor.rgb`. */
export function material(o: THREE.MeshStandardMaterialParameters, r?: Remendo) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, flatShading: true, envMapIntensity: 0.0, ...o });
  if (r) {
    m.onBeforeCompile = (s) => {
      s.uniforms.t = U.t; for (const k of ["sCarro", "onda", "molhado", "antigo", "terra", "chuva"] as const) s.uniforms[k] = U[k]; s.uniforms.festa_g = U.festa;
      const topo = `uniform float t, sCarro, molhado, festa_g, antigo, terra; uniform vec4 onda, chuva; ${r.vary ?? ""}\n`;
      s.vertexShader = topo + (r.attr ?? "") + s.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>\n${r.vert ?? ""}${r.some ? AFUNDA : ""}`);
      s.fragmentShader = topo + RUIDO + ZONA_ + "\n" + s.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>\n${r.frag ?? ""}`).replace("#include <opaque_fragment>", `#include <opaque_fragment>\n${r.fim ?? ""}`);
    };
    m.customProgramCacheKey = () => r.nome + (r.some ? "_some" : "");
  }
  return m;
}
export const moderno = (o: THREE.MeshStandardMaterialParameters, nome = "moderno") => material(o, { nome, some: true });
/** Meio transparente sem mexer no alfa do quadro (ele guarda o molhado). */
const vazado = (m: THREE.Material, o: number) => Object.assign(m, { transparent: true, opacity: o, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }) as typeof m;
const SD: Pick<Remendo, "attr" | "vary"> = { attr: "attribute vec2 sd;\n", vary: "varying vec2 vSd; varying vec3 vP;" };
const V_SD = "vSd = sd; vP = position;";
export const pinta = (g: THREE.BufferGeometry, h: string, parte = 0) => {
  const c = cor(h), n = g.getAttribute("position").count, a = new Float32Array(n * 3), q = new Float32Array(n).fill(parte);
  for (let i = 0; i < n; i++) c.toArray(a, i * 3);
  g.setAttribute("color", new THREE.BufferAttribute(a, 3)); g.setAttribute("parte", new THREE.BufferAttribute(q, 1)); g.deleteAttribute("uv");
  return g.index ? g.toNonIndexed() : g;
};
export const junta = (l: THREE.BufferGeometry[]) => { const g = mergeGeometries(l)!; g.computeVertexNormals(); return g; };
const T = new THREE.Object3D();
function instancias(g: THREE.BufferGeometry, m: THREE.Material, n: number, poe: (i: number, o: THREE.Object3D, c: THREE.Color) => void, sombra = true) {
  const im = new THREE.InstancedMesh(g, m, n), c = new THREE.Color();
  for (let i = 0; i < n; i++) { T.position.set(0, 0, 0); T.rotation.set(0, 0, 0); T.scale.setScalar(1); c.set("#ffffff"); poe(i, T, c); T.updateMatrix(); im.setMatrixAt(i, T.matrix); im.setColorAt(i, c); }
  im.castShadow = sombra; im.receiveShadow = true; im.frustumCulled = false; return im;
}
/** Instâncias repartidas em células (só o que está no quadro é desenhado). `extra` = atributos por instância. */
function plantar(pai: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material, n: number, xz: (i: number) => [number, number], poe: (i: number, o: THREE.Object3D, c: THREE.Color) => void, sombra = true, extra: Record<string, [Float32Array, number]> = {}, celula = 200) {
  const cel = new Map<string, number[]>();
  for (let i = 0; i < n; i++) { const [x, z] = xz(i), k = `${Math.floor(x / celula)}_${Math.floor(z / celula)}`; (cel.get(k) ?? cel.set(k, []).get(k)!).push(i); }
  for (const ids of cel.values()) {
    const q = new THREE.BufferGeometry(); for (const a of Object.keys(g.attributes)) q.setAttribute(a, g.getAttribute(a)); q.setIndex(g.index);
    for (const [nome, [v, tam]] of Object.entries(extra)) { const w = new Float32Array(ids.length * tam); ids.forEach((i, j) => { for (let k = 0; k < tam; k++) w[j * tam + k] = v[i * tam + k]; }); q.setAttribute(nome, new THREE.InstancedBufferAttribute(w, tam)); }
    const im = instancias(q, m, ids.length, (j, o, c) => poe(ids[j], o, c), sombra); im.computeBoundingSphere(); im.boundingSphere!.radius += 6; im.frustumCulled = true; pai.add(im);
  }
}
const TIME = ["#17307c", "#17307c", "#ffffff", "#ffffff", "#ffcf1f", "#ffcf1f", "#e23a2e", "#ff8a1e", "#19b5a5", "#2f7de0"];

let fonte3D: ReturnType<FontLoader["parse"]> | null = null;
/** Letreiro numa peça só, centrado na origem: frente `cor`, lateral `lado`. A fonte não tem acento agudo: ele é posto à mão no "Ó". */
export function letreiro(texto: string, tam: number, c = "#ffffff", lado = "#ffb80f", fundo = 0.22) {
  fonte3D ??= new FontLoader().parse(FONTE_3D as unknown as FontData);
  const o = { font: fonte3D, size: tam, depth: tam * fundo, curveSegments: 8, bevelEnabled: true, bevelThickness: tam * 0.03, bevelSize: tam * 0.025, bevelSegments: 2 }, limpo = texto.replace(/Ó/g, "O");
  let g: THREE.BufferGeometry = new TextGeometry(limpo, o); const larg = (s: string) => { let x = 0; for (const l of s) x += ((FONTE_3D as unknown as { glyphs: Record<string, { ha: number }>; resolution: number }).glyphs[l]?.ha ?? 0) * tam / (FONTE_3D as unknown as { resolution: number }).resolution; return x; };
  const ac: THREE.BufferGeometry[] = []; [...texto].forEach((l, i) => { if (l !== "Ó") return; const x = larg(limpo.slice(0, i)) + larg("O") / 2, s = new THREE.Shape(); s.moveTo(x - 0.06 * tam, tam * 1.08); s.lineTo(x + 0.08 * tam, tam * 1.08); s.lineTo(x + 0.24 * tam, tam * 1.27); s.lineTo(x + 0.03 * tam, tam * 1.27); s.closePath(); ac.push(new THREE.ExtrudeGeometry(s, { depth: tam * fundo, bevelEnabled: true, bevelThickness: tam * 0.03, bevelSize: tam * 0.025, bevelSegments: 2 })); });
  if (ac.length) { // junta frente com frente e lateral com lateral
    const partes = [g, ...ac], pega = (k: number) => { const l: THREE.BufferGeometry[] = []; for (const q of partes) for (const r of q.groups) if (r.materialIndex === k) { const n = new THREE.BufferGeometry(); for (const a of ["position", "normal", "uv"]) { const at = q.getAttribute(a) as THREE.BufferAttribute; n.setAttribute(a, new THREE.BufferAttribute((at.array as Float32Array).slice(r.start * at.itemSize, (r.start + r.count) * at.itemSize), at.itemSize)); } l.push(n); } return mergeGeometries(l)!; };
    g = mergeGeometries([pega(0), pega(1)], true)!;
  }
  g.computeBoundingBox(); const b = g.boundingBox!; g.translate(-(b.min.x + b.max.x) / 2, -(b.min.y + b.max.y) / 2, 0); g.computeBoundingBox();
  const m = new THREE.Mesh(g, [new THREE.MeshStandardMaterial({ color: c === "#ffffff" ? "#dfe5f0" : c, emissive: c, emissiveIntensity: c === "#ffffff" ? 0.16 : 0.42, roughness: 0.6, envMapIntensity: 0 }), new THREE.MeshStandardMaterial({ color: lado, emissive: lado, emissiveIntensity: 0.18, roughness: 0.6, envMapIntensity: 0 })]);
  m.frustumCulled = false; return m;
}

export type Partes = "barreiras" | "predios" | "arquibancadas" | "torcida" | "mastros" | "parque" | "vila" | "beira";
export type Vivos = { grupo: THREE.Group; roda: THREE.Group; ceu: THREE.Mesh; nuvens: THREE.Mesh; mNuvens: THREE.MeshStandardMaterial; pista: THREE.MeshStandardMaterial; estrada: THREE.MeshStandardMaterial; partes: Record<Partes, THREE.Group>; fita: THREE.Mesh; fitaA: THREE.Mesh; tempestade: THREE.Mesh; nova: THREE.Group };

const bola = (r: number, x: number, y: number, z: number, h: string, d = 1) => pinta(new THREE.IcosahedronGeometry(r, d).scale(1, 0.82, 1).translate(x, y, z), h);
const tronco = (r: number, a: number, h = "#6b4a36") => pinta(new THREE.CylinderGeometry(r * 0.6, r, a, 6).translate(0, a / 2, 0), h);
const larga = (a: string, b: string, c: string) => junta([tronco(0.05, 0.4), bola(0.3, 0, 0.62, 0, a), bola(0.22, 0.2, 0.48, 0.08, b), bola(0.21, -0.18, 0.5, -0.1, b), bola(0.19, 0.03, 0.82, 0.03, c), bola(0.18, -0.05, 0.47, 0.2, a)]);

export function montarMundo(d: Dados, vale: Vale, sol: THREE.Vector3): Vivos {
  const g = new THREE.Group(), novo = () => { const q = new THREE.Group(); g.add(q); return q; };
  const partes: Vivos["partes"] = { barreiras: novo(), predios: novo(), arquibancadas: novo(), torcida: novo(), mastros: novo(), parque: novo(), vila: novo(), beira: novo() };
  const malha = (nome: string, m: THREE.Material, faz: boolean, y = 0, pai: THREE.Object3D = g) => { for (const ge of d.geo[nome] ?? []) { const o = new THREE.Mesh(ge, m); o.castShadow = faz; o.receiveShadow = true; o.position.y = y; pai.add(o); } return m as THREE.MeshStandardMaterial; };
  // ---------------------------------------------------------------- chão da pista
  // o modelo traz sobras de gramado fora da área dele, soltas no ar: ali quem manda é o relevo do vale
  const FORA = `if (vP.x < ${(d.grade[0] - 4).toFixed(1)} || vP.x > ${(d.grade[0] + d.grade[2] * (d.grade[3] - 1) + 4).toFixed(1)} || vP.z < ${(d.grade[1] - 4).toFixed(1)} || vP.z > ${(d.grade[1] + d.grade[2] * (d.grade[4] - 1) + 4).toFixed(1)}) discard;`;
  const GRAMA = `{ float mancha = vn(vP.xz * 0.035) * 0.6 + vn(vP.xz * 0.11) * 0.4; diffuseColor.rgb = mix(${srgb(0.29, 0.56, 0.24)}, ${srgb(0.46, 0.69, 0.28)}, smoothstep(0.3, 0.7, mancha)) * (0.93 + 0.14 * vn(vP.xz * 1.7)); }`;
  // nas cenas de época o que é pintura, brita e escape de hoje volta a ser grama; sobra uma estrada de 8 m
  const EPOCA = `if (ant(vP.xz) > 0.5 && abs(vSd.y) > 4.6) ${GRAMA}`;
  malha("chao", material({ flatShading: false }, { ...SD, nome: "chao", vert: V_SD, frag: `${FORA}
    { float perto = 1.0 - smoothstep(22.0, 40.0, abs(vSd.y)); ${GRAMA}
      vec3 a = ${srgb(0.43, 0.74, 0.27)}, b = ${srgb(0.33, 0.65, 0.24)};
      diffuseColor.rgb = mix(diffuseColor.rgb, mix(a, b, step(0.5, fract(vSd.x / 14.0))) * (0.90 + 0.18 * vn(vP.xz * 0.9)), perto * (1.0 - ant(vP.xz))); }` }), false);
  malha("areia", material({ flatShading: false }, { ...SD, nome: "areia", vert: V_SD, frag: `${FORA} diffuseColor.rgb = mix(${srgb(0.93, 0.83, 0.62)}, ${srgb(0.87, 0.75, 0.52)}, smoothstep(0.35, 0.65, fract(vSd.y * 0.55 + 0.25 * sin(vSd.x * 0.05)))); ${EPOCA}` }), false);
  malha("verde", material({ vertexColors: true, flatShading: false }, { ...SD, nome: "verde", vert: V_SD, frag: FORA + EPOCA }), false, 0.004);
  malha("piso", material({ vertexColors: true, flatShading: false }, { ...SD, nome: "piso", vert: V_SD, frag: `${FORA} diffuseColor.rgb *= 0.92 + 0.16 * vn(vP.xz * 0.35); ${EPOCA}` }), false);
  malha("agua", material({ color: "#3f86b0", roughness: 0.15, envMapIntensity: 0.9 }), false, 0.02);
  const mPista = malha("pista", material({ flatShading: false, roughness: 0.82 }, { ...SD, nome: "pista", vert: V_SD, frag: `
    { float d = vSd.y; float w = max(molhado, zona(vP.xz));
      float trilho = exp(-pow((d - 0.8) / 0.55, 2.0)) + exp(-pow((d + 0.8) / 0.55, 2.0)), larga = exp(-pow(d / 3.2, 2.0));
      float fios = vn(vec2(d * 9.0, vSd.x * 0.06)) * 0.6 + vn(vec2(d * 23.0, vSd.x * 0.16)) * 0.4;
      vec3 base = mix(${srgb(0.40, 0.415, 0.45)}, ${srgb(0.33, 0.345, 0.38)}, larga); base *= 0.90 + 0.20 * fios; base *= 1.0 - 0.34 * trilho * (0.75 + 0.5 * fios) * (1.0 - ant(vP.xz));
      if (ant(vP.xz) > 0.5) base = mix(${srgb(0.50, 0.49, 0.47)}, ${srgb(0.72, 0.64, 0.50)}, terra) * (0.88 + 0.2 * fios);
      diffuseColor.rgb = base * mix(1.0, 0.42, w); ${EPOCA} }`,
    fim: "{ float w = max(molhado, zona(vP.xz)); if (ant(vP.xz) > 0.5 && abs(vSd.y) > 4.6) w = 0.0; gl_FragColor.a = 1.0 - w * (0.30 + 0.45 * smoothstep(0.35, 0.7, vn(vP.xz * 0.16))); }" }), false);
  malha("linha", Object.assign(material({ vertexColors: true, flatShading: false, roughness: 0.8 }, { ...SD, nome: "linha", vert: V_SD, frag: `if (ant(vP.xz) > 0.5) discard; diffuseColor.rgb *= mix(1.0, 0.6, zona(vP.xz));` }), { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), false, 0.012);
  malha("zebra", Object.assign(material({ vertexColors: true, flatShading: false }, { ...SD, nome: "zebra", vert: V_SD, frag: `if (ant(vP.xz) > 0.5) discard; diffuseColor.rgb *= mix(1.0, 0.6, zona(vP.xz));` }), { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), false, 0.008);
  // ---------------------------------------------------------------- o parque de hoje, com as cores do modelo
  const vc = (nome: string, o: THREE.MeshStandardMaterialParameters = {}) => moderno({ vertexColors: true, side: THREE.DoubleSide, ...o }, nome);
  malha("muro", vc("muro"), true, 0, partes.barreiras); malha("metal", vc("metal", { roughness: 0.5 }), true, 0, partes.barreiras);
  malha("cerca", vazado(vc("cerca"), 0.16), false, 0, partes.barreiras);
  malha("painel", vc("painel"), true, 0, partes.predios); malha("predio", vc("predio"), true, 0, partes.predios); malha("telao", vc("telao", { emissive: "#2a57c8", emissiveIntensity: 0.35 }), true, 0, partes.predios);
  malha("relogio", vc("relogio"), true, 0, partes.predios); malha("vidro", vc("vidro", { roughness: 0.12, envMapIntensity: 1.0 }), false, 0, partes.predios); malha("luz", vc("luz", { emissive: "#fff1c9", emissiveIntensity: 0.25 }), false, 0, partes.predios);
  malha("arquibancada", vc("arquib"), true, 0, partes.arquibancadas);
  malha("roda_base", vc("roda"), true, 0, partes.parque);
  const roda = new THREE.Group(); { const [x, y, z] = d.extras.roda.centro; roda.position.set(x, y, z); const dentro = new THREE.Group(); dentro.position.set(-x, -y, -z); roda.add(dentro); malha("roda_giro", vc("roda"), true, 0, dentro); malha("roda_gondolas", vc("roda"), true, 0, dentro); partes.parque.add(roda); }

  // ---------------------------------------------------------------- torcida
  const corpo = junta([pinta(new THREE.CylinderGeometry(0.15, 0.21, 0.5, 6).translate(0, 0.62, 0), "#ffffff", 1), pinta(new THREE.BoxGeometry(0.3, 0.38, 0.24).translate(0, 0.19, 0.02), "#26304a"), pinta(new THREE.IcosahedronGeometry(0.125, 0).translate(0, 1.01, 0), "#edbf97"), pinta(new THREE.ConeGeometry(0.15, 0.13, 6).translate(0, 1.11, 0), "#ffffff", 3), pinta(new THREE.BoxGeometry(0.07, 0.46, 0.07).translate(-0.2, 1.0, 0.02), "#edbf97", 2), pinta(new THREE.BoxGeometry(0.07, 0.46, 0.07).translate(0.2, 1.0, 0.02), "#edbf97", 2)]);
  const N = d.torcida.length / 5, est = new Float32Array(N * 3);
  const mTorcida = material({ vertexColors: true }, { nome: "torcida", some: true, attr: "attribute float parte; attribute vec3 est;\n", vary: "varying float vParte; varying float vBone;", vert: `
      vParte = parte; vBone = est.y; float dif = est.z - sCarro; float festa = smoothstep(-95.0, -5.0, dif) * (1.0 - smoothstep(25.0, 130.0, dif));
      festa = max(max(festa, 0.30 * step(0.72, est.y)), smoothstep(0.0, 0.4, festa_g - 0.6 * est.y));
      float pulo = abs(sin(t * (6.0 + est.y * 3.0) + est.x * 6.2831));
      if (parte > 1.5 && parte < 2.5) { float k = festa; transformed.y = mix(0.66 + (transformed.y - 1.0) * 0.6, transformed.y + 0.12, k); transformed.x += sign(transformed.x) * (transformed.y - 0.8) * 0.45 * k * sin(t * 9.0 + est.x * 20.0); }
      transformed.y += festa * (0.22 + 0.26 * pulo); transformed.x += 0.07 * sin(t * 2.4 + est.x * 6.28) * (0.4 + festa);`,
    frag: `if (vParte < 0.5) diffuseColor.rgb = pow(vec3(0.17, 0.20, 0.31), vec3(2.2)); else if (vParte > 1.5 && vParte < 2.5) diffuseColor.rgb = pow(vec3(0.93, 0.74, 0.58), vec3(2.2)); else if (vParte > 2.5) diffuseColor.rgb = vBone < 0.4 ? pow(vec3(0.98), vec3(2.2)) : vBone < 0.65 ? pow(vec3(1.0, 0.80, 0.12), vec3(2.2)) : pow(vec3(0.11, 0.21, 0.52), vec3(2.2));` });
  for (let i = 0; i < N; i++) est.set([acaso(), acaso(), d.torcida[i * 5 + 4]], i * 3);
  plantar(partes.torcida, corpo, mTorcida, N, (i) => [d.torcida[i * 5], d.torcida[i * 5 + 2]], (i, o, c) => { const [x, y, z, a, s] = d.torcida.subarray(i * 5, i * 5 + 5); o.position.set(x, y, z); o.rotation.y = a + (acaso() - 0.5) * 0.5; o.scale.setScalar(1.02 + acaso() * 0.22); const setor = Math.floor(s / 26) * 7 + Math.floor(y / 2.2); c.set(TIME[(acaso() < 0.62 ? ((setor * 13) % 10 + 10) % 10 : Math.floor(acaso() * 10))]).offsetHSL(0, 0, (acaso() - 0.5) * 0.08); }, false, { est: [est, 3] });

  // ---------------------------------------------------------------- bandeiras (a da Bélgica, xadrez e cores lisas)
  const pano = (l: number, a: number, h: number) => { const q = new THREE.PlaneGeometry(l, a, 12, 4).translate(l / 2, h, 0); q.deleteAttribute("normal"); q.computeVertexNormals(); return q; };
  const mPano = (nome: string, amp: number) => material({ side: THREE.DoubleSide }, { nome, some: true, attr: "attribute float fase;\n", vary: "varying vec2 vF; varying float vFase;",
    vert: `vF = uv; vFase = fase; transformed.z += ${amp.toFixed(2)} * uv.x * sin(uv.x * 7.0 - t * 11.0 + fase * 6.28 + uv.y); transformed.y += ${(amp * 0.5).toFixed(2)} * uv.x * sin(uv.x * 5.0 - t * 8.0 + fase * 9.0) - 0.10 * uv.x;`,
    frag: `float q = fract(vFase * 7.31); if (q < 0.45) diffuseColor.rgb = vF.x < 0.333 ? vec3(0.012) : vF.x < 0.667 ? ${srgb(1.0, 0.82, 0.12)} : ${srgb(0.90, 0.14, 0.18)}; else if (q < 0.58) diffuseColor.rgb = mod(floor(vF.x * 6.0) + floor(vF.y * 4.0), 2.0) < 0.5 ? vec3(0.02) : vec3(0.92); else if (q < 0.75) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.92), step(0.36, vF.y) * step(vF.y, 0.64));` });
  const nM = d.mastros.length / 5, mm = (i: number) => d.mastros.subarray(i * 5, i * 5 + 5), xzM = (i: number): [number, number] => [mm(i)[0], mm(i)[2]], VENTO = -0.5;
  plantar(partes.mastros, new THREE.CylinderGeometry(0.05, 0.07, 7.4, 6).translate(0, 3.7, 0), moderno({ color: "#f3f5fa", roughness: 0.4 }), nM, xzM, (i, o) => { const [x, y, z] = mm(i); o.position.set(x, y - 0.3, z); });
  plantar(partes.mastros, pano(3.0, 1.9, 6.1), mPano("pano_mastro", 0.34), nM, xzM, (i, o, c) => { const [x, y, z] = mm(i); o.position.set(x, y - 0.3, z); o.rotation.y = VENTO + (acaso() - 0.5) * 0.3; c.set(TIME[Math.floor(acaso() * 7)]); }, true, { fase: [Float32Array.from({ length: nM }, () => acaso()), 1] });
  const maos = Array.from({ length: N }, (_, i) => i).filter(() => acaso() < 0.035), xzT = (i: number): [number, number] => [d.torcida[maos[i] * 5], d.torcida[maos[i] * 5 + 2]], lugar = (i: number, o: THREE.Object3D) => { const q = d.torcida.subarray(maos[i] * 5, maos[i] * 5 + 5); o.position.set(q[0], q[1] + 0.3, q[2]); };
  plantar(partes.torcida, pano(1.35, 0.9, 2.5), mPano("pano_mao", 0.2), maos.length, xzT, (i, o, c) => { lugar(i, o); o.rotation.y = VENTO + (acaso() - 0.5) * 0.9; c.set(TIME[Math.floor(acaso() * 10)]); }, false, { fase: [Float32Array.from(maos, () => acaso()), 1] });
  plantar(partes.torcida, new THREE.CylinderGeometry(0.025, 0.025, 2.2, 5).translate(0, 1.85, 0), moderno({ color: "#e9ecf3" }), maos.length, xzT, (i, o) => lugar(i, o), false);

  // ---------------------------------------------------------------- árvores do modelo (perto da pista) e a floresta do mapa
  const especies = [larga("#4a8a44", "#41793d", "#649f52"), junta([tronco(0.04, 0.25), ...[0, 1, 2, 3].map((k) => pinta(new THREE.ConeGeometry(0.25 - k * 0.048, 0.36, 8).rotateY(k).translate(0, 0.3 + k * 0.18, 0), ["#1f6440", "#267347", "#2f8250", "#3a935a"][k]))]), larga("#80a84a", "#6f9745", "#97b85a")];
  const BALANCA = `vec3 pI = instanceMatrix[3].xyz; float bal = max(0.0, transformed.y - 0.3); transformed.x += bal * 0.055 * sin(t * 1.9 + pI.x * 0.31 + pI.z * 0.17 + transformed.y * 3.0); transformed.z += bal * 0.04 * sin(t * 2.6 + pI.z * 0.4);`;
  const mArv = material({ vertexColors: true }, { nome: "arvore", vert: BALANCA }), nA = d.arvores.length / 5;
  // o modelo planta em fileiras: longe da pista cada árvore sai do lugar, para a mata não parecer lavoura vista do alto
  const arv = d.arvores.slice(), extraA: number[] = [], distV = (x: number, z: number) => vale.dist[Math.max(0, Math.min(vale.grade[4] - 1, Math.round((z - vale.grade[1]) / vale.grade[2]))) * vale.grade[3] + Math.max(0, Math.min(vale.grade[3] - 1, Math.round((x - vale.grade[0]) / vale.grade[2])))];
  const bosqueV = (x: number, z: number) => vale.bosque[Math.max(0, Math.min(vale.grade[4] - 1, Math.round((z - vale.grade[1]) / vale.grade[2]))) * vale.grade[3] + Math.max(0, Math.min(vale.grade[3] - 1, Math.round((x - vale.grade[0]) / vale.grade[2])))];
  for (let i = 0; i < nA; i++) { const x = arv[i * 5], z = arv[i * 5 + 2], q = distV(x, z); if (q < 45) continue; const f = Math.min(1, (q - 45) / 40), a = acaso() * 6.283, r = Math.sqrt(acaso()) * 9 * f, nx = x + Math.cos(a) * r, nz = z + Math.sin(a) * r, h = arv[i * 5 + 3] * (0.78 + acaso() * 0.4); arv[i * 5] = nx; arv[i * 5 + 1] += d.altura(nx, nz) - d.altura(x, z); arv[i * 5 + 2] = nz; arv[i * 5 + 3] = h;
    for (let w0 = 0; w0 < 2; w0++) if (acaso() < 0.75) { const b = acaso() * 6.283, w = w0 ? 11 + acaso() * 13 : 5 + acaso() * 7, mx = x + Math.cos(b) * w, mz = z + Math.sin(b) * w; if (distV(mx, mz) > 45 && (bosqueV(mx, mz) > 0.5 || d.vazio(mx, mz))) extraA.push(mx, d.altura(mx, mz) - 0.2, mz, h * (0.7 + acaso() * 0.4), Math.min(2, arv[i * 5 + 4]), 9); } }
  especies.forEach((ge, e) => { const l = Array.from({ length: nA }, (_, i) => i).filter((i) => Math.min(2, arv[i * 5 + 4]) === e); plantar(g, ge, mArv, l.length, (i) => [arv[l[i] * 5], arv[l[i] * 5 + 2]], (i, o, c) => { const [x, y, z, h] = arv.subarray(l[i] * 5, l[i] * 5 + 5); o.position.set(x, y, z); o.rotation.y = acaso() * 6.28; const q = h * (e === 1 ? 1 : 0.92 + acaso() * 0.25); o.scale.set(q, h, q); c.setHSL(0, 0, 0.86 + acaso() * 0.14); }); });
  const simples = [
    junta([tronco(0.03, 0.3), pinta(new THREE.IcosahedronGeometry(0.34, 1).scale(1, 1.05, 1).translate(0, 0.62, 0), "#4a8a44"), pinta(new THREE.IcosahedronGeometry(0.22, 0).translate(0.16, 0.5, 0.1), "#41793d")]),
    junta([pinta(new THREE.ConeGeometry(0.21, 0.55, 7).translate(0, 0.36, 0), "#1f6440"), pinta(new THREE.ConeGeometry(0.15, 0.5, 7).rotateY(0.6).translate(0, 0.73, 0), "#2f8250")]),
    junta([tronco(0.03, 0.3), pinta(new THREE.IcosahedronGeometry(0.34, 1).scale(1, 1.0, 1).translate(0, 0.62, 0), "#7ba348"), pinta(new THREE.IcosahedronGeometry(0.2, 0).translate(-0.17, 0.5, 0.08), "#6f9745")]),
  ];
  const nova = novo(), V = new Float32Array([...vale.arvores, ...extraA]), nV = V.length / 6;
  const clareira = vale.antiga.em(6312, -16); // lugar das letras de 1921
  simples.forEach((ge, e) => { const l: number[] = []; for (let i = 0; i < nV; i++) if (V[i * 6 + 4] === e && Math.hypot(V[i * 6] - clareira.x, V[i * 6 + 2] - clareira.z) > 46) l.push(i); plantar(nova, ge, mArv, l.length, (i) => [V[l[i] * 6], V[l[i] * 6 + 2]], (i, o, c) => { const [x, y, z, h, , p] = V.subarray(l[i] * 6, l[i] * 6 + 6); o.position.set(x, y, z); o.rotation.y = acaso() * 6.28; const gordo = p < 10 ? 1.25 : p < 14 ? 1.55 : 2.1, q = h * gordo * (0.9 + acaso() * 0.25); o.scale.set(q, h * (p > 14 ? 1.1 : 1), q); c.setHSL(0.02 * acaso(), 0.05, 0.78 + acaso() * 0.22); }, true, {}, 400); });
  const tufo = junta([0, 1, 2].map((k) => pinta(new THREE.ConeGeometry(0.07, 0.34, 3).translate(0, 0.15, 0).rotateZ((k - 1) * 0.45).rotateY(k * 2), "#ffffff")));
  plantar(g, tufo, material({ vertexColors: true }), d.tufos.length / 3, (i) => [d.tufos[i * 3], d.tufos[i * 3 + 2]], (i, o, c) => { o.position.set(d.tufos[i * 3], d.tufos[i * 3 + 1] - 0.03, d.tufos[i * 3 + 2]); o.rotation.y = acaso() * 6.28; o.scale.setScalar(0.7 + acaso() * 0.9); const k = acaso(); if (k >= 0.72) o.scale.multiplyScalar(0.62); c.set(k < 0.72 ? "#55903f" : k < 0.84 ? "#ffffff" : k < 0.95 ? "#ffd42e" : "#b58be0"); }, false);

  // ---------------------------------------------------------------- o vale: relevo de verdade, bosque longe em copas, campos
  const [gx0, gz0, gp, gW, gH] = d.grade, gx1 = gx0 + gp * (gW - 1), gz1 = gz0 + gp * (gH - 1), [vx, vz, P, VW, VH] = vale.grade;
  { const pos = new Float32Array(VW * VH * 3), inf = new Float32Array(VW * VH * 4);
    for (let j = 0; j < VH; j++) for (let i = 0; i < VW; i++) { const k = j * VW + i, b = vale.bosque[k], longe = THREE.MathUtils.smoothstep(vale.dist[k], 2250, 2450), h = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453; pos.set([vx + i * P, vale.alt[k] + THREE.MathUtils.smoothstep(b, 0.35, 0.65) * longe * (15 + 7 * (h - Math.floor(h))), vz + j * P], k * 3); inf.set([b, vale.vila[k], vale.dEstrada[k], longe], k * 4); }
    const ap = new THREE.BufferAttribute(pos, 3), ai = new THREE.BufferAttribute(inf, 4), nor = new THREE.BufferGeometry(), tudo: number[] = []; for (let j = 0; j < VH - 1; j++) for (let i = 0; i < VW - 1; i++) { const a = j * VW + i; tudo.push(a, a + VW, a + 1, a + 1, a + VW, a + VW + 1); }
    nor.setAttribute("position", ap); nor.setIndex(tudo); nor.computeVertexNormals(); const an = nor.getAttribute("normal");
    const mf = material({ flatShading: false }, { nome: "vale", attr: "attribute vec4 inf;\n", vary: "varying vec4 vI; varying vec3 vP;", vert: "vI = inf; vP = position;", frag: `
      if (vP.x > ${(gx0 + 5).toFixed(1)} && vP.x < ${(gx1 - 5).toFixed(1)} && vP.z > ${(gz0 + 5).toFixed(1)} && vP.z < ${(gz1 - 5).toFixed(1)}) discard;
      if (vI.z < 37.0) discard;
      { vec2 u = vec2(vP.x * 0.86 + vP.z * 0.5, vP.z * 0.86 - vP.x * 0.5) + 26.0 * vec2(vn(vP.xz * 0.006), vn(vP.zx * 0.006)); vec2 q = floor(u / vec2(150.0, 96.0)), fr = fract(u / vec2(150.0, 96.0)); float k = r2(q);
        vec3 campo = k < 0.34 ? ${srgb(0.43, 0.66, 0.28)} : k < 0.62 ? ${srgb(0.53, 0.73, 0.33)} : k < 0.84 ? ${srgb(0.37, 0.61, 0.28)} : ${srgb(0.73, 0.74, 0.42)};
        campo *= 0.92 + 0.16 * vn(vP.xz * 0.05); float cerca = step(min(min(fr.x, 1.0 - fr.x) * 150.0, min(fr.y, 1.0 - fr.y) * 96.0), 2.6); campo = mix(campo, ${srgb(0.25, 0.46, 0.22)}, cerca * 0.8);
        vec3 mata = mix(${srgb(0.16, 0.36, 0.20)}, mix(${srgb(0.17, 0.42, 0.26)}, ${srgb(0.33, 0.56, 0.29)}, vn(vP.xz * 0.045) * 0.7 + 0.3 * vn(vP.xz * 0.16)), vI.w); campo = mix(campo, ${srgb(0.50, 0.68, 0.36)}, vI.y * 0.7);
        diffuseColor.rgb = mix(campo, mata, smoothstep(0.42, 0.58, vI.x + 0.10 * (vn(vP.xz * 0.08) - 0.5))); }` });
    const B = 40; for (let j = 0; j < VH - 1; j += B) for (let i = 0; i < VW - 1; i += B) { const ix: number[] = []; let y0 = 1e9, y1 = -1e9; const i1 = Math.min(VW - 1, i + B), j1 = Math.min(VH - 1, j + B); for (let b = j; b < j1; b++) for (let a = i; a < i1; a++) { const k = b * VW + a; ix.push(k, k + VW, k + 1, k + 1, k + VW, k + VW + 1); y0 = Math.min(y0, vale.alt[k]); y1 = Math.max(y1, vale.alt[k] + 25); }
      const q = new THREE.BufferGeometry(); q.setAttribute("position", ap); q.setAttribute("normal", an); q.setAttribute("inf", ai); q.setIndex(ix); const c = new THREE.Vector3(vx + ((i + i1) / 2) * P, (y0 + y1) / 2, vz + ((j + j1) / 2) * P); q.boundingSphere = new THREE.Sphere(c, Math.hypot(((i1 - i) / 2) * P, ((j1 - j) / 2) * P, (y1 - y0) / 2)); const o = new THREE.Mesh(q, mf); o.receiveShadow = true; g.add(o); } }
  { // miolo sem malha no modelo: um chão contínuo logo abaixo do gramado (nunca um buraco para o céu)
    const nx = Math.ceil((gx1 - gx0) / 8), nz = Math.ceil((gz1 - gz0) / 8), fundo = new THREE.PlaneGeometry(gx1 - gx0, gz1 - gz0, nx, nz).rotateX(-Math.PI / 2).translate((gx0 + gx1) / 2, 0, (gz0 + gz1) / 2), pb = fundo.getAttribute("position");
    for (let i = 0; i < pb.count; i++) { const x = pb.getX(i), z = pb.getZ(i); let y = 1e9, v = true; for (const a of [-8, -4, 0, 4, 8]) for (const b of [-8, -4, 0, 4, 8]) { y = Math.min(y, d.altura(x + a, z + b)); v = v && d.vazio(x + a, z + b); } pb.setY(i, v ? d.altura(x, z) - 0.05 : y - 1.1); }
    fundo.computeVertexNormals(); const mf = new THREE.Mesh(fundo, material({ flatShading: false }, { nome: "fundo", vary: "varying vec3 vP;", vert: "vP = position;", frag: GRAMA })); mf.receiveShadow = true; g.add(mf); }
  { const base = new THREE.Mesh(new THREE.CircleGeometry(15000, 48).rotateX(-Math.PI / 2).translate(0, -165, 1200), material({ color: "#4c7d48", flatShading: false })); g.add(base); } // chão além do mapa
  for (const [raio, alt, h, sem] of [[6900, 330, "#5b8f6d", 1], [8600, 470, "#6a98a6", 5], [10800, 640, "#86aecb", 9]] as [number, number, string, number][]) { // morros baixos no horizonte
    const pos: number[] = [], n = 120, y = (i: number) => { const a = ((i % n) / n) * 6.2832; return alt * (0.55 + 0.2 * Math.sin(a * 5 + sem) + 0.12 * Math.sin(a * 11 + sem * 2) + 0.06 * Math.sin(a * 23 + sem * 3)); };
    const p = (i: number, k: number) => { const a = (i / n) * 6.2832, r = raio * (1 + k * 0.17), q = k === 0 ? -160 : k === 1 ? y(i) * 0.62 : y(i); return [Math.cos(a) * r, q, 1200 + Math.sin(a) * r]; };
    for (let i = 0; i < n; i++) for (const k of [0, 1]) pos.push(...p(i, k), ...p(i + 1, k), ...p(i, k + 1), ...p(i + 1, k), ...p(i + 1, k + 1), ...p(i, k + 1));
    const q = new THREE.BufferGeometry(); q.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); q.computeVertexNormals(); g.add(new THREE.Mesh(q, material({ color: h, side: THREE.DoubleSide, flatShading: false })));
  }
  // vilas do mapa: paredes claras, telhado de ardósia em duas águas, chaminé
  { const agua = (h: string) => { const s = new THREE.Shape(); s.moveTo(-0.56, 0); s.lineTo(0.56, 0); s.lineTo(0, 0.62); s.closePath(); return pinta(new THREE.ExtrudeGeometry(s, { depth: 1.08, bevelEnabled: false }).translate(0, 1, -0.54).rotateY(Math.PI / 2), h); };
    const janelas: THREE.BufferGeometry[] = []; for (const s of [-1, 1]) for (const x of [-0.3, 0, 0.3]) janelas.push(pinta(new THREE.BoxGeometry(0.11, 0.26, 0.02).translate(x, 0.55, s * 0.505), "#4a5e74", 1));
    const casa = junta([pinta(new THREE.BoxGeometry(1, 1.3, 1).translate(0, 0.35, 0), "#ffffff"), agua("#4d5a6b"), pinta(new THREE.BoxGeometry(0.07, 0.4, 0.09).translate(0.3, 1.55, 0.1), "#8a5a48", 1), ...janelas]), C = vale.casas, n = C.length / 6;
    plantar(partes.vila, casa, material({ vertexColors: true }), n, (i) => [C[i * 6], C[i * 6 + 2]], (i, o, c) => { const [x, y, z, a, b, r] = C.subarray(i * 6, i * 6 + 6); o.position.set(x, y - 0.2, z); o.rotation.y = -r; o.scale.set(a, 4.2 + acaso() * 2.2, b); c.set(["#f4efe4", "#e9dcc4", "#d9cfc2", "#f7f4ee", "#e2c9a8"][Math.floor(acaso() * 5)]); }, true, {}, 400); }

  // ---------------------------------------------------------------- a estrada antiga: leito, acostamento, vala e o encontro com o terreno
  const A = vale.antiga, LAT = [-44, -33, -24, -17, -12, -8.6, -6.4, -5.2, -4.2, -3.5, -1.8, 0, 1.8, 3.5, 4.2, 5.2, 6.4, 8.6, 12, 17, 24, 33, 44], nE = Math.floor(A.volta / 4);
  const mEst = material({ flatShading: false }, { ...SD, nome: "estrada", vert: V_SD, frag: `
      { float a = abs(vSd.y), borda = 3.3 + 0.35 * (vn(vP.xz * 0.6) - 0.5); float fios = vn(vec2(vSd.y * 5.0, vSd.x * 0.07)) * 0.6 + vn(vP.xz * 2.1) * 0.4; float rodas = exp(-pow((a - 0.85) / 0.35, 2.0));
        vec3 chaoT = mix(${srgb(0.78, 0.69, 0.53)}, ${srgb(0.66, 0.57, 0.42)}, fios) * (1.0 - 0.16 * rodas); vec3 meio = ${srgb(0.52, 0.60, 0.33)}; chaoT = mix(chaoT, meio, 0.45 * smoothstep(0.35, 0.1, a) * step(0.4, vn(vec2(vSd.x * 0.4, 3.0))));
        vec3 asf = mix(${srgb(0.45, 0.45, 0.45)}, ${srgb(0.37, 0.375, 0.39)}, exp(-pow(vSd.y / 2.0, 2.0))) * (0.88 + 0.22 * fios) * (1.0 - 0.12 * rodas); vec3 leito = mix(asf, chaoT, terra);
        ${GRAMA} vec3 gr = diffuseColor.rgb * mix(1.0, 0.72, exp(-pow((a - 5.2) / 0.8, 2.0))); gr = mix(gr, ${srgb(0.70, 0.62, 0.45)}, 0.5 * (1.0 - smoothstep(borda, borda + 0.9, a))); diffuseColor.rgb = a < borda ? leito : gr; }` });
  { const nl = LAT.length; let pos: number[] = [], sd: number[] = [], ix: number[] = [], k = 0; const fecha = () => { if (ix.length) { const q = new THREE.BufferGeometry(); q.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute("sd", new THREE.Float32BufferAttribute(sd, 2)); q.setIndex(ix); q.computeVertexNormals(); const o = new THREE.Mesh(q, mEst); o.receiveShadow = true; g.add(o); } pos = []; sd = []; ix = []; k = 0; };
    for (let i = 0; i <= nE; i++) { const s = i * 4; if (vale.fora(s) < 0.5) { fecha(); continue; } const q = A.naLinha(s), lim = 0.85 / Math.max(1e-4, Math.abs(q.curv)); for (const l of LAT) { const m = Math.sign(l) === Math.sign(q.curv) ? Math.sign(l) * Math.min(Math.abs(l), lim) : l, p = A.em(s, m); pos.push(p.x, p.y, p.z); sd.push(s, m); } if (k) for (let j = 0; j < nl - 1; j++) { const a = (k - 1) * nl + j; ix.push(a, a + 1, a + nl, a + 1, a + nl + 1, a + nl); } k++; if (k > 80) { const p2 = pos.slice(-nl * 3), s2 = sd.slice(-nl * 2); fecha(); pos = p2; sd = s2; k = 1; } } fecha(); }
  // beira da estrada: postes de telégrafo, árvores em renque, marcos caiados
  { const po: [number, number, number][] = [], ar: [number, number][] = [], mc: [number, number][] = []; for (let s = 0; s < A.volta; s += 46) if (vale.fora(s) > 0.5) po.push([s, 6.9, 0]);
    for (let s = 0; s < A.volta; s += 13) if (vale.fora(s) > 0.5 && Math.abs(A.naLinha(s).curv) < 0.012 && Math.sin(s * 0.0043) + Math.sin(s * 0.0117) > -0.25) for (const l of [-1, 1]) if (acaso() < 0.85 && !(l < 0 && s > 6262 && s < 6372)) ar.push([s + acaso() * 3, l * (9.2 + acaso() * 1.4)]);
    for (let s = 0; s < A.volta; s += 9) if (vale.fora(s) > 0.5 && Math.abs(A.naLinha(s).curv) > 0.004) mc.push([s, -Math.sign(A.naLinha(s).curv) * 4.35]);
    const poste = junta([pinta(new THREE.CylinderGeometry(0.08, 0.12, 7.6, 7).translate(0, 3.6, 0), "#7a5a40"), pinta(new THREE.BoxGeometry(1.7, 0.1, 0.1).translate(0, 6.9, 0), "#6a4c35"), pinta(new THREE.BoxGeometry(1.3, 0.1, 0.1).translate(0, 6.4, 0), "#6a4c35"), ...[-0.75, -0.3, 0.3, 0.75].map((x) => pinta(new THREE.CylinderGeometry(0.04, 0.05, 0.16, 6).translate(x, 7.02, 0), "#e9efe9"))]);
    const xz = (l: number[][]) => (i: number): [number, number] => { const p = A.em(l[i][0], l[i][1]); return [p.x, p.z]; }, poeE = (l: number[][], i: number, o: THREE.Object3D) => { const p = A.em(l[i][0], l[i][1]), q = A.naLinha(l[i][0]); o.position.copy(p); o.rotation.y = Math.atan2(q.tx, q.tz); };
    plantar(partes.beira, poste, material({ vertexColors: true }), po.length, xz(po), (i, o) => poeE(po, i, o)); plantar(partes.beira, especies[0], mArv, ar.length, xz(ar), (i, o, c) => { poeE(ar, i, o); o.position.y -= 0.2; o.rotation.y = acaso() * 6; const h = 8.5 + acaso() * 4; o.scale.set(h * 0.9, h, h * 0.9); c.setHSL(0, 0, 0.84 + acaso() * 0.16); });
    plantar(partes.beira, junta([pinta(new THREE.BoxGeometry(0.2, 0.75, 0.16).translate(0, 0.33, 0), "#f1ede2"), pinta(new THREE.BoxGeometry(0.21, 0.16, 0.17).translate(0, 0.55, 0), "#2a2d34")]), material({ vertexColors: true }), mc.length, xz(mc), (i, o) => poeE(mc, i, o)); }

  // ---------------------------------------------------------------- nuvens, tempestade do setor, céu
  const nuv: THREE.BufferGeometry[] = []; for (let k = 0; k < 34; k++) { const a = acaso() * 6.283, r = 1900 + acaso() * 1700, y = 520 + acaso() * 620, e = 60 + acaso() * 95; for (let j = 0; j < 6; j++) nuv.push(new THREE.IcosahedronGeometry(e * (0.55 + acaso() * 0.6), 1).scale(1.5, 0.55, 1).translate(Math.cos(a) * r + (j - 2.5) * e * 0.85 * -Math.sin(a), y + acaso() * e * 0.32, Math.sin(a) * r + (j - 2.5) * e * 0.85 * Math.cos(a))); }
  const mn = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 1, flatShading: true, emissive: "#b9d3f5", emissiveIntensity: 0.62, envMapIntensity: 0 }), nuvens = new THREE.Mesh(mergeGeometries(nuv)!, mn); nuvens.frustumCulled = false; g.add(nuvens);
  // raio 1, base em y = 0: a tomada diz onde, o tamanho e a altura
  const tp: THREE.BufferGeometry[] = []; for (let k = 0; k < 46; k++) { const a = k * 2.39996, r = Math.sqrt(k / 46) * 0.98, e = 0.20 + 0.10 * acaso() + 0.08 * (1 - r); tp.push(new THREE.IcosahedronGeometry(e, 2).scale(1.35, 0.62, 1.2).translate(Math.cos(a) * r, 0.10 + (1 - r * r) * 0.20 * acaso() + 0.03, Math.sin(a) * r)); }
  const tempestade = new THREE.Mesh(mergeGeometries(tp)!, material({ color: "#8f9bb0", emissive: "#4a566e", emissiveIntensity: 0.22 }, { nome: "tempestade", vary: "varying vec3 vP;", vert: "vP = position;", frag: `diffuseColor.rgb = mix(${srgb(0.17, 0.20, 0.27)}, ${srgb(0.34, 0.38, 0.46)}, smoothstep(0.0, 0.34, vP.y));` })); tempestade.visible = false; tempestade.frustumCulled = false; g.add(tempestade);
  const ceu = new THREE.Mesh(new THREE.SphereGeometry(13000, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { sol: { value: sol }, a: { value: cor(PALETA.zenite) }, b: { value: cor(PALETA.meio) }, c: { value: cor(PALETA.horizonte) }, s: { value: cor(PALETA.sol) } },
    vertexShader: "varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `varying vec3 d; uniform vec3 sol, a, b, c, s; void main(){ vec3 n = normalize(d); float h = max(n.y, 0.0); float k = max(dot(n, sol), 0.0); vec3 o = mix(c, b, smoothstep(0.0, 0.17, h)); o = mix(o, a, smoothstep(0.12, 0.62, h)); o += s * (pow(k, 6.0) * 0.28 + pow(k, 60.0) * 0.6 + smoothstep(0.9993, 0.9996, k) * 9.0); gl_FragColor = vec4(o, 1.0); }` }));
  ceu.frustumCulled = false; ceu.renderOrder = -10; g.add(ceu);

  // ---------------------------------------------------------------- fitas: os dois traçados acesos, desenhados de `x` a `y` metros
  const fazFita = (q: Dados, u: { value: THREE.Vector4 }, c: string) => {
    const p: number[] = [], m: number[] = [], ix: number[] = [], n = Math.round(q.volta / 6); for (let i = 0; i <= n; i++) { const s = (i / n) * q.volta, a = q.em(s, 0), b = q.naLinha(s); for (const l of [-1, 1]) { p.push(a.x, a.y, a.z); m.push(s, -b.tz * l, b.tx * l); } if (i) { const k = i * 2; ix.push(k - 2, k, k - 1, k - 1, k, k + 1); } }
    const ge = new THREE.BufferGeometry(); ge.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); ge.setAttribute("m", new THREE.Float32BufferAttribute(m, 3)); ge.setIndex(ix);
    const o = new THREE.Mesh(ge, new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { f: u, cor: { value: cor(c) }, al: { value: 1 }, volta: { value: q.volta }, falta: q === d ? { value: new THREE.Vector2(0, 0) } : U.falta },
      vertexShader: "attribute vec3 m; varying float s, l; uniform vec4 f; void main(){ s = m.x; l = float(gl_VertexID % 2) * 2.0 - 1.0; gl_Position = projectionMatrix * viewMatrix * vec4(position + vec3(m.y * f.z, f.w, m.z * f.z), 1.0); }",
      fragmentShader: "varying float s, l; uniform vec4 f; uniform float al, volta; uniform vec2 falta; uniform vec3 cor; void main(){ if (s < f.x || s > f.y || (s > falta.x && s < falta.y)) discard; float p = exp(-(f.y - s) / 90.0) * step(f.y, volta - 8.0); float b = smoothstep(1.0, 0.72, abs(l)); gl_FragColor = vec4(mix(mix(vec3(0.02, 0.05, 0.16), cor * 1.5, b), vec3(3.2, 3.0, 2.4), p), al); }" }));
    o.visible = false; o.frustumCulled = false; o.renderOrder = 8; g.add(o); return o; };
  return { grupo: g, roda, ceu, nuvens, mNuvens: mn, pista: mPista, estrada: mEst, partes, fita: fazFita(d, U.fita, "#ffc21a"), fitaA: fazFita(A, U.fitaA, "#ffffff"), tempestade, nova };
}
