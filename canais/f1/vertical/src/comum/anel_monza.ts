// O anel de alta velocidade de Monza (as duas curvas inclinadas de concreto de 1955) e o traçado combinado de 10 km, alinhados à
// pista de hoje. A forma vem da pista oficial ks_monza66 (ferramentas/preparar_anel_monza.py); a inclinação é a real (80% no alto).
//
// ARQUIVOS: anel_monza.json e anel_monza.bin na pasta public do vídeo (originais em dados/modelos3d/pistas/monza/).
// AO MONTAR O PALCO, NESTA ORDEM:
//   const [d, anel] = await Promise.all([carregar(), carregarAnelMonza()]);
//   anel.preparar(d);                                  // ANTES de montarMonza: tira os pedaços do anel do mod, abre espaço na mata, acerta d.altura
//   const v = montarMonza(d, sol); anel.montar(v.grupo);   // DEPOIS: põe concreto, estrutura, chão em volta, mato e guard-rail
// EM `limpar`:       anel.limpar();                    // volta para "hoje", com a fita apagada
// NA TOMADA:         anel.aparencia(1);                // 0 = hoje (concreto velho, mato nas juntas, fora de uso); 1 = em uso (1955)
//                    anel.aparencia(0.5) mistura as duas (envelhecer na frente da câmera); as peças soltas trocam na metade
//   anel.em(s, lado)      ponto, normal e rumo no metro `s` do anel; lado > 0 = para dentro (embaixo), < 0 = para a borda alta (até ±5,6)
//   anel.assentar(g, s, lado, giro)   põe um carro (frente -z, chão y = 0) no concreto, inclinado com ele
//   anel.fita(de, ate, largura)       desenha o traçado combinado, em metros (0 a anel.comprimento), sobre a pista. A volta começa na linha
//                    de chegada, faz a pista (até 5700) e depois o anel. `porCima: true` = não some atrás das árvores (vista do alto)
//   anel.tracado          os pontos crus: x, y, z, 1 se está no anel; de 4 em 4 m
// LUGARES: curva norte = metros 290 a 1280 (a pista de hoje passa por baixo no 1015); reta leste 1400 a 2350; curva sul 2400 a 3380.
// Sombra: ponha anel.emUso na `chave` da sombra do cenário, em `aplicar`. As malhas do anel já nascem com castShadow, então entram na lista `projetam` do palco se `montar` vier antes dela.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { staticFile } from "remotion";

