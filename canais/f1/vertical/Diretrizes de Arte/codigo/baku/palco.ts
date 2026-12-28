// O palco: monta a cidade, os carros, as luzes e o estado de cada quadro (hora do dia, época, sombra, câmera). As tomadas (cenas.ts)
// só dizem onde está cada coisa no instante t; nada depende do quadro anterior.
import * as THREE from "three";
import { definirTempo } from "../../../../comum/codigo3d/efeitos3d";
import { carregar, carregarFachadas, type Dados } from "./dados";
import { Revelador, duasSombras } from "./luz";
import { U, ceu, montarMundo, type Partes, type Vivos } from "./mundo";
import { heroi, type Ficha } from "./carros";
import { Volume } from "./volumes";

const dir = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).normalize();
/** De onde vem a luz: ORLA ilumina a cidade vista do mar; PEDRA, a face da muralha virada para a pista; POENTE, sol baixo; REFLETOR, a noite. */
export const SOL = { ORLA: dir(-0.50, 0.62, 0.60), PEDRA: dir(-0.42, 0.66, -0.62), POENTE: dir(-0.80, 0.30, 0.52), REFLETOR: dir(0.34, 0.86, 0.36) };
export type Palco = {
  r: THREE.WebGLRenderer; cena: THREE.Scene; cam: THREE.PerspectiveCamera; rev: Revelador; d: Dados; v: Vivos; sol: THREE.DirectionalLight; sol2: THREE.DirectionalLight; hemi: THREE.HemisphereLight; reb: THREE.DirectionalLight;
  carro: Ficha; branco: Ficha; amarelo: Ficha; marinho: Ficha; todos: Ficha[]; fumaca: Volume; env: THREE.Texture[]; sombraFeita: string; e: Estado; mini: THREE.WebGLRenderTarget; soltos: THREE.Object3D[];
};
/** O que uma tomada pode mudar no quadro (volta ao padrão antes de cada uma). */
export type Estado = {
  /** 0 tarde clara, 1 pôr do sol, 2 noite */ hora: number; luz: THREE.Vector3; epoca: number; grao: number; sat: number; escuro: number; desbota: number; tom: [number, number, number]; dens: number; velo: number; partes: Partial<Record<Partes, boolean>>; nuvens: boolean;
  foco: THREE.Vector3 | null; /** centro da sombra fina, quando não é o `foco` */ focoCarro: THREE.Vector3 | null; raioSombra: number; raioCarro: number; /** distância do foco (m) e força do desfoque */ lente: [number, number];
};
const padrao = (): Estado => ({ hora: 0, luz: SOL.ORLA, epoca: 0, grao: 0, sat: 1.04, escuro: 0, desbota: 0, tom: [1, 1, 1], dens: 1, velo: 0, partes: {}, nuvens: true, foco: null, focoCarro: null, raioSombra: 260, raioCarro: 6, lente: [0, 0] });

const C = (h: string) => new THREE.Color(h);
/** As três horas do filme; `hora` mistura as vizinhas. */
const HORAS = [
  { a: C("#2b66ad"), b: C("#74aad8"), c: C("#dfe6e6"), s: C("#fff0cf"), fria: C("#a9cdee"), quente: C("#ffdcae"), cSol: C("#ffe0b0"), iSol: 4.0, hc: C("#b7d1fa"), hg: C("#bda47e"), ih: 1.35, cr: C("#ffe6cc"), ir: 1.1, nuvem: C("#ffffff"), nEm: C("#b9d3f5"), brilho: 0.7 },
  { a: C("#3b4f9e"), b: C("#c98a96"), c: C("#ffb163"), s: C("#ffc67a"), fria: C("#b893b4"), quente: C("#ffb274"), cSol: C("#ffb878"), iSol: 3.7, hc: C("#b3b0ea"), hg: C("#a4796a"), ih: 1.35, cr: C("#c9a8ff"), ir: 0.9, nuvem: C("#ffc9a0"), nEm: C("#a0608a"), brilho: 1.5 },
  { a: C("#0d1245"), b: C("#2b2c80"), c: C("#86609c"), s: C("#000000"), fria: C("#4a4aa6"), quente: C("#7a5aa8"), cSol: C("#fff4e2"), iSol: 3.0, hc: C("#d2daff"), hg: C("#8b8ba8"), ih: 1.15, cr: C("#6f8dff"), ir: 0.8, nuvem: C("#4a4a90"), nEm: C("#5a3f86"), brilho: 0 },
];
type Hora = (typeof HORAS)[number];
function horaDe(h: number): Hora {
  const i = Math.min(1, Math.floor(h)), k = h - i, A = HORAS[i], B = HORAS[i + 1], o = {} as Record<string, unknown>;
  for (const q of Object.keys(A) as (keyof Hora)[]) { const x = A[q], y = B[q]; o[q] = typeof x === "number" ? x + ((y as number) - x) * k : (x as THREE.Color).clone().lerp(y as THREE.Color, k); } return o as Hora;
}
const escuro = (h: number) => THREE.MathUtils.smoothstep(h, 1.05, 2);

