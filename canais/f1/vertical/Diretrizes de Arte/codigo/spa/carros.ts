// Os carros do filme: o nosso (atual) com luz própria de contorno, o carro de testes dos anos 60 e o F1 genérico do fim dos anos 80.
// Todos no mesmo espaço (frente -z, chão y = 0) e com o mesmo "traje" de shader: contorno de luz na própria pintura, corte
// (um carro vira outro ao longo do comprimento) e fantasma (trama que some na média dos subquadros).
import * as THREE from "three";
import { carro, casco } from "../../../../comum/codigo3d/Carro3D";
import { estercar, rolarRodas, rodasRapidas } from "../../../../comum/codigo3d/efeitos3d";
import { poePilotoNoCarro } from "../../../../comum/codigo3d/freio_cena";
import type { Mundo } from "../../../../comum/codigo3d/mundo";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Dados } from "./dados";
import { pessoa3D, type Pessoa } from "../../../src/comum/corpo";
import { capacete3D, type Capacete } from "../../../src/comum/capacete";

export const SEMENTE = { value: 0 }; // subquadro / total: espalha a trama do fantasma
export type Traje = { inv: { value: THREE.Matrix4 }; corte: { value: THREE.Vector2 }; fantasma: { value: number }; luz: { value: number }; preenche: { value: number }; corLuz: { value: THREE.Color }; corFantasma: { value: THREE.Color } };
export type Ficha = { g: THREE.Group; u: Traje; frente: number; tras: number; bitola: number; raio: number; moderno: boolean; giram: THREE.Object3D[]; dianteiras: THREE.Object3D[]; uP?: Traje; volante?: THREE.Object3D; comp: [number, number]; larg: number; alto: number; piloto?: THREE.Object3D; dono?: Pessoa; casco?: Capacete; halo?: THREE.Object3D };

const novoTraje = (luz: number, preenche: number): Traje => ({ inv: { value: new THREE.Matrix4() }, corte: { value: new THREE.Vector2(0, 0) }, fantasma: { value: 0 }, luz: { value: luz }, preenche: { value: preenche }, corLuz: { value: new THREE.Color("#fff3dc") }, corFantasma: { value: new THREE.Color("#ffe2a8") } });

function vestir(car: THREE.Object3D, u: Traje, fora: Set<THREE.Object3D> = new Set()) {
  const feitos = new Map<THREE.Material, THREE.Material>();
  const veste = (m: THREE.Material) => {
    if (feitos.has(m)) return feitos.get(m)!;
    const n = m.clone(), antes = m.onBeforeCompile.bind(m), chave = m.customProgramCacheKey?.bind(m), padrao = n instanceof THREE.MeshStandardMaterial;
    const temChave = Object.prototype.hasOwnProperty.call(m, "customProgramCacheKey");
    n.onBeforeCompile = (s, r) => {
      antes(s, r);
      Object.assign(s.uniforms, { cInv: u.inv, corte: u.corte, fantasma: u.fantasma, luzC: u.luz, preenche: u.preenche, corLuz: u.corLuz, corF: u.corFantasma, semente: SEMENTE });
      s.vertexShader = "uniform mat4 cInv; varying vec3 vCarro; varying vec3 vOlho;\n" + s.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\n{ vec4 wM = modelMatrix * vec4(transformed, 1.0); vCarro = (cInv * wM).xyz; vOlho = cameraPosition - wM.xyz; }");
      s.fragmentShader = "uniform vec2 corte; uniform float fantasma, luzC, preenche, semente; uniform vec3 corLuz, corF; varying vec3 vCarro; varying vec3 vOlho;\n" + s.fragmentShader
        .replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>
          if (corte.y != 0.0 && (vCarro.z - corte.x) * corte.y > 0.0) discard;`)
        .replace("#include <opaque_fragment>", `${padrao ? `
          { vec3 nC = normalize(cross(dFdx(vCarro), dFdy(vCarro))); float qC = 1.0 - clamp(abs(dot(normalize(vViewPosition), normal)), 0.0, 1.0);
            float altoN = 0.35 + 0.65 * clamp(inverseTransformDirection(normal, viewMatrix).y * 0.7 + 0.45, 0.0, 1.0);
            outgoingLight += corLuz * luzC * pow(qC, 3.4) * altoN + diffuseColor.rgb * preenche;
            if (corte.y != 0.0) outgoingLight += vec3(4.0, 2.6, 1.0) * exp(-abs(vCarro.z - corte.x) * 22.0);
            if (fantasma > 0.0) {
              float gC = fract(fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) + semente);
              if (gC > fantasma * (0.55 + 0.45 * pow(qC, 1.2))) discard;
              outgoingLight = mix(outgoingLight, corF * (0.6 + 1.6 * qC) + outgoingLight * 0.45, 0.72);
            } }` : "if (fantasma > 0.05) discard;"}
          #include <opaque_fragment>`);
    };
    n.customProgramCacheKey = () => "traje_" + (padrao ? "p_" : "b_") + (temChave ? chave!() : "");
    feitos.set(m, n);
    return n;
  };
  car.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && !fora.has(m)) m.material = Array.isArray(m.material) ? m.material.map(veste) : veste(m.material); });
}

