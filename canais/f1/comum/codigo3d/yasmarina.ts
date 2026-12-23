// Yas Marina (GP de Abu Dhabi), entorno de verdade (2026-12-03): água, ruas, prédios, tribunas e pit lane do
// OpenStreetMap (geo/yasmarina.json, gerado por F1/dados/mapas/yasmarina/preparar.py) e a aparência das fotos do
// Felipe na mesma pasta: tribunas com cobertura branca de tendas, hotel W sobre a pista com a casca de LED
// (rosa → azul à noite), marina cheia de iates, escapes azuis, "Abu Dhabi" escrito no gramado e o telhado vermelho do
// Ferrari World ao fundo. `yasHora(w, circ, k)`: 0 = tarde de sol, 0,5 = pôr do sol, 1 = noite sob refletores.
import * as THREE from "three";
import DADOS from "./geo/yasmarina.json";
import { roda } from "./Carro3D";
import { holofotes, muros } from "./cenario";
import { realcar, rodasRapidas } from "./efeitos3d";
import { marcarCamera, marcarCarro } from "./velocidade";
import { aoRestaurar } from "./desmonte";
import { seed, type Mundo } from "./mundo";

type Cena = {
  agua: number[][][]; predios: [number, number[]][]; grama: number[][]; patio: number[][]; tribunas: [string, number[]][];
  vias: [number, number[]][]; pit: number[][]; piers: number[][]; marcos: { ferrari?: number[] };
};
const D = DADOS as unknown as Cena;
type P2 = { x: number; z: number };
const pares = (p: number[]) => Array.from({ length: p.length / 2 }, (_, i) => ({ x: p[i * 2], z: -p[i * 2 + 1] }));
const dentroDe = (p: P2[], x: number, z: number) => {
  let d = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i].z > z !== p[j].z > z && x < ((p[j].x - p[i].x) * (z - p[i].z)) / (p[j].z - p[i].z) + p[i].x) d = !d;
  return d;
};
const AGUA = D.agua.map((a) => a.map(pares));
export const naAguaDeYas = (x: number, z: number) => AGUA.some(([fora, ...furos]) => dentroDe(fora, x, z) && !furos.some((f) => dentroDe(f, x, z)));

const forma = (p: number[]) => new THREE.Shape(pares(p).map((q) => new THREE.Vector2(q.x, -q.z)));
const mat = (cor: string, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color: cor, roughness: 0.9, ...o });

/** Materiais que acendem quando escurece: [material, intensidade à noite]. */
type Luz = [THREE.MeshStandardMaterial, number];
type Estado = { luzes: Luz[]; agua: THREE.MeshStandardMaterial; noturno: THREE.Object3D[] };

function chapa(poligonos: number[][], y: number, m: THREE.Material) {
  const g = new THREE.ShapeGeometry(poligonos.map(forma));
  g.rotateX(-Math.PI / 2);
  const o = new THREE.Mesh(g, m);
  o.position.y = y;
  o.receiveShadow = true;
  return o;
}

function blocos(lista: [number, number[]][], m: THREE.Material[]) {
  const g = new THREE.Group();
  lista.forEach(([h, p], k) => {
    const geo = new THREE.ExtrudeGeometry(forma(p), { depth: h, bevelEnabled: false });
    geo.rotateX(-Math.PI / 2);
    const o = new THREE.Mesh(geo, [m[0], m[1 + (k % (m.length - 1))]]);
    o.castShadow = o.receiveShadow = true;
    g.add(o);
  });
  return g;
}

