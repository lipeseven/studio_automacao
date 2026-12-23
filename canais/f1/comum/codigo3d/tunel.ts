// Túnel, carro no teto, setas de força e circuitos de óleo/combustível (2026-12-09, vídeo vertical
// "Um F1 consegue andar de cabeça para baixo?", card 84 do F1). Esquema conceitual, não simulação: vento só em SETAS
// (`ventoNoCarro`; partículas proibidas pelo Felipe) e os fluidos são esquemas (sem projeto real de motor), como o briefing pede.
// Unidades em metros. O túnel corre ao longo de -z (os carros andam para -z), de z = 0 a z = -comprimento.
import * as THREE from "three";
import { aoRestaurar, peca } from "./desmonte";
import { obj, rotulo } from "./extras";
import { camera, type Mundo } from "./mundo";

type P = [number, number, number];
export type Tunel = THREE.Group & { userData: { largura: number; altura: number; raio: number; comprimento: number } };

// ------------------------------------------------------------------------------------------------ perfil do túnel
/** Ponto do perfil (retângulo de cantos redondos) e a normal para DENTRO. `u` de 0 a 1 dá a volta: 0 = meio do piso,
 *  0,25 ≈ meio da parede direita (+x), 0,5 = meio do teto, 0,75 ≈ parede esquerda. `lado` desloca ao longo do perfil (m). */
function perfil(L: number, H: number, R: number, u: number, lado = 0) {
  const a = L / 2 - R; // meia largura do trecho reto do piso/teto
  const b = H - 2 * R; // trecho reto da parede
  const q = (Math.PI * R) / 2; // um canto
  const P = 4 * a + 2 * b + 4 * q;
  let s = (((u * P + lado) % P) + P) % P;
  const seg: [number, (s: number) => [number, number, number, number]][] = [
    [a, (s) => [s, 0, 0, 1]], // piso, do meio para a direita
    [q, (s) => { const t = s / R - Math.PI / 2; return [a + R * Math.cos(t), R + R * Math.sin(t), -Math.cos(t), -Math.sin(t)]; }],
    [b, (s) => [L / 2, R + s, -1, 0]], // parede direita, subindo
    [q, (s) => { const t = s / R; return [a + R * Math.cos(t), H - R + R * Math.sin(t), -Math.cos(t), -Math.sin(t)]; }],
    [2 * a, (s) => [a - s, H, 0, -1]], // teto, da direita para a esquerda
    [q, (s) => { const t = Math.PI / 2 + s / R; return [-a + R * Math.cos(t), H - R + R * Math.sin(t), -Math.cos(t), -Math.sin(t)]; }],
    [b, (s) => [-L / 2, H - R - s, 1, 0]], // parede esquerda, descendo
    [q, (s) => { const t = Math.PI + s / R; return [-a + R * Math.cos(t), R + R * Math.sin(t), -Math.cos(t), -Math.sin(t)]; }],
    [a, (s) => [-a + s, 0, 0, 1]], // piso, da esquerda até o meio
  ];
  for (const [len, f] of seg) {
    if (s <= len) return f(s);
    s -= len;
  }
  return seg[0][1](0);
}

const material = (cor: string, rug = 0.8, metal = 0.05, emis = 0, corEmis = cor) =>
  new THREE.MeshStandardMaterial({ color: cor, roughness: rug, metalness: metal, emissive: corEmis, emissiveIntensity: emis, side: THREE.DoubleSide });

