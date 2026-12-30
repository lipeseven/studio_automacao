// O palco: monta mundo, carros, luzes e o estado de cada quadro (época, clima, sombra, câmera). As tomadas (cenas.ts) só dizem
// onde está cada coisa no instante t; nada depende do quadro anterior.
import * as THREE from "three";
import { definirTempo } from "../../../../comum/codigo3d/efeitos3d";
import { carregar, type Dados } from "./dados";
import { PALETA, Revelador, duasSombras } from "./luz";
import { CX, U, montarMonza, type Vivos } from "./mundo_monza";
import { SEMENTE, equipe, novo, type Ficha } from "./carros";
import { carregarBonecosEF1 } from "../../../src/comum/bonecos_ef1";
import { carregarCarroEF1, carroEF1 } from "../../../src/comum/carro_ef1";
import { carregarGridEF1, carroDoGrid, enquadrarSombra, gridEF1, nivelDoCarro, rivalEF1 } from "../../../src/comum/grid_ef1";
import { SprayEF1 } from "../../../src/comum/efeitos_ef1/spray";
import { FaiscasEF1 } from "../../../src/comum/efeitos_ef1/faiscas";
import { BrasaEF1 } from "../../../src/comum/efeitos_ef1/freio";
import { LenteEF1 } from "../../../src/comum/efeitos_ef1/lente";
import { LanternaEF1, asfaltoMolhado } from "../../../src/comum/efeitos_ef1/molhado";

import { carregarTelemetria, type Telemetria } from "../../../src/comum/telemetria_ef1";
import { Volume } from "./volumes";

export const SOL = new THREE.Vector3(-0.80, 0.50, 0.02).normalize();
export type Palco = {
  r: THREE.WebGLRenderer; cena: THREE.Scene; cam: THREE.PerspectiveCamera; rev: Revelador; d: Dados; v: Vivos; sol: THREE.DirectionalLight; sol2: THREE.DirectionalLight; hemi: THREE.HemisphereLight; reb: THREE.DirectionalLight;
  tel: Telemetria; carro: Ficha; /** os 22, em ordem de largada (o nosso está entre eles) */ grid: Ficha[]; /** fora do grid: um carro por composto e os da chuva */ pneus: Ficha[]; duplas: Ficha[][]; bonecos: THREE.Group[]; todos: Ficha[]; poeira: Volume; spray: Volume;
  /** efeitos de src/comum/efeitos_ef1: apagados até a cena ligar */ rival: Ficha; agua: SprayEF1; faiscas: FaiscasEF1; /** nosso carro e o rival */ brasas: BrasaEF1[]; asfalto: ReturnType<typeof asfaltoMolhado>; lanternas: Map<Ficha, LanternaEF1>; lente: LenteEF1;
  env: [THREE.Texture, THREE.Texture]; projetam: THREE.Object3D[]; sombraFeita: string; e: Estado; mini: THREE.WebGLRenderTarget; sAtual: THREE.Vector3;
};
/** O que uma tomada pode mudar no quadro (volta ao padrão antes de cada uma). */
export type Estado = {
  epoca: number; epocaCeu: number; grao: number; tv: number; sat: number; escuro: number; desbota: number; tom: [number, number, number]; molhado: number; nublado: number; dens: number; velo: number;
  partes: Partial<Record<keyof Vivos["partes"], boolean>>; letras: boolean; nuvens: boolean; foco: THREE.Vector3 | null; /** centro da sombra fina, quando não é o `foco` */ focoCarro: THREE.Vector3 | null; raioSombra: number; raioCarro: number; chao: number | null; prancheta: number; /** 1 = o carro novo e a viseira refletem a pista */ reflexo: number; cam?: THREE.PerspectiveCamera; solAz: number; sombraDoGrid?: boolean;
};
/** Só para medir: força todos na malha cheia. */
export const MEDIR = { cheio: false };
const CHEIO = (c: NonNullable<Ficha["ef1"]>) => { c.userData.leve(false); return { matrixWorld: c.matrixWorld, userData: { leve: () => {} } } as unknown as typeof c; };
const padrao = (): Estado => ({ epoca: 0, epocaCeu: 0, grao: 0, tv: 0, sat: 1, escuro: 0, desbota: 0, tom: [1, 1, 1], molhado: 0, nublado: 0, dens: 1, velo: 0, partes: {}, letras: false, nuvens: true, foco: null, focoCarro: null, raioSombra: 420, raioCarro: 6, chao: null, prancheta: 0, reflexo: 0, solAz: 0 });