/** Carro atual genérico (o nosso modelo). Pintura do canal: azul, branco e amarelo; `dupla` = o segundo carro, claro. */
export function heroi(cena: THREE.Scene, cam: THREE.PerspectiveCamera, r: THREE.WebGLRenderer, dupla = false): Ficha {
  const car = carro(dupla ? { base: "#eef0f4", clara: "#ffffff", escura: "#1b2a55", faixa: "#17307c", acento: "#ffc814" } : { base: "#1f4cc4", clara: "#4a86f8", escura: "#10256c", faixa: "#ffffff", acento: "#ffc814" });
  const antes = new Set(cena.children);
  cena.add(car);
  poePilotoNoCarro({ cena, cam, r } as unknown as Mundo, car, 0, { chave: dupla ? "piloto:2" : "piloto:1", cores: { macacao: "#1d3f9e", capacete: dupla ? "#ffffff" : "#ffc814", detalhe: "#ffffff", faixa: dupla ? "#ffc814" : "#ffffff" } });
  for (const o of [...cena.children]) if (o !== car && !antes.has(o)) car.attach(o);
  // piloto novo (malha única, macacão com cinto) e capacete de verdade no lugar dos simples: copia a pose que a biblioteca calculou
  let velho: THREE.Object3D | null = null; car.traverse((o) => { if (!velho && o.userData.juntas) velho = o; });
  const dono = pessoa3D({ roupa: "macacao", base: "#1d3f9e", faixa: "#ffc814", detalhe: "#ffffff", semCabeca: true }), casco = capacete3D(dupla ? { base: "#ffffff", faixa: "#ffc814", escuro: "#d8362f" } : {});
  { const v = velho as unknown as THREE.Object3D, a = v.userData.juntas as Record<string, THREE.Object3D>, b = dono.userData.juntas; car.add(dono); dono.position.copy(v.position); dono.quaternion.copy(v.quaternion); dono.scale.copy(v.scale);
    for (const k of Object.keys(b)) { b[k].quaternion.copy(a[k].quaternion); if (k.startsWith("ombro")) b[k].position.x = a[k].position.x; } b.raiz.position.copy(a.raiz.position); casco.position.set(0, 0.018, 0); b.pescoco.add(casco); v.visible = false; v.traverse((o) => { o.visible = false; }); for (const l of ["E", "D"]) dono.userData.maos[l].visible = false; dono.userData.ajuste.cinto.value = 1; }
  // o briefing deste vídeo não quer marca na tela: saem o letreiro dos flancos dos pneus e o nome no volante
  car.traverse((o) => {
    if (o.name === "lateral_pneu") o.visible = false;
    const img = ((o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined)?.map?.image as { width: number; height: number } | undefined;
    if (img && img.width === 1024 && img.height <= 160) o.visible = false;
  });
  rodasRapidas(car, 40); // cria os discos borrados já aqui (o traje cobre tudo)
  car.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    m.castShadow = m.receiveShadow = true;
    m.frustumCulled = false;
    for (const x of Array.isArray(m.material) ? m.material : [m.material]) if (x instanceof THREE.MeshStandardMaterial) { x.envMapIntensity = x.roughness < 0.45 ? 0.7 : 0.25; x.roughness = x.roughness >= 0.45 ? 1 : Math.min(x.roughness, 0.22); }
  });
  // pintura: flechas na lateral e na tampa, ponta do bico (no shader: borda nítida, sem serrilhado)
  const pintar = (peca: string, corpo: string) => car.traverse((g) => g.userData.peca === peca && g.traverse((o) => {
    const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
    if (!m?.vertexColors) return;
    m.onBeforeCompile = (x) => {
      x.vertexShader = "varying vec3 vL;\n" + x.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvL = position;");
      x.fragmentShader = "varying vec3 vL;\n" + x.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>\n{ vec3 branco = ${dupla ? "vec3(0.012, 0.035, 0.22)" : "vec3(0.80)"}, amarelo = vec3(1.0, 0.57, 0.005); ${corpo} }`);
    };
    m.customProgramCacheKey = () => "pintura_" + peca + dupla;
  }));
  const flecha = "float u = vL.z - 0.22 + (vL.y - 0.4) * 1.3; if (vL.y > 0.24 && u > 0.0 && u < 0.64) diffuseColor.rgb = u < 0.2 ? branco : amarelo;";
  for (const l of ["sidepod_esquerda", "sidepod_direita"]) pintar(l, flecha);
  // casca e tampa repintadas no shader: a faixa do meio e a barriga escura saem com borda nítida (antes, dentes por vértice)
  const L3 = (h: string) => { const c = new THREE.Color(h); return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`; }, tinta = dupla ? ["#eef0f4", "#ffffff", "#1b2a55"] : ["#1f4cc4", "#3f78ee", "#10256c"];
  const chapa = `vec3 pn = mix(${L3(tinta[0])}, ${L3(tinta[1])}, clamp((vL.y - 0.42) * 0.9, 0.0, 0.6)); if (vL.y < 0.2) pn = ${L3(tinta[2])}; if (abs(vL.x) < 0.055 + max(0.0, -vL.z) * 0.004 && vL.y > 0.3) pn = branco;`;
  pintar("tampa_do_motor", chapa + " if (diffuseColor.r + diffuseColor.g + diffuseColor.b > 0.04) diffuseColor.rgb = pn; " + "if (vL.y > 0.24 && vL.z > 0.95 + (0.75 - vL.y) * 0.9) diffuseColor.rgb = amarelo; else if (vL.y > 0.24 && vL.z > 0.78 + (0.75 - vL.y) * 0.9) diffuseColor.rgb = branco;");
  pintar("monocoque", chapa + " { float ec = pow(vL.x / 0.235, 2.0) + pow((vL.z + 0.34) / 0.42, 2.0); if (ec > 1.0) diffuseColor.rgb = pn; } if (vL.z < -2.22) diffuseColor.rgb = amarelo; else if (vL.z < -2.02) diffuseColor.rgb = branco;");
  const u = novoTraje(0.34, 0.10);
  // o piloto (corpo, capacete, luvas) tem traje próprio: continua inteiro quando a carroceria vira fantasma
  const uP = novoTraje(0.2, 0.06); uP.inv = u.inv; const dele = new Set<THREE.Object3D>(); dono.traverse((o) => dele.add(o)); const vol = (velho as unknown as THREE.Object3D).userData.volante as THREE.Object3D | null; if (vol) { vestir(vol, uP); vol.traverse((q) => dele.add(q)); } else car.traverse((o) => { if (o.name === "mao_E" || o.name === "mao_D") { vestir(o, uP); o.traverse((q) => dele.add(q)); } }); vestir(dono, uP); vestir(car, u, dele);
  return { g: car, u, uP, frente: 1.55, tras: 1.85, bitola: 0.8, raio: 0.36, moderno: true, giram: [], dianteiras: [], comp: [-2.78, 2.75], larg: 0.95, alto: 1.05, dono, casco, halo: car.children.find((o) => o.userData.peca === "halo") };
}

// ---------------------------------------------------------------- peças simples com cor por vértice (juntadas: cada carro de época = casca + escuro + 4 rodas)
type Cor = string | ((x: number, y: number, z: number) => string);
const pronta = (g: THREE.BufferGeometry, cor: Cor) => {
  const q = g.index ? g.toNonIndexed() : g, p = q.getAttribute("position"), n = p.count, a = new Float32Array(n * 3), c = new THREE.Color();
  for (let i = 0; i < n; i++) c.set(typeof cor === "string" ? cor : cor(p.getX(i), p.getY(i), p.getZ(i))).toArray(a, i * 3);
  const s = new THREE.BufferGeometry();
  s.setAttribute("position", p); s.setAttribute("normal", q.getAttribute("normal")); s.setAttribute("color", new THREE.BufferAttribute(a, 3));
  return s;
};
const cx = (l: number, a: number, c: number, x: number, y: number, z: number, cor: Cor, rx = 0) => pronta(new THREE.BoxGeometry(l, a, c).rotateX(rx).translate(x, y, z), cor);
const tubo = (a: [number, number, number], b: [number, number, number], r: number, cor: Cor, r2 = r) => {
  const u = new THREE.Vector3(...a), v = new THREE.Vector3(...b), g = new THREE.CylinderGeometry(r2, r, u.distanceTo(v), 10);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.clone().sub(u).normalize())); const m = u.add(v).multiplyScalar(0.5); g.translate(m.x, m.y, m.z);
  return pronta(g, cor);
};
const casca = (sec: [number, number, number, number][], cor: (x: number, y: number, z: number) => string, dx = 0, curva = 0.72, cava?: Parameters<typeof casco>[6]) => {
  const c = new THREE.Color(), m = casco(sec, (x, y, z) => c.clone().set(cor(x, y, z)), dx, 40, 64, curva, cava), g = m.geometry.toNonIndexed();
  const s = new THREE.BufferGeometry(); for (const a of ["position", "normal", "color"]) s.setAttribute(a, g.getAttribute(a));
  return s;
};
/** Pneu de torno com aro fundo e raios (eixo em x). */
function rodaEpoca(R: number, L: number, aro: number, raios: number, corAro: string, faixa?: string) {
  const l = L / 2, perfil = [[aro, -l * 0.86], [R * 0.93, -l], [R, -l * 0.8], [R, l * 0.8], [R * 0.93, l], [aro, l * 0.86]].map(([r, y]) => new THREE.Vector2(r, y));
  const p: THREE.BufferGeometry[] = [pronta(new THREE.LatheGeometry(perfil, 40).rotateZ(Math.PI / 2), "#17181c")];
  p.push(pronta(new THREE.LatheGeometry([[aro, -l * 0.86], [aro * 0.9, -l * 0.5], [aro * 0.9, l * 0.5], [aro, l * 0.86]].map(([r, y]) => new THREE.Vector2(r, y)).reverse(), 32).rotateZ(Math.PI / 2), corAro));
  for (const s of [-1, 1]) {
    p.push(pronta(new THREE.CircleGeometry(aro * 0.92, 28).rotateY(s * Math.PI / 2).translate(s * l * 0.28, 0, 0), "#24262c"));
    for (let k = 0; k < raios; k++) p.push(pronta(new THREE.BoxGeometry(0.02, aro * 0.86, aro * 0.17).translate(s * l * 0.42, aro * 0.45, 0).rotateX((k / raios) * Math.PI * 2), corAro));
    p.push(pronta(new THREE.CylinderGeometry(aro * 0.22, aro * 0.26, 0.05, 14).rotateZ(Math.PI / 2).translate(s * l * 0.5, 0, 0), corAro));
    if (faixa) p.push(pronta(new THREE.RingGeometry(R * 0.80, R * 0.845, 40).rotateY(s * Math.PI / 2).translate(s * (l + 0.002), 0, 0), faixa));
  }
  return mergeGeometries(p)!;
}
const capaceteG = (y: number, z: number, cor: string, faixa: string, viseira = "#12151c") => {
  const g = new THREE.SphereGeometry(0.135, 28, 20); g.scale(1, 1.06, 1.14);
  return pronta(g.toNonIndexed(), (x, h, w) => (h > -0.005 && h < 0.062 && w < -0.015 ? viseira : Math.abs(h - 0.088) < 0.018 || Math.abs(h + 0.055) < 0.014 ? faixa : cor)).translate(0, y, z);
};
function montar(brilho: THREE.BufferGeometry[], fosco: THREE.BufferGeometry[], rodas: [THREE.BufferGeometry, number, number, number][], f: Omit<Ficha, "g" | "u" | "giram" | "dianteiras" | "moderno">, luz: number, dono: THREE.BufferGeometry[] = []): Ficha {
  const g = new THREE.Group(), giram: THREE.Object3D[] = [], dianteiras: THREE.Object3D[] = [];
  const mB = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.26, metalness: 0.05, envMapIntensity: 0.95, side: THREE.DoubleSide }), mF = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, envMapIntensity: 0.3, side: THREE.DoubleSide });
  g.add(new THREE.Mesh(mergeGeometries(brilho)!, mB), new THREE.Mesh(mergeGeometries(fosco)!, mF));
  const piloto = dono.length ? new THREE.Mesh(mergeGeometries(dono)!, mB) : undefined; if (piloto) g.add(piloto);
  for (const [ge, x, y, z] of rodas) { const o = new THREE.Mesh(ge, mF); o.rotation.order = "YXZ"; o.position.set(x, y, z); g.add(o); giram.push(o); if (z < 0) dianteiras.push(o); }
  g.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; } });
  const u = novoTraje(luz, 0.09);
  vestir(g, u);
  return { g, u, giram, dianteiras, moderno: false, piloto, ...f };
}

