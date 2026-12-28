// Carro NOVO do canal (preto perolado e vermelho) no traço do Vertical, com o piloto novo sentado e o capacete EF1.
// É um modelo à parte: o carro azul (heroi em carros.ts) continua como está. A forma e as medidas vêm do carro aprovado
// (dados/modelos3d/carro/carro_preto.blend, pelo desenho/fazer.ps1); as cores, o perolado e o borrão das rodas são feitos aqui.
// Arquivos na pasta `public` do vídeo: carro_ef1/ (a pasta desenho/saida) e capacete_ef1.glb. Mesmo espaço do carro azul:
// metros, frente -z, chão y = 0. Uso: await carregarCarroEF1(); const c = carroEF1(); c.userData.rolar(metros, v, esterco).
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { staticFile } from "remotion";
import { tempoDoVideo } from "../../../comum/codigo3d/efeitos3d";
import { capaceteEF1, carregarCapaceteEF1, type CapaceteEF1 } from "./capacete_ef1";

/** Medidas do carro aprovado (metros): eixos, meia bitola, raio, comprimento em z, meia largura e altura. */
export const MEDIDAS = { frente: 1.69, tras: 1.715, bitola: 0.79, raio: 0.361, comp: [-2.881, 2.387] as [number, number], larg: 0.975, alto: 1.175 };
const RELACAO = 5.5; // graus de volante por grau de roda
const V_RODA = 2.5; // giro visto (m/s na borda): acima disso o desenho da roda serrilha, e quem conta a velocidade é o borrão
export type CarroEF1 = THREE.Group & { userData: { rolar: (metros: number, v: number, esterco: number) => void; piloto: THREE.Object3D; capacete: CapaceteEF1; halo: THREE.Object3D[] } };

let vindo: Promise<void> | null = null, cenas: { carro: THREE.Group; piloto: THREE.Group } | null = null;
const tex: Record<string, THREE.Texture> = {};
export function carregarCarroEF1(pasta = "carro_ef1"): Promise<void> {
  const u = (f: string) => staticFile(`${pasta}/${f}`), G = new GLTFLoader(), T = new THREE.TextureLoader();
  return (vindo ??= Promise.all([G.loadAsync(u("carro.glb")), G.loadAsync(u("piloto.glb")), carregarCapaceteEF1(),
    ...["corpo", "asas", "lado", "borrao", "piloto", "rede_instagram", "rede_tiktok", "rede_youtube"].map((n) => T.loadAsync(u(n + ".png")).then((t) => { t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; t.wrapS = t.wrapT = THREE.RepeatWrapping; tex[n] = t; }))])
    .then(([a, b]) => { cenas = { carro: a.scene, piloto: b.scene }; }));
}

/** Preto perolado: onde não há pintura a cor é um azul-noite que clareia para cima e na borda (cor cheia, sem cinza de sombra). */
const PEROLA = (map: boolean) => `{ float qd = 1.0 - clamp(abs(dot(normalize(vViewPosition), normal)), 0.0, 1.0), cima = clamp(inverseTransformDirection(normal, viewMatrix).y * 0.6 + 0.4, 0.0, 1.0);
  float pint = ${map ? "smoothstep(0.012, 0.05, max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)))" : "0.0"};
  vec3 per = mix(vec3(0.013, 0.0135, 0.028), vec3(0.026, 0.027, 0.060), cima); per = mix(per, vec3(0.040, 0.035, 0.105), smoothstep(0.5, 1.0, qd)); diffuseColor.rgb = mix(per, diffuseColor.rgb, pint); }`;
/** Cinto de seis pontos pintado no peito: dois tirantes vermelhos com filete branco, dos ombros à fivela; o letreiro fica por cima, inteiro. */
const CINTO = `{ float tc = dot(vL - vec3(0.0, 0.665, -0.36), vec3(0.0, -0.707, -0.707)), xc = abs(abs(vL.x) - mix(0.105, 0.045, clamp(tc / 0.34, 0.0, 1.0)));
  if (tc > -0.05 && tc < 0.36 && xc < 0.024 && vL.y > 0.34 && vFr > 0.1 && min(diffuseColor.g, diffuseColor.b) < 0.4) diffuseColor.rgb = xc < 0.018 ? vec3(0.65, 0.007, 0.010) : vec3(0.85); }`;
