// O palco: monta mundo, carros, luzes e o estado de cada quadro (época, clima, sombra, câmera). As tomadas (cenas.ts) só dizem
// onde está cada coisa no instante t; nada depende do quadro anterior.
import * as THREE from "three";
import { definirTempo } from "../../../../comum/codigo3d/efeitos3d";
import { carregar, type Dados } from "./dados";
import { PALETA, Revelador, duasSombras } from "./luz";
import { CX, U, montarMonza, type Vivos } from "./mundo_monza";
import { SEMENTE, carroAnos20, carroAnos50, carroAnos60, carroAnos80, novo, type Ficha } from "./carros";
import { montarElenco, type Elenco } from "./elenco";
import { carregarCarroEF1, carroEF1 } from "../../../src/comum/carro_ef1";
import { carregarGridEF1, enquadrarSombra, nivelDoCarro, rivalEF1, type Composto } from "../../../src/comum/grid_ef1";
import { carregarAnelMonza, type AnelMonza } from "../../../src/comum/anel_monza";
import { BICO_AMASSADO, BarreiraDePneus, BritaDaBatida, CarroBatido, Escapada, tirarBarreiraDeHoje } from "../../../src/comum/batida";
import { marcosDeCurva, tracadoEF1, type Marcos, type Tracado } from "../../../src/comum/tracado_ef1";
import CONTORNO from "./contorno.json"; // bordas do asfalto desta pista (ferramentas/contorno.py)
import { BrasaEF1 } from "../../../src/comum/efeitos_ef1/freio";
import { FaiscasEF1 } from "../../../src/comum/efeitos_ef1/faiscas";
import { carregarTelemetria, type Telemetria } from "../../../src/comum/telemetria_ef1";
import { Volume } from "./volumes";

export const SOL = new THREE.Vector3(-0.80, 0.50, 0.02).normalize();
export type Palco = {
  r: THREE.WebGLRenderer; cena: THREE.Scene; cam: THREE.PerspectiveCamera; rev: Revelador; d: Dados; v: Vivos; sol: THREE.DirectionalLight; sol2: THREE.DirectionalLight; hemi: THREE.HemisphereLight; reb: THREE.DirectionalLight;
  tel: Telemetria; anel: AnelMonza; elenco: Elenco;
  /** o traçado desenhado por cima do asfalto */ tracado: Tracado; marcos: Marcos;
  /** o nosso, sempre o preto (só ele espelha a pista) */ carro: Ficha; /** rivais */ grid: Ficha[]; /** o rival que bate */ batido: Ficha; anos20: Ficha[]; anos50: Ficha[]; anos60: Ficha[]; anos80: Ficha[];
  fuga: Escapada; batida: CarroBatido; barreira: BarreiraDePneus; brita: BritaDaBatida; faiscas: FaiscasEF1; brasa: BrasaEF1; todos: Ficha[]; poeira: Volume;
  env: [THREE.Texture, THREE.Texture]; projetam: THREE.Object3D[]; sombraFeita: string; e: Estado; mini: THREE.WebGLRenderTarget; sAtual: THREE.Vector3;
};
/** O que uma tomada pode mudar no quadro (volta ao padrão antes de cada uma). */
export type Estado = {
  epoca: number; epocaCeu: number; grao: number; tv: number; sat: number; escuro: number; desbota: number; tom: [number, number, number]; molhado: number; nublado: number; dens: number; velo: number;
  partes: Partial<Record<keyof Vivos["partes"], boolean>>; letras: boolean; nuvens: boolean; foco: THREE.Vector3 | null; /** centro da sombra fina, quando não é o `foco` */ focoCarro: THREE.Vector3 | null; raioSombra: number; raioCarro: number; /** até onde (m) a sombra fina procura carro */ longe: number; chao: number | null; prancheta: number; /** 1 = o carro novo e a viseira refletem a pista */ reflexo: number; cam?: THREE.PerspectiveCamera; solAz: number; sombraDoGrid?: boolean;
};
/** Curvas da pista, para os marcos da vista do alto. Outra pista: trocar a lista. */
export const CURVAS = ([[885, 1], [925, -1], [1450, -1], [2105, -1], [2150, 1], [2525, -1], [2880, -1], [3890, 1], [3965, -1], [4090, 1], [5180, -1]] as [number, 1 | -1][]).map(([s, lado]) => ({ s, lado }));
/** Onde a traseira do rival escapa e o metro da barreira em que ele bate. */
export const ESCAPA = 5300, MURO = 5410;
/** Segundos depois da escapada em que as rodas chegam à brita. */
export const BRITA = 1.2;
const padrao = (): Estado => ({ epoca: 0, epocaCeu: 0, grao: 0, tv: 0, sat: 1, escuro: 0, desbota: 0, tom: [1, 1, 1], molhado: 0, nublado: 0, dens: 1, velo: 0, partes: { fardos: false }, letras: false, nuvens: true, foco: null, focoCarro: null, raioSombra: 420, raioCarro: 6, longe: 320, chao: null, prancheta: 0, reflexo: 0, solAz: 0 });