function fita(p: number[], larg: number, y: number, m: THREE.Material) {
  const q = pares(p);
  const pos: number[] = [], ind: number[] = [];
  q.forEach((a, i) => {
    const b = q[Math.min(q.length - 1, i + 1)], c = q[Math.max(0, i - 1)];
    const l = Math.hypot(b.x - c.x, b.z - c.z) || 1, nx = -(b.z - c.z) / l, nz = (b.x - c.x) / l;
    pos.push(a.x + (nx * larg) / 2, y, a.z + (nz * larg) / 2, a.x - (nx * larg) / 2, y, a.z - (nz * larg) / 2);
    if (i < q.length - 1) ind.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(ind);
  g.computeVertexNormals();
  return new THREE.Mesh(g, m);
}

let torcidaTex: THREE.CanvasTexture | null = null;
function torcida() {
  if (torcidaTex) return torcidaTex;
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 64;
  const x = c.getContext("2d")!;
  x.fillStyle = "#3b3f4a";
  x.fillRect(0, 0, 128, 64);
  const cores = ["#e9e9ee", "#d6453d", "#2f6fd0", "#f2b632", "#2fa98c", "#1d1f26", "#f28a2e"];
  for (let i = 0; i < 900; i++) {
    x.fillStyle = cores[Math.floor(seed(i) * cores.length)];
    x.fillRect(Math.floor(seed(i + 400) * 64) * 2, Math.floor(seed(i + 900) * 16) * 4 + 1, 2, 3);
  }
  torcidaTex = new THREE.CanvasTexture(c);
  torcidaTex.colorSpace = THREE.SRGBColorSpace;
  return torcidaTex;
}

/** Tribunas de Yas: seguem o contorno real; arquibancada inclinada virada para a pista e a cobertura branca em tendas
 *  pontudas, uma a cada ~20 m, que de noite brilha por baixo em dourado. */
function tribunas(pts: THREE.Vector3[], luzes: Luz[]) {
  const g = new THREE.Group();
  const concreto = mat("#b9bcc2");
  const gente = mat("#ffffff", { map: torcida(), side: THREE.DoubleSide, emissive: "#ffffff", emissiveMap: torcida(), emissiveIntensity: 0 });
  const lona = mat("#f7f8fa", { roughness: 0.6, side: THREE.DoubleSide, emissive: "#ffe2a0", emissiveIntensity: 0 });
  const faixa = mat("#fff6df", { emissive: "#ffcf6a", emissiveIntensity: 0 });
  luzes.push([gente, 0.35], [lona, 0.3], [faixa, 2.2]);
  // perfil de tenda: borda larga e baixa, subindo côncavo até a ponta
  const perfil = [[1, 0], [0.72, 0.16], [0.45, 0.36], [0.22, 0.62], [0.07, 0.9], [0, 1.2]].map(([r, y]) => new THREE.Vector2(r, y));
  const tenda = new THREE.LatheGeometry(perfil, 4);
  tenda.rotateY(Math.PI / 4);
  const N = pts.length;
  const comp = pts.reduce((s, p, i) => s + p.distanceTo(pts[(i + 1) % N]), 0);
  const passo = Math.max(1, Math.round((N * 19) / comp));
  for (const [, plano] of D.tribunas) {
    const poli = pares(plano);
    const postos: { x: number; z: number; giro: number; prof: number }[] = [];
    for (let i = 0; i < N; i += passo) {
      const a = pts[i], t = pts[(i + 3) % N].clone().sub(pts[(i - 3 + N) % N]).normalize();
      for (const s of [1, -1]) {
        let ini = 0, fim = 0;
        for (let d = 10; d < 110; d += 1.5) {
          if (dentroDe(poli, a.x - t.z * d * s, a.z + t.x * d * s)) {
            ini ||= d;
            fim = d;
          } else if (ini) break;
        }
        if (fim - ini < 8) continue;
        const m = (ini + fim) / 2, x = a.x - t.z * m * s, z = a.z + t.x * m * s;
        if (postos.some((p) => Math.hypot(p.x - x, p.z - z) < 14)) continue;
        postos.push({ x, z, giro: Math.atan2(a.x - x, a.z - z), prof: Math.min(34, fim - ini) });
      }
    }
    for (const p of postos) {
      const u = new THREE.Group();
      u.position.set(p.x, 0, p.z);
      u.rotation.y = p.giro; // +z local olha para a pista
      const L = 20.5;
      const base = new THREE.Mesh(new THREE.BoxGeometry(L, 5, p.prof * 0.9), concreto);
      base.position.y = 2.5;
      const incl = new THREE.Mesh(new THREE.PlaneGeometry(L, Math.hypot(p.prof * 0.8, 9)), gente);
      incl.position.set(0, 9.4, -p.prof * 0.02);
      incl.rotation.x = -Math.atan2(p.prof * 0.8, 9);
      const fundo = new THREE.Mesh(new THREE.BoxGeometry(L, 14, 1.2), concreto);
      fundo.position.set(0, 7, -p.prof * 0.45);
      const luz = new THREE.Mesh(new THREE.BoxGeometry(L, 0.9, 0.4), faixa);
      luz.position.set(0, 5.2, p.prof * 0.45 + 0.2);
      const cob = new THREE.Mesh(tenda, lona);
      cob.scale.set(L * 0.74, 8, (p.prof + 8) * 0.72);
      cob.position.set(0, 17.5, -1);
      cob.castShadow = true;
      for (const x of [-L / 2 + 0.6, L / 2 - 0.6]) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 18, 6), concreto);
        col.position.set(x, 9, -p.prof * 0.46);
        u.add(col);
      }
      u.add(base, incl, fundo, luz, cob);
      g.add(u);
    }
  }
  return g;
}

/** Casca de LED do hotel W: superfície arredondada de losangos (malha instanciada) sobre os andares de vidro. */
function casca(cx: number, cn: number, a: number, b: number, giro: number, corDe: (u: number) => THREE.Color, brilho: THREE.MeshBasicMaterial) {
  const g = new THREE.Group();
  g.position.set(cx, 0, -cn);
  g.rotation.y = giro;
  const andar = mat("#2c3340", { roughness: 0.35, metalness: 0.4, emissive: "#ffd8a0", emissiveIntensity: 0 });
  const laje = mat("#eef0f4", { roughness: 0.5 });
  for (let k = 0; k < 4; k++) {
    const v = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 3.4, 40), andar);
    v.scale.set(a * 0.82, 1, b * 0.72);
    v.position.y = 6 + k * 5;
    const l = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.8, 40), laje);
    l.scale.set(a * 0.9, 1, b * 0.82);
    l.position.y = 8.3 + k * 5;
    g.add(v, l);
  }
  const NU = 56, NV = 11;
  const losango = new THREE.CircleGeometry(1, 4);
  const painel = new THREE.InstancedMesh(losango, brilho, NU * NV);
  const o = new THREE.Object3D();
  const ponto = (u: number, v: number) => {
    const A = u * Math.PI * 2, B = -0.55 + v * 1.9; // do beiral de baixo até a abertura do topo
    const r = Math.cos(B) * 0.28 + 0.72;
    return new THREE.Vector3(Math.cos(A) * a * r, 22 + Math.sin(B) * 15, Math.sin(A) * b * r);
  };
  for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) {
    const u = (i + (j % 2) * 0.5) / NU, v = (j + 0.5) / NV;
    const p = ponto(u, v);
    const du = ponto(u + 0.5 / NU, v).sub(ponto(u - 0.5 / NU, v)), dv = ponto(u, v + 0.5 / NV).sub(ponto(u, v - 0.5 / NV));
    const n = du.clone().cross(dv).normalize();
    if (n.dot(new THREE.Vector3(p.x, p.y - 22, p.z)) < 0) n.negate();
    o.position.copy(p);
    o.lookAt(p.clone().add(n));
    o.scale.set(du.length() * 0.56, dv.length() * 0.62, 1);
    o.updateMatrix();
    painel.setMatrixAt(j * NU + i, o.matrix);
    painel.setColorAt(j * NU + i, corDe(p.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), giro).x + cx));
  }
  g.add(painel);
  const base: Luz = [andar, 1.1];
  return { g, base };
}