/** Reflexos para a pintura dos carros: o céu da hora e, à noite, faixas de refletor. */
function ambientes(r: THREE.WebGLRenderer) {
  const pm = new THREE.PMREMGenerator(r), luzes = [SOL.ORLA, SOL.POENTE, SOL.REFLETOR];
  return HORAS.map((h, i) => {
    const s = new THREE.Scene(); U.sol.value.copy(luzes[i]); U.noite.value = i === 2 ? 1 : 0; s.add(ceu({ a: { value: h.a }, b: { value: h.b }, c: { value: h.c }, s: { value: h.s } }));
    const faixa = (l: number, a: number, x: number, y: number, z: number, cor: string, f: number) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(l, a), new THREE.MeshBasicMaterial({ color: new THREE.Color(cor).multiplyScalar(f), side: THREE.DoubleSide, toneMapped: false })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
    if (i === 2) { faixa(60, 9, 0, 70, -40, "#eef4ff", 2.4); faixa(9, 50, 60, 45, 10, "#eef4ff", 2.0); faixa(50, 7, -70, 30, 20, "#ff9a5a", 2.4); for (let k = 0; k < 24; k++) { const a = (k / 24) * Math.PI * 2; faixa(5, 3 + (k % 4) * 3, Math.cos(a) * 80, 4 + (k % 3) * 3, Math.sin(a) * 80, "#ffd99a", 1.4); } }
    else for (let k = 0; k < 18; k++) { const a = (k / 18) * Math.PI * 2; faixa(24, 8 + (k % 4) * 5, Math.cos(a) * 80, 5, Math.sin(a) * 80, i ? "#a87a64" : "#d8bd90", 0.8); } // a rua de pedra em volta
    const ch = new THREE.Mesh(new THREE.CircleGeometry(9000, 24).rotateX(-Math.PI / 2).translate(0, -6, 0), new THREE.MeshBasicMaterial({ color: ["#6d6f76", "#5a4f5a", "#161c36"][i] })); s.add(ch);
    return pm.fromScene(s, 0.01, 1, 20000).texture;
  });
}

export async function montar(canvas: HTMLCanvasElement): Promise<Palco> {
  duasSombras();
  const d = await carregar();
  const r = new THREE.WebGLRenderer({ canvas, preserveDrawingBuffer: true, powerPreference: "high-performance" });
  U.fach.value = await carregarFachadas(r, d.fachadas);
  r.setPixelRatio(1); r.setSize(1080, 1920, false); r.toneMapping = THREE.NoToneMapping; r.outputColorSpace = THREE.LinearSRGBColorSpace; // a cor final é feita no Revelador
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  const cena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1080 / 1920, 0.3, 22000), env = ambientes(r), v = montarMundo(d);
  cena.environment = env[0]; cena.add(v.grupo);
  const carro = heroi(cena, cam, r, "azul"), branco = heroi(cena, cam, r, "branco"), amarelo = heroi(cena, cam, r, "amarelo"), marinho = heroi(cena, cam, r, "marinho"), todos = [carro, branco, amarelo, marinho];
  const fumaca = new Volume("#e9e9ee", "#aab0bd"); cena.add(fumaca.malha);
  const hemi = new THREE.HemisphereLight("#b7d1fa", "#bda47e", 1.35); cena.add(hemi);
  const sol = new THREE.DirectionalLight("#ffe0b0", 4); sol.castShadow = true; sol.shadow.mapSize.set(8192, 8192); sol.shadow.radius = 1.6; sol.shadow.autoUpdate = false;
  const sol2 = new THREE.DirectionalLight("#ffffff", 0); sol2.castShadow = true; sol2.shadow.mapSize.set(4096, 4096); sol2.shadow.radius = 2.5; sol2.shadow.bias = -0.0003; cena.add(sol, sol.target, sol2, sol2.target);
  const reb = new THREE.DirectionalLight("#ffe6cc", 1.1); cena.add(reb); // rebatedor: luz fraca do lado da sombra
  return { r, cena, cam, rev: new Revelador(r, 1080, 1920, SOL.ORLA.clone()), d, v, sol, sol2, hemi, reb, carro, branco, amarelo, marinho, todos, fumaca, env, sombraFeita: "", e: padrao(), mini: new THREE.WebGLRenderTarget(16, 16), soltos: [] };
}

