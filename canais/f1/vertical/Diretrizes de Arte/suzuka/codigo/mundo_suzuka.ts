// Suzuka viva, no nosso estilo (cor chapada, facetas): chão com faixas de corte, zebras, torcida que levanta quando o carro
// passa, bandeiras ao vento, cerejeiras, roda-gigante girando, balões, nuvens, serra e cidade ao fundo.
import * as THREE from "three";
import { FontLoader, type FontData } from "three/addons/loaders/FontLoader.js";
import { TextGeometry } from "three/addons/geometries/TextGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import FONTE_3D from "../../../src/comum/fontes3d/helvetiker_bold.typeface.json";
import type { Dados } from "./dados";
import { PALETA } from "./luz";

// t = tempo do vídeo; sCarro = metro do carro na volta (a torcida reage a ele); onda = (x, z, raio, ligada): o que é moderno
// afunda no chão por onde ela passa; molhado = asfalto espelhado (o alfa do quadro guarda quanto ele reflete); festa = torcida
// em pé em todo lugar; ola = metro da ola que corre na arquibancada (-1 = sem ola)
export const U = { t: { value: 0 }, sCarro: { value: 0 }, onda: { value: new THREE.Vector4(0, 0, 0, 0) }, molhado: { value: 0 }, festa: { value: 0 }, ola: { value: -1 }, fita: { value: new THREE.Vector4(0, 0, 0, 0) } };
export const CX = -60; // centro do entorno (serra, nuvens, cidade)
const acaso = (() => { let s = 1234567; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
const cor = (h: string) => new THREE.Color(h);
const srgb = (r: number, g: number, b: number) => `pow(vec3(${r.toFixed(3)}, ${g.toFixed(3)}, ${b.toFixed(3)}), vec3(2.2))`;

type Remendo = { attr?: string; vert?: string; vary?: string; frag?: string; nome: string; some?: boolean; fim?: string };
const AFUNDA = `\n{ vec3 oP = transformed;\n#ifdef USE_INSTANCING\n oP = instanceMatrix[3].xyz;\n#endif\n transformed.y -= onda.w * smoothstep(0.0, 26.0, onda.z - distance(oP.xz, onda.xy)) * 40.0; }`;
/** Material chapado com trechos de shader: `vert` mexe em `transformed`, `frag` mexe em `diffuseColor.rgb`. */
export function material(o: THREE.MeshStandardMaterialParameters, r?: Remendo) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, flatShading: true, envMapIntensity: 0.0, ...o });
  if (r) { // ruído comum a todos
    m.onBeforeCompile = (s) => {
      s.uniforms.t = U.t;
      for (const k of ["sCarro", "onda", "molhado", "ola"] as const) s.uniforms[k] = U[k];
      s.uniforms.festa_g = U.festa;
      const topo = `uniform float t, sCarro, molhado, festa_g, ola; uniform vec4 onda; ${r.vary ?? ""}\n`;
      s.vertexShader = topo + (r.attr ?? "") + s.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>\n${r.vert ?? ""}${r.some ? AFUNDA : ""}`);
      s.fragmentShader = topo + RUIDO + "\n" + s.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>\n${r.frag ?? ""}`).replace("#include <opaque_fragment>", `#include <opaque_fragment>\n${r.fim ?? ""}`);
    };
    m.customProgramCacheKey = () => r.nome + (r.some ? "_some" : "");
  }
  return m;
}
export const moderno = (o: THREE.MeshStandardMaterialParameters, nome = "moderno") => material(o, { nome, some: true });
const SD: Pick<Remendo, "attr" | "vary"> = { attr: "attribute vec2 sd;\n", vary: "varying vec2 vSd; varying vec3 vP;" };
const V_SD = "vSd = sd; vP = position;";
const RUIDO = "float r2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(r2(i),r2(i+vec2(1,0)),f.x),mix(r2(i+vec2(0,1)),r2(i+vec2(1,1)),f.x),f.y);}";
export const pinta = (g: THREE.BufferGeometry, h: string, parte = 0) => {
  const c = cor(h), n = g.getAttribute("position").count, a = new Float32Array(n * 3), q = new Float32Array(n).fill(parte);
  for (let i = 0; i < n; i++) c.toArray(a, i * 3);
  g.setAttribute("color", new THREE.BufferAttribute(a, 3));
  g.setAttribute("parte", new THREE.BufferAttribute(q, 1));
  g.deleteAttribute("uv");
  return g.index ? g.toNonIndexed() : g;
};
export const junta = (l: THREE.BufferGeometry[]) => { const g = mergeGeometries(l)!; g.computeVertexNormals(); return g; };
const T = new THREE.Object3D();
/** Instâncias repartidas em células de 200 m (só o que está no quadro é desenhado). `extra` = atributos por instância. */
function plantar(pai: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material, n: number, xz: (i: number) => [number, number], poe: (i: number, o: THREE.Object3D, c: THREE.Color) => void, sombra = true, extra: Record<string, [Float32Array, number]> = {}) {
  const cel = new Map<string, number[]>();
  for (let i = 0; i < n; i++) { const [x, z] = xz(i), k = `${Math.floor(x / 200)}_${Math.floor(z / 200)}`; (cel.get(k) ?? cel.set(k, []).get(k)!).push(i); }
  for (const ids of cel.values()) {
    const q = new THREE.BufferGeometry();
    for (const a of Object.keys(g.attributes)) q.setAttribute(a, g.getAttribute(a));
    q.setIndex(g.index);
    for (const [nome, [v, tam]] of Object.entries(extra)) { const w = new Float32Array(ids.length * tam); ids.forEach((i, j) => { for (let k = 0; k < tam; k++) w[j * tam + k] = v[i * tam + k]; }); q.setAttribute(nome, new THREE.InstancedBufferAttribute(w, tam)); }
    const im = instancias(q, m, ids.length, (j, o, c) => poe(ids[j], o, c), sombra);
    im.computeBoundingSphere(); im.boundingSphere!.radius += 6; im.frustumCulled = true;
    pai.add(im);
  }
}
function instancias(g: THREE.BufferGeometry, m: THREE.Material, n: number, poe: (i: number, o: THREE.Object3D, c: THREE.Color) => void, sombra = true) {
  const im = new THREE.InstancedMesh(g, m, n), c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    T.position.set(0, 0, 0); T.rotation.set(0, 0, 0); T.scale.setScalar(1); c.set("#ffffff");
    poe(i, T, c);
    T.updateMatrix();
    im.setMatrixAt(i, T.matrix);
    im.setColorAt(i, c);
  }
  im.castShadow = sombra;
  im.receiveShadow = true;
  im.frustumCulled = false;
  return im;
}
export const TIME = ["#17307c", "#17307c", "#ffffff", "#ffffff", "#ffcf1f", "#ffcf1f", "#e23a2e", "#ff8a1e", "#19b5a5", "#2f7de0"];