export async function montar(canvas: HTMLCanvasElement): Promise<Palco> {
  duasSombras();
  const [d, anel, tel] = await Promise.all([carregar(), carregarAnelMonza(), carregarTelemetria(), carregarCarroEF1(), carregarGridEF1()]);
  const r = new THREE.WebGLRenderer({ canvas, preserveDrawingBuffer: true, powerPreference: "high-performance" });
  r.setPixelRatio(1);
  r.setSize(1080, 1920, false);
  r.toneMapping = THREE.NoToneMapping;
  r.outputColorSpace = THREE.LinearSRGBColorSpace; // a cor final é feita no Revelador
  r.shadowMap.enabled = true;
  r.shadowMap.type = THREE.PCFSoftShadowMap;
  const cena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1080 / 1920, 0.3, 14000), sAtual = SOL.clone();
  // a barreira da saída da Parabolica dá lugar à da batida
  const piso = (x: number, z: number) => d.altura(x, z), linha = Array.from({ length: 23 }, (_, i) => d.em(MURO - 24 + i * 2, -15.2)), bate = d.em(MURO, -15.2), nl = d.naLinha(MURO), normal = new THREE.Vector3(-nl.tz, 0, nl.tx), ne = d.naLinha(ESCAPA);
  tirarBarreiraDeHoje(d.geo, linha, normal);
  anel.preparar(d); const v = montarMonza(d, sAtual); anel.montar(v.grupo); const elenco = montarElenco(d, v); cena.add(elenco.grupo);
  const so = new THREE.Scene(), cc = v.ceu.clone(); so.add(cc);
  const chao = new THREE.MeshBasicMaterial({ color: "#4f7f45" }), disco = new THREE.Mesh(new THREE.CircleGeometry(7000, 24).rotateX(-Math.PI / 2).translate(0, -60, 0), chao); so.add(disco);
  const pm = new THREE.PMREMGenerator(r), claro_ = pm.fromScene(so, 0, 1, 9000).texture;
  pintarCeu(v, 1); chao.color.set("#59655c");
  const cinza = pm.fromScene(so, 0, 1, 9000).texture;
  pintarCeu(v, 0);
  cena.environment = claro_;
  cena.add(v.grupo);
  const carro = novo(cena, carroEF1({ dia: true, cockpit: true }));
  const grid = ([[3, 0, "duro"], [8, 1, "medio"], [5, 0, "macio"], [3, 1, "medio"], [2, 0, "duro"], [7, 1, "macio"], [8, 0, "duro"], [10, 0, "medio"]] as [number, number, Composto][]).map(([e, k, c]) => novo(cena, rivalEF1(e, k, { dia: true, composto: c, semente: 7 }), false));
  const batido = novo(cena, rivalEF1(4, 0, { dia: true, composto: "medio", semente: 7 }), false);
  const anos20 = [carroAnos20("#a8322a", "#e9dcc0", "#5a3a26"), carroAnos20("#2f5a86", "#e9dcc0", "#3a3430"), carroAnos20("#d8d2c2", "#7a2a22", "#6b4a2c")];
  const anos50 = [carroAnos50("#b3261e", "#e9dcc0", "#e9dcc0"), carroAnos50("#2b5d9c", "#f1e7cf", "#c9a24a"), carroAnos50("#2f6b46", "#e6d9b8", "#7a4a2a"), carroAnos50("#c9ccd2", "#8e2a22", "#b3261e"), carroAnos50("#d9b04a", "#3a3a40", "#e9e4d6")];
  const anos60 = [carroAnos60()], anos80 = [carroAnos80({ base: "#e8c21f", faixa: "#1f7a4c", escura: "#2a2d33", capacete: "#f4f2ea", capFaixa: "#1f7a4c" }), carroAnos80({ base: "#2fa3a8", faixa: "#f1efe6", escura: "#1d2430", capacete: "#e2572b", capFaixa: "#f1efe6" })];
  for (const f of [...anos20, ...anos50, ...anos60, ...anos80]) cena.add(f.g);
  const todos = [carro, batido, ...grid, ...anos20, ...anos50, ...anos60, ...anos80];
  const fuga = new Escapada({ de: d.em(ESCAPA, 0), rumo: new THREE.Vector3(ne.tx, 0, ne.tz), v: tel.em(ESCAPA).v, bate, normal, lado: -1 }), no = (n: string) => batido.g.getObjectByName(n)!, barreira = new BarreiraDePneus(linha, normal, fuga, piso), brita = new BritaDaBatida(fuga, piso, BRITA);
  const batida = new CarroBatido(batido.g, fuga, piso, {
    pecas: [{ o: [no("roda_de")], c: [-0.8075, 0.361, -1.69], meio: 0.361, v: fuga.joga(0.55, 0.33, 5.2), raio: 0.4, roda: true }],
    tortos: [{ o: no("roda_te"), pivo: [-0.6, 0.36, 1.715], giro: [0, -0.2, -0.16] }], amassados: [{ o: no("corpo"), chave: "bico", glsl: BICO_AMASSADO }, { o: no("asas"), chave: "bico", glsl: BICO_AMASSADO }], cores: ["#6431cf", "#b6ee2b", "#ffffff"] });
  const tracado = tracadoEF1(d, CONTORNO), marcos = marcosDeCurva(d, CURVAS); cena.add(tracado.malha, marcos.grupo);
  const faiscas = new FaiscasEF1(), brasa = new BrasaEF1(carro.g); cena.add(batida.grupo, barreira.grupo, brita.malha, faiscas.malha);
  const poeira = new Volume("#d9c39a", "#a88f68"); cena.add(poeira.malha);
  const hemi = new THREE.HemisphereLight("#b7d1fa", "#8fa065", 1.3); cena.add(hemi);
  const sol = new THREE.DirectionalLight("#ffe2b4", 4.1);
  sol.castShadow = true; sol.shadow.mapSize.set(8192, 8192); sol.shadow.radius = 1.6; sol.shadow.autoUpdate = false;
  const sol2 = new THREE.DirectionalLight("#ffffff", 0);
  sol2.castShadow = true; sol2.shadow.mapSize.set(4096, 4096); sol2.shadow.radius = 2.5; sol2.shadow.bias = -0.0003;
  cena.add(sol, sol.target, sol2, sol2.target);
  // rebatedor: luz morna e fraca do lado da sombra
  const reb = new THREE.DirectionalLight("#ffe6cc", 1.15); cena.add(reb);
  // letras: no gramado do miolo, de frente para quem chega da Parabólica
  const lx = -250, lz = 760;
  v.letras.position.set(lx, d.altura(lx, lz) - 0.5, lz);
  v.letras.rotation.y = Math.atan2(-60, 100);
  const rev = new Revelador(r, 1080, 1920, sAtual);
  const projetam: THREE.Object3D[] = [];
  v.grupo.traverse((o) => { if (o.castShadow) { projetam.push(o); o.castShadow = false; } });
  return { r, cena, cam, rev, d, tel, anel, elenco, v, sol, sol2, hemi, reb, tracado, marcos, carro, grid, batido, anos20, anos50, anos60, anos80, fuga, batida, barreira, brita, faiscas, brasa, todos, poeira, env: [claro_, cinza], projetam, sombraFeita: "", e: padrao(), mini: new THREE.WebGLRenderTarget(16, 16), sAtual };
}

