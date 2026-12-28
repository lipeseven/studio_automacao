// Marina Bay à noite, no estilo desenho do canal: pista clara sob os refletores (como no GP de verdade), cidade colorida de
// janelas grandes, baía com reflexos, nuvens em facetas, lua, marcos da cidade. As malhas vêm de preparar_singapura.py.
// Os gráficos presos ao asfalto (traçado aceso, zonas de freada/curva/aceleração, muros que acendem) também moram aqui.
import * as THREE from "three";
import { FontLoader, type FontData } from "three/addons/loaders/FontLoader.js";
import { TextGeometry } from "three/addons/geometries/TextGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import FONTE_3D from "../../../src/comum/fontes3d/helvetiker_bold.typeface.json";
import type { Dados } from "./dados";
import { marcos } from "./marcos";

// dia = 1 fim de tarde (sol na linha dos prédios), 0 noite; festa = torcida em pé; muros = (de, até, força, -) em metros da volta;
// zona = (de, até, tipo, força): 1 freada, 2 mudança de direção, 3 aceleração; fita = (de, até, meia largura, altura)
export const U = {
  t: { value: 0 }, sCarro: { value: 0 }, dia: { value: 0 }, festa: { value: 0 }, luzP: { value: null as THREE.Texture | null }, gradeP: { value: new THREE.Vector4() },
  muros: { value: new THREE.Vector4(0, 0, 0, 0) }, zona: { value: [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()] }, fita: { value: new THREE.Vector4() }, janelas: { value: 1 }, sol: { value: new THREE.Vector3(-0.75, 0.10, 0.62).normalize() },
};
export const acaso = (() => { let s = 7654321; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
export const lin = (r: number, g: number, b: number) => `pow(vec3(${r.toFixed(3)}, ${g.toFixed(3)}, ${b.toFixed(3)}), vec3(2.2))`;
const RUIDO = "float r2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(r2(i),r2(i+vec2(1,0)),f.x),mix(r2(i+vec2(0,1)),r2(i+vec2(1,1)),f.x),f.y);}";

type Remendo = { nome: string; sd?: boolean; attr?: string; vary?: string; vert?: string; cor?: string; emite?: string; fim?: string; /** não escurece longe da pista */ claro?: boolean };
/** Material chapado da cidade. Longe dos refletores a cor cai para o azul da noite (textura `luzP`: distância até a pista). */
export function material(o: THREE.MeshStandardMaterialParameters, r: Remendo = { nome: "liso" }) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, flatShading: true, envMapIntensity: 0, ...o });
  m.onBeforeCompile = (s) => {
    for (const k of ["t", "sCarro", "dia", "festa", "luzP", "gradeP", "muros", "zona", "janelas"] as const) s.uniforms[k] = U[k];
    const topo = `uniform float t, sCarro, dia, festa, janelas; uniform sampler2D luzP; uniform vec4 gradeP, muros; uniform vec4 zona[3]; varying vec3 vP; varying vec3 vM; ${r.sd ? "varying vec2 vSd;" : ""} ${r.vary ?? ""}\n`;
    s.vertexShader = topo + (r.sd ? "attribute vec2 sd;\n" : "") + (r.attr ?? "") + s.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>\n vP = position; ${r.sd ? "vSd = sd;" : ""}\n${r.vert ?? ""}`)
      .replace("#include <project_vertex>", "#include <project_vertex>\n{ vec4 qM = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\n qM = instanceMatrix * qM;\n#endif\n vM = (modelMatrix * qM).xyz; }");
    s.fragmentShader = topo + RUIDO + "\n" + s.fragmentShader
      .replace("#include <color_fragment>", `#include <color_fragment>\nfloat lpista = texture2D(luzP, (vM.xz - gradeP.xy) / gradeP.zw).r;\n${r.cor ?? ""}\n${r.claro ? "" : `diffuseColor.rgb *= mix(mix(vec3(0.30, 0.34, 0.62), vec3(1.0), lpista), vec3(1.0), dia);`}`)
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>\n${r.emite ?? ""}`)
      .replace("#include <opaque_fragment>", `#include <opaque_fragment>\n${r.fim ?? ""}`);
  };
  m.customProgramCacheKey = () => "mb_" + r.nome;
  return m;
}
export const pinta = (g: THREE.BufferGeometry, h: string, parte = 0) => {
  const c = new THREE.Color(h), n = g.getAttribute("position").count, a = new Float32Array(n * 3), q = new Float32Array(n).fill(parte);
  for (let i = 0; i < n; i++) c.toArray(a, i * 3);
  g.setAttribute("color", new THREE.BufferAttribute(a, 3)); g.setAttribute("parte", new THREE.BufferAttribute(q, 1)); g.deleteAttribute("uv");
  return g.index ? g.toNonIndexed() : g;
};
export const junta = (l: THREE.BufferGeometry[]) => { const g = mergeGeometries(l)!; g.computeVertexNormals(); return g; };