/** Faixa ao longo do túnel cobrindo o perfil de `u0` a `u1` (normal para dentro), de z0 a z1. */
function casca(L: number, H: number, R: number, u0: number, u1: number, z0: number, z1: number, m: THREE.Material, nu = 24, recuo = 0) {
  const pos: number[] = [];
  const uv: number[] = [];
  const ind: number[] = [];
  for (let i = 0; i <= nu; i++) {
    const [x, y, nx, ny] = perfil(L, H, R, u0 + ((u1 - u0) * i) / nu);
    for (const [j, z] of [z0, z1].entries()) {
      pos.push(x + nx * recuo, y + ny * recuo, z);
      uv.push(i / nu, j * Math.abs(z1 - z0) / 8);
    }
    if (i < nu) ind.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(ind);
  g.computeVertexNormals();
  return new THREE.Mesh(g, m);
}

function texAsfalto(cor: string, linha: string) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 512;
  const x = c.getContext("2d")!;
  x.fillStyle = cor;
  x.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 2600; i++) { // grão fixo (sem Math.random: o mesmo em todo quadro e em todo render)
    const s = Math.sin(i * 12.9898) * 43758.5453;
    const r = s - Math.floor(s);
    const s2 = Math.sin(i * 78.233) * 12345.678;
    const r2 = s2 - Math.floor(s2);
    x.fillStyle = `rgba(255,255,255,${0.02 + r * 0.04})`;
    x.fillRect(r * 256, r2 * 512, 2, 2);
  }
  x.fillStyle = linha; // faixa tracejada no meio
  x.fillRect(122, 0, 12, 256);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Túnel reto, escuro e monumental: piso e TETO de asfalto (faixa tracejada no meio dos dois, para o teto ler como
 *  pista), paredes de concreto, cantos arredondados (o caminho do piso ao teto passa pela parede direita), arcos de luz a
 *  cada `passo` m e filetes de LED ao longo. Abertura em z = 0 (entrada) e z = -comprimento (saída). */
export function criarTunel(o: { comprimento?: number; largura?: number; altura?: number; raio?: number; passo?: number; luz?: string } = {}): Tunel {
  // (o grupo traz AmbientLight + HemisphereLight próprias: acendem só quando o túnel está na cena)
  const C = o.comprimento ?? 600, L = o.largura ?? 14, H = o.altura ?? 8, R = o.raio ?? 2.6, passo = o.passo ?? 24;
  const g = new THREE.Group() as Tunel;
  g.userData = { largura: L, altura: H, raio: R, comprimento: C };
  const asfalto = texAsfalto("#2a2c31", "#e8e2c8");
  const mPiso = new THREE.MeshStandardMaterial({ map: asfalto, roughness: 0.92, metalness: 0, side: THREE.DoubleSide });
  const mTeto = new THREE.MeshStandardMaterial({ map: asfalto, roughness: 0.92, metalness: 0, side: THREE.DoubleSide, color: "#d9dce3" });
  const mParede = material("#3b3f47", 0.85, 0.05);
  const mLuz = material(o.luz ?? "#cfe6ff", 0.4, 0, 2.2);
  const mFaixa = material("#ffffff", 0.5, 0, 0.6);
  const a = (L / 2 - R) / (4 * (L / 2 - R) + 2 * (H - 2 * R) + 2 * Math.PI * R); // fração do perfil = meio piso reto
  // piso e teto com o asfalto (uv: u atravessa, v anda com z); paredes e cantos de concreto
  const piso = casca(L, H, R, -a, a, 0, -C, mPiso, 4);
  const teto = casca(L, H, R, 0.5 - a, 0.5 + a, 0, -C, mTeto, 4);
  for (const m of [piso, teto]) {
    const uv = m.geometry.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i), uv.getY(i) * (8 / 12));
  }
  g.add(peca(piso, "piso"), peca(teto, "teto"));
  g.add(peca(casca(L, H, R, a, 0.5 - a, 0, -C, mParede, 28), "parede_direita"));
  g.add(peca(casca(L, H, R, 0.5 + a, 1 - a, 0, -C, mParede, 28), "parede_esquerda"));
  // linhas brancas das bordas do piso e do teto (onde começa a curva)
  for (const u of [-a, a, 0.5 - a, 0.5 + a]) g.add(casca(L, H, R, u - 0.0015, u + 0.0015, 0, -C, mFaixa, 1, 0.01));
  // arcos de luz (anéis finos pelo perfil inteiro) e filetes de LED nos cantos do teto
  for (let z = -passo / 2; z > -C; z -= passo) g.add(casca(L, H, R, 0, 1, z, z - 0.35, mLuz, 64, 0.02));
  for (const u of [0.5 - a - 0.03, 0.5 + a + 0.03]) g.add(casca(L, H, R, u - 0.004, u + 0.004, 0, -C, mLuz, 1, 0.03));
  // boca do túnel: moldura grossa de concreto na entrada e na saída
  const moldura = material("#565b64", 0.8, 0.05);
  for (const z of [0, -C]) {
    const s = new THREE.Shape();
    s.moveTo(-L / 2 - 3, -0.5);
    s.lineTo(L / 2 + 3, -0.5);
    s.lineTo(L / 2 + 3, H + 3);
    s.lineTo(-L / 2 - 3, H + 3);
    s.lineTo(-L / 2 - 3, -0.5);
    const furo = new THREE.Path();
    for (let i = 0; i <= 64; i++) {
      const [x, y] = perfil(L, H, R, i / 64);
      if (i === 0) furo.moveTo(x, y);
      else furo.lineTo(x, y);
    }
    s.holes.push(furo);
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 1.2, bevelEnabled: false }), moldura);
    m.position.z = z - (z === 0 ? 0 : 1.2);
    g.add(m);
  }
  // luz própria (só existe com o túnel visível): o clima "noite" sozinho deixava paredes e carro quase pretos
  g.add(new THREE.AmbientLight("#9fb4d4", 0.9));
  g.add(new THREE.HemisphereLight("#d8e6ff", "#8d96a6", 1.1));
  g.userData.tunel = true;
  return g;
}