function tinta(chave: string, p: THREE.MeshStandardMaterialParameters, env: number, o: { cor?: string; topo?: string; vert?: boolean; u?: Record<string, { value: unknown }> } = {}) {
  const m = new THREE.MeshStandardMaterial({ ...p, envMapIntensity: env });
  if (!o.cor) return m;
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, o.u ?? {}); if (o.vert) { s.vertexShader = "varying vec3 vL; varying float vFr;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvL = position; vFr = dot(normal, vec3(0.0, 0.6, -0.8));"); } s.fragmentShader = (o.vert ? "varying vec3 vL; varying float vFr;\n" : "") + (o.topo ?? "") + s.fragmentShader.replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>\n${o.cor}`).replace("#include <lights_physical_fragment>", "#include <lights_physical_fragment>\nmaterial.specularF90 = 0.18;")
    .replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\n{ vec3 sp = reflectedLight.directSpecular; reflectedLight.directSpecular *= smoothstep(0.12, 0.8, max(sp.r, max(sp.g, sp.b))); }"); }; // brilho recortado, de desenho: o véu largo da luz de trás (que deixava o carro prata) some e fica só o risco forte
  m.customProgramCacheKey = () => "carro_ef1_" + chave;
  return m;
}

export function carroEF1(): CarroEF1 {
  if (!cenas) throw new Error("carro_ef1: chame carregarCarroEF1() antes");
  const g = new THREE.Group() as CarroEF1, borra = { value: 0 }, D = THREE.DoubleSide;
  const M: Record<string, THREE.Material> = {
    corpo: tinta("corpo", { map: tex.corpo, roughness: 0.28, side: D }, 0.3, { cor: PEROLA(true) }), asas: tinta("asas", { map: tex.asas, roughness: 0.32, side: D }, 0.28, { cor: PEROLA(true) }),
    carbono: tinta("", { color: "#3a3d50", roughness: 0.8, side: D }, 0.3), escuro: tinta("", { color: "#1c1e29", roughness: 0.95, side: D }, 0.15), metal: tinta("", { color: "#8b90a3", roughness: 0.45, side: D }, 0.6),
    cinto: tinta("", { color: "#d3131a", roughness: 0.9, side: D }, 0.2), espelho: tinta("", { color: "#9fb6e6", roughness: 0.08 }, 1.2),
    luz: tinta("", { color: "#ff2a22", emissive: "#ff1a14", emissiveIntensity: 1.3, roughness: 0.6 }, 0.2), visor: tinta("", { color: "#0d2a2c", emissive: "#23e0a0", emissiveIntensity: 0.35, roughness: 0.4 }, 0.2),
    botoes: tinta("", { color: "#ffc41e", roughness: 0.6 }, 0.3), punho: tinta("", { color: "#23242f", roughness: 0.8, side: D }, 0.25),
    pneu_banda: tinta("", { color: "#1d1e26", roughness: 1, side: D }, 0.12), aro_preto: tinta("", { color: "#474b60", roughness: 0.5, side: D }, 0.5), aro_cinza: tinta("", { color: "#9aa0b4", roughness: 0.4, side: D }, 0.7),
    pneu_lado: tinta("lado", { map: tex.lado, roughness: 0.95, side: D }, 0.12, { cor: "diffuseColor.rgb = mix(diffuseColor.rgb, texture2D(tBorra, vMapUv).rgb, borra);", topo: "uniform sampler2D tBorra; uniform float borra;\n", u: { tBorra: { value: tex.borrao }, borra } }),
    piloto: tinta("macacao", { map: tex.piloto, roughness: 0.95, side: D }, 0.2, { cor: CINTO, vert: true }), piloto_gola: tinta("", { color: "#22242f", roughness: 1, side: D }, 0.1), hans: tinta("", { color: "#1b1c25", roughness: 0.5 }, 0.5), hans_cinta: tinta("", { color: "#22242f", roughness: 1 }, 0.1), hans_filete: tinta("", { color: "#d3131a", roughness: 0.8 }, 0.2),
  };
  // as redes no halo: só a letra (o fundo da faixa é a própria tinta do halo)
  for (const n of ["instagram", "tiktok", "youtube"]) M["rede_" + n] = tinta("rede", { map: tex["rede_" + n], roughness: 0.6, transparent: true, alphaTest: 0.35, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }, 0.2);
  const veste = (raiz: THREE.Object3D) => raiz.traverse((o) => {
    const m = o as THREE.Mesh; if (!m.isMesh) return; const de = (m.material as THREE.Material).name.replace(/^des_/, "").replace(/\.\d+$/, "");
    if (!M[de]) console.error("carro_ef1: material sem tinta: " + de); m.material = M[de] ?? M.escuro; m.castShadow = !de.startsWith("rede"); m.receiveShadow = true; m.frustumCulled = false;
  });
  const carro = cenas.carro.clone(true), corpo = cenas.piloto.clone(true); veste(carro); veste(corpo); g.add(carro);
  const piloto = new THREE.Group(); piloto.name = "piloto_ef1"; piloto.add(corpo); g.add(piloto);
  const cinto = carro.getObjectByName("cinto"); if (cinto) cinto.visible = false; // o piloto tem o dele, pintado no macacão
  const cap = capaceteEF1({ cabeca: false }), enc = cap.children[0]; enc.position.set(0, 0, 0); enc.rotation.set(0, 0, 0); // o encaixe já traz a pose da cabeça
  corpo.getObjectByName("encaixe_capacete")!.add(cap);
  // rodas: giro no filho, esterço no pai; o freio dianteiro esterça com a roda
  const rodas = ["de", "dd", "te", "td"].map((n) => ({ n, raiz: carro.getObjectByName("roda_" + n)!, giro: carro.getObjectByName("giro_" + n)! })), discos: THREE.Mesh[] = [];
  const mDisco = tinta("disco", { map: tex.borrao, roughness: 0.8, transparent: true, opacity: 0, side: D, depthWrite: false }, 0.15);
  for (const r of rodas) {
    r.giro.rotation.order = "XYZ"; r.raiz.rotation.order = "YXZ"; const lado = r.n[1] === "e" ? -1 : 1, geo = new THREE.CircleGeometry(0.244, 56), uv = geo.getAttribute("uv"); for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 + (uv.getX(i) - 0.5) * (0.244 / 0.358), 0.5 + (uv.getY(i) - 0.5) * (0.244 / 0.358));
    const d = new THREE.Mesh(geo.rotateY((lado * Math.PI) / 2), mDisco); d.position.x = lado * (r.n[0] === "d" ? 0.122 : 0.158); d.receiveShadow = true; d.frustumCulled = false; d.name = "disco_borrado"; r.giro.add(d); discos.push(d);
    if (r.n[0] === "d") for (const k of ["carbono", "metal", "escuro"]) { const f = carro.getObjectByName(`${k}_freio_${r.n[1]}`); if (f) { f.position.sub(r.raiz.position); r.raiz.add(f); } }
  }
  // volante: gira com o esterço, no mesmo sentido; o corpo do piloto troca de forma (braços e luvas presos nas pegas) e a cabeça olha para a curva
  const volante = new THREE.Group(); volante.position.set(0, 0.625, -0.76); carro.add(volante);
  for (const o of [...carro.children]) if (o.name.endsWith("_volante")) { o.position.sub(volante.position); volante.add(o); }
  let braco: THREE.Mesh | null = null; corpo.traverse((o) => { if ((o as THREE.Mesh).morphTargetInfluences) braco = o as THREE.Mesh; });
  const formas = Object.entries((braco as THREE.Mesh | null)?.morphTargetDictionary ?? {}).map(([n, i]) => ({ g: Number(n.slice(1)), i }));
  const vira = (esterco: number) => {
    const lim = Math.PI / 2, a = lim * Math.tanh((esterco * RELACAO) / lim), g = (a * 180) / Math.PI; volante.rotation.z = a; // chega macio ao limite de 90 graus
    for (const f of formas) braco!.morphTargetInfluences![f.i] = Math.max(0, 1 - Math.abs(g - f.g) / 15);
    cap.rotation.set(0, a * 0.10, a * 0.05);
  };
  const rolar = (metros: number, v: number, esterco: number) => {
    const a = (Math.abs(v) > V_RODA ? V_RODA * tempoDoVideo() : metros) / MEDIDAS.raio, k = Math.max(0, Math.min(1, (Math.abs(v) - 8) / 30));
    for (const r of rodas) { r.giro.rotation.x = -(a % (Math.PI * 2)); r.raiz.rotation.y = r.n[0] === "d" ? Math.max(-0.42, Math.min(0.42, esterco)) : 0; }
    vira(esterco); borra.value = k; mDisco.opacity = k * 0.94; for (const d of discos) { d.visible = k > 0.02; (d.material as THREE.MeshStandardMaterial).opacity = k * 0.94; }
  };
  rolar(0, 0, 0);
  Object.assign(g.userData, { rolar, piloto, capacete: cap, halo: carro.children.filter((o) => o.name.startsWith("rede")) });
  return g;
}