/** O que o anel usa dos Dados da pista (dados.ts de qualquer vídeo de Monza). */
export type PistaDeHoje = { geo: Record<string, THREE.BufferGeometry[]>; arvores: Float32Array; altura: (x: number, z: number) => number; em: (s: number, d: number) => THREE.Vector3 };
type Ref = [number, number];
type Man = { passo: number; de: number; n: number; kp: number; grade: [number, number, number, number, number]; comp: number; passo_tr: number; fim_uso: number } & Record<string, Ref>;
const srgb = (h: string) => { const c = new THREE.Color(h); return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`; };
const RUIDO = "float a_r(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float a_n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(a_r(i),a_r(i+vec2(1,0)),f.x),mix(a_r(i+vec2(0,1)),a_r(i+vec2(1,1)),f.x),f.y);}\n";
const sorte = (semente: number) => { let s = semente; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };

export async function carregarAnelMonza(): Promise<AnelMonza> {
  const [man, buf] = await Promise.all([fetch(staticFile("anel_monza.json")).then((r) => r.json() as Promise<Man>), fetch(staticFile("anel_monza.bin")).then((r) => r.arrayBuffer())]);
  return new AnelMonza(man, buf);
}

export class AnelMonza {
  grupo = new THREE.Group(); tracado: Float32Array; comprimento: number;
  private uso = { value: 0 }; private uFita = { value: new THREE.Vector4(0, 0, 6, 0.35) };
  private mascara: THREE.DataTexture; private c: Float32Array; private p: Float32Array; private N: number; private K: number; private malhaFita: THREE.Mesh; private velho = new THREE.Group(); private novo = new THREE.Group(); private piso!: THREE.Mesh; private pontas: [number, number]; private fimNovo: number;
  constructor(private m: Man, private buf: ArrayBuffer) {
    this.c = this.f("centro"); this.p = this.f("perfil"); this.N = m.n; this.K = m.kp + 1; this.tracado = this.f("tracado"); this.comprimento = m.comp;
    const [, , , W, H] = m.grade; this.mascara = new THREE.DataTexture(new Uint8Array(buf, m.mask[0], m.mask[1]), W, H, THREE.RedFormat); this.mascara.magFilter = this.mascara.minFilter = THREE.LinearFilter; this.mascara.unpackAlignment = 1; this.mascara.needsUpdate = true;
    this.pontas = [Math.round((6104 - m.de) / m.passo), Math.round((9400 - m.de) / m.passo)]; this.fimNovo = Math.round((m.fim_uso - m.de) / m.passo);
    this.malhaFita = this.fazFita();
  }
  private f(n: string) { return new Float32Array(this.buf, this.m[n][0], this.m[n][1]); }
  private u32(n: string) { return new Uint32Array(this.buf, this.m[n][0], this.m[n][1]); }
  /** comprimento do anel fora da reta principal */
  get metros() { return (this.N - 1) * this.m.passo; }

  // ---------------------------------------------------------------- pista de hoje: abre lugar
  private pistaDeHoje: THREE.Vector3[] = [];
  preparar(d: PistaDeHoje) {
    for (let s = 0; s < 5752; s += 5) this.pistaDeHoje.push(d.em(s, 3));
    for (const nome of Object.keys(d.geo)) {
      const ids = this.m["fora_" + nome] ? this.u32("fora_" + nome) : null; if (!ids?.length) continue;
      const partes = d.geo[nome].map((g) => g.index!.array as Uint32Array), zero = Math.min(...partes.map((a) => a.byteOffset));
      const tudo = new Uint32Array(partes[0].buffer, zero, partes.reduce((n, a) => n + a.length, 0)); // o índice da malha inteira; as partes são janelas dele
      for (const t of ids) tudo[t * 3 + 1] = tudo[t * 3 + 2] = tudo[t * 3];
    }
    const a = this.f("arv_y"); for (let i = 0; i < a.length; i += 2) d.arvores[a[i] * 5 + 1] = a[i + 1];
    for (const i of this.u32("some")) { d.arvores[i * 5 + 1] -= 60; d.arvores[i * 5 + 3] = 0.01; }
    const n = this.f("novas"), j = new Float32Array(d.arvores.length + n.length); j.set(d.arvores); j.set(n, d.arvores.length); d.arvores = j;
    const alt = this.f("alt"), mk = new Uint8Array(this.buf, this.m.mask[0], this.m.mask[1]), [x0, z0, pg, W, H] = this.m.grade, antes = d.altura;
    d.altura = (x, z) => {
      const u = (x - x0) / pg, v = (z - z0) / pg, i = Math.floor(u), k = Math.floor(v); if (i < 0 || k < 0 || i >= W - 1 || k >= H - 1 || !(mk[k * W + i] | mk[k * W + i + 1] | mk[(k + 1) * W + i] | mk[(k + 1) * W + i + 1])) return antes(x, z);
      const a_ = u - i, b = v - k, q = (r: number, s: number) => alt[(k + s) * W + i + r]; return (q(0, 0) * (1 - a_) + q(1, 0) * a_) * (1 - b) + (q(0, 1) * (1 - a_) + q(1, 1) * a_) * b;
    };
  }

  // ---------------------------------------------------------------- montagem
  montar(cenario: THREE.Object3D) {
    const [x0, z0, pg, W, H] = this.m.grade, uM = { value: this.mascara }, uv = `(vMundo - vec2(${x0.toFixed(1)}, ${z0.toFixed(1)})) / ${(pg).toFixed(1)}`;
    const amostra = `texture2D(mAnel, (${uv} + 0.5) / vec2(${W.toFixed(1)}, ${H.toFixed(1)})).r`;
    const recorta = (m: THREE.Material, dentro: boolean) => {
      const antes = m.onBeforeCompile.bind(m), chave = m.customProgramCacheKey.bind(m);
      m.onBeforeCompile = (s, r) => { antes(s, r); s.uniforms.mAnel = uM; s.vertexShader = "varying vec2 vMundo;\n" + s.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\nvMundo = (modelMatrix * vec4(transformed, 1.0)).xz;"); s.fragmentShader = "varying vec2 vMundo; uniform sampler2D mAnel;\n" + s.fragmentShader.replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>\nif (${amostra} ${dentro ? "<=" : ">"} 0.5) discard;`); };
      m.customProgramCacheKey = () => chave() + "_anel" + +dentro; m.needsUpdate = true;
    };
    // o gramado de hoje sai de onde entra o nosso
    const feitos = new Set<THREE.Material>();
    cenario.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (!m || Array.isArray(m) || feitos.has(m)) return; if (["chao", "fundo"].includes(m.customProgramCacheKey())) { feitos.add(m); recorta(m, false); } });
    const chao = this.fazChao(); recorta(chao.material as THREE.Material, true);
    this.piso = this.fazPiso(); this.grupo.add(chao, this.piso, this.fazEstrutura());
    this.guardas(); this.mato(); this.grupo.add(this.velho, this.novo, this.malhaFita); cenario.add(this.grupo); this.limpar();
  }
  private mat(o: THREE.MeshStandardMaterialParameters, nome: string, frag: string, vert = "", sd = true, vary = "") {
    const m = new THREE.MeshStandardMaterial({ roughness: 0.92, metalness: 0, envMapIntensity: 0, ...o });
    m.onBeforeCompile = (s) => {
      s.uniforms.uso = this.uso; const topo = `uniform float uso; ${sd ? "varying vec2 vSd;" : ""} varying vec3 vL; ${vary}\n`;
      s.vertexShader = topo + (sd ? "attribute vec2 sd;\n" : "") + s.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>\nvL = position; ${sd ? "vSd = sd;" : ""} ${vert}`);
      s.fragmentShader = topo + RUIDO + s.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>\n${frag}`);
    };
    m.customProgramCacheKey = () => "anel_" + nome; return m;
  }
  private malha(pos: ArrayLike<number>, sd: ArrayLike<number> | null, ind: ArrayLike<number> | null, m: THREE.Material, sombra = true) {
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(Float32Array.from(pos), 3)); if (sd) g.setAttribute("sd", new THREE.BufferAttribute(Float32Array.from(sd), 2)); if (ind) g.setIndex(new THREE.BufferAttribute(Uint32Array.from(ind), 1)); g.computeVertexNormals();
    const o = new THREE.Mesh(g, m); o.castShadow = sombra; o.receiveShadow = true; return o;
  }
  private fazPiso() {
    const pos: number[] = [], sd: number[] = [], ind: number[] = [], K = this.K;
    for (let i = 0; i < this.N; i++) for (let k = 0; k < K; k++) { const l = (k / (K - 1)) * 2 - 1, [x, z, tx, tz, w] = this.c.subarray(i * 5, i * 5 + 5); pos.push(x - tz * l * w, this.p[i * K + k], z + tx * l * w); sd.push(i * this.m.passo, l * w); if (i && k) { const b = i * K + k; ind.push(b - K - 1, b - 1, b - K, b - K, b - 1, b); } }
    return this.malha(pos, sd, ind, this.mat({ side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }, "piso", `{
      float s = vSd.x, l = vSd.y, h = clamp((5.7 - l) / 11.4, 0.0, 1.0); // h = 1 na borda alta
      vec2 pl = vec2(s / 5.0, (l + 5.7) / 2.85), id = floor(pl), f = fract(pl); float af = max(fwidth(s), fwidth(l));
      vec2 dj = min(f, 1.0 - f) * vec2(5.0, 2.85); float j = min(dj.x, dj.y), tom = a_r(id + 3.7);
      float grosso = a_n(vec2(s * 0.05, l * 0.23)) * 0.6 + a_n(vec2(s * 0.31, l * 0.7)) * 0.4, fino = a_n(vec2(s * 2.3, l * 5.0));
      float escorre = a_n(vec2(s * 1.35, l * 0.12)) * 0.65 + a_n(vec2(s * 4.2, l * 0.2)) * 0.35;
      float perto = 1.0 - smoothstep(0.06, 0.5, af);
      // em uso: concreto claro, placas marcadas, trilho de borracha, faixas amarelas
      vec3 nv = mix(${srgb("#a9a8a2")}, ${srgb("#bdbbb3")}, tom) * (0.95 + 0.10 * grosso);
      nv *= 1.0 - 0.17 * (exp(-pow((l + 0.6) / 1.1, 2.0)) + exp(-pow((l - 2.4) / 0.9, 2.0))) * (0.7 + 0.6 * a_n(vec2(l * 9.0, s * 0.05)));
      nv = mix(nv, ${srgb("#77766f")}, (1.0 - smoothstep(0.03, 0.05 + af, j)) * 0.8);
      float fx = min(abs(l + 1.85), abs(l - 1.95)); nv = mix(nv, ${srgb("#e8bd2f")}, 1.0 - smoothstep(0.07, 0.08 + af, fx));
      // hoje: manchado, escorrido de cima para baixo, juntas abertas com mato, trincas, musgo e folhas embaixo
      vec3 vl = mix(${srgb("#7d7b72")}, ${srgb("#a5a296")}, smoothstep(0.25, 0.75, grosso * 0.65 + tom * 0.35));
      vl = mix(vl, ${srgb("#5b5b54")}, smoothstep(0.52, 0.82, escorre) * (0.2 + 0.5 * h));
      vl = mix(vl, ${srgb("#aba79a")}, smoothstep(0.66, 0.74, a_n(vec2(s * 0.42 + 9.0, l * 0.9))) * 0.55);
      vl *= 0.93 + 0.14 * fino * perto + 0.03;
      // trinca: no máximo uma por placa, reta e quebrada em dois ou três lances, de uma junta à outra
      float tz = a_r(id + 11.3), incl = (a_r(id + 5.1) - 0.5) * 1.3, dente = abs(fract(f.x * 3.0 + tz * 3.0) - 0.5) * 0.16 + abs(fract(f.x * 7.0 + tz) - 0.5) * 0.05;
      float tr = abs(f.y - (0.3 + 0.4 * tz) - incl * (f.x - 0.5) - dente) * 2.85; vl = mix(vl, ${srgb("#45453f")}, (1.0 - smoothstep(0.012, 0.022 + af, tr)) * 0.8 * step(0.52, a_r(id + 1.9)) * smoothstep(0.0, 0.25, abs(f.x - step(0.5, tz)))); 
      float mt = a_n(vec2(s * 0.8 + l * 0.6, l * 1.7 - s * 0.2)), abre = 0.045 + 0.17 * smoothstep(0.42, 0.8, mt); 
      vl = mix(vl, ${srgb("#4a4b44")}, 1.0 - smoothstep(0.03, 0.05 + af, j)); vl = mix(vl, mix(${srgb("#4f7a33")}, ${srgb("#7fa046")}, fino), (1.0 - smoothstep(abre, abre + 0.03 + af, j)) * smoothstep(0.40, 0.5, mt));
      float ba = l + (a_n(vec2(s * 0.35, 2.0)) - 0.5) * 3.0 + (a_n(vec2(s * 1.6, l)) - 0.5) * 1.2; vl = mix(vl, ${srgb("#5b7438")}, smoothstep(3.7, 4.1, ba) * 0.85); vl = mix(vl, ${srgb("#8c7a48")}, smoothstep(4.4, 4.7, ba) * step(0.45, a_n(vec2(s, l) * 3.1)) * 0.9);
      vl = mix(vl, mix(vl, ${srgb("#d8b54a")}, 0.35), (1.0 - smoothstep(0.06, 0.07 + af, fx)) * step(0.55, a_n(vec2(s * 0.7, l * 3.0))));
      diffuseColor.rgb = mix(vl, nv, uso);
    }`));
  }
  private fazChao() {
    const L = this.f("lados"), T = this.f("terreno"), M = L.length, pos: number[] = [], sd: number[] = [], ind: number[] = [];
    for (let i = 0; i < this.N; i++) for (let k = 0; k < M; k++) { const [x, z, tx, tz] = this.c.subarray(i * 5, i * 5 + 4); pos.push(x - tz * L[k], T[i * M + k], z + tx * L[k]); sd.push(i * this.m.passo, L[k]); if (i && k) { const b = i * M + k; ind.push(b - M - 1, b - 1, b - M, b - M, b - 1, b); } }
    return this.malha(pos, sd, ind, this.mat({ side: THREE.DoubleSide }, "chao", `{
      float a = abs(vSd.y), m = a_n(vL.xz * 0.035) * 0.6 + a_n(vL.xz * 0.11) * 0.4, corte = step(0.5, fract(vSd.x / 14.0)), perto = 1.0 - smoothstep(12.0, 24.0, a);
      vec3 longe = mix(${srgb("#4d9940")}, ${srgb("#80ba47")}, smoothstep(0.3, 0.7, m));
      vec3 nv = mix(longe, mix(${srgb("#70c245")}, ${srgb("#5caa3f")}, corte), perto * step(0.0, vSd.y));
      vec3 vl = mix(${srgb("#46793a")}, ${srgb("#7a9a45")}, smoothstep(0.35, 0.65, a_n(vL.xz * 0.21) * 0.6 + m * 0.4)); vl = mix(vl, ${srgb("#7f7443")}, smoothstep(0.62, 0.72, a_n(vL.xz * 0.45 + 20.0)) * 0.7 * (1.0 - smoothstep(14.0, 30.0, a)));
      diffuseColor.rgb = mix(mix(vl, longe, smoothstep(26.0, 40.0, a)), nv, uso) * (0.92 + 0.16 * a_n(vL.xz * 1.7));
      if (a < 5.4) diffuseColor.rgb *= 0.62; // debaixo do concreto
    }`), false);
  }
  private fazEstrutura() {
    return this.malha(this.f("estrutura"), this.f("estrutura_sd"), null, this.mat({ flatShading: true, side: THREE.DoubleSide }, "estrutura", `{
      float m = a_n(vec2(vSd.x * 0.3, vL.y * 0.8)) * 0.6 + a_n(vec2(vSd.x * 1.7, vL.y * 0.35)) * 0.4;
      vec3 nv = mix(${srgb("#aeaca4")}, ${srgb("#c0beb6")}, m), vl = mix(${srgb("#6a6a62")}, ${srgb("#96938a")}, smoothstep(0.3, 0.7, m)); vl = mix(vl, ${srgb("#46483f")}, smoothstep(0.58, 0.8, a_n(vec2(vSd.x * 1.1, vL.y * 0.15))) * 0.7); vl = mix(vl, ${srgb("#58703a")}, smoothstep(0.66, 0.74, a_n(vec2(vSd.x * 0.5 + 5.0, vL.y * 0.9))) * 0.6);
      diffuseColor.rgb = mix(vl, nv, uso);
    }`));
  }
  /** Guard-rail no alto da inclinação (dos dois tempos) e no gramado de dentro (só em uso). */
  private guardas() {
    const aco = this.mat({ side: THREE.DoubleSide, roughness: 0.6 }, "aco", `{ float m = a_n(vec2(vSd.x * 0.6, vSd.y * 3.0)) * 0.6 + a_n(vec2(vSd.x * 3.0, vSd.y * 2.0)) * 0.4; vec3 nv = ${srgb("#c9d0d8")}, vl = mix(${srgb("#8b9196")}, ${srgb("#8a4f2c")}, smoothstep(0.36, 0.6, m)); diffuseColor.rgb = mix(vl, nv, uso); }`);
    const perfil = [[0, 0.32], [0.07, 0.40], [0.07, 0.47], [0, 0.53], [0.07, 0.60], [0.07, 0.67], [0, 0.75]], r = sorte(4242), M4 = new THREE.Matrix4();
    const faz = (base: (s: number) => { p: THREE.Vector3; fora: THREE.Vector3; cima: THREE.Vector3 }, a: number, b: number, falha: number, pai: THREE.Object3D) => {
      const pos: number[] = [], sd: number[] = [], ind: number[] = [], mt: THREE.Matrix4[] = [];
      for (let s = a; s < b; s += 4) { const q = base(s); mt.push(new THREE.Matrix4().makeBasis(q.cima.clone().cross(q.fora).normalize(), q.cima, q.fora.clone().normalize()).setPosition(q.p.clone().addScaledVector(q.fora, 0.13)));
        if (r() < falha) continue; const cai = r() < falha * 1.5 ? 0.22 : 0; const i0 = pos.length / 3; for (const [e, t] of [[0, s], [1, Math.min(b, s + 4)]]) { const g = base(t); perfil.forEach(([fo, al], k) => { const v = g.p.clone().addScaledVector(g.fora, 0.02 + fo * -1 + 0.07).addScaledVector(g.cima, al - (e ? cai : 0)); pos.push(v.x, v.y, v.z); sd.push(t, k * 0.1); }); }
        const n = perfil.length; for (let k = 1; k < n; k++) ind.push(i0 + k - 1, i0 + n + k - 1, i0 + k, i0 + k, i0 + n + k - 1, i0 + n + k); }
      pai.add(this.malha(pos, sd, ind, aco)); const g = new THREE.BoxGeometry(0.12, 0.95, 0.1).translate(0, 0.33, 0); g.setAttribute("sd", new THREE.BufferAttribute(new Float32Array(g.getAttribute("position").count * 2).map((_, i) => i * 0.13), 2));
      const im = new THREE.InstancedMesh(g, aco, mt.length); mt.forEach((m, i) => im.setMatrixAt(i, M4.copy(m))); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; pai.add(im);
    };
    const alto = (s: number) => { const q = this.em(s, -this.meia(s) + 0.05), fora = q.dentro.clone().multiplyScalar(-1); return { p: q.p, fora, cima: q.n.clone().lerp(new THREE.Vector3(0, 1, 0), 0.35).normalize() }; };
    const baixo = (s: number) => { const q = this.em(s, 0), l = this.meia(s) + 4.4, p = q.p.clone().addScaledVector(new THREE.Vector3(q.dentro.x, 0, q.dentro.z).normalize(), l); p.y = this.solo(s, l); return { p, fora: new THREE.Vector3(q.dentro.x, 0, q.dentro.z).normalize(), cima: new THREE.Vector3(0, 1, 0) }; };
    const [i, f] = this.pontas.map((k) => k * this.m.passo); faz(alto, i + 100, f - 20, 0.07, this.velho); faz(alto, i + 60, f, 0, this.novo); faz(baixo, i + 60, 990, 0, this.novo); faz(baixo, 1040, f, 0, this.novo);
  }
  /** Mato nas juntas, moitas na beirada e mudas do lado de fora (só hoje). */
  private mato() {
    const r = sorte(777), cor = (g: THREE.BufferGeometry, h: string) => { const q = g.index ? g.toNonIndexed() : g, n = q.getAttribute("position").count, a = new Float32Array(n * 3), c = new THREE.Color(h); for (let i = 0; i < n; i++) c.toArray(a, i * 3); q.setAttribute("color", new THREE.BufferAttribute(a, 3)); q.deleteAttribute("uv"); return q; };
    const tufo = mergeGeometries([0, 1, 2, 3, 4].map((k) => cor(new THREE.ConeGeometry(0.05, 0.4, 3).translate(0, 0.19, 0).rotateZ((k - 2) * 0.33).rotateY(k * 1.7), k % 2 ? "#ffffff" : "#d9e6c0")))!;
    const bola = (e: number, x: number, y: number, z: number, h: string) => cor(new THREE.IcosahedronGeometry(e, 1).scale(1, 0.8, 1).translate(x, y, z), h);
    const moita = mergeGeometries([bola(0.5, 0, 0.35, 0, "#ffffff"), bola(0.36, 0.42, 0.26, 0.1, "#dfe9c8"), bola(0.34, -0.36, 0.25, -0.15, "#cfdcb4"), bola(0.27, 0.05, 0.62, 0.12, "#f4ffd8")])!;
    for (const g of [tufo, moita]) g.computeVertexNormals();
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95, envMapIntensity: 0 }), [a, b] = this.pontas.map((k) => k * this.m.passo), T = new THREE.Object3D(), Y = new THREE.Vector3(0, 1, 0), c = new THREE.Color();
    // repartido em trechos de 120 m: só o que está no quadro é desenhado
    const planta = (g: THREE.BufferGeometry, l: { p: THREE.Vector3; e: number; cor: string; s: number }[], sombra: boolean) => { const cel = new Map<number, typeof l>(); for (const q of l) { const k = Math.floor(q.s / 120); (cel.get(k) ?? cel.set(k, []).get(k)!).push(q); }
      for (const v of cel.values()) { const im = new THREE.InstancedMesh(g, m, v.length); v.forEach((q, i) => { T.position.copy(q.p); T.quaternion.setFromAxisAngle(Y, r() * 6.283); T.scale.set(q.e, q.e * (0.75 + r() * 0.6), q.e); T.updateMatrix(); im.setMatrixAt(i, T.matrix); im.setColorAt(i, c.set(q.cor).offsetHSL((r() - 0.5) * 0.03, 0, (r() - 0.5) * 0.08)); }); im.computeBoundingSphere(); im.castShadow = sombra; im.receiveShadow = true; this.velho.add(im); } };
    const tufos: { p: THREE.Vector3; e: number; cor: string; s: number }[] = [], moitas: typeof tufos = [];
    for (let k = 0; k < 15000; k++) { // nas juntas: transversal (a cada 5 m) ou longitudinal (a cada 2,85 m)
      let s = a + 60 + r() * (b - a - 80), l = r() * 11.2 - 5.6; if (r() < 0.6) s = Math.round(s / 5) * 5 + (r() - 0.5) * 0.12; else l = Math.round((l + 5.7) / 2.85) * 2.85 - 5.7 + (r() - 0.5) * 0.12; l = Math.max(-5.55, Math.min(5.55, l));
      if (Math.sin(s * 0.13) + Math.sin(s * 0.051 + l) + (l + 1) * 0.16 < r() * 2.2 - 0.9) continue; tufos.push({ s, p: this.em(s, l).p, e: 0.45 + r() ** 2 * 1.1, cor: r() < 0.75 ? "#6f9a3e" : "#a8a24c" }); }
    for (let k = 0; k < 9000; k++) { const s = a + r() * (b - a), lado = r() < 0.72 ? 1 : -1, l = lado * (this.meia(s) + 0.1 + r() ** 1.6 * 5); if (this.naPista(s)) continue; tufos.push({ s, p: this.no(s, l), e: 0.9 + r() * 1.4, cor: r() < 0.7 ? "#5f8f3a" : "#9a9a48" }); }
    for (let k = 0; k < 1500; k++) { const s = a + r() * (b - a), lado = r() < 0.5 ? 1 : -1, l = lado * (this.meia(s) + (lado > 0 ? 1.4 : 1.8) + r() ** 1.4 * 8); if (this.naPista(s)) continue; moitas.push({ s, p: this.no(s, l), e: 0.7 + r() * 1.7, cor: ["#4f8a3f", "#6d9c43", "#3f7a3f", "#86a64a"][Math.floor(r() * 4)] }); }
    // onde o anel encosta na pista de hoje, nada nasce em cima do asfalto dela (a ponte, mais alta, fica com o mato dela)
    const fora = (q: { p: THREE.Vector3 }) => !this.pistaDeHoje.some((o) => Math.abs(o.x - q.p.x) < 14 && Math.abs(o.z - q.p.z) < 14 && Math.abs(o.y - q.p.y) < 2.5 && Math.hypot(o.x - q.p.x, o.z - q.p.z) < 13.5);
    planta(tufo, tufos.filter(fora), false); planta(moita, moitas.filter(fora), true);
  }
  private naPista = (s: number) => s > 985 && s < 1045;
  private no(s: number, l: number) { const q = this.em(s, 0), h = new THREE.Vector3(q.dentro.x, 0, q.dentro.z).normalize(), p = q.p.clone().addScaledVector(h, l); p.y = this.solo(s, l) - 0.04; return p; }
  /** Altura do chão ao lado (ou embaixo) do anel. */
  solo(s: number, l: number) {
    const L = this.f("lados"), T = this.f("terreno"), M = L.length, u = Math.max(0, Math.min(this.N - 1.001, s / this.m.passo)), i = Math.floor(u), a = u - i; let k = 1; while (k < M - 1 && L[k] < l) k++; const b = Math.max(0, Math.min(1, (l - L[k - 1]) / (L[k] - L[k - 1])));
    const v = (j: number) => T[j * M + k - 1] * (1 - b) + T[j * M + k] * b; return v(i) * (1 - a) + v(i + 1) * a;
  }
  meia(s: number) { return this.c[Math.round(Math.max(0, Math.min(this.N - 1, s / this.m.passo))) * 5 + 4]; }
  /** Ponto do concreto no metro `s` do anel: p, n (normal), frente (rumo da corrida) e dentro (descendo a inclinação). */
  em(s: number, lado = 0) {
    const u = Math.max(0, Math.min(this.N - 1.001, s / this.m.passo)), i = Math.floor(u), a = u - i, K = this.K, v = (k: number) => this.c[i * 5 + k] * (1 - a) + this.c[i * 5 + 5 + k] * a, L = Math.hypot(v(2), v(3)), tx = v(2) / L, tz = v(3) / L, w = v(4);
    const h = (l: number, j: number) => { const q = Math.max(0, Math.min(K - 1.001, ((l / w + 1) / 2) * (K - 1))), k = Math.floor(q); return this.p[j * K + k] * (1 - q + k) + this.p[j * K + k + 1] * (q - k); }, y = (l: number) => h(l, i) * (1 - a) + h(l, i + 1) * a;
    const l0 = Math.max(-w, lado - 0.9), l1 = Math.min(w, lado + 0.9), dentro = new THREE.Vector3(-tz, (y(l1) - y(l0)) / (l1 - l0), tx).normalize(), frente = new THREE.Vector3(tx, (h(lado, i + 1) - h(lado, i)) / this.m.passo, tz).normalize();
    return { p: new THREE.Vector3(v(0) - tz * lado, y(lado), v(1) + tx * lado), n: new THREE.Vector3().crossVectors(dentro, frente).normalize(), frente, dentro };
  }
  /** Carro (frente -z, chão em y = 0) encostado no concreto. `giro` rad: + = nariz para dentro. */
  assentar(g: THREE.Object3D, s: number, lado = 0, giro = 0) {
    const q = this.em(s, lado), fr = q.frente.clone().applyAxisAngle(q.n, -giro), tr = fr.clone().negate(), x = new THREE.Vector3().crossVectors(q.n, tr).normalize();
    g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, q.n, x.clone().cross(q.n).normalize())); g.position.copy(q.p).addScaledVector(q.n, 0.03); g.updateMatrixWorld(true); return q;
  }

  // ---------------------------------------------------------------- por tomada
  /** entra na chave da sombra do cenário (palco.ts): as peças soltas mudam de um tempo para o outro */
  get emUso() { return this.novo.visible; }
  limpar() { this.aparencia(0); this.malhaFita.visible = false; }
  aparencia(uso: number) {
    this.uso.value = uso; const novo = uso >= 0.5; this.velho.visible = !novo; this.novo.visible = novo;
    // hoje a ponta sul para na área de escape da Parabolica; em uso o anel entra na reta principal
    const q = (this.K - 1) * 6, [a, b] = this.pontas; this.piso?.geometry.setDrawRange(a * q, ((novo ? this.fimNovo : b) - a) * q);
  }
  /** Acende o traçado combinado do metro `de` ao `ate`. */
  fita(de: number, ate: number, largura = 6, o: { porCima?: boolean; cor?: string; acima?: number } = {}) {
    this.malhaFita.visible = ate > de; this.uFita.value.set(de, ate, largura / 2, o.acima ?? 0.35); const m = this.malhaFita.material as THREE.ShaderMaterial; m.depthTest = !o.porCima; m.uniforms.cor.value.set(o.cor ?? "#ffc21a");
  }
  private fazFita() {
    const P = this.tracado, n = P.length / 4, pos: number[] = [], q: number[] = [], ind: number[] = [], pt = (i: number) => { const k = ((i % n) + n) % n; return P.subarray(k * 4, k * 4 + 3); };
    for (let i = 0; i <= n; i++) { const a = pt(i - 1), b = pt(i + 1), L = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, c = pt(i); for (const l of [-1, 1]) { pos.push(c[0], c[1], c[2]); q.push(Math.min(this.comprimento, i * this.m.passo_tr), (-(b[2] - a[2]) / L) * l, ((b[0] - a[0]) / L) * l); } if (i) { const k = i * 2; ind.push(k - 2, k, k - 1, k - 1, k, k + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("q", new THREE.Float32BufferAttribute(q, 3)); g.setIndex(ind);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { f: this.uFita, cor: { value: new THREE.Color("#ffc21a") }, fim: { value: this.comprimento } },
      vertexShader: "attribute vec3 q; varying float s; uniform vec4 f; void main(){ s = q.x; gl_Position = projectionMatrix * viewMatrix * vec4(position + vec3(q.y * f.z, f.w, q.z * f.z), 1.0); }",
      fragmentShader: "varying float s; uniform vec4 f; uniform vec3 cor; uniform float fim; void main(){ if (s < f.x || s > f.y) discard; float p = exp(-(f.y - s) / 60.0) * step(f.y, fim - 3.0); gl_FragColor = vec4(mix(cor * 1.5, vec3(3.2, 3.0, 2.4), p), 1.0); }" }));
    m.frustumCulled = false; m.visible = false; m.renderOrder = 5; return m;
  }
}