/** O túnel na cena (cria na 1ª vez). Sem sombra projetada: o sol de cima não apaga o túnel por dentro. */
export function poeTunel(w: Mundo, chave = "tunel", o: Parameters<typeof criarTunel>[0] = {}): Tunel {
  const t = obj(w, `tunel:${chave}`, () => criarTunel(o));
  if (!t.userData.semSombra) {
    t.traverse((x) => { if ((x as THREE.Mesh).isMesh) { x.castShadow = false; x.receiveShadow = true; } });
    t.userData.semSombra = true;
  }
  return t;
}

/** Ponto da superfície do túnel em `z`, na posição `giro` do perfil (0 piso, 0,25 parede direita, 0,5 TETO), com a
 *  normal para dentro e o giro do carro em z (`rz`, 0 no piso, π no teto). `lado` = metros ao longo do perfil. */
export function noTunel(t: Tunel, z: number, giro = 0, lado = 0) {
  const { largura: L, altura: H, raio: R } = t.userData;
  const [x, y, nx, ny] = perfil(L, H, R, giro, lado);
  const p = t.localToWorld(new THREE.Vector3(x, y, z));
  return { p, normal: new THREE.Vector3(nx, ny, 0), rz: Math.atan2(-nx, ny) };
}

const invertidos = new Set<THREE.Object3D>();
let restauraGiro = false;
/** Põe o carro k (0 a 21, pintura da equipe) na superfície do túnel: no piso (`giro` 0), na parede (0,25) ou no TETO
 *  (0,5), rodas encostadas e "para cima" do carro apontando para dentro do túnel. O giro em x/z volta ao normal no quadro
 *  seguinte (as outras cenas com `poe` não herdam o carro de cabeça para baixo). Devolve o carro. */
export function poeNoTunel(w: Mundo, k: number, t: Tunel, z: number, giro = 0, lado = 0) {
  if (!restauraGiro) {
    restauraGiro = true;
    aoRestaurar(() => {
      for (const c of invertidos) { c.rotation.x = 0; c.rotation.z = 0; }
      invertidos.clear();
    });
  }
  const car = w.carros[k];
  const q = noTunel(t, z, giro, lado);
  car.visible = true;
  car.scale.setScalar(1);
  car.position.copy(q.p);
  car.rotation.set(0, 0, q.rz, "XYZ");
  invertidos.add(car);
  car.updateMatrixWorld(true);
  return car;
}