/** Hotel W: o corpo comprido em terra, o oval virado dentro da marina e a ponte entre os dois por cima da pista. */
function hotel(luzes: Luz[], brilhos: THREE.MeshBasicMaterial[]) {
  const g = new THREE.Group();
  const m = new THREE.MeshBasicMaterial({ color: "#ffffff", side: THREE.DoubleSide });
  // de dia a casca é branca (como nas fotos); o rosa e o azul só aparecem quando os LEDs acendem
  const aceso = { value: 0 };
  m.userData.aceso = aceso;
  m.onBeforeCompile = (s) => {
    s.uniforms.uAceso = aceso;
    s.fragmentShader = "uniform float uAceso;\n" + s.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\n diffuseColor.rgb = mix(vec3(0.72, 0.76, 0.82), diffuseColor.rgb * 1.2, uAceso);");
  };
  m.customProgramCacheKey = () => "casca_w";
  brilhos.push(m);
  const rosa = new THREE.Color("#ff4f7d"), azul = new THREE.Color("#2f8bff");
  const cor = (x: number) => rosa.clone().lerp(azul, Math.max(0, Math.min(1, (130 - x) / 150)));
  for (const c of [casca(-34, -232, 82, 33, 0, cor, m), casca(133, -218, 27, 68, 0, cor, m)]) {
    g.add(c.g);
    luzes.push(c.base);
  }
  const NP = 14;
  const losango = new THREE.CircleGeometry(1, 4);
  const ponte = new THREE.InstancedMesh(losango, m, NP * 9);
  const o = new THREE.Object3D();
  for (let i = 0; i < NP; i++) for (let j = 0; j < 9; j++) {
    const x = 42 + (i / (NP - 1)) * 70, a = (j / 8 - 0.5) * 2.2;
    o.position.set(x, 24 + Math.cos(a) * 9, 226 + Math.sin(a) * 20);
    o.rotation.set(-Math.PI / 2 + a, 0, 0);
    o.scale.set(3.4, 2.8, 1);
    o.updateMatrix();
    ponte.setMatrixAt(i * 9 + j, o.matrix);
    ponte.setColorAt(i * 9 + j, cor(x));
  }
  const passarela = new THREE.Mesh(new THREE.BoxGeometry(80, 6, 26), mat("#d9dde4", { roughness: 0.4 }));
  passarela.position.set(77, 21, 226);
  g.add(ponte, passarela);
  return g;
}

function iates(dist: (x: number, z: number) => number) {
  const lugares: { x: number; z: number; giro: number; s: number }[] = [];
  let n = 31;
  for (const p of D.piers) {
    const q = pares(p);
    for (let i = 0; i + 1 < q.length; i++) {
      const a = q[i], b = q[i + 1], l = Math.hypot(b.x - a.x, b.z - a.z);
      if (l < 12) continue;
      const tx = (b.x - a.x) / l, tz = (b.z - a.z) / l;
      for (let d = 5; d < l; d += 9) for (const s of [1, -1]) {
        const tam = 0.65 + seed(n++) * 0.75;
        const x = a.x + tx * d - tz * s * 11 * tam, z = a.z + tz * d + tx * s * 11 * tam;
        if (seed(n++) < 0.25 || !naAguaDeYas(x, z) || dist(x, z) < 22 || lugares.some((o) => Math.hypot(o.x - x, o.z - z) < 7.5)) continue;
        lugares.push({ x, z, giro: Math.atan2(-tz * s, tx * s), s: tam });
      }
    }
  }
  const casco = new THREE.Shape([[-9, -2.4], [3, -2.6], [9, 0], [3, 2.6], [-9, 2.4]].map(([x, y]) => new THREE.Vector2(x, y)));
  const gc = new THREE.ExtrudeGeometry(casco, { depth: 2, bevelEnabled: false });
  gc.rotateX(-Math.PI / 2);
  const cabine = new THREE.BoxGeometry(7, 1.8, 3.2);
  cabine.translate(-2, 2.9, 0);
  const mastro = new THREE.BoxGeometry(0.25, 4, 0.25);
  mastro.translate(-3, 5.5, 0);
  const luz = new THREE.MeshStandardMaterial({ color: "#8fa0b0", emissive: "#ffd9a0", emissiveIntensity: 0, roughness: 0.4 });
  const g = new THREE.Group();
  const o = new THREE.Object3D();
  for (const [geo, m] of [[gc, mat("#f4f6f8", { roughness: 0.35 })], [cabine, luz], [mastro, mat("#cfd5dc")]] as [THREE.BufferGeometry, THREE.Material][]) {
    const im = new THREE.InstancedMesh(geo, m, lugares.length);
    lugares.forEach((p, k) => {
      o.position.set(p.x, 0.4, p.z);
      o.rotation.y = p.giro;
      o.scale.setScalar(p.s);
      o.updateMatrix();
      im.setMatrixAt(k, o.matrix);
    });
    im.castShadow = true;
    g.add(im);
  }
  return { g, luz };
}

