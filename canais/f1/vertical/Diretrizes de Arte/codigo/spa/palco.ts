// O palco: monta o vale, a pista, os carros, as luzes e o estado de cada quadro (época, clima, sombra, câmera). As tomadas
// (cenas.ts) só dizem onde está cada coisa no instante t; nada depende do quadro anterior.
import * as THREE from "three";
import { definirTempo } from "../../../../comum/codigo3d/efeitos3d";
import { carregar, carregarVale, type Dados, type Vale } from "./dados";
import { PALETA, Revelador, duasSombras } from "./luz";
import { U, ZONA, montarMundo, type Partes, type Vivos } from "./mundo";
import { carroAnos20, carroAnos50, carroAnos60, carroAnos80, heroi, type Ficha } from "./carros";
import { Gotas, Volume } from "./volumes";

/** Tarde de verão: sol a sudoeste (norte = -z, leste = +x). */
export const SOL = new THREE.Vector3(-0.66, 0.60, 0.40).normalize();
export type Palco = {
  r: THREE.WebGLRenderer; cena: THREE.Scene; cam: THREE.PerspectiveCamera; rev: Revelador; /** a pista em uso: a de hoje ou, dentro de `antigo()`, a estrada velha */ d: Dados; hoje: Dados; vale: Vale; v: Vivos;
  sol: THREE.DirectionalLight; sol2: THREE.DirectionalLight; hemi: THREE.HemisphereLight; reb: THREE.DirectionalLight;
  carro: Ficha; carro20: Ficha; anos50: Ficha[]; carro60: Ficha; carro80: Ficha; todos: Ficha[]; spray: Volume; poeira: Volume; gotas: Gotas;
  env: [THREE.Texture, THREE.Texture]; projetam: THREE.Object3D[]; sombraFeita: string; e: Estado; mini: THREE.WebGLRenderTarget;
};
/** O que uma tomada pode mudar no quadro (volta ao padrão antes de cada uma). */
export type Estado = {
  epoca: number; grao: number; tv: number; sat: number; escuro: number; desbota: number; tom: [number, number, number]; molhado: number; nublado: number; dens: number; velo: number; partes: Partial<Record<Partes, boolean>>; nuvens: boolean;
  foco: THREE.Vector3 | null; /** centro da sombra fina, quando não é o `foco` */ focoCarro: THREE.Vector3 | null; raioSombra: number; raioCarro: number; /** distância do foco (m) e força do desfoque */ lente: [number, number]; /** base da nuvem da chuva (m) */ baseNuvem: number; gotas: number;
};
const padrao = (): Estado => ({ epoca: 0, grao: 0, tv: 0, sat: 1, escuro: 0, desbota: 0, tom: [1, 1, 1], molhado: 0, nublado: 0, dens: 1, velo: 0, partes: {}, nuvens: true, foco: null, focoCarro: null, raioSombra: 420, raioCarro: 6, lente: [0, 0], baseNuvem: 210, gotas: 1 });