/** Câmera que segue o carro no túnel: `atras` m atrás (em +z), `acima` m acima do carro NA DIREÇÃO dele (no teto, "acima"
 *  é para baixo), olhando um pouco à frente. `alinhar` 0 a 1: 0 = câmera com o chão do mundo (carro no teto aparece de
 *  cabeça para baixo); 1 = câmera gira junto com o carro (o carro fica em pé e o TÚNEL gira: "a pista vira o teto"). */
export function seguirNoTunel(w: Mundo, car: THREE.Object3D, o: { atras?: number; acima?: number; lado?: number; frente?: number; lente?: number; alinhar?: number } = {}) {
  const up = new THREE.Vector3(0, 1, 0).applyEuler(car.rotation);
  const dir = new THREE.Vector3(1, 0, 0).applyEuler(car.rotation);
  const pos = car.position.clone().add(new THREE.Vector3(0, 0, o.atras ?? 7)).addScaledVector(up, o.acima ?? 1.6).addScaledVector(dir, o.lado ?? 0);
  const alvo = car.position.clone().add(new THREE.Vector3(0, 0, -(o.frente ?? 3))).addScaledVector(up, 0.5);
  camera(w, [pos.x, pos.y, pos.z], [alvo.x, alvo.y, alvo.z], o.lente ?? 40, -car.rotation.z * (o.alinhar ?? 0));
}

// ------------------------------------------------------------------------------------------------ setas de força
/** Cores fixas do vídeo (briefing): downforce amarelo, peso vermelho, ar azul, contato verde. */
export const CORES_FORCA = { downforce: "#ffd23f", peso: "#ff3b3b", ar: "#4fb8ff", contato: "#3ee08f" };

function criarSeta(cor: string) {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color: cor, emissive: cor, emissiveIntensity: 0.55, roughness: 0.4, metalness: 0.1 });
  const haste = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 20), m);
  haste.name = "haste";
  const ponta = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 24), m);
  ponta.name = "ponta";
  g.add(haste, ponta);
  return g;
}

/** Seta 3D de força: nasce em `origem` e aponta para `direcao` com `comprimento` m × k (k 0 a 1 = cresce). Cor do
 *  briefing por nome (`cor: "downforce" | "peso" | "ar" | "contato"` ou hex). `texto` = rótulo curto na ponta (ex.:
 *  "DOWNFORCE", "PESO"). Tamanho do rótulo: `altura` (padrão 0,55 m). Comparar forças = mesmo `raio`, comprimentos
 *  diferentes. `rotuloNa: "base"` põe o rótulo atrás da cauda (use quando a seta aponta PARA o carro: o rótulo na ponta
 *  cairia em cima dele; Felipe, card 84: "a seta invade o carro"). A ponta nunca encosta no carro: deixe folga. Devolve a seta. */
