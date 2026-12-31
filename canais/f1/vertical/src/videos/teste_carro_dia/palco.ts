// O palco: monta mundo, carros, luzes e o estado de cada quadro (época, clima, sombra, câmera). As tomadas (cenas.ts) só dizem
// onde está cada coisa no instante t; nada depende do quadro anterior.
import * as THREE from "three";
import { definirTempo } from "../../../../comum/codigo3d/efeitos3d";
import { carregar, type Dados } from "./dados";
import { PALETA, Revelador, duasSombras } from "./luz";
import { CX, U, montarSuzuka, type Vivos } from "./mundo_suzuka";
import { SEMENTE, carroAnos60, carroAnos80, equipe, novo, type Ficha } from "./carros";
import { carregarBonecosEF1 } from "../../../src/comum/bonecos_ef1";
import { carregarCarroEF1 } from "../../../src/comum/carro_ef1";
import { rivalEF1 } from "../../../src/comum/grid_ef1";
import { Volume } from "./volumes";
import { montarPrancheta, type Prancheta } from "./prancheta";
import { montarElenco, type Elenco } from "./elenco";

export const SOL = new THREE.Vector3(-0.80, 0.50, 0.02).normalize();
const N_PELOTAO = 0;
export type Palco = {
  r: THREE.WebGLRenderer; cena: THREE.Scene; cam: THREE.PerspectiveCamera; rev: Revelador; d: Dados; v: Vivos; sol: THREE.DirectionalLight; sol2: THREE.DirectionalLight; hemi: THREE.HemisphereLight; reb: THREE.DirectionalLight;
  carro: Ficha; rival: Ficha; bonecos: THREE.Group[]; velho: Ficha; senna: Ficha; prost: Ficha; pelotao: Ficha[]; todos: Ficha[]; poeira: Volume; spray: Volume; pr: Prancheta; elenco: Elenco;
  env: [THREE.Texture, THREE.Texture]; projetam: THREE.Object3D[]; sombraFeita: string; e: Estado; mini: THREE.WebGLRenderTarget; sAtual: THREE.Vector3;
};
/** O que uma tomada pode mudar no quadro (volta ao padrão antes de cada uma). */
export type Estado = {
  epoca: number; epocaCeu: number; grao: number; tv: number; sat: number; escuro: number; desbota: number; tom: [number, number, number]; molhado: number; nublado: number; dens: number; velo: number;
  partes: Partial<Record<keyof Vivos["partes"], boolean>>; letras: boolean; nuvens: boolean; foco: THREE.Vector3 | null; /** centro da sombra fina, quando não é o `foco` */ focoCarro: THREE.Vector3 | null; raioSombra: number; raioCarro: number; chao: number | null; prancheta: number; /** 1 = o carro novo e a viseira refletem a pista */ reflexo: number; cam?: THREE.PerspectiveCamera; solAz: number;
};
const padrao = (): Estado => ({ epoca: 0, epocaCeu: 0, grao: 0, tv: 0, sat: 1, escuro: 0, desbota: 0, tom: [1, 1, 1], molhado: 0, nublado: 0, dens: 1, velo: 0, partes: {}, letras: false, nuvens: true, foco: null, focoCarro: null, raioSombra: 420, raioCarro: 6, chao: null, prancheta: 0, reflexo: 0, solAz: 0 });