export type Vivos = {
  grupo: THREE.Group; roda: THREE.Group; gondolas: THREE.Object3D[]; baloes: THREE.Object3D[]; ceu: THREE.Mesh; letras: THREE.Group; nuvens: THREE.Mesh; mNuvens: THREE.MeshStandardMaterial; pista: THREE.MeshStandardMaterial;
  /** liga/desliga por época */ partes: Record<"barreiras" | "predios" | "arquibancadas" | "torcida" | "mastros" | "parque" | "casas", THREE.Group>; fita: THREE.Mesh;
};
let fonte3D: ReturnType<FontLoader["parse"]> | null = null;
/** Palavra em letras de pé (branca com lateral âmbar), centrada na origem; `m` por letra. */
export function letreiro(texto: string, tam = 9.4) {
  fonte3D ??= new FontLoader().parse(FONTE_3D as unknown as FontData);
  const g = new THREE.Group(), e = tam / 9.4;
  let x = 0;
  for (const l of texto) {
    if (l === " ") { x += 4 * e; continue; }
    const ge = new TextGeometry(l, { font: fonte3D, size: tam, depth: 2.6 * e, curveSegments: 5, bevelEnabled: true, bevelThickness: 0.35 * e, bevelSize: 0.3 * e, bevelSegments: 1 });
    ge.computeBoundingBox();
    const b = ge.boundingBox!; ge.translate(-b.min.x + x, 0, 0); x += b.max.x - b.min.x + 1.2 * e;
    const o = new THREE.Mesh(ge, [material({ color: "#ffffff", emissive: "#ffffff", emissiveIntensity: 0.42 }), material({ color: "#ffb80f", emissive: "#ff9d00", emissiveIntensity: 0.15 })]);
    o.castShadow = o.receiveShadow = true;
    g.add(o);
  }
  g.children.forEach((o) => ((o as THREE.Mesh).geometry.translate(-(x - 1.2 * e) / 2, 0, 0)));
  g.userData.largura = x;
  return g;
}