export function seta(w: Mundo, chave: string, origem: THREE.Vector3 | P, direcao: THREE.Vector3 | P, comprimento: number, k = 1,
                     o: { cor?: string; texto?: string; raio?: number; altura?: number; fundo?: string; rotuloNa?: "ponta" | "base" } = {}) {
  const cor = (CORES_FORCA as Record<string, string>)[o.cor ?? ""] ?? o.cor ?? CORES_FORCA.downforce;
  const s = obj(w, `seta:${chave}:${cor}`, () => criarSeta(cor));
  const ori = Array.isArray(origem) ? new THREE.Vector3(...origem) : origem.clone();
  const dir = (Array.isArray(direcao) ? new THREE.Vector3(...direcao) : direcao.clone()).normalize();
  const len = Math.max(0.001, comprimento * Math.max(0, Math.min(1, k)));
  const r = o.raio ?? 0.09;
  const cab = Math.min(len * 0.45, r * 4);
  const haste = s.getObjectByName("haste")!, ponta = s.getObjectByName("ponta")!;
  haste.scale.set(r, Math.max(0.001, len - cab), r);
  haste.position.set(0, (len - cab) / 2, 0);
  ponta.scale.set(r * 2.4, cab, r * 2.4);
  ponta.position.set(0, len - cab / 2, 0);
  s.position.copy(ori);
  s.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  s.visible = k > 0.001;
  if (o.texto) {
    const rt = obj(w, `seta:rot:${chave}:${o.texto}`, () => rotulo(o.texto!, { cor: "#0b0c11", fundo: cor, altura: o.altura ?? 0.55 }));
    if (o.rotuloNa === "base") rt.position.copy(ori).addScaledVector(dir, -(o.altura ?? 0.55) * 0.9);
    else rt.position.copy(ori).addScaledVector(dir, len + (o.altura ?? 0.55) * 0.9);
    rt.visible = k > 0.35;
    (rt.material as THREE.SpriteMaterial).opacity = Math.min(1, (k - 0.35) / 0.3);
  }
  return s;
}

/** Marcas de contato dos 4 pneus com a superfície (anéis luminosos achatados embaixo de cada roda), no espaço do carro:
 *  seguem o carro no piso, na parede ou no teto. `k` 0 a 1 = aparece. */
export function contatoDosPneus(w: Mundo, car: THREE.Object3D, k = 1, cor = CORES_FORCA.contato) {
  const g = obj(w, `contato:${car.uuid}`, () => {
    const gr = new THREE.Group();
    const m = new THREE.MeshBasicMaterial({ color: cor, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    for (const [x, z] of [[-0.8, -1.55], [0.8, -1.55], [-0.8, 1.85], [0.8, 1.85]] as const) {
      const a = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.34, 40), m);
      a.rotation.x = -Math.PI / 2;
      a.position.set(x, 0.015, z);
      a.scale.set(1, 1.5, 1);
      gr.add(a);
    }
    gr.renderOrder = 25;
    return gr;
  });
  car.updateMatrixWorld(true);
  g.position.copy(car.position);
  g.quaternion.copy(car.quaternion);
  g.scale.setScalar(0.6 + 0.4 * k);
  g.traverse((x) => { const mm = (x as THREE.Mesh).material as THREE.MeshBasicMaterial | undefined; if (mm) mm.opacity = Math.min(1, k) * 0.9; });
  g.visible = k > 0.01;
  return g;
}