export type Tinta = { base: string; faixa: string; escura: string; capacete: string; capFaixa: string; asa?: string };
/** F1 genérico do fim dos anos 80: bico baixo, asas largas, pneu traseiro gordo, laterais compridas, cockpit aberto. */
export function carroAnos80(p: Tinta): Ficha {
  const corpo = (x: number, y: number, z: number) => (y < 0.16 ? p.escura : Math.abs(x) < 0.075 && y > 0.3 && z < -0.55 ? p.faixa : z > 1.15 - (y - 0.4) * 1.2 ? p.faixa : p.base);
  const lado = (_x: number, y: number, z: number) => (y < 0.15 ? p.escura : z + (y - 0.3) * 1.1 > 0.62 ? p.faixa : p.base), asa = p.asa ?? p.base, preto = "#16181d";
  const b = [
    casca([[-2.32, 0.07, 0.25, 0.15], [-2.1, 0.13, 0.31, 0.12], [-1.5, 0.2, 0.42, 0.08], [-0.9, 0.27, 0.55, 0.07], [-0.5, 0.31, 0.61, 0.07], [0.1, 0.33, 0.64, 0.07], [0.45, 0.31, 0.64, 0.07], [1.1, 0.21, 0.56, 0.08], [1.75, 0.13, 0.44, 0.14], [2.0, 0.08, 0.38, 0.2]], corpo, 0, 0.66, { z: -0.12, meio: 0.44, larg: 0.25, fundo: 0.2, cor: new THREE.Color("#20232b") }),
    casca([[0.2, 0.06, 0.86, 0.58], [0.3, 0.12, 0.99, 0.55], [0.55, 0.14, 0.97, 0.5], [1.1, 0.11, 0.78, 0.46], [1.7, 0.04, 0.5, 0.4]], corpo),
    cx(1.5, 0.03, 0.34, 0, 0.12, -2.28, asa, -0.05), cx(1.5, 0.025, 0.15, 0, 0.2, -2.05, p.faixa, -0.3),
    cx(1.0, 0.035, 0.34, 0, 0.86, 1.98, asa, -0.16), cx(1.0, 0.03, 0.2, 0, 0.98, 2.2, p.faixa, -0.42),
  ];
  const f = [cx(1.36, 0.03, 2.5, 0, 0.075, 0.35, "#1d1f25"), cx(0.3, 0.24, 0.55, 0, 0.32, 1.75, "#3a3d45"), cx(0.08, 0.45, 0.14, 0, 0.62, 2.0, preto),
    cx(0.24, 0.09, 0.03, 0, 0.6, -0.42, preto, 0.3), pronta(new THREE.CircleGeometry(0.075, 20).rotateY(Math.PI).scale(1, 1.1, 1).translate(0, 0.87, 0.235), "#08090c"),
    cx(0.36, 0.09, 0.02, 0, 0.67, -0.56, "#4c5a6e", -0.5)];
  for (const s of [-1, 1]) {
    b.push(casca([[-0.42, 0.1, 0.45, 0.2], [-0.3, 0.3, 0.49, 0.1], [0.2, 0.34, 0.5, 0.08], [0.9, 0.3, 0.46, 0.08], [1.3, 0.14, 0.38, 0.12]], lado, s * 0.44, 0.4));
    b.push(cx(0.025, 0.23, 0.56, s * 0.755, 0.17, -2.18, p.base), cx(0.025, 0.52, 0.66, s * 0.505, 0.79, 2.05, p.base));
    f.push(cx(0.5, 0.26, 0.02, s * 0.46, 0.32, -0.405, "#0b0c10"), cx(0.13, 0.07, 0.05, s * 0.5, 0.7, -0.5, p.base), tubo([s * 0.3, 0.56, -0.45], [s * 0.48, 0.69, -0.5], 0.012, preto));
    for (const [y, z, w] of [[0.24, -1.62, -1.45], [0.24, -1.2, -1.45], [0.42, -1.6, -1.45], [0.42, -1.25, -1.45]]) f.push(tubo([s * 0.14, y, z], [s * 0.72, y - 0.02, w], 0.014, preto));
    for (const [y, z] of [[0.24, 1.15], [0.24, 1.6], [0.44, 1.2], [0.44, 1.58]]) f.push(tubo([s * 0.12, y, z], [s * 0.62, y - 0.02, 1.38], 0.016, preto));
  }
  const rd = rodaEpoca(0.33, 0.3, 0.19, 8, "#c9ced8", "#e8c33a"), rt = rodaEpoca(0.34, 0.44, 0.19, 8, "#c9ced8", "#e8c33a");
  return montar(b, f, [[rd, -0.82, 0.33, -1.45], [rd, 0.82, 0.33, -1.45], [rt, -0.79, 0.34, 1.38], [rt, 0.79, 0.34, 1.38]], { frente: 1.45, tras: 1.38, bitola: 0.8, raio: 0.33, comp: [-2.46, 2.4], larg: 1.02, alto: 1.05 }, 0.6, [capaceteG(0.77, -0.06, p.capacete, p.capFaixa), pronta(new THREE.SphereGeometry(1, 16, 10).scale(0.2, 0.09, 0.2).translate(0, 0.6, -0.02), "#2a3f86")]);
}