const C = (h: string) => new THREE.Color(h);
const CEU = { a: [C(PALETA.zenite), C("#6f8296")], b: [C(PALETA.meio), C("#97a6b3")], c: [C(PALETA.horizonte), C("#c3cbd0")], s: [C(PALETA.sol), C("#3c4146")] };
function pintarCeu(v: Vivos, k: number) {
  const u = (v.ceu.material as THREE.ShaderMaterial).uniforms;
  for (const n of ["a", "b", "c", "s"] as const) (u[n].value as THREE.Color).copy(CEU[n][0]).lerp(CEU[n][1], k);
}
const NEVOA = { f: [C(PALETA.nevoaFria), C("#aeb9c2")], q: [C(PALETA.nevoaQuente), C("#b9c1c7")] };

/** Zera o que a tomada anterior possa ter deixado e marca o instante. */
export function limpar(p: Palco, t: number) {
  definirTempo(t);
  U.t.value = t; U.sCarro.value = -9999; U.onda.value.set(0, 0, 0, 0); U.molhado.value = 0; U.festa.value = 0; U.ola.value = -1; U.tifosi.value = 0.62; U.obra.value.set(0, 40, 0, 0);
  p.e = padrao();
  p.tracado.limpar(); p.marcos.esconder(); p.anel.limpar(); p.elenco.esconder(); p.batida.desligar(); p.brita.desligar(); p.barreira.por(-1); p.faiscas.desligar(); p.brasa.por(0);
  p.carro.capacete!.visible = true; p.carro.ef1!.userData.corte!(0);
  for (const f of p.todos) { f.g.visible = false; if (f.piloto) f.piloto.visible = true; f.u.corte.value.set(0, 0); f.u.fantasma.value = 0; }
  p.poeira.por([]);
}