export async function montar(canvas: HTMLCanvasElement): Promise<Palco> {
  duasSombras();
  const [d] = await Promise.all([carregar(), carregarCarroEF1(), carregarBonecosEF1()]);
  const r = new THREE.WebGLRenderer({ canvas, preserveDrawingBuffer: true, powerPreference: "high-performance" });
  r.setPixelRatio(1);
  r.setSize(1080, 1920, false);
  r.toneMapping = THREE.NoToneMapping;
  r.outputColorSpace = THREE.LinearSRGBColorSpace; // a cor final é feita no Revelador
  r.shadowMap.enabled = true;
  r.shadowMap.type = THREE.PCFSoftShadowMap;
  const cena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1080 / 1920, 0.3, 14000), sAtual = SOL.clone();
  const v = montarSuzuka(d, sAtual);
  const so = new THREE.Scene(), cc = v.ceu.clone(); so.add(cc);
  const chao = new THREE.MeshBasicMaterial({ color: "#4f7f45" }), disco = new THREE.Mesh(new THREE.CircleGeometry(7000, 24).rotateX(-Math.PI / 2).translate(0, -60, 0), chao); so.add(disco);
  const pm = new THREE.PMREMGenerator(r), claro_ = pm.fromScene(so, 0, 1, 9000).texture;
  pintarCeu(v, 1); chao.color.set("#59655c");
  const cinza = pm.fromScene(so, 0, 1, 9000).texture;
  pintarCeu(v, 0);
  cena.environment = claro_;
  cena.add(v.grupo);
  const carro = novo(cena), rival = novo(cena, rivalEF1(3, 0, { dia: true }), false), velho = carroAnos60();
  const senna = carroAnos80({ base: "#f3f1ea", faixa: "#f0b323", escura: "#23262e", capacete: "#ffd02a", capFaixa: "#1d3f9e" });
  const prost = carroAnos80({ base: "#b2352c", faixa: "#f1ead9", escura: "#3a1512", capacete: "#f4f4f2", capFaixa: "#2456b8" });
  const tintas: [string, string, string][] = [["#2b5fae", "#f1ead9", "#13294d"], ["#e0b12e", "#26303f", "#5d470e"], ["#2f7a5b", "#f1ead9", "#133528"], ["#30343d", "#d9a93a", "#15171b"], ["#dfe3ea", "#2b5fae", "#39404d"], ["#6d8fb4", "#ffffff", "#2b3c50"], ["#d97a34", "#2a2f3a", "#5a2f10"]];
  const pelotao = Array.from({ length: N_PELOTAO }, (_, i) => { const [b, f, e] = tintas[i % tintas.length]; return carroAnos80({ base: b, faixa: f, escura: e, capacete: ["#ffffff", "#d8432f", "#2f6fc0", "#f0c02c"][i % 4], capFaixa: ["#2f6fc0", "#ffffff", "#ffffff", "#26303f"][i % 4], asa: i % 3 === 1 ? f : b }); });
  for (const f of [velho, senna, prost, ...pelotao]) cena.add(f.g);
  const todos = [carro, rival, velho, senna, prost, ...pelotao];
  const poeira = new Volume("#d9c39a", "#a88f68"), spray = new Volume("#d5dde4", "#97a4b0"); cena.add(poeira.malha, spray.malha);
  const hemi = new THREE.HemisphereLight("#b7d1fa", "#8fa065", 1.3); cena.add(hemi);
  const sol = new THREE.DirectionalLight("#ffe2b4", 4.1);
  sol.castShadow = true; sol.shadow.mapSize.set(8192, 8192); sol.shadow.radius = 1.6; sol.shadow.autoUpdate = false;
  const sol2 = new THREE.DirectionalLight("#ffffff", 0);
  sol2.castShadow = true; sol2.shadow.mapSize.set(4096, 4096); sol2.shadow.radius = 2.5; sol2.shadow.bias = -0.0003;
  cena.add(sol, sol.target, sol2, sol2.target);
  // rebatedor: luz morna e fraca do lado da sombra
  const reb = new THREE.DirectionalLight("#ffe6cc", 1.15); cena.add(reb);
  // letras: de frente para a câmera da abertura
  const lx = 746, lz = 221;
  v.letras.position.set(lx, d.altura(lx, lz) - 0.5, lz);
  v.letras.rotation.y = Math.atan2(846 - lx, 318 - lz);
  const elenco = montarElenco(d); cena.add(elenco.grupo);
  const rev = new Revelador(r, 1080, 1920, sAtual), pr = montarPrancheta(d);
  const projetam: THREE.Object3D[] = [];
  v.grupo.traverse((o) => { if (o.castShadow) { projetam.push(o); o.castShadow = false; } });
  elenco.fixos.traverse((o) => { if (o.castShadow) { projetam.push(o); o.castShadow = false; } });
  return { r, cena, cam, rev, d, v, sol, sol2, hemi, reb, carro, rival, bonecos: (["pitlane", "homem", "mulher"] as const).map((n) => equipe(cena, n)), velho, senna, prost, pelotao, todos, poeira, spray, pr, elenco, env: [claro_, cinza], projetam, sombraFeita: "", e: padrao(), mini: new THREE.WebGLRenderTarget(16, 16), sAtual };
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
  p.elenco.esconder();
  p.poeira.por([]); p.spray.por([]);
}