const T = new THREE.Object3D();
function plantar(pai: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material, n: number, xz: (i: number) => [number, number], poe: (i: number, o: THREE.Object3D, c: THREE.Color) => void, extra: Record<string, [Float32Array, number]> = {}) {
  const cel = new Map<string, number[]>();
  for (let i = 0; i < n; i++) { const [x, z] = xz(i), k = `${Math.floor(x / 220)}_${Math.floor(z / 220)}`; (cel.get(k) ?? cel.set(k, []).get(k)!).push(i); }
  const c = new THREE.Color(), feitas: THREE.InstancedMesh[] = [];
  for (const ids of cel.values()) {
    const q = new THREE.BufferGeometry();
    for (const a of Object.keys(g.attributes)) q.setAttribute(a, g.getAttribute(a));
    q.setIndex(g.index);
    for (const [nome, [v, tam]] of Object.entries(extra)) { const w = new Float32Array(ids.length * tam); ids.forEach((i, j) => { for (let k = 0; k < tam; k++) w[j * tam + k] = v[i * tam + k]; }); q.setAttribute(nome, new THREE.InstancedBufferAttribute(w, tam)); }
    const im = new THREE.InstancedMesh(q, m, ids.length);
    ids.forEach((i, j) => { T.position.set(0, 0, 0); T.rotation.set(0, 0, 0); T.scale.setScalar(1); c.set("#ffffff"); poe(i, T, c); T.updateMatrix(); im.setMatrixAt(j, T.matrix); im.setColorAt(j, c); });
    im.receiveShadow = true; im.computeBoundingSphere(); im.boundingSphere!.radius += 6; pai.add(im); feitas.push(im);
  }
  return feitas;
}

let fonte3D: ReturnType<FontLoader["parse"]> | null = null;
/** Número ou palavra em 3D, centrado na origem, de pé no plano xy; face clara, lateral âmbar. */
export function letreiro(texto: string, tam: number, cor = "#ffd02a", lado = "#e08a00", fundo = 0.2) {
  fonte3D ??= new FontLoader().parse(FONTE_3D as unknown as FontData);
  const g = new TextGeometry(texto, { font: fonte3D, size: tam, depth: tam * fundo, curveSegments: 8, bevelEnabled: true, bevelThickness: tam * 0.03, bevelSize: tam * 0.025, bevelSegments: 2 });
  g.computeBoundingBox(); const b = g.boundingBox!; g.translate(-(b.min.x + b.max.x) / 2, -(b.min.y + b.max.y) / 2, 0);
  const o = new THREE.Mesh(g, [new THREE.MeshStandardMaterial({ color: cor, emissive: cor, emissiveIntensity: 0.75, roughness: 0.6, envMapIntensity: 0 }), new THREE.MeshStandardMaterial({ color: lado, emissive: lado, emissiveIntensity: 0.3, roughness: 0.6, envMapIntensity: 0 })]);
  o.castShadow = true; return o;
}

const CEU = `varying vec3 vD; uniform float dia; uniform vec3 sol; ${RUIDO}
  void main() {
    vec3 n = normalize(vD); float h = max(n.y, 0.0);
    // noite: anil saturado, violeta no meio, clarão rosado da cidade no horizonte
    vec3 c = mix(${lin(0.72, 0.44, 0.68)}, ${lin(0.29, 0.28, 0.66)}, smoothstep(0.0, 0.19, h)); c = mix(c, ${lin(0.10, 0.13, 0.42)}, smoothstep(0.10, 0.42, h)); c = mix(c, ${lin(0.05, 0.07, 0.27)}, smoothstep(0.4, 0.95, h));
    vec2 e = vec2(atan(n.z, n.x) * 60.0, n.y * 75.0), f = fract(e) - 0.5; float q = r2(floor(e));
    c += vec3(0.9, 0.95, 1.2) * step(0.955, q) * smoothstep(0.10 + 0.08 * fract(q * 57.0), 0.0, length(f)) * smoothstep(0.16, 0.4, h);
    // fim de tarde: laranja na linha dos prédios, rosa e azul por cima, sol grande
    float k = max(dot(n, sol), 0.0);
    vec3 d = mix(${lin(1.0, 0.66, 0.34)}, ${lin(0.98, 0.50, 0.47)}, smoothstep(0.0, 0.12, h)); d = mix(d, ${lin(0.55, 0.46, 0.80)}, smoothstep(0.10, 0.34, h)); d = mix(d, ${lin(0.20, 0.36, 0.78)}, smoothstep(0.3, 0.8, h));
    d += vec3(1.0, 0.55, 0.2) * (pow(k, 8.0) * 0.35 + pow(k, 80.0) * 0.5) + vec3(1.0, 0.82, 0.45) * smoothstep(0.9965, 0.9972, k) * 3.0;
    gl_FragColor = vec4(mix(c, d, dia), 1.0);
  }`;