function palmeiras(dist: (x: number, z: number) => number, livre: (x: number, z: number) => boolean) {
  const l: { x: number; z: number; s: number }[] = [];
  let n = 7000;
  for (const [larg, p] of D.vias) {
    const q = pares(p);
    for (let i = 0; i + 1 < q.length; i++) {
      const a = q[i], b = q[i + 1], c = Math.hypot(b.x - a.x, b.z - a.z);
      for (let d = 0; d < c; d += 24) {
        const s = seed(n++) < 0.5 ? 1 : -1;
        const x = a.x + ((b.x - a.x) / c) * d - ((b.z - a.z) / c) * s * (larg / 2 + 4), z = a.z + ((b.z - a.z) / c) * d + ((b.x - a.x) / c) * s * (larg / 2 + 4);
        if (l.length < 1100 && Math.hypot(x, z) < 1400 && dist(x, z) > 26 && livre(x, z)) l.push({ x, z, s: 0.8 + seed(n++) * 0.5 });
      }
    }
  }
  const tronco = new THREE.CylinderGeometry(0.22, 0.36, 7, 6);
  tronco.translate(0, 3.5, 0);
  const copa = new THREE.ConeGeometry(2.8, 1.8, 7);
  copa.translate(0, 7.6, 0);
  const g = new THREE.Group();
  const o = new THREE.Object3D();
  for (const [geo, m] of [[tronco, mat("#8a6a45")], [copa, mat("#3f7d3a")]] as [THREE.BufferGeometry, THREE.Material][]) {
    const im = new THREE.InstancedMesh(geo, m, l.length);
    l.forEach((p, k) => {
      o.position.set(p.x, 0, p.z);
      o.scale.setScalar(p.s);
      o.updateMatrix();
      im.setMatrixAt(k, o.matrix);
    });
    g.add(im);
  }
  return g;
}

function letreiro() {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 256;
  const x = c.getContext("2d")!;
  x.font = "italic 700 170px 'Segoe Script', 'Brush Script MT', cursive";
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.fillStyle = "#ffffff";
  x.fillText("Abu Dhabi", 512, 132, 990);
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 8;
  const m = new THREE.MeshStandardMaterial({ map: t, transparent: true, emissive: "#ffffff", emissiveMap: t, emissiveIntensity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 });
  const p = new THREE.Mesh(new THREE.PlaneGeometry(170, 42), m);
  p.rotation.set(-Math.PI / 2, 0, -0.55);
  p.position.set(-52, 0.5, -400);
  return { p, m };
}