// ------------------------------------------------------------------------------------------------ vento em SETAS
// Pedido do Felipe (card 84, 2026-12-10): "umas setas indicando a direção do vento", bonito e bem feito, no lugar das
// partículas (que continuam PROIBIDAS; linhasDeAr/caminhoDoFluido/fluxo saíram). Cada corrente é uma linha fina azul
// que se desenha da frente para trás, com pontas de seta grandes correndo por ela no sentido do vento.
// v2 (card 84, pedido de rodada nova): FEIXES de linhas paralelas rentes ao contorno (asa dianteira, asa traseira,
// assoalho/difusor), com halo transparente para dar volume. Caminhos no espaço
// do CARRO (frente -z, y para cima), com folga da carroceria (a linha nunca atravessa o carro): o ar passa por cima da
// asa dianteira e é desviado para CIMA, corre sobre o cockpit, passa sobre a asa traseira e sobe atrás dela; o do
// assoalho sai pelo difusor subindo. Desviar o ar para cima = o carro é empurrado para baixo (some a `seta` de downforce).
const VENTO: Record<string, { pts: P[]; xs: number[]; fina?: number }> = {
  // bate na asa dianteira (lâminas y 0,11-0,25, z -2,74 a -2,45) e é desviado para CIMA, por cima das rodas (topo 0,72)
  asa_dianteira: { xs: [-0.62, -0.42, 0.42, 0.62], pts: [[0, 0.2, -6.4], [0, 0.22, -4.2], [0, 0.27, -3.15], [0, 0.36, -2.72], [0, 0.52, -2.35], [0, 0.8, -1.95], [0, 0.98, -1.45], [0, 1.06, -0.85]] },
  // corre rente sobre o cockpit e a tampa, bate na asa traseira (até ~1,1, z 2,2-2,7, entre as placas ±0,53) e sobe
  asa_traseira: { xs: [-0.34, -0.12, 0.12, 0.34], pts: [[0, 1.24, -3.6], [0, 1.26, -1.2], [0, 1.32, 0.3], [0, 1.26, 1.3], [0, 1.2, 1.95], [0, 1.27, 2.4], [0, 1.52, 2.95], [0, 1.95, 3.6], [0, 2.35, 4.3]] },
  // entra por BAIXO do assoalho (fundo em y 0,05; a linha passa entre ele e o chão, escondida pelo carro) e sai SUBINDO
  // pela rampa do difusor (z 2,15-2,65)
  assoalho: { xs: [-0.4, -0.13, 0.13, 0.4], fina: 0.6, pts: [[0, 0.03, -5.6], [0, 0.03, -3.2], [0, 0.028, -1.2], [0, 0.028, 1.0], [0, 0.035, 1.9], [0, 0.12, 2.45], [0, 0.3, 2.9], [0, 0.62, 3.45], [0, 0.98, 4.1]] },
};
const APELIDO: Record<string, string> = { carroceria: "asa_traseira", difusor: "assoalho" };
const PONTAS = 2;

/** Uma linha do feixe: miolo opaco + halo largo e transparente (volume) + pontas proporcionais. */
function criarVento(pts: P[], cor: string, e: number, opac: number) {
  const g = new THREE.Group();
  const curva = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, "centripetal");
  const miolo = new THREE.Mesh(new THREE.TubeGeometry(curva, 160, 0.02 * e, 8), new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: opac, depthWrite: false }));
  miolo.name = "linha";
  miolo.renderOrder = 21;
  const halo = new THREE.Mesh(new THREE.TubeGeometry(curva, 160, 0.055 * e, 10), new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: 0.16 * opac, depthWrite: false }));
  halo.name = "linha";
  halo.renderOrder = 20;
  g.add(halo, miolo);
  const mat = new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: Math.min(1, opac + 0.1), depthWrite: false });
  for (let i = 0; i < PONTAS; i++) {
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.075 * e, 0.24 * e, 18), mat);
    c.name = "ponta";
    c.renderOrder = 22;
    g.add(c);
  }
  g.userData = { curva, mats: [miolo.material, halo.material, mat], base: [opac, 0.16 * opac, Math.min(1, opac + 0.1)] };
  return g;
}

/** Vento em SETAS em volta do carro (no lugar das partículas proibidas). Cada corrente é um FEIXE de linhas paralelas
 *  rentes ao contorno (sem atravessar o carro): "asa_dianteira" (bate na asa e sobe por cima das rodas), "asa_traseira"
 *  (rente sobre o cockpit, bate na asa traseira e sobe; apelido "carroceria"), "assoalho" (passa por baixo do carro e sai
 *  subindo pelo difusor; apelido "difusor"). `k` 0 a 1 = o feixe se desenha da frente para trás e acende suave; `t` = c.t
 *  (as pontas correm no sentido do vento, defasadas entre as linhas). `grossura` (padrão 1) engrossa tudo para câmera
 *  longe; `elevar` (m) sobe a corrente; `lados` troca as posições x do feixe. Segue o carro (posição e giro).
 *  Junto da `seta` de downforce: ar desviado para cima = carro empurrado para baixo. */