export function ceuNoite() {
  const m = new THREE.Mesh(new THREE.SphereGeometry(6500, 64, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { dia: U.dia, sol: U.sol }, vertexShader: "varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: CEU }));
  m.frustumCulled = false; return m;
}

export type Vivos = { grupo: THREE.Group; ceu: THREE.Group; projetam: THREE.Object3D[]; fita: THREE.Mesh; feixes: THREE.Group; roda: THREE.Group; partes: Record<"torcida" | "bandeiras" | "arvores" | "metal" | "nuvens" | "postes", THREE.Group> };
const CAMISAS = ["#17307c", "#2b49c8", "#ffffff", "#ffffff", "#ffcf1f", "#ffcf1f", "#e23a2e", "#ff8a1e", "#19b5a5", "#2f7de0"];

export function montarMundo(d: Dados): Vivos {
  const g = new THREE.Group(), projetam: THREE.Object3D[] = [];
  const novo = () => { const q = new THREE.Group(); g.add(q); return q; };
  const partes: Vivos["partes"] = { torcida: novo(), bandeiras: novo(), arvores: novo(), metal: novo(), nuvens: new THREE.Group(), postes: novo() };

  // ---------------------------------------------------------------- mapa de luz: 1 perto da pista, 0 na cidade escura
  { const [x0, z0, , W, H] = d.grade, passo = d.grade[2], C = 2, w = Math.ceil(W / C), h = Math.ceil(H / C), dist = new Float32Array(w * h).fill(1e9), p = passo * C;
    for (let s = 0; s < d.volta; s += 4) { const q = d.naLinha(s), i0 = Math.round((q.x - x0) / p), j0 = Math.round((q.z - z0) / p); for (let j = Math.max(0, j0 - 13); j <= Math.min(h - 1, j0 + 13); j++) for (let i = Math.max(0, i0 - 13); i <= Math.min(w - 1, i0 + 13); i++) { const e = Math.hypot(x0 + i * p - q.x, z0 + j * p - q.z); if (e < dist[j * w + i]) dist[j * w + i] = e; } }
    const b = new Uint8Array(w * h * 4); for (let i = 0; i < w * h; i++) { const e = Math.max(0, dist[i] - 14); b[i * 4] = Math.round(255 * Math.exp(-Math.pow(e / 34, 2))); b[i * 4 + 3] = 255; }
    // canal verde: onde há terra (alisado), para a margem da baía sair curva e não em degraus
    let oc = new Float32Array(w * h); for (const ge of d.geo.terra) { const P = ge.getAttribute("position"), I = ge.index!; for (let k = 0; k < I.count; k += 3) { let x = 0, z = 0; for (let j = 0; j < 3; j++) { x += P.getX(I.getX(k + j)) / 3; z += P.getZ(I.getX(k + j)) / 3; } const i = Math.floor((x - x0) / p), j = Math.floor((z - z0) / p); if (i >= 0 && j >= 0 && i < w && j < h) oc[j * w + i] = 1; } }
    for (let q = 0; q < 3; q++) { const o2 = new Float32Array(w * h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let m = 0, c = 0; for (let b2 = -1; b2 <= 1; b2++) for (let a = -1; a <= 1; a++) { const x = i + a, y = j + b2; if (x < 0 || y < 0 || x >= w || y >= h) { m += oc[j * w + i]; c++; continue; } m += oc[y * w + x]; c++; } o2[j * w + i] = m / c; } oc = o2; }
    for (let i = 0; i < w * h; i++) b[i * 4 + 1] = Math.round(255 * oc[i]);
    const tx = new THREE.DataTexture(b, w, h); tx.magFilter = tx.minFilter = THREE.LinearFilter; tx.needsUpdate = true; U.luzP.value = tx; U.gradeP.value.set(x0 - p / 2, z0 - p / 2, w * p, h * p); }

  const malha = (nome: string, m: THREE.Material, sombra = false, y = 0, pai: THREE.Object3D = g) => { for (const ge of d.geo[nome] ?? []) { const o = new THREE.Mesh(ge, m); o.receiveShadow = true; o.position.y = y; if (sombra) projetam.push(o); pai.add(o); } };
  const duplo = THREE.DoubleSide;
  malha("terra", material({ side: duplo }, { nome: "terra", cor: `{ float bd = texture2D(luzP, (vP.xz - gradeP.xy - 4.0) / gradeP.zw).g; if (bd < 0.60) discard; float q = vn(vP.xz * 0.02) * 0.6 + vn(vP.xz * 0.09) * 0.4; diffuseColor.rgb = mix(mix(${lin(0.26, 0.50, 0.40)}, ${lin(0.36, 0.58, 0.42)}, smoothstep(0.35, 0.65, q)), ${lin(0.80, 0.78, 0.86)}, 1.0 - smoothstep(0.72, 0.74, bd)); }`,
    emite: `{ vec2 q = vP.xz / 17.0; float l = step(0.90, r2(floor(q))) * smoothstep(0.13, 0.04, length(fract(q) - 0.5)); totalEmissiveRadiance += vec3(1.0, 0.62, 0.22) * l * 1.6 * (1.0 - dia); }` }));
  malha("chao", material({ side: duplo, flatShading: false }, { nome: "chao", sd: true, cor: `{ float perto = 1.0 - smoothstep(26.0, 60.0, abs(vSd.y)); float corte = step(0.5, fract(vSd.x / 14.0)); diffuseColor.rgb = mix(${lin(0.30, 0.66, 0.36)}, ${lin(0.23, 0.57, 0.33)}, corte * perto) * (0.93 + 0.14 * vn(vP.xz * 1.7)); }` }), false, 0.004);
  malha("piso", material({ side: duplo }, { nome: "piso", sd: true, cor: `{ float lado = abs(vSd.y); vec3 a = ${lin(0.45, 0.48, 0.60)}; float fx = step(0.5, fract((vSd.x + lado) / 9.0)); if (lado > 60.0) a = ${lin(0.40, 0.45, 0.62)}; vec3 azul = mix(${lin(0.13, 0.26, 0.62)}, ${lin(0.17, 0.32, 0.72)}, fx);
      diffuseColor.rgb = mix(a, azul, step(8.2, lado) * step(lado, 13.0)) * (0.94 + 0.12 * vn(vP.xz * 1.3)); }` }), false, -0.004);
  // asfalto claro sob os refletores, com trilho de borracha e fios que correm; os gráficos da explicação são pintados nele
  malha("pista", material({ flatShading: false, side: duplo, roughness: 0.8 }, { nome: "pista", sd: true,
    cor: `{ float dd = vSd.y; if (abs(dd) > 60.0) dd = 9.0; float trilho = exp(-pow((dd - 0.8) / 0.55, 2.0)) + exp(-pow((dd + 0.8) / 0.55, 2.0)), larga = exp(-pow(dd / 3.2, 2.0));
      float fios = vn(vec2(dd * 9.0, vSd.x * 0.06)) * 0.6 + vn(vec2(dd * 23.0, vSd.x * 0.16)) * 0.4;
      vec3 base = mix(${lin(0.415, 0.425, 0.50)}, ${lin(0.335, 0.345, 0.42)}, larga) * (0.90 + 0.20 * fios) * (1.0 - 0.32 * trilho * (0.75 + 0.5 * fios));
      base *= 1.0 - 0.13 * step(0.74, r2(floor(vec2(vSd.x / 9.0, dd / 3.5 + 7.0))));
      base *= 0.86 + 0.26 * exp(-pow((fract(vSd.x / 32.0) - 0.5) * 32.0 / 9.0, 2.0));
      diffuseColor.rgb = base; }`,
    emite: `for (int i = 0; i < 3; i++) { vec4 z = zona[i]; if (z.w > 0.001 && vSd.x > z.x && vSd.x < z.y) {
        float u = vSd.x - z.x, dd = abs(vSd.y), borda = smoothstep(0.0, 1.5, u) * smoothstep(0.0, 1.5, z.y - vSd.x); vec3 c = vec3(0.0); float a = 0.0; float aa = fwidth(vSd.x) + 0.03;
        if (z.z < 1.5) { float f = fract(u / 5.0); a = smoothstep(0.0, aa / 5.0, f) * smoothstep(0.42, 0.42 - aa / 5.0, f) * step(dd, 3.4); c = vec3(1.0, 0.08, 0.05); }
        else if (z.z < 2.5) { float f = fract((u + dd * 1.15 - t * 9.0) / 5.0); a = smoothstep(0.0, aa / 5.0, f) * smoothstep(0.40, 0.40 - aa / 5.0, f) * step(dd, 1.7); c = vec3(1.0, 0.62, 0.03); }
        else { float f = fract((u + dd * 1.3 - t * 26.0) / 7.0); a = smoothstep(0.0, aa / 7.0, f) * smoothstep(0.45, 0.45 - aa / 7.0, f) * step(dd, 2.8); c = vec3(0.9, 0.95, 1.0); }
        a *= borda * z.w; diffuseColor.rgb *= 1.0 - 0.8 * a; totalEmissiveRadiance += c * a * 0.95; } }`,
    fim: "gl_FragColor.a = 0.55 + 0.3 * vn(vP.xz * 0.12) + 0.45 * dia;" }));
  malha("linha", material({ vertexColors: true, side: duplo, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }, { nome: "linha", sd: true, cor: "diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.93, 0.92, 0.86) * (diffuseColor.b > 0.35 ? 1.0 : 0.0) + diffuseColor.rgb * (diffuseColor.b > 0.35 ? 0.0 : 1.0), 0.8);", emite: "totalEmissiveRadiance += diffuseColor.rgb * 0.12;" }), false, 0.012);
  malha("zebra", material({ side: duplo, flatShading: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }, { nome: "zebra", sd: true, cor: `diffuseColor.rgb = mix(${lin(0.98, 0.97, 0.95)}, ${lin(0.90, 0.13, 0.12)}, step(0.5, fract(vSd.x / 3.0)));` }), false, 0.008);
  malha("muro", material({ side: duplo }, { nome: "muro", sd: true,
    cor: `{ float k = fract(vSd.x / 24.0); diffuseColor.rgb = k < 0.42 ? ${lin(0.97, 0.97, 0.99)} : k < 0.5 ? ${lin(1.0, 0.80, 0.10)} : k < 0.92 ? ${lin(0.12, 0.25, 0.64)} : ${lin(1.0, 0.80, 0.10)}; }`,
    emite: `{ float a = muros.z * step(muros.x, vSd.x) * step(vSd.x, muros.y); float cr = exp(-max(muros.y - vSd.x, 0.0) / 14.0) * step(vSd.x, muros.y) * step(muros.x, vSd.x); diffuseColor.rgb *= 1.0 - 0.75 * a; totalEmissiveRadiance += vec3(1.0, 0.56, 0.03) * a * (0.85 + 1.4 * cr) + diffuseColor.rgb * 0.05; }` }), true);
  malha("metal", material({ vertexColors: true, side: duplo }, { nome: "metal", cor: "diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.48, 0.68), 0.55);" }), true, 0, partes.metal);
  malha("ponte", material({ vertexColors: true, side: duplo }, { nome: "ponte", cor: `diffuseColor.rgb = mix(diffuseColor.rgb, ${lin(0.72, 0.75, 0.88)}, 0.6);`, emite: "totalEmissiveRadiance += diffuseColor.rgb * 0.10 * (1.0 - dia);" }), true);
  malha("arquibancada", material({ side: duplo }, { nome: "arq", cor: `{ vec3 nf = normalize(cross(dFdx(vP), dFdy(vP))); float parede = step(abs(nf.y), 0.5); float k = fract((vP.x + vP.z) / 30.0);
      vec3 painel = k < 0.55 ? ${lin(0.13, 0.27, 0.68)} : k < 0.60 ? ${lin(1.0, 0.80, 0.10)} : k < 0.95 ? ${lin(0.96, 0.97, 1.0)} : ${lin(1.0, 0.80, 0.10)}; diffuseColor.rgb = mix(${lin(0.66, 0.70, 0.84)}, painel, parede); }` }), true);
  // prédios: cor viva, degradê de luz da rua para o alto e janelas grandes; longe, a janela vira brilho médio (não chuvisca)
  const PREDIO = `vec3 nf = normalize(cross(dFdx(vM), dFdy(vM))); float alt = clamp((vM.y + 14.0) / 120.0, 0.0, 1.0);`;
  malha("predio", material({ vertexColors: true, side: duplo }, { nome: "predio", claro: true,
    cor: `if (length(vM.xz) > 1750.0) { float an = atan(vM.z, vM.x) * 46.0, cl = floor(an); float hh = 20.0 + 150.0 * pow(r2(vec2(cl, 5.0)), 2.2) + 30.0 * r2(vec2(floor(an * 2.7), 8.0)); if (vM.y > hh) discard; }
      { float q = r2(floor(vColor.rg * 97.0 + 0.5) + floor(vM.xz / 70.0)); vec3 a = q < 0.2 ? ${lin(0.30, 0.38, 0.78)} : q < 0.4 ? ${lin(0.42, 0.34, 0.74)} : q < 0.6 ? ${lin(0.24, 0.46, 0.72)} : q < 0.8 ? ${lin(0.52, 0.36, 0.68)} : ${lin(0.34, 0.42, 0.66)};
      diffuseColor.rgb = mix(a * 0.62, mix(a, vec3(0.75, 0.72, 0.8), 0.35), dia); diffuseColor.rgb = mix(diffuseColor.rgb, mix(a * 1.1, ${lin(0.70, 0.75, 0.92)}, 0.62), smoothstep(0.55, 0.95, lpista) * (1.0 - 0.6 * dia));
        // muro e tapume da beira da pista: faixas do canal, sem marca
        if (lpista > 0.9 && vM.y < -9.6) { vec3 nq = normalize(cross(dFdx(vM), dFdy(vM))); if (abs(nq.y) < 0.4) { float k = fract((abs(nq.x) > abs(nq.z) ? vM.z : vM.x) / 22.0); diffuseColor.rgb = k < 0.44 ? ${lin(0.12, 0.25, 0.64)} : k < 0.50 ? ${lin(1.0, 0.80, 0.10)} : k < 0.94 ? ${lin(0.94, 0.95, 0.99)} : ${lin(1.0, 0.80, 0.10)}; } } }`,
    emite: `{ ${PREDIO} vec3 base = diffuseColor.rgb * 0.30 * (1.0 - dia); 
      if (abs(nf.y) < 0.55) {
        vec2 lado = normalize(vec2(-nf.z, nf.x) + 1e-5); float u = dot(vM.xz, lado) / 4.6, v = vM.y / 4.4; vec2 cel = floor(vec2(u, v)), fw = vec2(fwidth(u), fwidth(v)); float quem = r2(cel);
        float aa = smoothstep(0.09, 0.34, max(fw.x, fw.y)); vec2 b = fw * 0.75 + 0.01; vec2 f = fract(vec2(u, v));
        float jan = (1.0 - smoothstep(0.80, 0.97, lpista)) * smoothstep(0.16 - b.x, 0.16 + b.x, f.x) * smoothstep(0.84 + b.x, 0.84 - b.x, f.x) * smoothstep(0.24 - b.y, 0.24 + b.y, f.y) * smoothstep(0.80 + b.y, 0.80 - b.y, f.y);
        vec3 tom = quem > 0.93 ? vec3(0.45, 0.85, 1.0) : quem > 0.88 ? vec3(1.0, 0.50, 0.62) : vec3(1.0, 0.70, 0.30); float acesa = step(1.0 - 0.46 * janelas, quem);
        vec3 det = mix(-diffuseColor.rgb * 0.15, tom * (0.55 + 0.75 * r2(cel * 1.7)), acesa) * jan, med = vec3(0.21, 0.145, 0.075) * janelas; base += mix(det, med, aa) * mix(1.0, 0.25, dia);
      }
      base += vec3(0.30, 0.14, 0.16) * exp(-max(vM.y + 14.0, 0.0) / 14.0) * (1.0 - dia) * 0.6; totalEmissiveRadiance += base; }` }), true);
  malha("luz", new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(1.05, 1.05, 1.05), side: duplo, toneMapped: false }));

  // ---------------------------------------------------------------- baía: azul vivo com as luzes da cidade esticadas
  const agua = new THREE.Mesh(new THREE.CircleGeometry(6000, 64).rotateX(-Math.PI / 2), material({ color: "#1c4f9a", flatShading: false }, { nome: "agua", claro: true,
    cor: `{ float o = vn(vec2(vM.x * 0.05 + t * 0.12, vM.z * 0.05)) * 0.6 + vn(vM.xz * 0.16 - t * 0.15) * 0.4; diffuseColor.rgb = mix(mix(${lin(0.10, 0.20, 0.52)}, ${lin(0.16, 0.32, 0.68)}, smoothstep(0.2, 0.8, o)), mix(${lin(0.35, 0.42, 0.72)}, ${lin(0.95, 0.62, 0.48)}, 0.25 + 0.6 * smoothstep(0.1, 0.9, o)), dia); }`,
    emite: `{ vec3 ver = cameraPosition - vM; float dist = length(ver.xz), ang = atan(ver.z, ver.x) * 90.0; float onda = vn(vec2(vM.x * 0.09 + t * 0.5, vM.z * 0.09 - t * 0.35)) * 0.55 + vn(vM.xz * 0.31 + t * 0.8) * 0.45;
      float q = r2(vec2(floor(ang), 3.0)); float faixa = step(0.55, q) * smoothstep(0.0, 0.25, fract(ang)) * smoothstep(1.0, 0.75, fract(ang)) * smoothstep(0.46, 0.60, onda);
      vec3 tom = q > 0.9 ? vec3(1.0, 0.35, 0.55) : q > 0.78 ? vec3(0.3, 0.6, 1.0) : vec3(1.0, 0.66, 0.26); totalEmissiveRadiance += diffuseColor.rgb * 0.35 * (1.0 - dia) + tom * faixa * 0.75 * smoothstep(130.0, 600.0, dist) * smoothstep(3500.0, 1200.0, dist) * (1.0 - 0.7 * dia); }` }));
  agua.position.y = -17.6; agua.receiveShadow = false; g.add(agua);

  // ---------------------------------------------------------------- torcida (a de Suzuka: levanta quando o carro passa) com flashes de celular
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
    emite: "totalEmissiveRadiance += diffuseColor.rgb * 0.10 + vec3(2.6) * step(0.9988, r2(vec2(vE.x * 91.0, floor(t * 8.0 + vE.y * 50.0))));" });
  plantar(partes.torcida, corpo, mT, N, (i) => [d.torcida[i * 5], d.torcida[i * 5 + 2]], (i, o, c) => {
    const [x, y, z, a, s] = d.torcida.subarray(i * 5, i * 5 + 5); o.position.set(x, y, z); o.rotation.y = a + (acaso() - 0.5) * 0.5; o.scale.setScalar(1.02 + acaso() * 0.22);
    const setor = Math.floor(s / 26) * 7 + Math.floor(y / 2.2); c.set(CAMISAS[(acaso() < 0.62 ? ((setor * 13) % 10 + 10) % 10 : Math.floor(acaso() * 10))]);
  }, { est: [est, 3] });

  // ---------------------------------------------------------------- bandeiras: nas mãos da torcida e em mastros na beira da pista
  const pano = (l: number, a: number, h: number) => { const q = new THREE.PlaneGeometry(l, a, 12, 4).translate(l / 2, h, 0); q.deleteAttribute("normal"); q.computeVertexNormals(); return q; };
  const mPano = (nome: string, amp: number) => material({ side: duplo }, { nome, claro: true, attr: "attribute float fase;\n", vary: "varying vec2 vF; varying float vFase;",
    vert: `vF = uv; vFase = fase; transformed.z += ${amp.toFixed(2)} * uv.x * sin(uv.x * 7.0 - t * 9.0 + fase * 6.28 + uv.y); transformed.y += ${(amp * 0.5).toFixed(2)} * uv.x * sin(uv.x * 5.0 - t * 7.0 + fase * 9.0) - 0.10 * uv.x;`,
    cor: `float q = fract(vFase * 7.31); if (q < 0.30) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.92), step(0.36, vF.y) * step(vF.y, 0.64)); else if (q < 0.48) diffuseColor.rgb = mod(floor(vF.x * 6.0) + floor(vF.y * 4.0), 2.0) < 0.5 ? vec3(0.02) : vec3(0.92); else if (q < 0.66) diffuseColor.rgb = vF.y > 0.5 ? ${lin(0.90, 0.14, 0.20)} : vec3(0.92);`, emite: "totalEmissiveRadiance += diffuseColor.rgb * 0.12;" });
  const maos = Array.from({ length: N }, (_, i) => i).filter(() => acaso() < 0.03), xzT = (i: number): [number, number] => [d.torcida[maos[i] * 5], d.torcida[maos[i] * 5 + 2]];
  const lugar = (i: number, o: THREE.Object3D) => { const q = d.torcida.subarray(maos[i] * 5, maos[i] * 5 + 5); o.position.set(q[0], q[1] + 0.3, q[2]); };
  plantar(partes.torcida, pano(1.35, 0.9, 2.5), mPano("pano_mao", 0.2), maos.length, xzT, (i, o, c) => { lugar(i, o); o.rotation.y = acaso() * 0.8 - 0.4; c.set(CAMISAS[Math.floor(acaso() * 10)]); }, { fase: [Float32Array.from({ length: maos.length }, () => acaso()), 1] });
  plantar(partes.torcida, new THREE.CylinderGeometry(0.025, 0.025, 2.2, 5).translate(0, 1.85, 0), material({ color: "#e9ecf3" }), maos.length, xzT, (i, o) => lugar(i, o));

  // ---------------------------------------------------------------- árvores: copa redonda clara e palmeira
  const bola = (r: number, x: number, y: number, z: number, h: string) => pinta(new THREE.IcosahedronGeometry(r, 1).scale(1, 0.82, 1).translate(x, y, z), h), tronco = (r: number, a: number, h = "#6b4a36") => pinta(new THREE.CylinderGeometry(r * 0.6, r, a, 6).translate(0, a / 2, 0), h);
  const larga = (a: string, b: string, c: string) => junta([tronco(0.05, 0.5), bola(0.3, 0, 0.66, 0, a), bola(0.22, 0.2, 0.54, 0.08, b), bola(0.21, -0.18, 0.56, -0.1, b), bola(0.19, 0.03, 0.86, 0.03, c), bola(0.18, -0.05, 0.53, 0.2, a)]);
  const palma = (() => { const l = [pinta(new THREE.CylinderGeometry(0.02, 0.035, 0.86, 7).translate(0, 0.43, 0), "#8a6a4c")]; for (let k = 0; k < 9; k++) { const f = new THREE.PlaneGeometry(0.46, 0.09, 5, 1).translate(0.24, 0, 0), p = f.getAttribute("position"); for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setY(i, p.getY(i) * (1 - x * 1.4)); p.setZ(i, Math.abs(p.getY(i)) * 0.3); } f.rotateX(-Math.PI / 2); for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + 0.16 * p.getX(i) - 1.5 * p.getX(i) ** 2); l.push(pinta(f.rotateY((k / 9) * 6.283).translate(0, 0.87, 0), k % 2 ? "#3f9a55" : "#57b060")); } return junta(l); })();
  const especies = [larga("#3f8f4c", "#357f45", "#5cab58"), larga("#5a9f47", "#4a8c40", "#7bbb58"), palma], A = d.arvores, nA = A.length / 5;
  const mArv = material({ vertexColors: true, side: duplo }, { nome: "arvore", vert: "vec3 pI = instanceMatrix[3].xyz; float bal = max(0.0, transformed.y - 0.3); transformed.x += bal * 0.05 * sin(t * 1.6 + pI.x * 0.31 + transformed.y * 3.0); transformed.z += bal * 0.04 * sin(t * 2.1 + pI.z * 0.4);", emite: "totalEmissiveRadiance += diffuseColor.rgb * 0.10;" });
  especies.forEach((ge, e) => { const l = Array.from({ length: nA }, (_, i) => i).filter((i) => ((i * 7919) % 5 < 2 ? 0 : (i * 7919) % 5 < 4 ? 1 : 2) === e);
    projetam.push(...plantar(partes.arvores, ge, mArv, l.length, (i) => [A[l[i] * 5], A[l[i] * 5 + 2]], (i, o, c) => { const h = A[l[i] * 5 + 3]; o.position.set(A[l[i] * 5], A[l[i] * 5 + 1], A[l[i] * 5 + 2]); o.scale.set(h, h * (e === 2 ? 1.15 : 1), h); o.rotation.y = acaso() * 6.28; c.setHSL(0, 0, 0.86 + acaso() * 0.14); })); });

  // ---------------------------------------------------------------- refletores da pista
  const M = d.mastros, n = M.length / 5, xzM = (i: number): [number, number] => [M[i * 5], M[i * 5 + 2]], viraM = (i: number) => { const q = d.naLinha(M[i * 5 + 3]); return Math.atan2(q.x - M[i * 5], q.z - M[i * 5 + 2]); };
  const poste = junta([pinta(new THREE.CylinderGeometry(0.09, 0.16, 11, 8).translate(0, 5.5, 0), "#e8ecf6"), pinta(new THREE.BoxGeometry(2.7, 0.16, 0.2).translate(0, 11, 0), "#c4cbe0"), pinta(new THREE.BoxGeometry(2.5, 0.5, 0.35).rotateX(0.5).translate(0, 11.25, 0.1), "#39456f")]);
  const lamp = mergeGeometries([-0.92, -0.31, 0.31, 0.92].map((x) => new THREE.CircleGeometry(0.17, 14).rotateX(0.5).translate(x, 11.15, 0.31)))!;
  const poePoste = (i: number, o: THREE.Object3D) => { o.position.set(M[i * 5], M[i * 5 + 1] - 0.2, M[i * 5 + 2]); o.rotation.y = viraM(i); };
  plantar(partes.postes, poste, material({ vertexColors: true }), n, xzM, poePoste);
  plantar(partes.postes, lamp, new THREE.MeshBasicMaterial({ color: new THREE.Color(1.7, 1.7, 1.8), toneMapped: false, side: duplo }), n, xzM, poePoste);

  // ---------------------------------------------------------------- marcos da cidade, feixes de luz, nuvens, lua, céu
  const mc = marcos(); g.add(mc.grupo); projetam.push(...mc.projetam);
  const ceu = new THREE.Group(), ab = ceuNoite(); ab.renderOrder = -10; ceu.add(ab, partes.nuvens);
  const nuv: THREE.BufferGeometry[] = [];
  for (let k = 0; k < 30; k++) { const a = acaso() * 6.283, r = 2100 + acaso() * 1500, y = 380 + acaso() * 700, e = 60 + acaso() * 95; for (let j = 0; j < 6; j++) nuv.push(new THREE.IcosahedronGeometry(e * (0.55 + acaso() * 0.6), 1).scale(1.5, 0.5, 1).translate(Math.cos(a) * r + (j - 2.5) * e * 0.85 * -Math.sin(a), y + acaso() * e * 0.3, Math.sin(a) * r + (j - 2.5) * e * 0.85 * Math.cos(a))); }
  partes.nuvens.add(new THREE.Mesh(mergeGeometries(nuv)!, new THREE.ShaderMaterial({ uniforms: { dia: U.dia, sol: U.sol }, vertexShader: "varying vec3 vP; void main(){ vP = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }",
    fragmentShader: `varying vec3 vP; uniform float dia; uniform vec3 sol; void main(){ vec3 n = normalize(cross(dFdx(vP), dFdy(vP))); float c = n.y * 0.5 + 0.5; vec3 a = mix(${lin(0.58, 0.38, 0.70)}, ${lin(0.24, 0.25, 0.60)}, c); vec3 b = mix(${lin(1.0, 0.58, 0.46)}, ${lin(1.0, 0.90, 0.82)}, c) + vec3(0.35, 0.15, 0.0) * max(dot(n, sol), 0.0); gl_FragColor = vec4(mix(a, b, dia), 1.0); }` })));
  const lua = new THREE.Mesh(new THREE.CircleGeometry(150, 48), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { dia: U.dia }, vertexShader: "varying vec2 q; void main(){ q = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `varying vec2 q; uniform float dia; ${RUIDO} void main(){ float l = length(q); float m = smoothstep(0.50, 0.485, l); float cr = smoothstep(0.45, 0.6, vn(q * 4.0 + 3.0)); vec3 c = mix(vec3(1.25, 1.15, 0.9), vec3(0.95, 0.86, 0.72), cr); float hal = exp(-max(l - 0.48, 0.0) * 7.0) * 0.35 * smoothstep(1.0, 0.8, l); gl_FragColor = vec4(m > 0.0 ? mix(vec3(0.9, 0.8, 0.95), c, m) : vec3(0.9, 0.8, 0.95), max(m, hal) * (1.0 - dia)); }` }));
  lua.position.set(-1500, 1150, 3300).multiplyScalar(0.9); lua.lookAt(0, 0, 0); lua.renderOrder = -9; ceu.add(lua); g.add(ceu);
  const feixes = new THREE.Group(); g.add(feixes);
  for (let k = 0; k < 6; k++) { const o = new THREE.Mesh(new THREE.CylinderGeometry(26, 2, 620, 20, 1, true).translate(0, 310, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: duplo, blending: THREE.AdditiveBlending, uniforms: { dia: U.dia, cor: { value: new THREE.Color(["#7fb4ff", "#ff9ad0", "#9fe0ff"][k % 3]) } },
      vertexShader: "varying vec2 q; varying vec3 nn, vv; void main(){ q = uv; vec4 v = modelViewMatrix * vec4(position, 1.0); nn = normalize(normalMatrix * normal); vv = normalize(-v.xyz); gl_Position = projectionMatrix * v; }", fragmentShader: "varying vec2 q; varying vec3 nn, vv; uniform vec3 cor; uniform float dia; void main(){ float a = pow(abs(dot(normalize(nn), normalize(vv))), 1.6) * pow(1.0 - q.y, 1.7) * 0.22 * (1.0 - dia); gl_FragColor = vec4(cor * a, 0.0); }" })); o.position.set(150 + k * 46, 180, 690 + (k % 2) * 20); o.userData.k = k; o.renderOrder = 5; feixes.add(o); }

  // ---------------------------------------------------------------- fita: o traçado aceso por cima do asfalto
  const pf: number[] = [], mf: number[] = [], jf: number[] = [], nF = Math.round(d.volta / 4);
  for (let i = 0; i <= nF; i++) { const s = (i / nF) * d.volta, p = d.em(s, 0), q = d.naLinha(s); for (const l of [-1, 1]) { pf.push(p.x, p.y, p.z); mf.push(s, -q.tz * l, q.tx * l); } if (i) { const k = i * 2; jf.push(k - 2, k, k - 1, k - 1, k, k + 1); } }
  const gf = new THREE.BufferGeometry(); gf.setAttribute("position", new THREE.Float32BufferAttribute(pf, 3)); gf.setAttribute("m", new THREE.Float32BufferAttribute(mf, 3)); gf.setIndex(jf);
  const fita = new THREE.Mesh(gf, new THREE.ShaderMaterial({ side: duplo, uniforms: { f: U.fita }, vertexShader: "attribute vec3 m; varying float s; uniform vec4 f; void main(){ s = m.x; gl_Position = projectionMatrix * viewMatrix * vec4(position + vec3(m.y * f.z, f.w, m.z * f.z), 1.0); }",
    fragmentShader: `varying float s; uniform vec4 f; void main(){ if (s < f.x || s > f.y) discard; float p = exp(-(f.y - s) / 60.0) * step(f.y, ${(d.volta - 3).toFixed(1)}); gl_FragColor = vec4(mix(vec3(1.5, 0.80, 0.02), vec3(3.2, 3.0, 2.4), p), 1.0); }` }));
  fita.visible = false; fita.frustumCulled = false; g.add(fita);
  return { grupo: g, ceu, projetam, fita, feixes, roda: mc.roda, partes };
}
/** Movimento do cenário que não é do shader. */
export function animarMundo(v: Vivos, t: number) {
  v.feixes.children.forEach((o) => { const k = o.userData.k as number; o.rotation.set(0.35 * Math.sin(t * 0.5 + k * 1.3), 0, 0.45 * Math.sin(t * 0.37 + k * 2.1)); });
  v.roda.rotation.z = t * 0.05;
}
