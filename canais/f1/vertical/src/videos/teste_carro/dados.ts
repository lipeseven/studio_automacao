// Lê circuito.json + circuito.bin (gerados por preparar.py): malhas em metros, linha do carro na volta fechada, altura do piso
// em (metro, lado), torcida, árvores e mastros.
import * as THREE from "three";
import { staticFile } from "remotion";

type Ref = [number, number];
type Parte = [ini: number, n: number, x: number, y: number, z: number, r: number];
type Man = { malhas: Record<string, { pos: Ref; cor: Ref; ind: Ref; sd?: Ref; partes: Parte[] }>; volta: number; ds: number; md: number } & Record<"carro" | "torcida" | "arvores" | "mastros" | "tufos" | "alt" | "leito" | "vazio", Ref> & { grade: number[] };
export type Ponto = { x: number; y: number; z: number; tx: number; tz: number; curv: number; v: number };
export type Dados = {
  geo: Record<string, THREE.BufferGeometry[]>; torcida: Float32Array; arvores: Float32Array; mastros: Float32Array; tufos: Float32Array; volta: number;
  altura: (x: number, z: number) => number; vazio: (x: number, z: number) => boolean; naLinha: (s: number) => Ponto; piso: (s: number, d: number) => number;
  /** ponto do piso no metro s, d metros à direita da linha ideal */ em: (s: number, d: number) => THREE.Vector3; grade: number[];
};

export async function carregar(): Promise<Dados> {
  const [man, buf] = await Promise.all([fetch(staticFile("circuito.json")).then((r) => r.json() as Promise<Man>), fetch(staticFile("circuito.bin")).then((r) => r.arrayBuffer())]);
  const f = (r: Ref) => new Float32Array(buf, r[0], r[1]);
  const geo: Dados["geo"] = {};
  const c = new THREE.Color();
  for (const [nome, m] of Object.entries(man.malhas)) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(f(m.pos), 3));
    const b = new Uint8Array(buf, m.cor[0], m.cor[1]), cor = new Float32Array(b.length);
    for (let i = 0; i < b.length; i += 3) c.setRGB(b[i] / 255, b[i + 1] / 255, b[i + 2] / 255, THREE.SRGBColorSpace).toArray(cor, i);
    g.setAttribute("color", new THREE.BufferAttribute(cor, 3));
    if (m.sd) g.setAttribute("sd", new THREE.BufferAttribute(f(m.sd), 2));
    const ind = new Uint32Array(buf, m.ind[0], m.ind[1]);
    g.setIndex(new THREE.BufferAttribute(ind, 1));
    g.computeVertexNormals();
    // um pedaço por célula de 260 m, com os mesmos vértices: o que está fora do quadro não é desenhado
    geo[nome] = m.partes.map(([i, n, x, y, z, r]) => {
      const p = new THREE.BufferGeometry();
      for (const a of Object.keys(g.attributes)) p.setAttribute(a, g.getAttribute(a));
      p.setIndex(new THREE.BufferAttribute(ind.subarray(i, i + n), 1));
      p.boundingSphere = new THREE.Sphere(new THREE.Vector3(x, y, z), r);
      return p;
    });
  }
  const alt = f(man.alt), vz = f(man.vazio), [x0, z0, passo, W, H] = man.grade;
  const altura = (x: number, z: number) => {
    const u = Math.max(0, Math.min(W - 1.001, (x - x0) / passo)), v = Math.max(0, Math.min(H - 1.001, (z - z0) / passo));
    const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, q = (k: number, l: number) => alt[(j + l) * W + i + k];
    return (q(0, 0) * (1 - a) + q(1, 0) * a) * (1 - b) + (q(0, 1) * (1 - a) + q(1, 1) * a) * b;
  };
  const vazio = (x: number, z: number) => { const i = Math.round((x - x0) / passo), j = Math.round((z - z0) / passo); return i < 0 || j < 0 || i >= W || j >= H || vz[j * W + i] > 0.5; };
  const carro = f(man.carro).slice(), n = carro.length / 7;
  { // velocidade pela curva: aderência lateral, freada forte e retomada mais lenta (a do mod não serve: lenta até na reta)
    const v = Float64Array.from({ length: n }, (_, i) => Math.min(80, Math.sqrt(27 / Math.max(1e-4, Math.abs(carro[i * 7 + 5]))))), ds = man.ds;
    for (let q = 0; q < 2; q++) { for (let i = 0; i < n; i++) { const j = (i + 1) % n; v[j] = Math.min(v[j], Math.sqrt(v[i] ** 2 + 2 * (13 - 0.10 * v[i]) * ds)); } for (let i = n - 1; i >= 0; i--) { const j = (i + 1) % n; v[i] = Math.min(v[i], Math.sqrt(v[j] ** 2 + 2 * 34 * ds)); } }
    for (let i = 0; i < n; i++) { let m = 0; for (let k = -8; k <= 8; k++) m += v[(i + k + n) % n]; carro[i * 7 + 6] = m / 17; }
  }
  const naLinha = (s: number): Ponto => {
    const u = ((((s % man.volta) + man.volta) % man.volta) / man.ds) % n, i = Math.floor(u), a = u - i, k1 = (i + 1) % n;
    const v = (k: number) => carro[i * 7 + k] * (1 - a) + carro[k1 * 7 + k] * a;
    const L = Math.hypot(v(3), v(4)) || 1;
    return { x: v(0), y: piso(s, 0), z: v(2), tx: v(3) / L, tz: v(4) / L, curv: v(5), v: v(6) };
  };
  const leito = f(man.leito), nd = man.md * 2 + 1, nl = leito.length / nd, dl = man.ds * 2;
  function piso(s: number, d: number) {
    const u = ((((s % man.volta) + man.volta) % man.volta) / dl) % nl, i = Math.floor(u), a = u - i, i1 = (i + 1) % nl;
    const w = Math.max(0, Math.min(nd - 1.001, d + man.md)), j = Math.floor(w), b = w - j;
    return (leito[i * nd + j] * (1 - b) + leito[i * nd + j + 1] * b) * (1 - a) + (leito[i1 * nd + j] * (1 - b) + leito[i1 * nd + j + 1] * b) * a;
  }
  const em = (s: number, d: number) => { const p = naLinha(s); return new THREE.Vector3(p.x - p.tz * d, piso(s, d), p.z + p.tx * d); };
  return { geo, torcida: f(man.torcida), arvores: f(man.arvores), mastros: f(man.mastros), tufos: f(man.tufos), volta: man.volta, altura, vazio, naLinha, piso, em, grade: man.grade };
}