export function montarSuzuka(d: Dados, sol: THREE.Vector3): Vivos {
  const g = new THREE.Group();
  const novo = () => { const q = new THREE.Group(); g.add(q); return q; };
  const partes: Vivos["partes"] = { barreiras: novo(), predios: novo(), arquibancadas: novo(), torcida: novo(), mastros: novo(), parque: novo(), casas: novo() };
  const malha = (nome: string, m: THREE.Material, faz: boolean, y = 0, pai: THREE.Object3D = g) => {
    for (const ge of d.geo[nome]) {
      const o = new THREE.Mesh(ge, m);
      o.castShadow = faz; o.receiveShadow = true; o.position.y = y;
      pai.add(o);
    }
    return m as THREE.MeshStandardMaterial;
  };
  // ---------------------------------------------------------------- chão
  malha("chao", material({ vertexColors: true, flatShading: false }, { ...SD, nome: "chao", vert: V_SD, frag: `
    {
      float perto = 1.0 - smoothstep(26.0, 46.0, abs(vSd.y));
      float corte = step(0.5, fract(vSd.x / 14.0));
      vec3 a = ${srgb(0.44, 0.76, 0.27)}, b = ${srgb(0.33, 0.66, 0.24)};
      float mancha = vn(vP.xz * 0.035) * 0.6 + vn(vP.xz * 0.11) * 0.4;
      vec3 longe = mix(${srgb(0.30, 0.60, 0.25)}, ${srgb(0.50, 0.73, 0.28)}, smoothstep(0.3, 0.7, mancha));
      diffuseColor.rgb = mix(longe, mix(a, b, corte), perto);
      diffuseColor.rgb *= 0.93 + 0.14 * vn(vP.xz * 1.7);
      diffuseColor.rgb *= mix(1.0, 0.90 + 0.20 * smoothstep(0.25, 0.75, vn(vec2(vSd.x * 0.55, vSd.y * 1.6))), perto);
    }` }), false);
  malha("areia", material({ vertexColors: true, flatShading: false }, { ...SD, nome: "areia", vert: V_SD, frag: `
      diffuseColor.rgb = mix(${srgb(0.95, 0.83, 0.58)}, ${srgb(0.89, 0.75, 0.49)}, smoothstep(0.35, 0.65, fract(vSd.y * 0.55 + 0.25 * sin(vSd.x * 0.05))));` }), false);
  malha("verde", material({ color: "#4f8f5c", flatShading: false }), false, 0.004);
  malha("piso", material({ color: "#8f95a3" }), false);
  malha("agua", material({ color: "#3f86b0", roughness: 0.15, envMapIntensity: 0.9 }), false, 0.02);
  const mPista = malha("pista", material({ vertexColors: true, flatShading: false, roughness: 0.82 }, { ...SD, nome: "pista", vert: V_SD, frag: `
    {
      // asfalto liso: grafite azulado, trilho de borracha na linha ideal e fios finos ao longo da pista (é o que corre)
      float d = vSd.y;
      float trilho = exp(-pow((d - 0.8) / 0.55, 2.0)) + exp(-pow((d + 0.8) / 0.55, 2.0));
      float larga = exp(-pow(d / 3.2, 2.0));
      float fios = vn(vec2(d * 9.0, vSd.x * 0.06)) * 0.6 + vn(vec2(d * 23.0, vSd.x * 0.16)) * 0.4;
      vec3 base = mix(${srgb(0.40, 0.415, 0.45)}, ${srgb(0.33, 0.345, 0.38)}, larga);
      base *= 0.90 + 0.20 * fios;
      base *= 1.0 - 0.34 * trilho * (0.75 + 0.5 * fios);
      diffuseColor.rgb = base * mix(1.0, 0.42, molhado);
    }`, fim: "gl_FragColor.a = 1.0 - molhado * (0.30 + 0.45 * smoothstep(0.35, 0.7, vn(vP.xz * 0.16)));" }), false);
  malha("linha", new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), false, 0.012);
  malha("zebra", material({ flatShading: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }, { ...SD, nome: "zebra", vert: V_SD, frag: `
      diffuseColor.rgb = mix(${srgb(0.98, 0.97, 0.95)}, ${srgb(0.90, 0.13, 0.12)}, step(0.5, fract(vSd.x / 3.0)));` }), false, 0.008);
  malha("muro", material({}, { ...SD, nome: "muro", some: true, vert: V_SD, frag: `
      { float k = fract(vSd.x / 24.0);
        diffuseColor.rgb = k < 0.42 ? ${srgb(0.97, 0.97, 0.98)} : k < 0.5 ? ${srgb(1.0, 0.80, 0.10)} : k < 0.92 ? ${srgb(0.10, 0.22, 0.56)} : ${srgb(1.0, 0.80, 0.10)}; }` }), true, 0, partes.barreiras);
  malha("painel", material({ side: THREE.DoubleSide }, { nome: "painel", some: true, vary: "varying vec3 vP;", vert: "vP = position;", frag: `
      { float k = fract((vP.x - vP.z) * 0.045 + vP.y * 0.09); diffuseColor.rgb = k < 0.46 ? ${srgb(0.12, 0.25, 0.62)} : k < 0.52 ? vec3(0.92) : k < 0.64 ? ${srgb(1.0, 0.80, 0.10)} : k < 0.70 ? vec3(0.92) : ${srgb(0.12, 0.25, 0.62)}; }` }), true, 0, partes.predios);
  malha("metal", moderno({ vertexColors: true, roughness: 0.5 }), true, 0, partes.barreiras);
  malha("ponte", material({ vertexColors: true }, { nome: "ponte" }), true);
  malha("predio", moderno({ vertexColors: true }), true, 0, partes.predios);
  malha("arquibancada", material({}, { ...SD, nome: "arquib", some: true, vert: V_SD, frag: `
      { vec3 nf = normalize(cross(dFdx(vP), dFdy(vP))); float parede = step(abs(nf.y), 0.5); float k = fract(vSd.x / 30.0);
        vec3 painel = k < 0.55 ? ${srgb(0.12, 0.25, 0.62)} : k < 0.60 ? ${srgb(1.0, 0.80, 0.10)} : k < 0.95 ? ${srgb(0.96, 0.97, 1.0)} : ${srgb(1.0, 0.80, 0.10)};
        diffuseColor.rgb = mix(${srgb(0.74, 0.78, 0.86)}, painel, parede); }` }), true, 0, partes.arquibancadas);

  // ---------------------------------------------------------------- torcida
  const corpo = junta([
    pinta(new THREE.CylinderGeometry(0.15, 0.21, 0.5, 6).translate(0, 0.62, 0), "#ffffff", 1),
    pinta(new THREE.BoxGeometry(0.3, 0.38, 0.24).translate(0, 0.19, 0.02), "#26304a"),
    pinta(new THREE.IcosahedronGeometry(0.125, 0).translate(0, 1.01, 0), "#edbf97"),
    pinta(new THREE.ConeGeometry(0.15, 0.13, 6).translate(0, 1.11, 0), "#ffffff", 3),
    pinta(new THREE.BoxGeometry(0.07, 0.46, 0.07).translate(-0.2, 1.0, 0.02), "#edbf97", 2),
    pinta(new THREE.BoxGeometry(0.07, 0.46, 0.07).translate(0.2, 1.0, 0.02), "#edbf97", 2),
  ]);
  const N = d.torcida.length / 5;
  const est = new Float32Array(N * 3);
  const mTorcida = material({ vertexColors: true }, {
    nome: "torcida", some: true, attr: "attribute float parte; attribute vec3 est;\n", vary: "varying float vParte; varying float vBone;",
    vert: `
      vParte = parte; vBone = est.y;
      // onda de festa: quem está perto do carro levanta, pula e sobe os braços
      float dif = est.z - sCarro;
      float festa = smoothstep(-95.0, -5.0, dif) * (1.0 - smoothstep(25.0, 130.0, dif));
      festa = max(max(festa, 0.30 * step(0.72, est.y)), smoothstep(0.0, 0.4, festa_g - 0.6 * est.y));
      if (ola > -0.5) { float o = est.z - ola; festa = max(festa * 0.35, smoothstep(-26.0, -4.0, o) * (1.0 - smoothstep(2.0, 20.0, o)) * 1.25); }
      float pulo = abs(sin(t * (6.0 + est.y * 3.0) + est.x * 6.2831));
      if (parte > 1.5 && parte < 2.5) { float k = mix(0.0, 1.0, festa); transformed.y = mix(0.66 + (transformed.y - 1.0) * 0.6, transformed.y + 0.12, k); transformed.x += sign(transformed.x) * (transformed.y - 0.8) * 0.45 * k * sin(t * 9.0 + est.x * 20.0); }
      transformed.y += festa * (0.22 + 0.26 * pulo);
      transformed.x += 0.07 * sin(t * 2.4 + est.x * 6.28) * (0.4 + festa);`,
    frag: `
      vec3 camisa = vColor.rgb;
      if (vParte < 0.5) diffuseColor.rgb = pow(vec3(0.17, 0.20, 0.31), vec3(2.2));
      else if (vParte > 1.5 && vParte < 2.5) diffuseColor.rgb = pow(vec3(0.93, 0.74, 0.58), vec3(2.2));
      else if (vParte > 2.5) diffuseColor.rgb = vBone < 0.4 ? pow(vec3(0.98), vec3(2.2)) : vBone < 0.65 ? pow(vec3(1.0, 0.80, 0.12), vec3(2.2)) : pow(vec3(0.11, 0.21, 0.52), vec3(2.2));`,
  });
  for (let i = 0; i < N; i++) est.set([acaso(), acaso(), d.torcida[i * 5 + 4]], i * 3);
  plantar(partes.torcida, corpo, mTorcida, N, (i) => [d.torcida[i * 5], d.torcida[i * 5 + 2]], (i, o, c) => {
    const [x, y, z, a, s] = d.torcida.subarray(i * 5, i * 5 + 5);
    o.position.set(x, y, z); o.rotation.y = a + (acaso() - 0.5) * 0.5; o.scale.setScalar(1.02 + acaso() * 0.22);
    // blocos de cor: setores inteiros torcem pela mesma equipe
    const setor = Math.floor(s / 26) * 7 + Math.floor(y / 2.2);
    c.set(TIME[(acaso() < 0.62 ? ((setor * 13) % 10 + 10) % 10 : Math.floor(acaso() * 10))]).offsetHSL(0, 0, (acaso() - 0.5) * 0.08);
  }, false, { est: [est, 3] });

  // ---------------------------------------------------------------- bandeiras: mastros na beira da pista e nas mãos da torcida
  const pano = (l: number, a: number, h: number) => { const q = new THREE.PlaneGeometry(l, a, 12, 4).translate(l / 2, h, 0); q.deleteAttribute("normal"); q.computeVertexNormals(); return q; };
  const mPano = (nome: string, amp: number) => material({ side: THREE.DoubleSide, flatShading: true }, {
    nome, some: true, attr: "attribute float fase;\n", vary: "varying vec2 vF; varying float vFase;",
    vert: `vF = uv; vFase = fase; transformed.z += ${amp.toFixed(2)} * uv.x * sin(uv.x * 7.0 - t * 11.0 + fase * 6.28 + uv.y); transformed.y += ${(amp * 0.5).toFixed(2)} * uv.x * sin(uv.x * 5.0 - t * 8.0 + fase * 9.0) - 0.10 * uv.x;`,
    frag: `float q = fract(vFase * 7.31);
      if (q < 0.16) diffuseColor.rgb = length((vF - 0.5) * vec2(1.55, 1.0)) < 0.29 ? ${srgb(0.86, 0.08, 0.16)} : vec3(0.92);
      else if (q < 0.40) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.92), step(0.36, vF.y) * step(vF.y, 0.64));
      else if (q < 0.55) diffuseColor.rgb = mod(floor(vF.x * 6.0) + floor(vF.y * 4.0), 2.0) < 0.5 ? vec3(0.02) : vec3(0.92);`,
  });
  // sem mastro no caminho da câmera (lado direito, perto da pista, onde ela corre ao lado do carro)
  const ms = Array.from({ length: d.mastros.length / 5 }, (_, i) => d.mastros.subarray(i * 5, i * 5 + 5)).filter(([x, , z, s, lado]) => { const c = d.naLinha(s); return !(lado > 0 && s > 1200 && s < 1660 && Math.hypot(c.x - x, c.z - z) < 20); });
  const nM = ms.length, mm = (i: number) => ms[i];
  const xzM = (i: number): [number, number] => [mm(i)[0], mm(i)[2]];
  plantar(partes.mastros, new THREE.CylinderGeometry(0.05, 0.07, 7.4, 6).translate(0, 3.7, 0), moderno({ color: "#f3f5fa", roughness: 0.4 }), nM, xzM, (i, o) => { const [x, y, z] = mm(i); o.position.set(x, y - 0.3, z); });
  const gm = pano(3.0, 1.9, 6.1);
  const VENTO = -0.5;
  plantar(partes.mastros, gm, mPano("pano_mastro", 0.34), nM, xzM, (i, o, c) => { const [x, y, z] = mm(i); o.position.set(x, y - 0.3, z); o.rotation.y = VENTO + (acaso() - 0.5) * 0.3; c.set(TIME[Math.floor(acaso() * 7)]); }, true, { fase: [Float32Array.from({ length: nM }, () => acaso()), 1] });
  const maos = Array.from({ length: N }, (_, i) => i).filter(() => acaso() < 0.03);
  const gt = pano(1.35, 0.9, 2.5);
  const xzT = (i: number): [number, number] => [d.torcida[maos[i] * 5], d.torcida[maos[i] * 5 + 2]];
  const lugar = (i: number, o: THREE.Object3D) => { const q = d.torcida.subarray(maos[i] * 5, maos[i] * 5 + 5); o.position.set(q[0], q[1] + 0.3, q[2]); };
  plantar(partes.torcida, gt, mPano("pano_mao", 0.2), maos.length, xzT, (i, o, c) => { lugar(i, o); o.rotation.y = VENTO + (acaso() - 0.5) * 0.9; c.set(TIME[Math.floor(acaso() * 10)]); }, false, { fase: [Float32Array.from(maos, () => acaso()), 1] });
  plantar(partes.torcida, new THREE.CylinderGeometry(0.025, 0.025, 2.2, 5).translate(0, 1.85, 0), moderno({ color: "#e9ecf3" }), maos.length, xzT, (i, o) => lugar(i, o), false);

  // ---------------------------------------------------------------- árvores (0 larga, 1 cedro, 2 larga clara, 3 cerejeira)
  const bola = (r: number, x: number, y: number, z: number, h: string) => pinta(new THREE.IcosahedronGeometry(r, 1).scale(1, 0.82, 1).translate(x, y, z), h);
  const tronco = (r: number, a: number, h = "#6b4a36") => pinta(new THREE.CylinderGeometry(r * 0.6, r, a, 6).translate(0, a / 2, 0), h);
  const larga = (a: string, b: string, c: string) => junta([tronco(0.05, 0.4), bola(0.3, 0, 0.62, 0, a), bola(0.22, 0.2, 0.48, 0.08, b), bola(0.21, -0.18, 0.5, -0.1, b), bola(0.19, 0.03, 0.82, 0.03, c), bola(0.18, -0.05, 0.47, 0.2, a)]);
  const especies = [
    larga("#4a8a44", "#41793d", "#649f52"),
    junta([tronco(0.04, 0.25), ...[0, 1, 2, 3].map((k) => pinta(new THREE.ConeGeometry(0.25 - k * 0.048, 0.36, 8).rotateY(k).translate(0, 0.3 + k * 0.18, 0), ["#236b45", "#2a7a4c", "#328853", "#3f995c"][k]))]),
    larga("#80a84a", "#6f9745", "#97b85a"),
    larga("#e8a9c0", "#db98b0", "#f0c6d6"),
  ];
  const mArv = material({ vertexColors: true }, { nome: "arvore", vert: `
      vec3 pI = instanceMatrix[3].xyz; float bal = max(0.0, transformed.y - 0.3);
      transformed.x += bal * 0.055 * sin(t * 1.9 + pI.x * 0.31 + pI.z * 0.17 + transformed.y * 3.0); transformed.z += bal * 0.04 * sin(t * 2.6 + pI.z * 0.4);` });
  const naFrenteDasLetras = (x: number, z: number) => { const u = (x - 746) * 0.7 + (z - 221) * 0.71, v = Math.abs((x - 746) * 0.71 - (z - 221) * 0.7); return u > -8 && u < 75 && v < 36; };
  const nA = d.arvores.length / 5;
  especies.forEach((ge, e) => {
    const lista = Array.from({ length: nA }, (_, i) => i).filter((i) => d.arvores[i * 5 + 4] === e && !(e === 3 && naFrenteDasLetras(d.arvores[i * 5], d.arvores[i * 5 + 2])));
    plantar(g, ge, mArv, lista.length, (i) => [d.arvores[lista[i] * 5], d.arvores[lista[i] * 5 + 2]], (i, o, c) => {
      const [x, y, z, h] = d.arvores.subarray(lista[i] * 5, lista[i] * 5 + 5);
      o.position.set(x, y, z); o.rotation.y = acaso() * 6.28; const l = h * (e === 1 ? 1 : 0.92 + acaso() * 0.25); o.scale.set(l, h, l);
      c.setHSL(0, 0, 0.86 + acaso() * 0.14);
    });
  });

  // tufos e flores na beira da pista: é o primeiro plano que corre quando a câmera anda ao lado do carro
  const tufo = junta([0, 1, 2].map((k) => pinta(new THREE.ConeGeometry(0.07, 0.34, 3).translate(0, 0.15, 0).rotateZ((k - 1) * 0.45).rotateY(k * 2), "#ffffff")));
  plantar(g, tufo, material({ vertexColors: true }), d.tufos.length / 3, (i) => [d.tufos[i * 3], d.tufos[i * 3 + 2]], (i, o, c) => {
    o.position.set(d.tufos[i * 3], d.tufos[i * 3 + 1] - 0.03, d.tufos[i * 3 + 2]); o.rotation.y = acaso() * 6.28; o.scale.setScalar(0.7 + acaso() * 0.9);
    const k = acaso(); c.set(k < 0.62 ? "#55903f" : k < 0.76 ? "#ffffff" : k < 0.88 ? "#ffd42e" : "#ff8fbd");
  }, false);

  // ---------------------------------------------------------------- entorno: terreno, serra e cidade
  const [gx0, gz0, gp, gW, gH] = d.grade, gx1 = gx0 + gp * (gW - 1), gz1 = gz0 + gp * (gH - 1);
  const fora = new THREE.PlaneGeometry(12000, 12000, 200, 200).rotateX(-Math.PI / 2).translate(CX, 0, 0);
  const pf = fora.getAttribute("position");
  const ond = (x: number, z: number) => Math.sin(x * 0.0021 + 1) * Math.cos(z * 0.0017) * 14 + Math.sin(x * 0.0007 - z * 0.0011) * 18;
  for (let i = 0; i < pf.count; i++) {
    const x = pf.getX(i), z = pf.getZ(i), dx = Math.max(gx0 - x, x - gx1, 0), dz = Math.max(gz0 - z, z - gz1, 0), f = Math.min(1, Math.hypot(dx, dz) / 700);
    pf.setY(i, d.altura(x, z) - 2.2 + ond(x, z) * f);
  }
  g.add(new THREE.Mesh(fora, material({ color: "#6a9a4a" }, { nome: "fora", vary: "varying vec3 vP;", vert: "vP = position;", frag: `
      if (vP.x > ${(gx0 + 6).toFixed(1)} && vP.x < ${(gx1 - 6).toFixed(1)} && vP.z > ${(gz0 + 6).toFixed(1)} && vP.z < ${(gz1 - 6).toFixed(1)}) discard;
      { vec2 q = floor(vec2(vP.x * 0.8 + vP.z * 0.6, vP.z * 0.8 - vP.x * 0.6) / vec2(95.0, 62.0)); float k = r2(q);
        diffuseColor.rgb = k < 0.3 ? ${srgb(0.42, 0.66, 0.27)} : k < 0.55 ? ${srgb(0.55, 0.74, 0.33)} : k < 0.75 ? ${srgb(0.34, 0.58, 0.28)} : ${srgb(0.74, 0.76, 0.42)}; }` })));
  // miolo sem malha no modelo: um chão contínuo logo abaixo do gramado (nunca um buraco para o céu)
  const nx = Math.ceil((gx1 - gx0) / 8), nz = Math.ceil((gz1 - gz0) / 8), fundo = new THREE.PlaneGeometry(gx1 - gx0, gz1 - gz0, nx, nz).rotateX(-Math.PI / 2).translate((gx0 + gx1) / 2, 0, (gz0 + gz1) / 2), pb = fundo.getAttribute("position");
  for (let i = 0; i < pb.count; i++) {
    const x = pb.getX(i), z = pb.getZ(i); let y = 1e9, v = true;
    for (const a of [-8, -4, 0, 4, 8]) for (const b of [-8, -4, 0, 4, 8]) { y = Math.min(y, d.altura(x + a, z + b)); v = v && d.vazio(x + a, z + b); }
    pb.setY(i, y - (v ? 0.1 : 1.1));
  }
  fundo.computeVertexNormals();
  const mf = new THREE.Mesh(fundo, material({ color: "#6a9a4a", flatShading: false }, { nome: "fundo", vary: "varying vec3 vP;", vert: "vP = position;", frag: `
      { float q = vn(vP.xz * 0.02) * 0.6 + vn(vP.xz * 0.09) * 0.4; diffuseColor.rgb = mix(${srgb(0.31, 0.58, 0.25)}, ${srgb(0.50, 0.72, 0.29)}, smoothstep(0.3, 0.7, q)) * (0.94 + 0.12 * vn(vP.xz * 1.3)); }` }));
  mf.receiveShadow = true; g.add(mf);
  const casa = junta([pinta(new THREE.BoxGeometry(1, 0.7, 1).translate(0, 0.35, 0), "#f2efe9"), pinta(new THREE.CylinderGeometry(0.02, 0.78, 0.4, 4).rotateY(Math.PI / 4).translate(0, 0.9, 0), "#5c7391")]);
  partes.casas.add(instancias(casa, material({ vertexColors: true }), 2300, (i, o, c) => {
    let x = 0, z = 0;
    do { const a = acaso() * 6.283, r = 560 + acaso() ** 0.7 * 2900; x = CX + Math.cos(a) * r * 1.2; z = Math.sin(a) * r; } while (x > gx0 - 20 && x < gx1 + 20 && z > gz0 - 20 && z < gz1 + 20);
    const dx = Math.max(gx0 - x, x - gx1, 0), dz = Math.max(gz0 - z, z - gz1, 0), f = Math.min(1, Math.hypot(dx, dz) / 700), l = 10 + acaso() * 14;
    o.position.set(x, d.altura(x, z) - 3.4 + ond(x, z) * f, z); o.rotation.y = Math.floor(acaso() * 4) * 0.4; o.scale.set(l, 7 + acaso() * (i % 9 ? 5 : 26), l * (0.7 + acaso() * 0.6)); c.setHSL(0.08 + acaso() * 0.5, 0.25, 0.8 + acaso() * 0.14);
  }, false));
  for (const [raio, alt, h, sem] of [[3300, 230, "#5f9a63", 1], [4100, 450, "#5b8f8a", 5], [4900, 740, "#6f9fc2", 9]] as [number, number, string, number][]) {
    const pos: number[] = [], n = 110;
    const y = (i: number) => { const a = (i % n) / n * 6.2832; return alt * (0.42 + 0.3 * Math.sin(a * 5 + sem) + 0.2 * Math.sin(a * 11 + sem * 2) + 0.16 * Math.abs(Math.sin(a * 23 + sem * 3)) + 0.1 * (((i % n) * 7919 % 13) / 13)); };
    const p = (i: number, k: number) => { const a = i / n * 6.2832, r = raio * (1 + k * 0.17), q = k === 0 ? -90 : k === 1 ? y(i) * 0.55 : y(i); return [CX + Math.cos(a) * r, q, Math.sin(a) * r]; };
    for (let i = 0; i < n; i++) for (const k of [0, 1]) pos.push(...p(i, k), ...p(i + 1, k), ...p(i, k + 1), ...p(i + 1, k), ...p(i + 1, k + 1), ...p(i, k + 1));
    const q = new THREE.BufferGeometry(); q.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); q.computeVertexNormals();
    g.add(new THREE.Mesh(q, material({ color: h, side: THREE.DoubleSide })));
  }

  // ---------------------------------------------------------------- roda-gigante (no lugar, tamanho e giro do modelo: centro 367/18/-327,6)
  const roda = new THREE.Group(), gondolas: THREE.Object3D[] = [];
  const RR = 21.5, base = new THREE.Group();
  base.position.set(367, -7 + 25 * 1.75, -327.6); base.scale.setScalar(1.75); // 1,75x a real: licença de cartaz, para ler de longe na vertical
  base.rotation.y = -Math.atan2(27, 42) + 0.35; // um pouco mais virada para os S que a real, para ler como roda
  const branco = material({ color: "#ffffff", roughness: 0.5 }), amarelo = material({ color: "#ffc81e", roughness: 0.5 });
  const viga = (a: THREE.Vector3, b: THREE.Vector3, r: number, m: THREE.Material, pai: THREE.Object3D) => {
    const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, a.distanceTo(b), 6), m);
    o.position.copy(a).add(b).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); o.castShadow = true; pai.add(o);
  };
  for (const z of [-1.5, 1.5]) {
    for (const [r, e, m] of [[RR, 0.34, branco], [RR * 0.72, 0.2, amarelo]] as [number, number, THREE.Material][]) { const t = new THREE.Mesh(new THREE.TorusGeometry(r, e, 6, 48), m); t.position.z = z; t.castShadow = true; roda.add(t); }
    for (let k = 0; k < 16; k++) { const a = (k / 16) * 6.2832; viga(new THREE.Vector3(0, 0, z), new THREE.Vector3(Math.cos(a) * RR, Math.sin(a) * RR, z), 0.14, branco, roda); }
    for (const s of [-1, 1]) viga(new THREE.Vector3(0, 0, z * 1.9), new THREE.Vector3(s * 11, -25, z * 3), 0.55, branco, base);
  }
  viga(new THREE.Vector3(0, 0, -3), new THREE.Vector3(0, 0, 3), 1.3, amarelo, base);
  const CG = ["#e8392f", "#ff8f1f", "#ffd02a", "#38b86a", "#26a6d9", "#2a4fc0", "#8a4bd0", "#ff6fa8"];
  for (let k = 0; k < 24; k++) {
    const c = new THREE.Group();
    const m1 = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.1, 1.5, 8).translate(0, -1.9, 0), material({ color: CG[k % 8] }));
    const m2 = new THREE.Mesh(new THREE.ConeGeometry(1.6, 0.9, 8).translate(0, -0.6, 0), k % 2 ? branco : amarelo);
    const m3 = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.3, 0.5, 8).translate(0, -1.1, 0), material({ color: "#21304f" }));
    for (const x of [m1, m2, m3]) { x.castShadow = true; c.add(x); }
    const a = (k / 24) * 6.2832; c.position.set(Math.cos(a) * RR, Math.sin(a) * RR, 0); roda.add(c); gondolas.push(c);
  }
  base.add(roda); partes.parque.add(base);

  // ---------------------------------------------------------------- balões, helicóptero, nuvens, céu
  const baloes = [[250, 74, -150, 1.0, "#ffcc1f", "#1b358c"], [560, 118, -380, 1.25, "#e8392f", "#ffffff"], [40, 120, -420, 1.3, "#1b358c", "#ffffff"], [150, 60, -620, 1.1, "#ff8f1f", "#ffd45a"]].map(([x, y, z, e, a, b]) => {
    const o = new THREE.Group();
    const ge = new THREE.LatheGeometry([[0.05, -8.4], [1.2, -8], [3.4, -5], [6, -0.5], [6.6, 2.4], [5.6, 5.2], [3.2, 7.2], [0.01, 7.9]].map(([u, v]) => new THREE.Vector2(u, v)), 16).toNonIndexed();
    const n = ge.getAttribute("position").count, cs = new Float32Array(n * 3), p = ge.getAttribute("position");
    for (let i = 0; i < n; i += 3) { const an = Math.atan2(p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2), p.getX(i) + p.getX(i + 1) + p.getX(i + 2)); const c = cor((Math.floor((an + 7) / 6.2832 * 8) % 2 ? a : b) as string); for (let k = 0; k < 3; k++) c.toArray(cs, (i + k) * 3); }
    ge.setAttribute("color", new THREE.BufferAttribute(cs, 3));
    const cesto = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.3, 1.7), material({ color: "#8a5a34" })); cesto.position.y = -11;
    o.add(new THREE.Mesh(ge, material({ vertexColors: true, side: THREE.DoubleSide })), cesto);
    for (const [u, v] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) viga(new THREE.Vector3(u * 0.8, -10.4, v * 0.8), new THREE.Vector3(u * 1.0, -7.8, v * 1.0), 0.05, branco, o);
    o.position.set(x as number, y as number, z as number); o.scale.setScalar(e as number); o.userData.y = y; partes.parque.add(o);
    return o;
  });
  const nuv: THREE.BufferGeometry[] = [];
  for (let k = 0; k < 34; k++) {
    const a = acaso() * 6.283, r = 1900 + acaso() * 1700, y = 420 + acaso() * 620, e = 60 + acaso() * 95;
    for (let j = 0; j < 6; j++) nuv.push(new THREE.IcosahedronGeometry(e * (0.55 + acaso() * 0.6), 1).scale(1.5, 0.55, 1).translate(CX + Math.cos(a) * r + (j - 2.5) * e * 0.85 * -Math.sin(a), y + acaso() * e * 0.32, Math.sin(a) * r + (j - 2.5) * e * 0.85 * Math.cos(a)));
  }
  const mn = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 1, flatShading: true, emissive: "#b9d3f5", emissiveIntensity: 0.62, envMapIntensity: 0 });
  const nuvens = new THREE.Mesh(mergeGeometries(nuv)!, mn); g.add(nuvens);
  const ceu = new THREE.Mesh(new THREE.SphereGeometry(8000, 48, 32), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { sol: { value: sol }, a: { value: cor(PALETA.zenite) }, b: { value: cor(PALETA.meio) }, c: { value: cor(PALETA.horizonte) }, s: { value: cor(PALETA.sol) } },
    vertexShader: "varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `varying vec3 d; uniform vec3 sol, a, b, c, s; void main(){ vec3 n = normalize(d); float h = max(n.y, 0.0); float k = max(dot(n, sol), 0.0);
      vec3 o = mix(c, b, smoothstep(0.0, 0.17, h)); o = mix(o, a, smoothstep(0.12, 0.62, h)); o += s * (pow(k, 6.0) * 0.28 + pow(k, 60.0) * 0.6 + smoothstep(0.9993, 0.9996, k) * 9.0); gl_FragColor = vec4(o, 1.0); }`,
  }));
  ceu.frustumCulled = false; ceu.renderOrder = -10;
  g.add(ceu);

  // ---------------------------------------------------------------- SUZUKA em letras de pé no gramado do miolo (o carro passa por trás delas)
  const letras = letreiro("SUZUKA");
  g.add(letras);

  // ---------------------------------------------------------------- fita: o traçado aceso por cima do asfalto, desenhado de `fita.x` a `fita.y` metros
  const pf_: number[] = [], mf_: number[] = [], if_: number[] = [], nF = Math.round(d.volta / 4);
  for (let i = 0; i <= nF; i++) { const s = (i / nF) * d.volta; for (const l of [-1, 1]) { const p = d.em(s, 0), q = d.naLinha(s); pf_.push(p.x, p.y, p.z); mf_.push(s, -q.tz * l, q.tx * l); } if (i) { const k = i * 2; if_.push(k - 2, k, k - 1, k - 1, k, k + 1); } }
  const gf = new THREE.BufferGeometry(); gf.setAttribute("position", new THREE.Float32BufferAttribute(pf_, 3)); gf.setAttribute("m", new THREE.Float32BufferAttribute(mf_, 3)); gf.setIndex(if_);
  const fita = new THREE.Mesh(gf, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { f: U.fita, cor: { value: cor("#ffc21a") } },
    vertexShader: "attribute vec3 m; varying float s; uniform vec4 f; void main(){ s = m.x; gl_Position = projectionMatrix * viewMatrix * vec4(position + vec3(m.y * f.z, f.w, m.z * f.z), 1.0); }",
    fragmentShader: "varying float s; uniform vec4 f; uniform vec3 cor; void main(){ if (s < f.x || s > f.y) discard; float p = exp(-(f.y - s) / 60.0) * step(f.y, 5760.0); gl_FragColor = vec4(mix(cor * 1.5, vec3(3.2, 3.0, 2.4), p), 1.0); }" }));
  fita.visible = false; fita.frustumCulled = false; g.add(fita);
  return { grupo: g, roda, gondolas, baloes, ceu, letras, nuvens, mNuvens: mn, pista: mPista, partes, fita };
}