export function ventoNoCarro(w: Mundo, car: THREE.Object3D, t: number, k = 1, o: { quais?: string[]; cor?: string; vel?: number; lados?: number[]; grossura?: number; elevar?: number } = {}) {
  const cor = o.cor ?? "#2fa8ff";
  car.updateMatrixWorld(true);
  const kk = Math.max(0, Math.min(1, k));
  const acende = Math.min(1, kk * 5);
  const e = o.grossura ?? 1;
  const y0 = o.elevar ?? 0;
  for (const nome0 of o.quais ?? Object.keys(VENTO)) {
    const nome = APELIDO[nome0] ?? nome0;
    const v = VENTO[nome];
    if (!v) continue;
    const xs = o.lados ?? v.xs;
    xs.forEach((x, j) => {
      const opac = 0.95 - 0.3 * Math.abs(x) / Math.max(...xs.map(Math.abs), 0.01) * 0.5;
      const g = obj(w, `vento2:${car.uuid}:${nome}:${x}:${e}:${y0}:${cor}`, () => criarVento(v.pts.map(([a, b, c]) => [a + x, b + y0, c] as P), cor, e * (v.fina ?? 1), opac));
      g.position.setFromMatrixPosition(car.matrixWorld);
      g.quaternion.setFromRotationMatrix(car.matrixWorld);
      g.visible = kk > 0.001;
      const ud = g.userData as { curva: THREE.CatmullRomCurve3; mats: THREE.MeshBasicMaterial[]; base: number[] };
      ud.mats.forEach((m, i) => (m.opacity = ud.base[i] * acende));
      for (const c of g.children) {
        if (c.name !== "linha") continue;
        const geo = (c as THREE.Mesh).geometry;
        geo.setDrawRange(0, Math.floor((geo.index!.count * kk) / 6) * 6);
      }
      let i = 0;
      for (const c of g.children) {
        if (c.name !== "ponta") continue;
        const u = (((t * (o.vel ?? 0.32) + i / PONTAS + j * 0.29) % 1) + 1) % 1;
        i++;
        c.visible = u <= kk - 0.02 && u > 0.03;
        if (!c.visible) continue;
        c.position.copy(ud.curva.getPointAt(u));
        c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), ud.curva.getTangentAt(u).normalize());
        // nasce e some suave nas pontas da linha (sem saltar)
        c.scale.setScalar(Math.max(0.01, Math.min(1, (u - 0.03) / 0.1, (kk - u) / 0.08)));
      }
    });
  }
}

// ------------------------------------------------------------------------------------------------ óleo e combustível
/** Esquema simplificado (sem projeto real de motor) dos fluidos no espaço do CARRO: célula de combustível atrás do
 *  piloto (z 0,2 a 0,8), tanque de óleo entre ela e o motor (z ~0,9), captações no FUNDO de cada um e linhas até o
 *  motor (z ~1,05). O líquido fica do lado para onde a gravidade puxa (`nivelDosFluidos`). Peças: celula_combustivel,
 *  tanque_oleo, linha_combustivel, linha_oleo, captacao_combustivel, captacao_oleo. Ponha com `car.add(...)` ou na
 *  mesma posição/giro do carro; enxergue com `raioX(carro, ["tampa_do_motor", "monocoque", "sidepod_esquerda", "sidepod_direita"])`. */