export async function montar(canvas: HTMLCanvasElement): Promise<Palco> {
  duasSombras();
  const d = await carregar(), vale = await carregarVale(d);
  const r = new THREE.WebGLRenderer({ canvas, preserveDrawingBuffer: true, powerPreference: "high-performance" });
  r.setPixelRatio(1); r.setSize(1080, 1920, false); r.toneMapping = THREE.NoToneMapping; r.outputColorSpace = THREE.LinearSRGBColorSpace; // a cor final é feita no Revelador
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  const cena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1080 / 1920, 0.3, 16000), v = montarMundo(d, vale, SOL.clone());
  const so = new THREE.Scene(), cc = v.ceu.clone(); so.add(cc);
  const chao = new THREE.MeshBasicMaterial({ color: "#4f7f45" }); so.add(new THREE.Mesh(new THREE.CircleGeometry(7000, 24).rotateX(-Math.PI / 2).translate(0, -60, 0), chao));
  const pm = new THREE.PMREMGenerator(r), claro = pm.fromScene(so, 0, 1, 14000).texture; pintarCeu(v, 1); chao.color.set("#59655c"); const cinza = pm.fromScene(so, 0, 1, 14000).texture; pintarCeu(v, 0);
  cena.environment = claro; cena.add(v.grupo);
  const carro = heroi(cena, cam, r), carro20 = carroAnos20(), carro60 = carroAnos60(), carro80 = carroAnos80({ base: "#e9e6dc", faixa: "#2b5fae", escura: "#23262e", capacete: "#ffd02a", capFaixa: "#1d3f9e" });
  const anos50 = ([["#a83226", "#efe6cf"], ["#2f6a4a", "#efe6cf"], ["#3d6fae", "#f3efe4"], ["#c9ccd2", "#5b6472"], ["#d9b33a", "#3a2f22"], ["#8a2f3a", "#e7d9b6"], ["#4a7fa0", "#efe6cf"]] as const).map(([a, b]) => carroAnos50(a, b));
  const todos = [carro, carro20, ...anos50, carro60, carro80]; for (const f of todos) if (f !== carro) cena.add(f.g);
  const spray = new Volume("#d5dde4", "#97a4b0"), poeira = new Volume("#d9c39a", "#a88f68"), gotas = new Gotas(U.chuva, ZONA); cena.add(spray.malha, poeira.malha, gotas.malha);
  const hemi = new THREE.HemisphereLight("#b7d1fa", "#8fa065", 1.3); cena.add(hemi);
  const sol = new THREE.DirectionalLight("#ffe2b4", 4.1); sol.castShadow = true; sol.shadow.mapSize.set(8192, 8192); sol.shadow.radius = 1.6; sol.shadow.autoUpdate = false;
  const sol2 = new THREE.DirectionalLight("#ffffff", 0); sol2.castShadow = true; sol2.shadow.mapSize.set(4096, 4096); sol2.shadow.radius = 2.5; sol2.shadow.bias = -0.0003; cena.add(sol, sol.target, sol2, sol2.target);
  const reb = new THREE.DirectionalLight("#ffe6cc", 1.15); cena.add(reb); // rebatedor: luz morna e fraca do lado da sombra
  const projetam: THREE.Object3D[] = []; v.grupo.traverse((o) => { if (o.castShadow) { projetam.push(o); o.castShadow = false; } });
  return { r, cena, cam, rev: new Revelador(r, 1080, 1920, SOL.clone()), d, hoje: d, vale, v, sol, sol2, hemi, reb, carro, carro20, anos50, carro60, carro80, todos, spray, poeira, gotas, env: [claro, cinza], projetam, sombraFeita: "", e: padrao(), mini: new THREE.WebGLRenderTarget(16, 16) };
}

const C = (h: string) => new THREE.Color(h);
const CEU = { a: [C(PALETA.zenite), C("#6f8296")], b: [C(PALETA.meio), C("#97a6b3")], c: [C(PALETA.horizonte), C("#c3cbd0")], s: [C(PALETA.sol), C("#3c4146")] };
function pintarCeu(v: Vivos, k: number) { const u = (v.ceu.material as THREE.ShaderMaterial).uniforms; for (const n of ["a", "b", "c", "s"] as const) (u[n].value as THREE.Color).copy(CEU[n][0]).lerp(CEU[n][1], k); }
const NEVOA = { f: [C(PALETA.nevoaFria), C("#aeb9c2")], q: [C(PALETA.nevoaQuente), C("#b9c1c7")] };

