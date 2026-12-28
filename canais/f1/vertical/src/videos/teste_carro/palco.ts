// O palco: monta a cidade, os dois carros, a sala (cenários fechados), as luzes e o estado de cada quadro. As tomadas
// (cenas.ts) só dizem onde está cada coisa no instante t; nada depende do quadro anterior.
import * as THREE from "three";
import { definirTempo } from "../../../../comum/codigo3d/efeitos3d";
import { carregar, type Dados } from "./dados";
import { Revelador, duasSombras } from "./luz";
import { U, animarMundo, ceuNoite, montarMundo, type Vivos } from "./mundo";
import { equipe, heroi, novo, type Ficha } from "./carros";
import { carregarBonecosEF1 } from "../../../src/comum/bonecos_ef1";
import { carregarCarroEF1 } from "../../../src/comum/carro_ef1";

import VIDEO from "./video.json";

export const SOL = new THREE.Vector3(0.34, 0.86, 0.36).normalize();
export type Palco = { hemi: THREE.HemisphereLight;
  r: THREE.WebGLRenderer; cena: THREE.Scene; cam: THREE.PerspectiveCamera; rev: Revelador; d: Dados; v: Vivos; sol: THREE.DirectionalLight; sol2: THREE.DirectionalLight;
  carro: Ficha; azul: Ficha; todos: Ficha[]; bonecos: THREE.Group[]; sombraFeita: string; e: Estado; mini: THREE.WebGLRenderTarget;
};
/** O que uma tomada pode mudar no quadro (volta ao padrão antes de cada uma). */
export type Estado = { dentro: boolean; molhado: number; velo: number; foco: THREE.Vector3 | null; focoCarro: THREE.Vector3 | null; raioSombra: number; raioCarro: number; escuro: number; tom: [number, number, number]; sat: number; dens: number; /** distância do foco (m) e força do desfoque */ lente: [number, number]; /** brilho do piso dos cenários */ piso: number; /** 0 = ambiente fixo; 1 = o carro novo e a viseira refletem a pista */ reflexo: number };
const padrao = (): Estado => ({ dentro: false, molhado: 0.42, velo: 0, foco: null, focoCarro: null, raioSombra: 190, raioCarro: 7, escuro: 0, tom: [1, 1, 1], sat: 1.08, dens: 1, lente: [0, 0], piso: 0.5, reflexo: (VIDEO.reflexo as unknown) === true ? 1 : 0 });

/** Reflexos da noite: o céu mais faixas de refletor e de neon, para a pintura dos carros e os visores. */
function ambiente(r: THREE.WebGLRenderer) {
  const s = new THREE.Scene(); s.add(ceuNoite());
  const faixa = (l: number, a: number, x: number, y: number, z: number, cor: string, f: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(l, a), new THREE.MeshBasicMaterial({ color: new THREE.Color(cor).multiplyScalar(f), side: THREE.DoubleSide, toneMapped: false }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  };
  faixa(60, 9, 0, 70, -40, "#eef4ff", 2.4); faixa(9, 50, 60, 45, 10, "#eef4ff", 2.0); faixa(50, 7, -70, 30, 20, "#ff9a5a", 2.4); faixa(70, 6, 10, 12, 90, "#4f7dff", 2.6);
  for (let k = 0; k < 24; k++) { const a = (k / 24) * Math.PI * 2; faixa(5, 3 + (k % 4) * 3, Math.cos(a) * 80, 4 + (k % 3) * 3, Math.sin(a) * 80, ["#ffd99a", "#9fc0ff", "#ffd99a", "#ff7ab8"][k % 4], 1.4); }
  faixa(400, 400, 0, -60, 0.01, "#161c36", 1);
  return new THREE.PMREMGenerator(r).fromScene(s, 0.02, 1, 9000).texture;
}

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
  const cena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1080 / 1920, 0.3, 14000);
  const v = montarMundo(d), env = ambiente(r);
  cena.environment = env; cena.add(v.grupo);
  const azul = heroi(cena, cam, r), carro = novo(cena); // o novo é o principal; o azul entra na comparação e na ultrapassagem
  const hemi = new THREE.HemisphereLight("#d2daff", "#8b8ba8", 1.3); cena.add(hemi);
  const sol = new THREE.DirectionalLight("#fff4e2", 3.3);
  sol.castShadow = true; sol.shadow.mapSize.set(4096, 4096); sol.shadow.radius = 1.8; sol.shadow.autoUpdate = false;
  const sol2 = new THREE.DirectionalLight("#ffffff", 0);
  sol2.castShadow = true; sol2.shadow.mapSize.set(4096, 4096); sol2.shadow.radius = 2.5; sol2.shadow.bias = -0.0003;
  cena.add(sol, sol.target, sol2, sol2.target);
  const quente = new THREE.DirectionalLight("#ff9dbb", 0.6); quente.position.set(-0.8, 0.15, -0.3); cena.add(quente);
  const frio = new THREE.DirectionalLight("#6f8dff", 0.8); frio.position.set(0.3, 0.2, 0.9); cena.add(frio);
  const rev = new Revelador(r, 1080, 1920, SOL.clone());
  return { hemi, r, cena, cam, rev, d, v, sol, sol2, carro, azul, todos: [carro, azul], bonecos: (["pitlane", "homem", "mulher"] as const).map((n) => equipe(cena, n)), sombraFeita: "", e: padrao(), mini: new THREE.WebGLRenderTarget(16, 16) };
}