const dirX = new THREE.Vector3(), dirY = new THREE.Vector3(), M = new THREE.Matrix4();
/** Leva o estado para a cena: luz, clima, época, partes do mundo e a sombra do cenário (refeita só quando o lugar muda). */
export function aplicar(p: Palco, t: number, i: number, n: number) {
  const { e, v, d, cam, sol, sol2 } = p, a = p.rev.acumula.uniforms, f = p.rev.final.uniforms;
  SEMENTE.value = (i * 0.6180339887) % 1;
  p.sAtual.copy(SOL).applyAxisAngle(new THREE.Vector3(0, 1, 0), e.solAz);
  v.roda.rotation.z = t * 0.22;
  for (const g of v.gondolas) g.rotation.z = -t * 0.22 + 0.06 * Math.sin(t * 2 + g.position.x);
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
  if (sc.right !== rc) { Object.assign(sc, { left: -rc, right: rc, top: rc, bottom: -rc, near: 10, far: 150 }); sc.updateProjectionMatrix(); }
  sol2.shadow.normalBias = 0.004 * Math.max(1, rc / 6);
  // sombra do cenário: grade presa ao texel, para não tremer quando o centro anda
  const R = e.raioSombra, passo = (2 * R) / 8192;
  M.lookAt(p.sAtual, new THREE.Vector3(), new THREE.Vector3(0, 1, 0)); dirX.setFromMatrixColumn(M, 0); dirY.setFromMatrixColumn(M, 1);
  const salto = R * 0.3, gx = Math.round(foco.x / salto) * salto, gz = Math.round(foco.z / salto) * salto, centro = new THREE.Vector3(gx, -10, gz);
  const ax = centro.dot(dirX), ay = centro.dot(dirY);
  centro.addScaledVector(dirX, Math.round(ax / passo) * passo - ax).addScaledVector(dirY, Math.round(ay / passo) * passo - ay);
  const chave = [gx, gz, R, e.solAz, ...Object.values(v.partes).map((x) => +x.visible), +v.letras.visible, p.elenco.chave()].join();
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
/** Conferência: carros no quadro que ficam fora do mapa da sombra fina (apareceriam sem sombra). */
export function semSombra(p: Palco, naTela: (f: Ficha, c: THREE.Camera) => { x0: number; x1: number; y0: number; y1: number; atras: boolean }) {
  const fc = p.e.focoCarro ?? p.e.foco ?? p.todos.find((x) => x.g.visible)?.g.position ?? p.cam.position, x = new THREE.Vector3(), y = new THREE.Vector3(), z = new THREE.Vector3(), q = new THREE.Vector3(), r: string[] = [];
  M.lookAt(SOL, new THREE.Vector3(), new THREE.Vector3(0, 1, 0)).extractBasis(x, y, z);
  p.todos.forEach((f, i) => {
    if (!f.g.visible) return; f.g.updateMatrixWorld(true); const c = naTela(f, p.cam); if (c.atras || c.x1 < -1 || c.x0 > 1 || c.y1 < -1 || c.y0 > 1 || (c.y1 - c.y0) * 960 < 9) return;
    let pior = 0; for (const a of f.comp) for (const b of [-f.larg, f.larg]) for (const h of [0, f.alto]) { q.set(b, h, a).applyMatrix4(f.g.matrixWorld).sub(fc); pior = Math.max(pior, Math.abs(q.dot(x)), Math.abs(q.dot(y)), Math.abs(q.dot(z)) - 66); }
    if (pior > p.e.raioCarro) r.push(`${i}:precisa${pior.toFixed(0)}/${p.e.raioCarro}:alto${((c.y1 - c.y0) * 960).toFixed(0)}px`);
  });
  return r;
}
export { CX };