export async function montar(canvas: HTMLCanvasElement): Promise<Palco> {
  duasSombras();
  const [d, tel] = await Promise.all([carregar(), carregarTelemetria(), carregarCarroEF1(), carregarGridEF1(), carregarBonecosEF1()]);
  const r = new THREE.WebGLRenderer({ canvas, preserveDrawingBuffer: true, powerPreference: "high-performance" });
  r.setPixelRatio(1);
  r.setSize(1080, 1920, false);
  r.toneMapping = THREE.NoToneMapping;
  r.outputColorSpace = THREE.LinearSRGBColorSpace; // a cor final é feita no Revelador
  r.shadowMap.enabled = true;
  r.shadowMap.type = THREE.PCFSoftShadowMap;
  const cena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1080 / 1920, 0.3, 14000), sAtual = SOL.clone();
  const v = montarMonza(d, sAtual);
  const so = new THREE.Scene(), cc = v.ceu.clone(); so.add(cc);
  const chao = new THREE.MeshBasicMaterial({ color: "#4f7f45" }), disco = new THREE.Mesh(new THREE.CircleGeometry(7000, 24).rotateX(-Math.PI / 2).translate(0, -60, 0), chao); so.add(disco);
  const pm = new THREE.PMREMGenerator(r), claro_ = pm.fromScene(so, 0, 1, 9000).texture;
  pintarCeu(v, 1); chao.color.set("#59655c");
  const cinza = pm.fromScene(so, 0, 1, 9000).texture;
  pintarCeu(v, 0);
  cena.environment = claro_;
  cena.add(v.grupo);
  const carro = novo(cena, carroEF1({ dia: true, composto: "intermediario", cockpit: true })), vagas = gridEF1({ semente: 7, nosso: 5, chuva: true }), grid = vagas.map((q) => (q.equipe || q.piloto ? novo(cena, carroDoGrid(q, { dia: true }), false) : carro));
  const duplas = Array.from({ length: 11 }, (_, e) => [0, 1].map((k) => grid[vagas.findIndex((q) => q.equipe === e && q.piloto === k)]));
  const pneus: Ficha[] = [];
  const todos = [...grid, ...pneus];
  const poeira = new Volume("#d9c39a", "#a88f68"), spray = new Volume("#d5dde4", "#97a4b0"); cena.add(poeira.malha, spray.malha);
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
  const agua = new SprayEF1(), faiscas = new FaiscasEF1(), rival = grid[3], asfalto = asfaltoMolhado(rev.acumula), lente = new LenteEF1(1080, 1920); rev.comp.addPass(lente.pass); cena.add(agua.grupo, faiscas.malha);
  const brasas = [new BrasaEF1(carro.g), new BrasaEF1(rival.g)], lanternas = new Map(grid.map((x) => [x, new LanternaEF1(x.g)]));
  const projetam: THREE.Object3D[] = [];
  v.grupo.traverse((o) => { if (o.castShadow) { projetam.push(o); o.castShadow = false; } });
  return { tel, r, cena, cam, rev, d, v, sol, sol2, hemi, reb, carro, grid, pneus, duplas, bonecos: (["pitlane", "homem", "mulher"] as const).map((n) => equipe(cena, n)), todos, poeira, spray, rival, agua, faiscas, brasas, asfalto, lanternas, lente, env: [claro_, cinza], projetam, sombraFeita: "", e: padrao(), mini: new THREE.WebGLRenderTarget(16, 16), sAtual };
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
  U.t.value = t; U.sCarro.value = -9999; U.onda.value.set(0, 0, 0, 0); U.molhado.value = 0; U.festa.value = 0; U.ola.value = -1; U.fita.value.set(0, 0, 0, 0);
  p.e = padrao();
  p.v.fita.visible = false;
  for (const f of p.todos) { f.g.visible = false; if (f.piloto) f.piloto.visible = true; f.u.corte.value.set(0, 0); f.u.fantasma.value = 0; }
  for (const b of p.bonecos) b.visible = false;
  p.poeira.por([]); p.spray.por([]);
  p.agua.desligar(); p.faiscas.desligar(); p.asfalto.desligar(); for (const b of p.brasas) b.por(0); for (const l of p.lanternas.values()) l.por(t, 0);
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
  for (const x of p.todos) if (x.g.visible && x.ef1) nivelDoCarro(MEDIR.cheio ? CHEIO(x.ef1) : x.ef1, cam);
  p.e.sombraDoGrid = enquadrarSombra(sol2, p.sAtual, cam, p.todos);
  // sombra do cenário: grade presa ao texel, para não tremer quando o centro anda
  const R = e.raioSombra, passo = (2 * R) / 8192;
  M.lookAt(p.sAtual, new THREE.Vector3(), new THREE.Vector3(0, 1, 0)); dirX.setFromMatrixColumn(M, 0); dirY.setFromMatrixColumn(M, 1);
  const salto = R * 0.3, gx = Math.round(foco.x / salto) * salto, gz = Math.round(foco.z / salto) * salto, centro = new THREE.Vector3(gx, -10, gz);
  const ax = centro.dot(dirX), ay = centro.dot(dirY);
  centro.addScaledVector(dirX, Math.round(ax / passo) * passo - ax).addScaledVector(dirY, Math.round(ay / passo) * passo - ay);
  const chave = [gx, gz, R, e.solAz, ...Object.values(v.partes).map((x) => +x.visible), +v.letras.visible].join();
  if (chave !== p.sombraFeita) {
    p.sombraFeita = chave;
    sol.position.copy(centro).addScaledVector(p.sAtual, 1400); sol.target.position.copy(centro); sol.target.updateMatrixWorld();
    Object.assign(sol.shadow.camera, { left: -R, right: R, top: R * 0.72, bottom: -R * 0.72, near: 50, far: 3000 }); sol.shadow.camera.updateProjectionMatrix();
    sol.shadow.bias = -0.0004 * (R / 420) ** 0.5; sol.shadow.normalBias = 0.12 * Math.max(1, R / 420);
    const vis = p.todos.map((x) => x.g.visible); p.todos.forEach((x) => (x.g.visible = false));
    const onda = U.onda.value.w; U.onda.value.w = 0;
    p.projetam.forEach((o) => (o.castShadow = true)); sol.shadow.needsUpdate = true; sol2.shadow.autoUpdate = false;
    p.r.setRenderTarget(p.mini); p.r.render(p.cena, cam);
    p.projetam.forEach((o) => (o.castShadow = false)); sol2.shadow.autoUpdate = true;
    U.onda.value.w = onda; p.todos.forEach((x, k) => (x.g.visible = vis[k]));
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
export { CX };