/** Zera o que a tomada anterior possa ter deixado e marca o instante. */
export function limpar(p: Palco, t: number) {
  definirTempo(t);
  U.t.value = t; U.sCarro.value = -9999; U.dia.value = 0; U.sol.value.set(-0.75, 0.10, 0.62).normalize(); U.festa.value = 0; U.janelas.value = 1; U.muros.value.set(0, 0, 0, 0); U.fita.value.set(0, 0, 0, 0); U.zona.value.forEach((z) => z.set(0, 0, 0, 0)); p.v.fita.visible = false; p.v.feixes.visible = true; for (const q of Object.values(p.v.partes)) q.visible = true; animarMundo(p.v, t);
  p.e = padrao(); for (const b of p.bonecos) b.visible = false;
  for (const f of p.todos) { f.g.visible = false; if (f.halo) f.halo.visible = true; f.u.fantasma.value = 0; f.u.preenche.value = f.rolar ? 0.22 : 0.10; if (f.dono) { f.dono.visible = true; f.dono.userData.ajuste.suor.value = 0; f.dono.userData.ajuste.corpoCalor.value = 0; f.dono.userData.ajuste.vidro.value = 0; f.casco!.userData.calor.value = 0; f.casco!.userData.corre.value = t; f.casco!.rotation.set(0, 0, 0); } if (f.g.parent !== p.cena) p.cena.add(f.g); }
}