/** Carro de testes do começo dos anos 60: charuto, rodas finas e altas, piloto exposto, escapes compridos. Sem marca. */
export function carroAnos60(): Ficha {
  const base = "#efe6cf", faixa = "#2f5a4a";
  const cor = (x: number, y: number, z: number) => (Math.abs(x) < 0.07 && y > 0.4 ? faixa : z < -1.86 ? faixa : base);
  const b = [casca([[-2.02, 0.07, 0.46, 0.34], [-1.86, 0.17, 0.53, 0.25], [-1.3, 0.26, 0.6, 0.17], [-0.5, 0.33, 0.68, 0.14], [0.35, 0.34, 0.72, 0.14], [0.95, 0.31, 0.72, 0.15], [1.5, 0.23, 0.63, 0.22], [1.86, 0.1, 0.5, 0.33]], cor, 0, 0.92, { z: 0.02, meio: 0.46, larg: 0.25, fundo: 0.24, cor: new THREE.Color("#4b3a2c") }), capaceteG(0.98, 0.2, "#f7f5ee", "#2f5a4a", "#d9b48f")];
  const f = [pronta(new THREE.CircleGeometry(0.1, 20).rotateY(Math.PI).scale(1, 0.7, 1).translate(0, 0.4, -2.03), "#101116"), pronta(new THREE.SphereGeometry(1, 16, 12).scale(0.2, 0.24, 0.17).translate(0, 0.68, 0.24), "#f2efe6"), cx(0.4, 0.13, 0.015, 0, 0.77, -0.36, "#9fb3bd", -0.6),
    tubo([-0.17, 0.66, 0.5], [-0.17, 0.98, 0.52], 0.018, "#c8ccd4"), tubo([0.17, 0.66, 0.5], [0.17, 0.98, 0.52], 0.018, "#c8ccd4"), tubo([-0.17, 0.98, 0.52], [0.17, 0.98, 0.52], 0.018, "#c8ccd4"), pronta(new THREE.TorusGeometry(0.15, 0.014, 8, 24).rotateX(-0.35).translate(0, 0.76, -0.16), "#3a2a1e")];
  for (const s of [-1, 1]) {
    f.push(tubo([s * 0.24, 0.5, 0.9], [s * 0.26, 0.46, 2.35], 0.04, "#c3c7cf", 0.055), tubo([s * 0.14, 0.72, 0.05], [s * 0.1, 0.77, -0.16], 0.035, "#f2efe6"));
    for (const [y, z, w, xr] of [[0.28, -1.4, -1.2, 0.6], [0.28, -0.98, -1.2, 0.6], [0.5, -1.36, -1.2, 0.6], [0.5, -1.0, -1.2, 0.6], [0.28, 1.0, 1.2, 0.58], [0.28, 1.44, 1.2, 0.58], [0.5, 1.04, 1.2, 0.58], [0.5, 1.4, 1.2, 0.58]]) f.push(tubo([s * 0.2, y, z], [s * xr, y - 0.01, w], 0.014, "#5a5f69"));
  }
  const rd = rodaEpoca(0.33, 0.16, 0.215, 12, "#d8dbe2"), rt = rodaEpoca(0.345, 0.2, 0.215, 12, "#d8dbe2");
  return montar(b, f, [[rd, -0.68, 0.33, -1.2], [rd, 0.68, 0.33, -1.2], [rt, -0.68, 0.345, 1.2], [rt, 0.68, 0.345, 1.2]], { frente: 1.2, tras: 1.2, bitola: 0.68, raio: 0.335, comp: [-2.05, 2.36], larg: 0.8, alto: 1.13 }, 0.5);
}