/** Veste Yas Marina em volta da pista já criada por criarCircuito. */
export function vestirYas(g: THREE.Group, pts: THREE.Vector3[], bordas: { fora: (i: number) => number; dentro: (i: number) => number }, asfalto: THREE.Mesh[], noite = false) {
  const tudo = new THREE.Group();
  const N = pts.length;
  const dist = (x: number, z: number) => {
    let d = Infinity;
    for (let i = 0; i < N; i += 2) d = Math.min(d, (pts[i].x - x) ** 2 + (pts[i].z - z) ** 2);
    return Math.sqrt(d);
  };
  const dentro = (x: number, z: number) => dentroDe(pts, x, z);
  const luzes: Luz[] = [];
  const brilhos: THREE.MeshBasicMaterial[] = [];
  // areia da ilha, gramados, estacionamentos, ruas e a água do canal e da marina por cima
  const areia = new THREE.Mesh(new THREE.PlaneGeometry(12000, 12000), mat("#a88d68", { roughness: 1 }));
  areia.rotation.x = -Math.PI / 2;
  areia.position.y = -0.35;
  areia.receiveShadow = true;
  const agua = new THREE.MeshStandardMaterial({ color: "#17687a", roughness: 0.28, metalness: 0.25, emissive: "#0b3050", emissiveIntensity: 0 });
  tudo.add(areia, chapa(D.grama, -0.12, mat("#4f7d3c")), chapa(D.patio, -0.1, mat("#6d6e73")));
  const mar = new THREE.ShapeGeometry(AGUA.map(([fora, ...furos]) => {
    const s = new THREE.Shape(fora.map((q) => new THREE.Vector2(q.x, -q.z)));
    s.holes = furos.map((f) => new THREE.Path(f.map((q) => new THREE.Vector2(q.x, -q.z))));
    return s;
  }));
  mar.rotateX(-Math.PI / 2);
  const mm = new THREE.Mesh(mar, agua);
  mm.position.y = -0.06;
  mm.receiveShadow = true;
  tudo.add(mm);
  const rua = mat("#55575d");
  for (const [l, p] of D.vias) tudo.add(fita(p, l, -0.02 - seed(p.length) * 0.015, rua));
  const pit = mat("#454a54", { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  for (const p of D.pit) tudo.add(fita(p, 11, 0.015, pit));
  const paredes = [["#e6e1d6", 0], ["#d8d2c6", 0], ["#f0ede6", 0], ["#c9ced6", 0]].map(([c]) => mat(c as string, { emissive: "#ffcf90", emissiveIntensity: 0 }));
  paredes.forEach((m, k) => luzes.push([m, [0.28, 0.08, 0.18, 0.12][k]]));
  tudo.add(blocos(D.predios, [mat("#aaa69d"), ...paredes]));
  if (D.marcos.ferrari) tudo.add(blocos([[24, D.marcos.ferrari]], [mat("#c8102e", { roughness: 0.4, emissive: "#c8102e", emissiveIntensity: 0.12 }), mat("#8c8f96")]));
  tudo.add(tribunas(pts, luzes), hotel(luzes, brilhos));
  const y = iates(dist);
  tudo.add(y.g);
  luzes.push([y.luz, 1.6]);
  tudo.add(palmeiras(dist, (x, z) => !naAguaDeYas(x, z)));
  const l = letreiro();
  tudo.add(l.p);
  luzes.push([l.m, 0.8]);
  tudo.add(muros(pts, bordas, dist, dentro, { externo: false }));
  // filete de luz azul-turquesa na borda dos escapes e holofotes: só quando escurece
  const filete = new THREE.MeshStandardMaterial({ color: "#2fc4d8", emissive: "#35e0ff", emissiveIntensity: 0 });
  for (const s of [1, -1]) {
    const p: number[] = [];
    for (let i = 0; i <= N; i += 2) {
      const a = pts[i % N], t = pts[(i + 3) % N].clone().sub(a).normalize();
      const d = (s > 0 ? bordas.fora(i % N) : bordas.dentro(i % N)) + 1.6;
      p.push(a.x - t.z * d * s, -(a.z + t.x * d * s));
    }
    tudo.add(fita(p, 0.9, 0.05, filete));
  }
  luzes.push([filete, 3.4]);
  const refletores = holofotes(pts, bordas);
  tudo.add(refletores);
  asfalto.forEach((f, k) => {
    const m = f.material as THREE.MeshStandardMaterial;
    m.emissive.set("#fff0d6");
    luzes.push([m, k ? 0.015 : 0.04]);
  });
  tudo.traverse((o) => (o.userData.foraDoEnquadro = true));
  g.add(tudo);
  // já nasce na altura que o yasHora usa: se o primeiro quadro de uma aba criasse o circuito em 0 e o yasHora o baixasse
  // depois, a câmera presa ao carro (calculada antes) ficava 6 cm mais alta só nesse subquadro (fantasma no borrão)
  g.position.y = ALTURA_DA_PISTA;
  g.userData.yas = { luzes, agua, brilhos, refletores };
  // cena que não chama yasHora fica na hora de criação (dia, ou noite com { noite: true })
  const base = () => acender(g, noite ? 1 : 0);
  base();
  aoRestaurar(base);
}

type Yas = { luzes: Luz[]; agua: THREE.MeshStandardMaterial; brilhos: THREE.MeshBasicMaterial[]; refletores: THREE.Object3D };

function acender(circ: THREE.Object3D, kk: number) {
  const u = Math.max(0, Math.min(1, (kk - 0.35) / 0.4));
  const lamp = u * u * (3 - 2 * u);
  const y = circ.userData.yas as Yas | undefined;
  if (!y) return lamp;
  for (const [m, forca] of y.luzes) m.emissiveIntensity = forca * lamp;
  y.agua.color.copy(mistura("#17687a", "#07182a", kk));
  y.agua.emissiveIntensity = 0.35 * lamp;
  for (const m of y.brilhos) m.userData.aceso.value = lamp;
  y.refletores.traverse((o) => {
    const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
    if (!m || Array.isArray(m)) return;
    if (m.emissive) {
      m.userData.forca ??= m.emissiveIntensity;
      m.emissiveIntensity = m.userData.forca * lamp;
    }
    if (m.transparent) {
      m.opacity = 0.2 * lamp;
      o.visible = lamp > 0.01;
    }
  });
  return lamp;
}

const ALTURA_DA_PISTA = -0.062;

// ------------------------------------------------------------------------------------------------ hora do dia
const HORAS = [
  { k: 0, ceu: ["#2a6cbd", "#6fabe0", "#d9e6ea", "#e6ddc8"], nevoa: "#dcdcd0", sol: "#fff0d8", forca: 1.9, ceuLuz: "#e8f0ff", chaoLuz: "#6a5a48", hemi: 0.66, amb: 0.24 },
  { k: 0.5, ceu: ["#1d2358", "#6d4585", "#f0834a", "#ffc27a"], nevoa: "#d98a62", sol: "#ff9a52", forca: 2.2, ceuLuz: "#c9a0d8", chaoLuz: "#4a2e30", hemi: 0.7, amb: 0.24 },
  { k: 1, ceu: ["#02040b", "#071022", "#13234a", "#22345c"], nevoa: "#111c38", sol: "#eef2ff", forca: 1.55, ceuLuz: "#c4d0f4", chaoLuz: "#4a444c", hemi: 0.85, amb: 0.2 },
];
const ceus = new Map<number, THREE.CanvasTexture>();
const mistura = (a: string, b: string, t: number) => new THREE.Color(a).lerp(new THREE.Color(b), t);

/** Hora do dia em Yas Marina: k 0 = tarde de sol, 0,5 = pôr do sol, 1 = noite. Chame a cada quadro DEPOIS da câmera
 *  (reposiciona o sol). Anime k com o tempo do plano para o céu escurecer durante a fala. Devolve quanto as luzes
 *  artificiais estão acesas (0 a 1). */
export function yasHora(w: Mundo, circ: THREE.Object3D, k: number) {
  const kk = Math.max(0, Math.min(1, k));
  const i = kk < 0.5 ? 0 : 1, A = HORAS[i], B = HORAS[i + 1], t = (kk - A.k) / (B.k - A.k);
  const chave = Math.round(kk * 80);
  let ceu = ceus.get(chave);
  if (!ceu) {
    const c = document.createElement("canvas");
    c.width = 8;
    c.height = 512;
    const x = c.getContext("2d")!;
    const gr = x.createLinearGradient(0, 0, 0, 512);
    [0, 0.2, 0.42, 1].forEach((p, n) => gr.addColorStop(p, `#${mistura(A.ceu[n], B.ceu[n], t).getHexString()}`));
    x.fillStyle = gr;
    x.fillRect(0, 0, 8, 512);
    ceu = new THREE.CanvasTexture(c);
    ceu.colorSpace = THREE.SRGBColorSpace;
    ceus.set(chave, ceu);
  }
  w.cena.background = ceu;
  (w.cena.fog as THREE.Fog).color.copy(mistura(A.nevoa, B.nevoa, t));
  w.sol.color.copy(mistura(A.sol, B.sol, t));
  w.sol.intensity = A.forca + (B.forca - A.forca) * t;
  // o sol desce: alto à tarde, rasante no pôr do sol (sombras compridas), volta a ser só o luar à noite
  const alvo = w.sol.target.position;
  const alto = kk <= 0.5 ? 70 - 104 * kk : 18 + 130 * (kk - 0.5); // à noite a luz vem de cima, dos refletores
  w.sol.position.set(alvo.x - 55, alvo.y + alto, alvo.z + 18);
  const hemi = w.cena.children.find((o) => (o as THREE.HemisphereLight).isHemisphereLight) as THREE.HemisphereLight | undefined;
  if (hemi) {
    const antes = [hemi.color.clone(), hemi.groundColor.clone(), hemi.intensity, w.cena.environmentIntensity] as const;
    aoRestaurar(() => {
      hemi.color.copy(antes[0]);
      hemi.groundColor.copy(antes[1]);
      hemi.intensity = antes[2];
      w.cena.environmentIntensity = antes[3];
    });
    hemi.color.copy(mistura(A.ceuLuz, B.ceuLuz, t));
    hemi.groundColor.copy(mistura(A.chaoLuz, B.chaoLuz, t));
    hemi.intensity = A.hemi + (B.hemi - A.hemi) * t;
    w.cena.environmentIntensity = A.amb + (B.amb - A.amb) * t;
  }
  porDoSol(w, kk);
  // asfalto e marcações logo abaixo de y = 0: o carro (rodas em y = 0) fica apoiado, sem o pneu entrar no chão
  const dy = ALTURA_DA_PISTA - circ.position.y;
  circ.position.y = ALTURA_DA_PISTA;
  // carros postos com poeNoCircuito ANTES desta chamada descem junto (senão flutuavam 6 cm: card 77, 2026-12-06)
  (circ.userData.carrosNaPista as Set<THREE.Object3D> | undefined)?.forEach((c) => (c.position.y += dy));
  return acender(circ, kk);
}

const sois = new WeakMap<Mundo, THREE.Group>();
/** O sol de verdade no céu, a oeste (-x do mundo), descendo da tarde até sumir no horizonte (k 0,64). */
function porDoSol(w: Mundo, k: number) {
  let g = sois.get(w);
  if (!g) {
    g = new THREE.Group();
    const disco = new THREE.Mesh(new THREE.SphereGeometry(62, 32, 20), new THREE.MeshBasicMaterial({ color: "#fff0b8", fog: false, toneMapped: false }));
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const x = c.getContext("2d")!;
    const r = x.createRadialGradient(128, 128, 8, 128, 128, 128);
    r.addColorStop(0, "rgba(255,236,180,.95)");
    r.addColorStop(0.3, "rgba(255,160,70,.45)");
    r.addColorStop(1, "rgba(255,120,60,0)");
    x.fillStyle = r;
    x.fillRect(0, 0, 256, 256);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), fog: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    halo.scale.setScalar(720);
    g.add(disco, halo);
    g.traverse((o) => (o.userData.foraDoEnquadro = true));
    w.cena.add(g);
    sois.set(w, g);
  }
  const s = g;
  aoRestaurar(() => (s.visible = false));
  s.visible = k > 0.04 && k < 0.66;
  const alt = 0.26 - 0.5 * k; // rad acima do horizonte: ~13° à tarde, abaixo do horizonte no fim
  s.position.set(w.cam.position.x - 3000 * Math.cos(alt), w.cam.position.y + 3000 * Math.sin(alt), w.cam.position.z - 260);
  const disco = s.children[0] as THREE.Mesh;
  (disco.material as THREE.MeshBasicMaterial).color.copy(mistura("#fff4c8", "#ff7a2a", Math.min(1, k / 0.6)));
}

/** Pneus do carro tingidos pela temperatura (azul frio, verde ideal, vermelho quente), inclusive o disco de borrão das
 *  rodas rápidas. Chame DEPOIS de rodasRapidas/retaDeYas, a cada quadro. */
export function tingirPneus(car: THREE.Object3D, cor: string, k = 0.8) {
  realcar(car, ["roda_dianteira_esquerda", "roda_dianteira_direita", "roda_traseira_esquerda", "roda_traseira_direita"], k, cor);
  car.traverse((o) => {
    if (o.name !== "borrao") return;
    o.traverse((x) => {
      const m = (x as THREE.Mesh).material as THREE.MeshBasicMaterial | undefined;
      if (!m) return;
      m.color.set("#ffffff").lerp(new THREE.Color(cor).multiplyScalar(3), k);
      aoRestaurar(() => m.color.set("#ffffff"));
    });
  });
}

/** Cor da temperatura: -1 frio (azul), 0 ideal (verde), 1 quente (vermelho). */
export const corTemperatura = (t: number) => `#${mistura("#27d36b", t < 0 ? "#2f8cff" : "#ff3b2f", Math.min(1, Math.abs(t))).getHexString()}`;

/** Marcações do grid de largada: o colchete branco de cada posição, duas filas alternadas, pole em z = `zPole`
 *  (carro virado para -z; posição i em x = ±1,9 e z = zPole + i * passo). */
export function colchetesDoGrid(n = 22, zPole = 0, passo = 8) {
  const g = new THREE.Group();
  const m = new THREE.MeshBasicMaterial({ color: "#e8e8e8", polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -16 });
  const risco = (l: number, c: number, x: number, z: number) => {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(l, c), m);
    p.rotation.x = -Math.PI / 2;
    p.position.set(x, 0.05, z);
    g.add(p);
  };
  for (let i = 0; i < n; i++) {
    const x = i % 2 ? -1.9 : 1.9, z = zPole + i * passo - 3.15;
    risco(2.7, 0.22, x, z);
    for (const s of [-1.35, 1.35]) risco(0.18, 1.1, x + s, z + 0.55);
    risco(0.9, 0.16, x + (i % 2 ? -2.3 : 2.3), z); // traço de referência no acostamento
  }
  g.traverse((o) => (o.userData.foraDoEnquadro = true));
  return g;
}