/** Zera o que a tomada anterior possa ter deixado e marca o instante. */
export function limpar(p: Palco, t: number) {
  definirTempo(t); U.t.value = t; U.sCarro.value = -9999; U.festa.value = 0; U.fita.value.set(0, 0, 0, 0); p.e = padrao(); p.fumaca.por([]);
  for (const o of p.soltos) o.visible = false;
  for (const f of p.todos) { f.g.visible = false; f.g.scale.set(1, 1, 1); if (f.halo) f.halo.visible = true; f.u.corte.value.set(0, 0); f.uP!.corte.value.set(0, 0); f.u.fantasma.value = 0; f.casco!.rotation.set(0, 0, 0); f.casco!.userData.corre.value = t * 0.6; }
}

const dirX = new THREE.Vector3(), dirY = new THREE.Vector3(), M = new THREE.Matrix4();
export const direcaoDaLuz = (e: Estado) => (e.hora > 1.95 ? SOL.REFLETOR : e.luz);
/** Leva o estado para a cena: hora, época, partes do mundo e a sombra do cenário (refeita só quando o lugar ou a luz mudam). */
export function aplicar(p: Palco, t: number) {
  const { e, v, cam, sol, sol2, d } = p, a = p.rev.acumula.uniforms, f = p.rev.final.uniforms, H = horaDe(e.hora), L = direcaoDaLuz(e), n = escuro(e.hora);
  U.noite.value = n; U.sol.value.copy(L); U.brilhoSol.value = H.brilho; (a.sol.value as THREE.Vector3).copy(L);
  v.cores.a.value.copy(H.a); v.cores.b.value.copy(H.b); v.cores.c.value.copy(H.c); v.cores.s.value.copy(H.s);
  v.ceu.position.copy(cam.position); v.nuvens.position.set(cam.position.x * 0.9, 0, cam.position.z * 0.9); v.nuvens.visible = e.nuvens; v.lua.visible = n > 0.02; v.mNuvens.color.copy(H.nuvem); v.mNuvens.emissive.copy(H.nEm);
  p.cena.environment = p.env[e.hora < 0.5 ? 0 : e.hora < 1.95 ? 1 : 2]; p.cena.environmentIntensity = 1;
  sol.color.copy(H.cSol); sol.intensity = H.iSol; p.hemi.color.copy(H.hc); p.hemi.groundColor.copy(H.hg); p.hemi.intensity = H.ih; p.reb.color.copy(H.cr); p.reb.intensity = H.ir; p.reb.position.set(-L.x + 0.1, 0.05, -L.z + 0.2);
  for (const k of Object.keys(v.partes) as Partes[]) v.partes[k].visible = e.partes[k] ?? (k !== "refletores" || n > 0.01);
  a.molhado.value = 1; (a.refCeu.value as THREE.Color).set("#3a3f80"); a.epoca.value = e.epoca; a.epocaCeu.value = e.epoca; a.dens.value = e.dens; a.foco.value.set(...e.lente); (a.fria.value as THREE.Color).copy(H.fria); (a.quente.value as THREE.Color).copy(H.quente);
  f.grao.value = e.grao; f.tv.value = 0; f.sat.value = e.sat; f.escuro.value = e.escuro; f.desbota.value = e.desbota; f.tom.value.set(...e.tom); f.quadro.value = Math.floor(t * 24) % 997;
  const foco = e.foco ?? p.todos.find((x) => x.g.visible)?.g.position ?? cam.position; a.chao.value = d.altura(foco.x, foco.z);
  // sombra fina dos carros
  const fc = e.focoCarro ?? foco; sol2.position.copy(fc).addScaledVector(L, 80); sol2.target.position.copy(fc); sol2.target.updateMatrixWorld();
  const rc = e.raioCarro, sc = sol2.shadow.camera; if (sc.right !== rc) { Object.assign(sc, { left: -rc, right: rc, top: rc, bottom: -rc, near: 10, far: 150 }); sc.updateProjectionMatrix(); } sol2.shadow.normalBias = 0.004 * Math.max(1, rc / 6);
  // sombra do cenário: grade presa ao texel, para não tremer quando o centro anda
  const R = e.raioSombra, passo = (2 * R) / 8192; M.lookAt(L, new THREE.Vector3(), new THREE.Vector3(0, 1, 0)); dirX.setFromMatrixColumn(M, 0); dirY.setFromMatrixColumn(M, 1);
  const salto = R * 0.3, gx = Math.round(foco.x / salto) * salto, gz = Math.round(foco.z / salto) * salto, centro = new THREE.Vector3(gx, d.altura(gx, gz), gz), ax = centro.dot(dirX), ay = centro.dot(dirY);
  centro.addScaledVector(dirX, Math.round(ax / passo) * passo - ax).addScaledVector(dirY, Math.round(ay / passo) * passo - ay);
  const chave = [gx, gz, R, L.x.toFixed(3), L.z.toFixed(3), ...Object.values(v.partes).map((x) => +x.visible)].join();
  if (chave !== p.sombraFeita) {
    p.sombraFeita = chave; const longe = 900 + R; sol.position.copy(centro).addScaledVector(L, longe); sol.target.position.copy(centro); sol.target.updateMatrixWorld();
    Object.assign(sol.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: 50, far: longe * 2 + 400 }); sol.shadow.camera.updateProjectionMatrix(); sol.shadow.bias = -0.0004 * (R / 420) ** 0.5; sol.shadow.normalBias = 0.10 * Math.max(1, R / 420);
    const vis = [...p.todos.map((x) => x.g), ...p.soltos].map((o) => [o, o.visible] as const); for (const [o] of vis) o.visible = false;
    v.projetam.forEach((o) => (o.castShadow = true)); sol.shadow.needsUpdate = true; sol2.shadow.autoUpdate = false; p.r.setRenderTarget(p.mini); p.r.render(p.cena, cam);
    v.projetam.forEach((o) => (o.castShadow = false)); sol2.shadow.autoUpdate = true; for (const [o, q] of vis) o.visible = q;
  }
}
/** Conferência: carros no quadro que ficam fora do mapa da sombra fina (apareceriam sem sombra). */
export function semSombra(p: Palco, naTela: (f: Ficha, c: THREE.Camera) => { x0: number; x1: number; y0: number; y1: number; atras: boolean }) {
  const fc = p.e.focoCarro ?? p.e.foco ?? p.todos.find((x) => x.g.visible)?.g.position ?? p.cam.position, x = new THREE.Vector3(), y = new THREE.Vector3(), z = new THREE.Vector3(), q = new THREE.Vector3(), r: string[] = [];
  M.lookAt(direcaoDaLuz(p.e), new THREE.Vector3(), new THREE.Vector3(0, 1, 0)).extractBasis(x, y, z);
  p.todos.forEach((f, i) => {
    if (!f.g.visible) return; f.g.updateMatrixWorld(true); const c = naTela(f, p.cam); if (c.atras || c.x1 < -1 || c.x0 > 1 || c.y1 < -1 || c.y0 > 1 || (c.y1 - c.y0) * 960 < 9) return;
    let pior = 0; for (const a of f.comp) for (const b of [-f.larg, f.larg]) for (const h of [0, f.alto]) { q.set(b, h, a).applyMatrix4(f.g.matrixWorld).sub(fc); pior = Math.max(pior, Math.abs(q.dot(x)), Math.abs(q.dot(y)), Math.abs(q.dot(z)) - 66); }
    if (pior > p.e.raioCarro) r.push(`${i}:precisa${pior.toFixed(0)}/${p.e.raioCarro}`);
  });
  return r;
}
/** Conferência: a câmera enxerga o carro? Devolve a distância do obstáculo mais perto no caminho, ou 0. */
const raio = new THREE.Raycaster();
export function tapado(p: Palco) {
  const f = p.todos.find((x) => x.g.visible); if (!f) return 0; const a = p.cam.position;
  return Math.min(...[0.5, 0.9].map((h) => { const b = f.g.localToWorld(new THREE.Vector3(0, h, -0.3)), d = b.distanceTo(a); raio.set(a, b.clone().sub(a).normalize()); raio.far = d - 1.6; const q = raio.intersectObjects(p.v.projetam, false)[0]; return q ? q.distance : 0; }));
}
/** Conferência: obstáculo colado na lente (câmera dentro ou atravessando parede): distância do mais perto em 14 direções, se menor que `lim`. */
export function colada(p: Palco, lim = 0.35) {
  const a = p.cam.position; let m = 9; for (let i = 0; i < 14; i++) { const y = 1 - (i + 0.5) / 7, r = Math.sqrt(1 - y * y), k = i * 2.39996; raio.set(a, new THREE.Vector3(Math.cos(k) * r, y, Math.sin(k) * r)); raio.far = lim; const q = raio.intersectObjects(p.v.projetam, false)[0]; if (q) m = Math.min(m, q.distance); } return m < lim ? m : 0;
}