const oculos = (y: number, z: number, touca: string, cachecol: string): THREE.BufferGeometry[] => { // cabeça de época: touca, óculos, rosto liso; pescoço curto e ombros
  const g = new THREE.SphereGeometry(0.115, 28, 20); g.scale(1, 1.14, 1.12);
  return [pronta(g.toNonIndexed(), (_x, h, w) => (h > 0.0 && h < 0.05 && w < -0.05 ? "#2a2f38" : h > -0.02 && h < 0.065 && w < 0.02 ? "#7a5636" : w > -0.045 || h > 0.05 ? touca : "#e0ac84")).translate(0, y, z),
    pronta(new THREE.SphereGeometry(1, 18, 12).scale(0.215, 0.13, 0.15).translate(0, y - 0.235, z + 0.04), "#e9e4d6"), pronta(new THREE.CylinderGeometry(0.06, 0.085, 0.1, 14).translate(0, y - 0.135, z + 0.02), cachecol)];
};
/** Grande Prêmio de 1950, genérico: motor na frente, capô comprido com grade oval, piloto sentado atrás, rodas raiadas altas. Sem número nem marca. */
export function carroAnos50(base = "#a83226", faixa = "#efe6cf"): Ficha {
  const cor = (x: number, y: number, z: number) => (z < -1.88 ? faixa : Math.abs(x) < 0.05 && y > 0.6 && z < 0.2 ? faixa : base), preto = "#16181d";
  const b = [casca([[-2.06, 0.2, 0.66, 0.36], [-1.96, 0.27, 0.72, 0.28], [-1.3, 0.33, 0.80, 0.2], [-0.4, 0.37, 0.86, 0.17], [0.3, 0.40, 0.91, 0.16], [0.9, 0.39, 0.93, 0.16], [1.45, 0.31, 0.88, 0.2], [1.95, 0.17, 0.72, 0.3], [2.2, 0.05, 0.58, 0.44]], cor, 0, 0.86, { z: 0.72, meio: 0.44, larg: 0.27, fundo: 0.45, cor: new THREE.Color("#4b3022") })];
  const f = [pronta(new THREE.CircleGeometry(0.2, 28).rotateY(Math.PI).scale(0.85, 0.72, 1).translate(0, 0.51, -2.075), "#101116"), cx(0.42, 0.13, 0.015, 0, 0.99, 0.24, "#a9bcc4", -0.5), pronta(new THREE.TorusGeometry(0.185, 0.014, 8, 28).rotateX(-0.3).translate(0, 0.93, 0.44), "#3a2a1e"),
    tubo([0.36, 0.52, -1.1], [0.47, 0.42, 0.2], 0.035, "#b9b2a4", 0.045), tubo([0.47, 0.42, 0.2], [0.45, 0.4, 2.25], 0.045, "#b9b2a4")];
  for (let k = -3; k <= 3; k++) f.push(cx(0.012, 0.25 - Math.abs(k) * 0.03, 0.012, k * 0.045, 0.51, -2.085, "#d8d4c6"));
  for (let k = 0; k < 7; k++) for (const s of [-1, 1]) f.push(cx(0.012, 0.13, 0.03, s * (0.352 + k * 0.004), 0.56, -1.05 + k * 0.15, preto));
  for (const s of [-1, 1]) { f.push(tubo([s * 0.19, 0.84, 0.72], [s * 0.15, 0.94, 0.47], 0.04, "#e9e4d6"), tubo([s * 0.2, 0.86, 0.86], [s * 0.27, 0.80, 0.68], 0.05, "#e9e4d6"));
    for (const [y, z, w, xr] of [[0.34, -1.55, -1.38, 0.6], [0.34, -1.2, -1.38, 0.6], [0.52, -1.5, -1.38, 0.6], [0.4, 1.05, 1.28, 0.6], [0.4, 1.5, 1.28, 0.6]]) f.push(tubo([s * 0.22, y, z], [s * xr, 0.37, w], 0.018, "#5a5f69")); }
  const rd = rodaEpoca(0.36, 0.15, 0.25, 18, "#d8dbe2"), rt = rodaEpoca(0.38, 0.18, 0.25, 18, "#d8dbe2");
  return montar(b, f, [[rd, -0.68, 0.36, -1.38], [rd, 0.68, 0.36, -1.38], [rt, -0.67, 0.38, 1.28], [rt, 0.67, 0.38, 1.28]], { frente: 1.38, tras: 1.28, bitola: 0.67, raio: 0.37, comp: [-2.1, 2.25], larg: 0.78, alto: 1.32 }, 0.5, oculos(1.19, 0.86, "#efe6cf", faixa));
}
/** Carro de estrada e corrida do começo dos anos 20: radiador em pé, capô reto, para-lamas soltos, estepe atrás, dois lugares. */
export function carroAnos20(base = "#4f8f6c", creme = "#e7d9b6"): Ficha {
  const cor = (_x: number, y: number, z: number) => (z < -1.42 ? "#c9a24a" : y > 1.02 && z < 0 ? creme : base), preto = "#1b1d22", latao = "#c9a24a";
  const b = [casca([[-1.5, 0.27, 1.06, 0.46], [-1.42, 0.3, 1.1, 0.44], [-0.8, 0.33, 1.1, 0.42], [-0.05, 0.40, 1.12, 0.42], [0.2, 0.46, 1.08, 0.42], [0.9, 0.47, 1.06, 0.42], [1.35, 0.42, 1.02, 0.45], [1.7, 0.26, 0.9, 0.52]], cor, 0, 0.55, { z: 0.55, meio: 0.55, larg: 0.38, fundo: 0.62, cor: new THREE.Color("#5b3a26") })];
  const f = [cx(0.42, 0.44, 0.02, 0, 0.76, -1.515, "#23262c"), pronta(new THREE.SphereGeometry(0.05, 12, 8).translate(0, 1.15, -1.46), latao), cx(0.86, 0.3, 0.015, 0, 1.28, 0.02, "#a9bcc4", -0.12), cx(0.9, 0.025, 0.03, 0, 1.43, 0.0, latao), pronta(new THREE.TorusGeometry(0.19, 0.014, 8, 28).rotateX(-0.6).translate(0.18, 1.13, 0.2), "#3a2a1e"), cx(1.0, 0.06, 2.9, 0, 0.42, 0.1, preto)];
  f.push(rodaEpoca(0.38, 0.12, 0.27, 12, creme).rotateY(Math.PI / 2).translate(0, 0.86, 1.82));
  for (const s of [-1, 1]) {
    f.push(pronta(new THREE.CylinderGeometry(0.11, 0.08, 0.16, 18).rotateX(-Math.PI / 2).translate(s * 0.34, 0.92, -1.62), latao), pronta(new THREE.CircleGeometry(0.1, 18).rotateY(Math.PI).translate(s * 0.34, 0.92, -1.705), "#fff6d8"));
    for (const [z, a] of [[-1.25, 0.42], [1.2, 0.42]]) b.push(pronta(new THREE.CylinderGeometry(a + 0.06, a + 0.06, 0.22, 24, 1, true, -1.25, 2.5).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2 + Math.PI / 2).translate(s * 0.66, 0.42, z), base));
    f.push(cx(0.24, 0.03, 1.5, s * 0.62, 0.42, -0.02, preto));
  }
  const r = rodaEpoca(0.41, 0.12, 0.29, 14, creme);
  return montar(b, f, [[r, -0.66, 0.41, -1.25], [r, 0.66, 0.41, -1.25], [r, -0.66, 0.41, 1.2], [r, 0.66, 0.41, 1.2]], { frente: 1.25, tras: 1.2, bitola: 0.66, raio: 0.41, comp: [-1.75, 1.95], larg: 0.78, alto: 1.55 }, 0.45, [...oculos(1.44, 0.6, "#8a5a34", "#b0432f").map((g) => g.translate(0.18, 0, 0)), ...oculos(1.42, 0.62, "#efe6cf", "#e7d9b6").map((g) => g.translate(-0.19, 0, 0))]);
}

