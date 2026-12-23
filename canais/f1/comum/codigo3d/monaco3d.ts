// Cenário de Mônaco a partir do modelo 3D (geo/monaco3d.json, gerado por geo/preparar_monaco.py): geometria em metros com
// a pista nivelada em y = 0, pintada no nosso estilo (cor chapada, facetas, janelas desenhadas nas fachadas).
// Fonte do modelo: "real racing 3 monaco", Sketchfab, amogusstrikesback2 (CC-BY-4.0 declarada no arquivo).
import * as THREE from "three";
import DADOS from "./geo/monaco3d.json";

export const TRACADO_MONACO = DADOS.tracado as [number, number, number][];

type Malha = { pos: string; cor: string; ind: string; escala: number };

const bytes = (b64: string) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));

let cache: Record<string, THREE.BufferGeometry> | null = null;

function geometrias() {
  if (cache) return cache;
  cache = {};
  for (const [nome, m] of Object.entries(DADOS.malhas as Record<string, Malha>)) {
    const p = new Int16Array(bytes(m.pos).buffer);
    const c = bytes(m.cor);
    const linear = new Float32Array(c.length);
    const cor = new THREE.Color();
    for (let i = 0; i < c.length; i += 3) cor.setRGB(c[i] / 255, c[i + 1] / 255, c[i + 2] / 255, THREE.SRGBColorSpace).toArray(linear, i);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(Float32Array.from(p, (v) => v * m.escala), 3));
    g.setAttribute("color", new THREE.BufferAttribute(linear, 3));
    g.setIndex(new THREE.BufferAttribute(new Uint32Array(bytes(m.ind).buffer), 1));
    g.computeBoundingSphere();
    cache[nome] = g;
  }
  return cache;
}

const material = (cor: THREE.ColorRepresentation, rug = 0.85) => new THREE.MeshStandardMaterial({ color: cor, roughness: rug, flatShading: true, side: THREE.DoubleSide });