/** Zera o que a tomada anterior possa ter deixado e marca o instante. */
export function limpar(p: Palco, t: number) {
  definirTempo(t); p.d = p.hoje;
  U.t.value = t; U.sCarro.value = -9999; U.onda.value.set(0, 0, 0, 0); U.molhado.value = 0; U.festa.value = 0; U.antigo.value = 0; U.terra.value = 1; U.chuva.value.set(0, 0, 1, 0); U.fita.value.set(0, 0, 0, 0); U.fitaA.value.set(0, 0, 0, 0); U.falta.value.set(0, 0);
  p.e = padrao(); p.v.fita.visible = p.v.fitaA.visible = p.v.tempestade.visible = false;
  for (const f of p.todos) { f.g.visible = false; f.u.corte.value.set(0, 0); f.u.fantasma.value = 0; if (f.dono) { f.dono.visible = true; f.casco!.rotation.set(0, 0, 0); f.casco!.userData.corre.value = t * 0.6; f.casco!.userData.passa.value = 0; } if (f.uP) f.uP.corte.value.set(0, 0); }
  p.poeira.por([]); p.spray.por([]);
}

const dirX = new THREE.Vector3(), dirY = new THREE.Vector3(), M = new THREE.Matrix4();
/** Leva o estado para a cena: luz, clima, época, partes do mundo e a sombra do cenário (refeita só quando o lugar muda). */
export function aplicar(p: Palco, t: number) {
  const { e, v, cam, sol, sol2 } = p, a = p.rev.acumula.uniforms, f = p.rev.final.uniforms, z = U.chuva.value, H = p.vale.altura;
  // dentro da chuva o céu fecha em volta da câmera
  const nub = Math.max(e.nublado, z.w * (1 - THREE.MathUtils.smoothstep(Math.hypot(cam.position.x - z.x, cam.position.z - z.y) / z.z, 0.72, 1.12)) * +(cam.position.y < e.baseNuvem));
  v.roda.setRotationFromAxisAngle(dirX.fromArray(p.hoje.extras.roda.eixo).normalize(), t * 0.16);
  v.ceu.position.copy(cam.position); v.nuvens.position.set(cam.position.x, 0, cam.position.z); pintarCeu(v, nub);
  p.cena.environment = p.env[nub > 0.5 ? 1 : 0];
  sol.intensity = 4.1 * (1 - 0.93 * nub); p.hemi.intensity = 1.3 + 1.5 * nub; p.reb.intensity = 1.15 * (1 - 0.8 * nub); p.hemi.color.set("#b7d1fa").lerp(C("#c6d0d8"), nub); p.reb.position.set(-SOL.x + 0.1, 0.05, -SOL.z + 0.35);
  v.mNuvens.color.set("#ffffff").lerp(C("#a9b3bb"), nub); v.mNuvens.emissiveIntensity = 0.62 * (1 - 0.6 * nub);
  U.molhado.value = e.molhado; const mo = Math.max(e.molhado, z.w * +(nub > 0.3)); v.pista.roughness = 0.82 - 0.4 * mo;
  for (const k of Object.keys(v.partes) as Partes[]) v.partes[k].visible = e.partes[k] ?? true;
  v.nuvens.visible = e.nuvens;
  v.tempestade.visible = z.w > 0.02; v.tempestade.position.set(z.x, e.baseNuvem, z.y); v.tempestade.scale.set(z.z * 1.12, z.z * 0.62, z.z * 1.12).multiplyScalar(0.6 + 0.4 * z.w);
  a.onda.value.copy(U.onda.value); a.epoca.value = e.epoca; a.epocaCeu.value = e.epoca; a.molhado.value = 1; a.dens.value = e.dens * (1 + 1.1 * nub); a.chuva.value.copy(z); a.nuvem.value = e.baseNuvem + 20; a.tempo.value = t; a.foco.value.set(...e.lente);
  (a.fria.value as THREE.Color).copy(NEVOA.f[0]).lerp(NEVOA.f[1], nub); (a.quente.value as THREE.Color).copy(NEVOA.q[0]).lerp(NEVOA.q[1], nub);
  p.gotas.u.t.value = t; p.gotas.u.olho.value.copy(cam.position); p.gotas.u.forca.value = e.gotas; p.gotas.malha.visible = z.w > 0.02 && nub > 0.02;
  f.grao.value = e.grao; f.tv.value = e.tv; f.sat.value = e.sat; f.escuro.value = e.escuro; f.desbota.value = e.desbota; f.tom.value.set(...e.tom); f.quadro.value = Math.floor(t * 24) % 997;
  const foco = e.foco ?? p.todos.find((x) => x.g.visible)?.g.position ?? cam.position, chao = H(foco.x, foco.z); a.chao.value = chao;
  // sombra fina dos carros
  const fc = e.focoCarro ?? foco; sol2.position.copy(fc).addScaledVector(SOL, 80); sol2.target.position.copy(fc); sol2.target.updateMatrixWorld();
  const rc = e.raioCarro, sc = sol2.shadow.camera; if (sc.right !== rc) { Object.assign(sc, { left: -rc, right: rc, top: rc, bottom: -rc, near: 10, far: 150 }); sc.updateProjectionMatrix(); } sol2.shadow.normalBias = 0.004 * Math.max(1, rc / 6);
  // sombra do cenário: grade presa ao texel, para não tremer quando o centro anda
  const R = e.raioSombra, passo = (2 * R) / 8192; M.lookAt(SOL, new THREE.Vector3(), new THREE.Vector3(0, 1, 0)); dirX.setFromMatrixColumn(M, 0); dirY.setFromMatrixColumn(M, 1);
  const salto = R * 0.3, gx = Math.round(foco.x / salto) * salto, gz = Math.round(foco.z / salto) * salto, centro = new THREE.Vector3(gx, H(gx, gz), gz), ax = centro.dot(dirX), ay = centro.dot(dirY);
  centro.addScaledVector(dirX, Math.round(ax / passo) * passo - ax).addScaledVector(dirY, Math.round(ay / passo) * passo - ay);
  const chave = [gx, gz, R, ...Object.values(v.partes).map((x) => +x.visible)].join();
  if (chave !== p.sombraFeita) {
    p.sombraFeita = chave; const longe = 1400 + R; sol.position.copy(centro).addScaledVector(SOL, longe); sol.target.position.copy(centro); sol.target.updateMatrixWorld();
    Object.assign(sol.shadow.camera, { left: -R, right: R, top: R * 0.86, bottom: -R * 0.86, near: 50, far: longe * 2 + 400 }); sol.shadow.camera.updateProjectionMatrix(); sol.shadow.bias = -0.0004 * (R / 420) ** 0.5; sol.shadow.normalBias = 0.12 * Math.max(1, R / 420);
    const vis = p.todos.map((x) => x.g.visible); p.todos.forEach((x) => (x.g.visible = false)); const onda = U.onda.value.w; U.onda.value.w = 0;
    p.projetam.forEach((o) => (o.castShadow = true)); sol.shadow.needsUpdate = true; sol2.shadow.autoUpdate = false; p.r.setRenderTarget(p.mini); p.r.render(p.cena, cam);
    p.projetam.forEach((o) => (o.castShadow = false)); sol2.shadow.autoUpdate = true; U.onda.value.w = onda; p.todos.forEach((x, k) => (x.g.visible = vis[k]));
  }
}
/** Conferência: carros no quadro que ficam fora do mapa da sombra fina (apareceriam sem sombra). */
export function semSombra(p: Palco, naTela: (f: Ficha, c: THREE.Camera) => { x0: number; x1: number; y0: number; y1: number; atras: boolean }) {
  const fc = p.e.focoCarro ?? p.e.foco ?? p.todos.find((x) => x.g.visible)?.g.position ?? p.cam.position, x = new THREE.Vector3(), y = new THREE.Vector3(), z = new THREE.Vector3(), q = new THREE.Vector3(), r: string[] = [];
  M.lookAt(SOL, new THREE.Vector3(), new THREE.Vector3(0, 1, 0)).extractBasis(x, y, z);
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
  return Math.min(...[0.5, 0.9].map((h) => { const b = f.g.localToWorld(new THREE.Vector3(0, h, -0.3)), d = b.distanceTo(a); raio.set(a, b.clone().sub(a).normalize()); raio.far = d - 1.6; const q = raio.intersectObjects(p.projetam, false)[0]; return q ? q.distance : 0; }));
}