const dirX = new THREE.Vector3(), dirY = new THREE.Vector3(), M = new THREE.Matrix4();
/** Leva o estado para a cena: luz, clima, época, partes do mundo e a sombra do cenário (refeita só quando o lugar muda). */
export function aplicar(p: Palco, t: number, i: number, n: number) {
  const { e, v, d, cam, sol, sol2 } = p, a = p.rev.acumula.uniforms, f = p.rev.final.uniforms;
  SEMENTE.value = (i * 0.6180339887) % 1;
  p.sAtual.copy(SOL).applyAxisAngle(new THREE.Vector3(0, 1, 0), e.solAz);
  v.baloes.forEach((b, k) => { b.position.y = (b.userData.y as number) + Math.sin(t * 0.7 + k * 2) * 2.5; b.rotation.y = t * 0.12 + k; });
  v.ceu.position.copy(cam.position);
  pintarCeu(v, e.nublado);
  p.cena.environment = p.env[e.nublado > 0.5 ? 1 : 0];
  sol.intensity = 4.1 * (1 - 0.86 * e.nublado); p.hemi.intensity = 1.3 + 1.35 * e.nublado; p.reb.intensity = 1.15 * (1 - 0.6 * e.nublado);
  p.hemi.color.set("#b7d1fa").lerp(C("#c6d0d8"), e.nublado);
  p.reb.position.set(-p.sAtual.x + 0.1, 0.05, -p.sAtual.z + 0.35);
  v.mNuvens.color.set("#ffffff").lerp(C("#a9b3bb"), e.nublado); v.mNuvens.emissiveIntensity = 0.62 * (1 - 0.6 * e.nublado);
  U.molhado.value = e.molhado; v.pista.roughness = 0.82 - 0.4 * e.molhado; v.pista.envMapIntensity = 0;
  for (const k of Object.keys(v.partes) as (keyof Vivos["partes"])[]) v.partes[k].visible = e.partes[k] ?? true;
  v.letras.visible = e.letras; v.nuvens.visible = e.nuvens;
  a.onda.value.copy(U.onda.value); a.epoca.value = e.epoca; a.epocaCeu.value = e.epocaCeu; a.molhado.value = e.molhado; a.dens.value = e.dens * (1 + 1.4 * e.nublado);
  (a.fria.value as THREE.Color).copy(NEVOA.f[0]).lerp(NEVOA.f[1], e.nublado); (a.quente.value as THREE.Color).copy(NEVOA.q[0]).lerp(NEVOA.q[1], e.nublado);
  f.grao.value = e.grao; f.tv.value = e.tv; f.sat.value = e.sat; f.escuro.value = e.escuro; f.desbota.value = e.desbota; f.tom.value.set(...e.tom); f.quadro.value = Math.floor(t * 24) % 997;
  const foco = e.foco ?? p.todos.find((x) => x.g.visible)?.g.position ?? cam.position;
  a.chao.value = e.chao ?? d.altura(foco.x, foco.z);
  // sombra fina dos carros e das pessoas
  const fc = e.focoCarro ?? foco; sol2.position.copy(fc).addScaledVector(p.sAtual, 80); sol2.target.position.copy(fc); sol2.target.updateMatrixWorld();
  const rc = e.raioCarro, sc = sol2.shadow.camera;
  if (sc.right !== rc || sc.top !== rc) { Object.assign(sc, { left: -rc, right: rc, top: rc, bottom: -rc, near: 10, far: 150 }); sc.updateProjectionMatrix(); }
  sol2.shadow.normalBias = 0.004 * Math.max(1, rc / 6);
  for (const x of p.todos) if (x.g.visible && x.ef1) nivelDoCarro(x.ef1, cam);
  p.e.sombraDoGrid = enquadrarSombra(sol2, p.sAtual, cam, [...p.todos, ...p.batida.soltas, ...p.elenco.fichas], e.longe);
  // sombra do cenário: grade presa ao texel, para não tremer quando o centro anda
  const R = e.raioSombra, passo = (2 * R) / 8192;
  M.lookAt(p.sAtual, new THREE.Vector3(), new THREE.Vector3(0, 1, 0)); dirX.setFromMatrixColumn(M, 0); dirY.setFromMatrixColumn(M, 1);
  const salto = R * 0.3, gx = Math.round(foco.x / salto) * salto, gz = Math.round(foco.z / salto) * salto, centro = new THREE.Vector3(gx, -10, gz);
  const ax = centro.dot(dirX), ay = centro.dot(dirY);
  centro.addScaledVector(dirX, Math.round(ax / passo) * passo - ax).addScaledVector(dirY, Math.round(ay / passo) * passo - ay);
  const chave = [p.anel.emUso, gx, gz, R, e.solAz, ...Object.values(v.partes).map((x) => +x.visible), +v.letras.visible].join();
  if (chave !== p.sombraFeita) {
    p.sombraFeita = chave;
    sol.position.copy(centro).addScaledVector(p.sAtual, 1400); sol.target.position.copy(centro); sol.target.updateMatrixWorld();
    Object.assign(sol.shadow.camera, { left: -R, right: R, top: R * 0.72, bottom: -R * 0.72, near: 50, far: 3000 }); sol.shadow.camera.updateProjectionMatrix();
    sol.shadow.bias = -0.0004 * (R / 420) ** 0.5; sol.shadow.normalBias = 0.12 * Math.max(1, R / 420);
    const vis = p.todos.map((x) => x.g.visible); p.todos.forEach((x) => (x.g.visible = false)); const el = p.elenco.grupo.visible; p.elenco.grupo.visible = false;
    const onda = U.onda.value.w; U.onda.value.w = 0;
    p.projetam.forEach((o) => (o.castShadow = true)); sol.shadow.needsUpdate = true; sol2.shadow.autoUpdate = false;
    p.r.setRenderTarget(p.mini); p.r.render(p.cena, cam);
    p.projetam.forEach((o) => (o.castShadow = false)); sol2.shadow.autoUpdate = true;
    U.onda.value.w = onda; p.elenco.grupo.visible = el; p.todos.forEach((x, k) => (x.g.visible = vis[k]));
  }
}
/** Conferência: carros no quadro que ficam fora do mapa da sombra fina (apareceriam sem sombra). Chamar depois de `aplicar`. */
export function semSombra(p: Palco, naTela: (f: Ficha, c: THREE.Camera) => { x0: number; x1: number; y0: number; y1: number; atras: boolean }) {
  const sc = p.sol2.shadow.camera, q = new THREE.Vector3(), r: string[] = []; sc.position.setFromMatrixPosition(p.sol2.matrixWorld); sc.lookAt(new THREE.Vector3().setFromMatrixPosition(p.sol2.target.matrixWorld)); sc.updateMatrixWorld(); let vistos = 0;
  p.todos.forEach((f, i) => {
    if (!f.g.visible) return; const c = naTela(f, p.cam); if (!c.atras && (c.x1 < -1 || c.x0 > 1 || c.y1 < -1 || c.y0 > 1 || (c.y1 - c.y0) * 960 < 9)) return; if (c.atras && f.g.position.distanceTo(p.cam.position) > 8) return; vistos++; // câmera colada no carro também conta
    let pior = 0; for (const a of f.comp) for (const b of [-f.larg, f.larg]) for (const h of [0, f.alto]) { q.set(b, h, a).applyMatrix4(f.g.matrixWorld).project(sc); pior = Math.max(pior, Math.abs(q.x), Math.abs(q.y), Math.abs(q.z)); }
    if (pior > 1) r.push(`${i}:fora${pior.toFixed(2)}:alto${((c.y1 - c.y0) * 960).toFixed(0)}px`);
  });
  return { ruins: r, vistos };
}
/** Conferência: quantos metros de altura cabem no quadro na distância do carro mais próximo (0 = nenhum carro) e se a câmera está dentro de uma copa. */
export function medir(p: Palco, naTela: (f: Ficha, c: THREE.Camera) => { x0: number; x1: number; y0: number; y1: number; atras: boolean }) {
  let campo = 0; const c = p.cam.position, k = 2 * Math.tan((p.cam.fov * Math.PI) / 360);
  for (const f of p.todos) { if (!f.g.visible) continue; const b = naTela(f, p.cam); if (b.x1 < -1 || b.x0 > 1 || b.y1 < -1 || b.y0 > 1 || (b.atras && f.g.position.distanceTo(c) > 4)) continue; const m = f.g.position.distanceTo(c) * k; if (!campo || m < campo) campo = m; }
  let copa = false; const A = p.d.arvores; if (p.e.partes.parque !== false) for (let i = 0; i < A.length; i += 5) if (Math.abs(A[i] - c.x) < 5 && Math.abs(A[i + 2] - c.z) < 5 && c.y > A[i + 1] && c.y < A[i + 1] + A[i + 3]) copa = true;
  return { campo, copa };
}
export { CX };