/** Três pneus Pirelli em pé no asfalto (macio, médio, duro), banda no chão, um ao lado do outro em x. */
export function jogoDePneus() {
  const g = new THREE.Group();
  ["macio", "medio", "duro"].forEach((c, i) => {
    const r = roda((i - 1) * 1.05, 0, 0.36, 0.34, c);
    r.rotation.y = Math.PI / 2; // a lateral com as marcações virada para +z
    r.name = `pneu_${c}`;
    g.add(r);
  });
  return g;
}

/** Cenas de reta feitas para o set "pista" (carro andando em -z) dentro do Yas Marina de verdade: gira e desloca o
 *  circuito para a reta oposta (f = 0,36; ~1,1 km reto) ficar sobre o eixo -z, com o ponto `f` em z = `z0`; esconde a
 *  pista genérica, abre a névoa e aplica a hora do dia. Chame DEPOIS da câmera. */
export function retaDeYas(w: Mundo, circ: THREE.Object3D, hora: number, f = 0.36, z0 = -350, v = 80) {
  const pts = (circ.userData.circuito as { pontos: THREE.Vector3[] }).pontos;
  const N = pts.length, i = Math.floor(f * N) % N;
  const t = pts[(i + 8) % N].clone().sub(pts[(i - 8 + N) % N]).normalize();
  circ.rotation.y = Math.PI - Math.atan2(t.x, t.z);
  const p = pts[i].clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), circ.rotation.y);
  circ.position.set(-p.x, ALTURA_DA_PISTA, z0 - p.z);
  w.sets.pista.visible = false;
  const nv = w.cena.fog as THREE.Fog;
  nv.near = 350;
  nv.far = 2600;
  const lamp = yasHora(w, circ, hora);
  // o mesmo asfalto (grão, juntas, postes) com o carro parado ou andando e em qualquer altura de câmera: ligar isso
  // só na arrancada fazia o chão mudar no meio do plano (Felipe, 2026-12-03)
  circ.updateMatrixWorld(true);
  const olho = circ.worldToLocal(w.cam.position.clone());
  marcarCarro(circ, v);
  marcarCamera(circ, olho.x, olho.z);
  if (v > 1) for (const c of w.carros) if (c.visible) rodasRapidas(c, v); // borrão das rodas
  return lamp;
}