/** Fachadas: janelas em grade calculadas na posição do mundo (o modelo veio sem textura). */
function materialDePredio(noite: boolean) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, flatShading: true, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vMundo;")
      .replace("#include <project_vertex>", "#include <project_vertex>\nvMundo = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vMundo;")
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        vec3 nf = normalize(cross(dFdx(vMundo), dFdy(vMundo)));
        float parede = step(abs(nf.y), 0.4);
        float u = dot(vMundo.xz, normalize(vec2(-nf.z, nf.x) + 1e-5));
        float janela = parede * step(0.34, fract(u / 2.7)) * step(fract(u / 2.7), 0.74) * step(0.3, fract(vMundo.y / 3.3)) * step(fract(vMundo.y / 3.3), 0.78);
        float acesa = step(0.55, fract(sin(floor(u / 2.7) * 12.9898 + floor(vMundo.y / 3.3) * 78.233) * 43758.5453));
        diffuseColor.rgb = mix(diffuseColor.rgb, ${noite ? "mix(vec3(0.01, 0.02, 0.06), vec3(1.0, 0.62, 0.22), acesa)" : "vec3(0.022, 0.045, 0.11)"}, janela * 0.92);`,
      );
  };
  m.customProgramCacheKey = () => `predio-mc-${noite}`;
  return m;
}

function arvores(g: THREE.Group) {
  const lista = DADOS.arvores as [number, number, number, number, number][];
  const d = new THREE.Object3D();
  const instancia = (geo: THREE.BufferGeometry, cor: string, itens: typeof lista, poe: (a: (typeof lista)[number], i: number) => void, vezes = 1) => {
    const m = new THREE.InstancedMesh(geo, material(cor), itens.length * vezes);
    let k = 0;
    for (const a of itens) for (let i = 0; i < vezes; i++) {
      d.position.set(0, 0, 0);
      d.rotation.set(0, 0, 0);
      d.scale.setScalar(1);
      poe(a, i);
      d.updateMatrix();
      m.setMatrixAt(k++, d.matrix);
    }
    g.add(m);
  };
  const palmas = lista.filter((a) => a[4]), copas = lista.filter((a) => !a[4]);
  instancia(new THREE.CylinderGeometry(0.22, 0.34, 1, 6), "#6e5138", lista, ([x, y, z, h]) => {
    d.position.set(x, y + h * 0.35, z);
    d.scale.set(1, h * 0.7, 1);
  });
  instancia(new THREE.IcosahedronGeometry(1, 0), "#3f8a4a", copas, ([x, y, z, h]) => {
    const r = Math.min(4.2, h * 0.38);
    d.position.set(x, y + h - r * 0.8, z);
    d.scale.set(r, r * 0.85, r);
    d.rotation.y = x;
  });
  const folha = new THREE.ConeGeometry(0.55, 1, 4);
  folha.rotateZ(-Math.PI / 2);
  folha.translate(0.5, 0, 0);
  instancia(folha, "#4a9a4e", palmas, ([x, y, z, h], i) => {
    d.position.set(x, y + h * 0.72, z);
    d.rotation.set(0, (i / 7) * Math.PI * 2 + x, -0.3, "YXZ");
    d.scale.set(3.4, 0.4, 1);
  }, 7);
}

/** Túnel (f 0,447 a 0,552 da volta): teto, parede do lado da montanha, pilares do lado do mar e duas fitas de luz. */
function tunel(g: THREE.Group) {
  const n = TRACADO_MONACO.length;
  const i0 = Math.round(0.447 * n), i1 = Math.round(0.552 * n);
  const ponto = (i: number, lado: number, y: number) => {
    const a = TRACADO_MONACO[(i - 4 + n) % n], b = TRACADO_MONACO[(i + 4) % n], p = TRACADO_MONACO[i % n];
    const tx = b[0] - a[0], tz = b[2] - a[2], c = Math.hypot(tx, tz) || 1;
    return new THREE.Vector3(p[0] + (tz / c) * lado, y, p[2] - (tx / c) * lado);
  };
  const fita = (l0: number, y0: number, l1: number, y1: number, m: THREE.Material, de = i0, ate = i1) => {
    const pos: number[] = [];
    for (let i = de; i < ate; i++) {
      const a = ponto(i, l0, y0), b = ponto(i, l1, y1), c = ponto(i + 1, l0, y0), d = ponto(i + 1, l1, y1);
      for (const v of [a, b, c, b, d, c]) pos.push(v.x, v.y, v.z);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.computeVertexNormals();
    const o = new THREE.Mesh(geo, m);
    o.userData.foraDoEnquadro = true;
    g.add(o);
  };
  const concreto = new THREE.MeshStandardMaterial({ color: "#8f877a", roughness: 0.9, side: THREE.DoubleSide, emissive: "#2a241c", flatShading: true });
  const teto = new THREE.MeshStandardMaterial({ color: "#5e5a55", roughness: 0.9, side: THREE.DoubleSide, emissive: "#1c1a18", flatShading: true });
  const luz = new THREE.MeshBasicMaterial({ color: "#ffd98a", side: THREE.DoubleSide });
  fita(-7.2, 6, 7.2, 6, teto);
  fita(7.2, 0, 7.2, 6, concreto);
  fita(-7.2, 4.9, -7.2, 6, concreto);
  for (let i = i0; i < i1; i += 5) fita(-7.2, 0, -7.2, 4.9, concreto, i, i + 1);
  for (let i = i0; i < i1; i += 4) for (const l of [-4.6, 4.6]) fita(l - 0.18, 5.94, l + 0.18, 5.94, luz, i, i + 2);
}

export type Margens = { e: number[]; d: number[] };

/** Distância da barreira ao centro, ponto a ponto e por lado (e = lado positivo). Encurta no lado de dentro de curva
 *  fechada (para não dobrar sobre si) e onde duas pernas passam perto uma da outra (grampo). */
export function margensMonaco(pontos: THREE.Vector3[], curvatura: number[], passo: number): Margens {
  const n = pontos.length, longe = Math.round(35 / passo);
  const vizinho = pontos.map((p, i) => {
    let m = 1e9;
    for (let j = 0; j < n; j++) {
      const gap = Math.min(Math.abs(i - j), n - Math.abs(i - j));
      if (gap > longe) m = Math.min(m, p.distanceTo(pontos[j]));
    }
    return m;
  });
  const lado = (s: 1 | -1) => {
    const cru = pontos.map((_, i) => {
      const dentro = curvatura[i] * s > 0 ? 0.8 / Math.max(1e-4, Math.abs(curvatura[i])) : 99;
      return Math.max(3.4, Math.min(5.9, dentro, vizinho[i] / 2 - 0.1));
    });
    return cru.map((_, i) => {
      let t = 0;
      for (let k = -15; k <= 15; k++) t += cru[(i + k + n) % n];
      return t / 31;
    });
  };
  return { e: lado(1), d: lado(-1) };
}

/** Guard-rail dos dois lados (duas lâminas e postes) e a calçada que fecha o chão em volta da pista. Os pontos das
 *  barreiras ficam em `g.userData.barreira` para as cenas destacarem ou encostarem o carro nelas. */
function barreiras(g: THREE.Group, pontos: THREE.Vector3[], margem: Margens) {
  const n = pontos.length;
  const ponto = (i: number, d: number, y: number) => {
    const j = ((i % n) + n) % n;
    const a = pontos[(j - 3 + n) % n], b = pontos[(j + 3) % n];
    const tx = b.x - a.x, tz = b.z - a.z, c = Math.hypot(tx, tz) || 1;
    return new THREE.Vector3(pontos[j].x - (tz / c) * d, y, pontos[j].z + (tx / c) * d);
  };
  const fita = (d0: (i: number) => number, y0: number, d1: (i: number) => number, y1: number, m: THREE.Material) => {
    const pos: number[] = [];
    for (let i = 0; i < n; i++) {
      const a = ponto(i, d0(i % n), y0), b = ponto(i, d1(i % n), y1), c = ponto(i + 1, d0((i + 1) % n), y0), e = ponto(i + 1, d1((i + 1) % n), y1);
      for (const v of [a, b, c, b, e, c]) pos.push(v.x, v.y, v.z);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.computeVertexNormals();
    const o = new THREE.Mesh(geo, m);
    o.receiveShadow = true;
    o.userData.foraDoEnquadro = true;
    g.add(o);
  };
  const aco = new THREE.MeshStandardMaterial({ color: "#d9dee5", metalness: 0.55, roughness: 0.35, side: THREE.DoubleSide });
  const concreto = material("#e8e5dd");
  fita(() => -15, -0.09, () => 15, -0.09, material("#b9ae99", 1));
  const poste = new THREE.InstancedMesh(new THREE.BoxGeometry(0.12, 1.0, 0.12), material("#6b717b"), Math.ceil(n / 5) * 2);
  const d = new THREE.Object3D();
  let k = 0;
  const pts: { e: THREE.Vector3[]; d: THREE.Vector3[] } = { e: [], d: [] };
  for (const [nome, s] of [["e", 1], ["d", -1]] as const) {
    const off = (extra: number) => (i: number) => s * (margem[nome][i] + extra);
    fita(off(0), 0, off(0), 0.16, concreto);
    fita(off(0), 0.3, off(0), 0.56, aco);
    fita(off(0), 0.68, off(0), 0.94, aco);
    for (let i = 0; i < n; i++) pts[nome].push(ponto(i, off(0)(i), 0));
    for (let i = 0; i < n; i += 5) {
      d.position.copy(ponto(i, off(0.09)(i), 0.5));
      d.updateMatrix();
      poste.setMatrixAt(k++, d.matrix);
    }
  }
  poste.count = k;
  g.add(poste);
  g.userData.barreira = pts;
}

/** Veste o circuito "monaco" (cenário) com o modelo. `noite` = janelas acesas. */
export function vestirMonaco(g: THREE.Group, pontos: THREE.Vector3[], margem: Margens, noite = false) {
  const geo = geometrias();
  const malha = (nome: string, m: THREE.Material, sombra: boolean) => {
    const o = new THREE.Mesh(geo[nome], m);
    o.castShadow = sombra;
    o.receiveShadow = true;
    o.userData.semSombra = !sombra;
    o.userData.foraDoEnquadro = true;
    g.add(o);
    return o;
  };
  const chapado = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, flatShading: true, side: THREE.DoubleSide });
  malha("solido", chapado(), true);
  malha("pista", chapado(), false);
  malha("predio", materialDePredio(noite), true);
  const { y, faixas } = DADOS.mar as { y: number; faixas: number[][] };
  const plano = (w: number, h: number, cor: string, px: number, py: number, pz: number, rug: number) => {
    const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material(cor, rug));
    o.rotation.x = -Math.PI / 2;
    o.position.set(px, py, pz);
    o.userData.foraDoEnquadro = true;
    g.add(o);
  };
  const pos: number[] = [];
  for (const [x0, z0, x1, z1] of faixas) pos.push(x0, y, z0, x0, y, z1, x1, y, z0, x1, y, z0, x0, y, z1, x1, y, z1);
  const agua = new THREE.BufferGeometry();
  agua.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  agua.computeVertexNormals();
  const mar = new THREE.Mesh(agua, material(noite ? "#0d3050" : "#1f86bd", 0.3));
  mar.userData.foraDoEnquadro = true;
  g.add(mar);
  plano(6000, 6000, "#a8997d", 0, Math.min(y, -12) - 6, 0, 1);
  arvores(g);
  tunel(g);
  barreiras(g, pontos, margem);
}