export type Pose = { s: number; d?: number; giro?: number; v?: number; esterco?: number; rodas?: number };
/** Assenta o carro no piso de verdade: metro `s`, `d` metros à direita da linha, `giro` rad (+ = nariz para a direita). As 4
 *  rodas dizem a altura e a inclinação. `rodas` = metros rolados (padrão: o próprio metro); v = 0 deixa as rodas paradas. */
export function assentar(dd: Dados, f: Ficha, o: Pose) {
  const { s, d = 0, giro = 0, v = 60 } = o, c = dd.naLinha(s), cs = Math.cos(giro), sn = Math.sin(giro);
  const y = (fr: number, la: number) => dd.piso(s + fr * cs - la * sn, d + fr * sn + la * cs);
  const fd = y(f.frente, f.bitola), fe = y(f.frente, -f.bitola), td = y(-f.tras, f.bitola), te = y(-f.tras, -f.bitola), ent = f.frente + f.tras;
  const yf = (fd + fe) / 2, yt = (td + te) / 2, alt = (yf * f.tras + yt * f.frente) / ent, sobe = (yf - yt) / ent, rola = (fd + td - fe - te) / 4 / f.bitola;
  const hx = c.tx * cs - c.tz * sn, hz = c.tz * cs + c.tx * sn;
  const fr = new THREE.Vector3(hx, sobe, hz).normalize(), di = new THREE.Vector3(-hz, rola, hx).normalize(), ci = new THREE.Vector3().crossVectors(di, fr).normalize(), tr = fr.clone().negate();
  f.g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(ci, tr).normalize(), ci, tr));
  f.g.position.set(c.x - c.tz * d, alt + 0.012, c.z + c.tx * d);
  const est = o.esterco ?? -Math.sign(c.curv) * 0.3 * (1 - Math.exp(-Math.abs(c.curv) * 3.4 / 0.09)), m = o.rodas ?? s;
  if (f.moderno) {
    f.g.traverse((x) => { if (x.name === "borrao") x.visible = false; });
    estercar(f.g, est);
    rolarRodas(f.g, m, v);
  } else {
    for (const r of f.giram) r.rotation.x = -((m / f.raio) % (Math.PI * 2));
    for (const r of f.dianteiras) r.rotation.y = est;
  }
  f.g.visible = true;
  f.g.updateMatrixWorld(true);
  f.u.inv.value.copy(f.g.matrixWorld).invert();
}