// ------------------------------------------------------------------------------------------------ box
const boxes = new WeakMap<Mundo, { g: THREE.Group; luzes: Luz[] }>();

function montarBox() {
  const g = new THREE.Group();
  const luzes: Luz[] = [];
  const caixa = (l: number, a: number, p: number, m: THREE.Material, x: number, y: number, z: number) => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(l, a, p), m);
    o.position.set(x, y, z);
    o.castShadow = o.receiveShadow = true;
    g.add(o);
    return o;
  };
  const chao = (l: number, x: number, y: number, cor: string, comp = 420) => {
    const o = new THREE.Mesh(new THREE.PlaneGeometry(l, comp), mat(cor, { roughness: 0.95 }));
    o.rotation.x = -Math.PI / 2;
    o.position.set(x, y, -60);
    o.receiveShadow = true;
    g.add(o);
  };
  chao(900, 0, -0.09, "#8d7756", 900); // areia em volta
  chao(20, 2.4, -0.03, "#3f434b"); // pit lane
  chao(5.4, 9.8, -0.022, "#8f9198"); // pátio das garagens
  chao(12, 18.4, -0.018, "#5d6169"); // piso dentro das garagens
  chao(18, -19, -0.025, "#34373e"); // pista, depois do muro
  chao(5, -30.5, -0.02, "#3fa9d6"); // escape azul
  const branco = new THREE.MeshBasicMaterial({ color: "#e9e9ea" });
  for (const [x, l] of [[-7.4, 0.18], [6.9, 0.18], [-10.6, 0.25], [-27.6, 0.25]]) caixa(l, 0.012, 420, branco, x, -0.012, -60);
  for (let z = -240; z < 140; z += 4) caixa(1, 0.06, 2, mat(Math.floor(z / 4) % 2 ? "#d92b2b" : "#f2f2f2"), -28.4, 0, z);
  // muro dos boxes, com as bancadas dos engenheiros e telas
  const concreto = mat("#d5d8de"), escuro = mat("#22252c"), tela = mat("#7fc7ff", { emissive: "#4aa8ff", emissiveIntensity: 0.9 });
  caixa(0.6, 1.1, 420, concreto, -8.7, 0.55, -60);
  const cores = ["#c8102e", "#ff7a00", "#00a19a", "#1b3fbf", "#6a2fb0", "#e8b400", "#2b2f38", "#0b7a45", "#e8e8ee", "#0a2a66", "#b51f5a"];
  for (let k = -9; k <= 5; k++) {
    const z = 6 + k * 15, cor = mat(cores[((k % 11) + 11) % 11], { roughness: 0.6 });
    // banca no muro
    caixa(1.4, 0.12, 4.6, cor, -8.7, 2.55, z);
    for (const dz of [-2.1, 2.1]) caixa(0.08, 1.4, 0.08, escuro, -8.4, 1.8, z + dz);
    for (const dz of [-1.2, 0, 1.2]) caixa(0.06, 0.45, 0.85, tela, -8.45, 1.55, z + dz);
    // garagem: pilares, fundo aceso, bancadas, pneus, faixa da equipe, andar de vidro
    caixa(11.5, 4.6, 1.1, concreto, 18.2, 2.3, z - 7.5);
    const fundo = mat("#e8e4da", { emissive: "#fff0d0", emissiveIntensity: 0.15 });
    luzes.push([fundo, 0.55]);
    caixa(0.4, 4.4, 13.9, fundo, 23.6, 2.2, z);
    caixa(2, 1, 9, escuro, 21.8, 0.5, z);
    for (const dz of [-3, 0, 3]) caixa(0.12, 1.3, 2.2, tela, 23.3, 2.4, z + dz);
    for (let i = 0; i < 4; i++) {
      const pn = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.34, 24), mat("#15161a"));
      pn.position.set(14.2, 0.17 + i * 0.36, z - 6.2);
      g.add(pn);
    }
    const lamp = mat("#ffffff", { emissive: "#fff6e4", emissiveIntensity: 0.5 });
    luzes.push([lamp, 2.2]);
    caixa(0.3, 0.12, 12, lamp, 14.5, 4.35, z);
    caixa(11.8, 1.2, 15, cor, 18.1, 5.2, z);
    const vidro = mat("#3a4a60", { roughness: 0.25, metalness: 0.4, emissive: "#ffdca6", emissiveIntensity: 0.1 });
    luzes.push([vidro, 0.7]);
    caixa(10.5, 3.6, 14.4, vidro, 18.8, 7.6, z);
    caixa(12.6, 0.4, 15, concreto, 18.2, 9.6, z);
    for (const dz of [-7.2, -2.4, 2.4, 7.2]) caixa(0.25, 3.6, 0.25, concreto, 13.5, 7.6, z + dz);
  }
  // do outro lado da pista: muro colorido, arquibancada com a torcida e a cobertura branca em tendas
  for (let k = -24; k < 16; k++) caixa(0.5, 1.3, 8.8, mat(["#1b3fbf", "#f2f2f2", "#c8102e", "#0b7a45"][((k % 4) + 4) % 4]), -34, 0.65, k * 9);
  const gente = mat("#ffffff", { map: torcida(), side: THREE.DoubleSide, emissive: "#ffffff", emissiveMap: torcida(), emissiveIntensity: 0 });
  const lona = mat("#f7f8fa", { roughness: 0.6, side: THREE.DoubleSide, emissive: "#ffe2a0", emissiveIntensity: 0 });
  luzes.push([gente, 0.45], [lona, 0.35]);
  const perfil = [[1, 0], [0.72, 0.16], [0.45, 0.36], [0.22, 0.62], [0.07, 0.9], [0, 1.2]].map(([r, y]) => new THREE.Vector2(r, y));
  const tenda = new THREE.LatheGeometry(perfil, 4);
  tenda.rotateY(Math.PI / 4);
  for (let z = -230; z <= 130; z += 20) {
    const t = new THREE.Mesh(new THREE.PlaneGeometry(20, 17), gente);
    t.rotation.set(0, Math.PI / 2, 0);
    t.rotateX(-0.95);
    t.position.set(-45, 7.5, z);
    const c = new THREE.Mesh(tenda, lona);
    c.scale.set(15, 8, 15);
    c.position.set(-50, 17, z);
    g.add(t, c);
    caixa(1, 18, 1, concreto, -57, 9, z + 10);
  }
  // refletores dos dois lados
  const farol = mat("#ffffff", { emissive: "#fff4de", emissiveIntensity: 0.4 });
  luzes.push([farol, 4]);
  for (let z = -230; z <= 130; z += 45) for (const x of [-32, 27]) {
    caixa(0.5, 22, 0.5, mat("#59606b"), x, 11, z);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) caixa(0.3, 0.8, 1.2, farol, x, 22.2 + j, z - 2.4 + i * 1.6);
  }
  // o hotel W ao fundo, no fim da reta
  const led = new THREE.MeshBasicMaterial({ color: "#ffffff", side: THREE.DoubleSide });
  const aceso = { value: 0 };
  led.userData.aceso = aceso;
  led.onBeforeCompile = (s) => {
    s.uniforms.uAceso = aceso;
    s.fragmentShader = "uniform float uAceso;\n" + s.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\n diffuseColor.rgb = mix(vec3(0.72, 0.76, 0.82), diffuseColor.rgb * 1.2, uAceso);");
  };
  led.customProgramCacheKey = () => "casca_w";
  const rosa = new THREE.Color("#ff4f7d"), azul = new THREE.Color("#2f8bff");
  const w = casca(-34, 210, 46, 20, 0, (x) => rosa.clone().lerp(azul, Math.max(0, Math.min(1, (x + 70) / 80))), led);
  g.add(w.g);
  luzes.push(w.base);
  g.traverse((o) => (o.userData.foraDoEnquadro = true));
  return { g, luzes, led };
}

/** Ambiente de box de Yas Marina para as cenas do set "pit": garagens acesas com a faixa de cada equipe (fachada em
 *  x = 12,45 m, como no set), muro dos boxes, pista, arquibancada de cobertura branca, refletores, o hotel W ao fundo e
 *  o céu na hora pedida (0 tarde, 1 noite). Chame DEPOIS da câmera, a cada quadro. */
export function boxDeYas(w: Mundo, hora = 1) {
  let b = boxes.get(w) as (ReturnType<typeof montarBox>) | undefined;
  if (!b) {
    b = montarBox();
    w.cena.add(b.g);
    boxes.set(w, b);
  }
  const box = b;
  box.g.visible = true;
  aoRestaurar(() => (box.g.visible = false));
  w.sets.pit.visible = false;
  const nv = w.cena.fog as THREE.Fog;
  nv.near = 160;
  nv.far = 900;
  const lamp = yasHora(w, new THREE.Group(), hora);
  for (const [m, f] of box.luzes) m.emissiveIntensity = f * lamp;
  box.led.userData.aceso.value = lamp;
  return lamp;
}