const QUENTE = new THREE.Color("#ffe6cc"), TERRA = new THREE.Color("#c08a6a"), OURO = new THREE.Color("#ffd9a0");
const dirX = new THREE.Vector3(), dirY = new THREE.Vector3(), M = new THREE.Matrix4();
/** Leva o estado para a cena: sombra fina do carro e sombra do cenário (refeita só quando o lugar muda). */
export function aplicar(p: Palco, t: number) {
  const { e, v, d, cam, sol, sol2 } = p, a = p.rev.acumula.uniforms, f = p.rev.final.uniforms;
  v.ceu.position.copy(cam.position);
  a.molhado.value = e.dentro ? e.piso : e.molhado; a.dens.value = e.dentro ? 0 : e.dens; a.epoca.value = 0; a.epocaCeu.value = 0;
  (a.refCeu.value as THREE.Color).set("#3a3f80");
  a.foco.value.set(...e.lente); f.grao.value = 0.05; f.tv.value = 0; f.sat.value = e.sat; f.escuro.value = e.escuro; f.desbota.value = 0; f.tom.value.set(...e.tom); f.quadro.value = Math.floor(t * 24) % 997;
  if (e.dentro) { a.chao.value = 0; return; }
  // fim de tarde: a luz do céu esquenta e o sol fica dourado
  const dia = U.dia.value; p.hemi.color.set("#d2daff").lerp(QUENTE, dia); p.hemi.groundColor.set("#8b8ba8").lerp(TERRA, dia); p.hemi.intensity = 1.3 + 0.75 * dia; sol.color.set("#fff4e2").lerp(OURO, dia);
  const foco = e.foco ?? p.todos.find((x) => x.g.visible)?.g.position ?? cam.position;
  a.chao.value = d.altura(foco.x, foco.z);
  const fc = e.focoCarro ?? foco; sol2.position.copy(fc).addScaledVector(SOL, 80); sol2.target.position.copy(fc); sol2.target.updateMatrixWorld();
  const rc = e.raioCarro, sc = sol2.shadow.camera;
  if (sc.right !== rc) { Object.assign(sc, { left: -rc, right: rc, top: rc, bottom: -rc, near: 10, far: 150 }); sc.updateProjectionMatrix(); }
  sol2.shadow.normalBias = 0.004 * Math.max(1, rc / 6);
  // sombra do cenário: grade presa ao texel, para não tremer quando o centro anda
  const R = e.raioSombra, passo = (2 * R) / 4096;
  M.lookAt(SOL, new THREE.Vector3(), new THREE.Vector3(0, 1, 0)); dirX.setFromMatrixColumn(M, 0); dirY.setFromMatrixColumn(M, 1);
  const salto = R * 0.3, gx = Math.round(foco.x / salto) * salto, gz = Math.round(foco.z / salto) * salto, centro = new THREE.Vector3(gx, -12, gz);
  const ax = centro.dot(dirX), ay = centro.dot(dirY);
  centro.addScaledVector(dirX, Math.round(ax / passo) * passo - ax).addScaledVector(dirY, Math.round(ay / passo) * passo - ay);
  const chave = [gx, gz, R].join();
  if (chave !== p.sombraFeita) {
    p.sombraFeita = chave;
    sol.position.copy(centro).addScaledVector(SOL, 900); sol.target.position.copy(centro); sol.target.updateMatrixWorld();
    Object.assign(sol.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: 50, far: 2000 }); sol.shadow.camera.updateProjectionMatrix();
    sol.shadow.bias = -0.0004; sol.shadow.normalBias = 0.12 * Math.max(1, R / 200);
    const vis = p.todos.map((x) => x.g.visible); p.todos.forEach((x) => (x.g.visible = false));
    p.v.projetam.forEach((o) => (o.castShadow = true)); sol.shadow.needsUpdate = true; sol2.shadow.autoUpdate = false;
    p.r.setRenderTarget(p.mini); p.r.render(p.cena, cam);
    p.v.projetam.forEach((o) => (o.castShadow = false)); sol2.shadow.autoUpdate = true;
    p.todos.forEach((x, k) => (x.g.visible = vis[k]));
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

/** Conferência: a câmera enxerga o carro? Devolve a distância do obstáculo mais perto (parede, prédio) no caminho, ou 0. */
const raio = new THREE.Raycaster();
export function tapado(p: Palco) {
  const f = p.todos.find((x) => x.g.visible); if (!f) return 0; const a = p.cam.position, livreEm = [0.5, 0.9].map((h) => { const b = f.g.localToWorld(new THREE.Vector3(0, h, -0.3)), d = b.distanceTo(a); raio.set(a, b.clone().sub(a).normalize()); raio.far = d - 1.6; const q = raio.intersectObjects(p.v.projetam, false)[0]; return q ? q.distance : 0; });
  return Math.min(...livreEm);
}
/** Metros livres para o lado (graus em relação à pista) a partir do metro s, a 0,5 m do chão. */
export function folga(p: Palco, s: number, lado: 1 | -1) { const q = p.d.naLinha(s), o = p.d.em(s, 0); o.y += 0.5; raio.set(o, new THREE.Vector3(-q.tz * lado, 0, q.tx * lado)); raio.far = 40; const h = raio.intersectObjects(p.v.projetam, false)[0]; return h ? h.distance : 99; }