export function criarFluidos() {
  const g = new THREE.Group();
  const vidro = new THREE.MeshStandardMaterial({ color: "#cfe3ff", transparent: true, opacity: 0.22, roughness: 0.1, metalness: 0.1, depthWrite: false, side: THREE.DoubleSide });
  const comb = new THREE.MeshStandardMaterial({ color: "#ff9a1f", emissive: "#ff7a00", emissiveIntensity: 0.6, transparent: true, opacity: 0.85 });
  const oleo = new THREE.MeshStandardMaterial({ color: "#d9a420", emissive: "#8a5a00", emissiveIntensity: 0.5, transparent: true, opacity: 0.9 });
  const linhaC = new THREE.MeshStandardMaterial({ color: "#ff9a1f", emissive: "#ff7a00", emissiveIntensity: 0.8 });
  const linhaO = new THREE.MeshStandardMaterial({ color: "#f2c84b", emissive: "#a07000", emissiveIntensity: 0.8 });
  const tanque = (nome: string, t: P, p: P, liq: THREE.Material) => {
    const grp = peca(new THREE.Group(), nome, [0, 0.4, 0]);
    const casca = new THREE.Mesh(new THREE.BoxGeometry(...t), vidro);
    const l = new THREE.Mesh(new THREE.BoxGeometry(t[0] * 0.94, 1, t[2] * 0.94), liq);
    l.name = "liquido";
    grp.add(casca, l);
    grp.position.set(...p);
    grp.userData.altura = t[1];
    g.add(grp);
    return grp;
  };
  tanque("celula_combustivel", [0.62, 0.46, 0.55], [0, 0.4, 0.48], comb);
  tanque("tanque_oleo", [0.22, 0.32, 0.16], [0, 0.42, 0.88], oleo);
  const tubo = (nome: string, pts: P[], m: THREE.Material) => {
    const t = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((v) => new THREE.Vector3(...v))), 40, 0.014, 8), m);
    g.add(peca(t, nome));
    t.userData.pontos = pts;
  };
  tubo("linha_combustivel", [[0.12, 0.2, 0.6], [0.2, 0.18, 0.85], [0.18, 0.3, 1.0], [0.1, 0.42, 1.05]], linhaC);
  tubo("linha_oleo", [[0, 0.28, 0.9], [-0.1, 0.22, 0.96], [-0.12, 0.3, 1.1], [-0.05, 0.4, 1.2], [0.06, 0.32, 1.0], [0, 0.48, 0.9]], linhaO);
  for (const [nome, p] of [["captacao_combustivel", [0.12, 0.19, 0.6]], ["captacao_oleo", [0, 0.27, 0.9]]] as [string, P][]) {
    const c = new THREE.Mesh(new THREE.SphereGeometry(0.03, 16, 12), new THREE.MeshStandardMaterial({ color: "#3ee08f", emissive: "#3ee08f", emissiveIntensity: 1 }));
    c.position.set(...p);
    c.name = nome;
    g.add(peca(c, nome));
  }
  return g;
}

/** O líquido de cada tanque vai para o lado da gravidade: `invertido` 0 = carro normal (líquido no fundo, cobrindo a
 *  captação: verde), 1 = carro de cabeça para baixo SEM adaptação (líquido no "teto" do tanque, captação seca: vermelha).
 *  `cheio` = fração do tanque (padrão 0,45). `t` (segundos) dá um balanço leve na superfície. */
export function nivelDosFluidos(g: THREE.Object3D, invertido: number, t = 0, cheio = 0.45) {
  const k = Math.max(0, Math.min(1, invertido));
  for (const nome of ["celula_combustivel", "tanque_oleo"]) {
    const tq = g.children.find((c) => c.userData.peca === nome);
    if (!tq) continue;
    const h = tq.userData.altura as number;
    const l = tq.getObjectByName("liquido")!;
    const alt = h * 0.94 * cheio;
    l.scale.y = alt;
    // centro do líquido: fundo (−h/2 + alt/2) → topo (h/2 − alt/2), com a travessia no meio (o líquido "cai")
    const y0 = -h / 2 + alt / 2 + 0.01, y1 = h / 2 - alt / 2 - 0.01;
    l.position.y = y0 + (y1 - y0) * k + Math.sin(t * 3.1) * 0.004;
  }
  const cor = new THREE.Color("#3ee08f").lerp(new THREE.Color("#ff3b3b"), k);
  for (const nome of ["captacao_combustivel", "captacao_oleo"]) {
    const c = g.getObjectByName(nome) as THREE.Mesh | undefined;
    if (c) { const m = c.material as THREE.MeshStandardMaterial; m.color.copy(cor); m.emissive.copy(cor); }
  }
}
