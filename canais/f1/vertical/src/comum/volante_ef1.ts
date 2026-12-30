// Volante do carro EF1, em tamanho real (29 cm), com a abertura por onde o polegar fecha a pega. Malha, textura e script em
// dados/modelos3d/volante (`fazer.ps1`); as luvas do piloto são moldadas nele. x para a direita do piloto, y para cima, z para o piloto.
// `vivo` (cockpit) tem tela, luzes de giro e borboleta próprias. Botões e seletores ficam parados: `apertar` e `girar` só se o briefing pedir.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { staticFile } from "remotion";

export type Botao = "mais10" | "mais1" | "boost" | "n" | "x" | "bb_menos" | "pl" | "ot" | "radio" | "bb_mais";
export type Seletor = "esquerdo" | "central" | "direito";
export type DadosDaTela = { marcha: number; kmh: number; rpm: number; acelerador: number; freio: number };
export type VolanteEF1 = THREE.Group & { userData: {
  tela: (d: DadosDaTela) => void; luzes: (f: number) => void; /** 1 = direita (sobe), -1 = esquerda (reduz) */ borboleta: (b: number) => void;
  /** k 0 solto, 1 afundado */ apertar: (n: Botao, k: number) => void; /** graus a partir da posição do modelo, + = horário */ girar: (n: Seletor, graus: number) => void } };

const APAGADA = "#3b404d", CORES = ["#e8f4ff", "#e8f4ff", "#e8f4ff", "#e8f4ff", "#e8f4ff", "#e8f4ff", "#ff2a30", "#ff2a30", "#ff2a30", "#ff2a30", "#ff2a30", "#3f7bff", "#3f7bff", "#3f7bff", "#3f7bff"];
let vindo: Promise<void> | null = null, geos: Record<string, THREE.BufferGeometry> = {}, tex: THREE.Texture | null = null, inteiro: THREE.BufferGeometry | null = null, apagadas: THREE.BufferGeometry | null = null;
const movel = (n: string) => /^(b_|s_|borboleta)/.test(n), luz = (n: string) => n.startsWith("luz_");
export function carregarVolanteEF1(pasta = "carro_ef1"): Promise<void> {
  return (vindo ??= Promise.all([new GLTFLoader().loadAsync(staticFile(`${pasta}/volante.glb`)), new THREE.TextureLoader().loadAsync(staticFile(`${pasta}/volante.png`))]).then(([g, t]) => {
    t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; tex = t; g.scene.updateMatrixWorld(true);
    g.scene.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) geos[m.name] = m.geometry.clone().applyMatrix4(m.matrixWorld); });
    inteiro = mergeGeometries(Object.keys(geos).filter((n) => n === "corpo" || movel(n)).map((n) => geos[n])); apagadas = mergeGeometries(Object.keys(geos).filter(luz).map((n) => geos[n]));
  }));
}

function pintarTela(c: CanvasRenderingContext2D, d: DadosDaTela | null) { // os campos são os da telemetria
  c.fillStyle = "#08090c"; c.fillRect(0, 0, 640, 372); c.strokeStyle = "#2a2e38"; c.lineWidth = 3; c.strokeRect(14, 14, 612, 332); c.beginPath();
  for (const x of [222, 418]) { c.moveTo(x, 14); c.lineTo(x, 346); } for (const [a, b] of [[14, 222], [418, 626]]) { c.moveTo(a, 180); c.lineTo(b, 180); } c.stroke();
  c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#ffffff";
  if (!d) { c.font = "800 88px 'Segoe UI', sans-serif"; c.fillText("EF1", 320, 184); return; }
  c.font = "900 270px 'Segoe UI', sans-serif"; c.fillText(d.marcha > 0 ? String(d.marcha) : "N", 320, 172);
  c.font = "700 30px 'Segoe UI', sans-serif"; c.fillStyle = "#98a2b8"; c.fillText("KM/H", 118, 48); c.fillText("RPM", 522, 48); c.fillText("FREIO", 118, 214); c.fillText("ACEL.", 522, 214);
  c.font = "800 78px 'Segoe UI', sans-serif"; c.fillStyle = "#ffc93a"; c.fillText(String(Math.round(d.kmh)), 118, 118); c.font = "800 62px 'Segoe UI', sans-serif"; c.fillStyle = "#ffffff"; c.fillText(String(Math.round(d.rpm / 100) * 100), 522, 118);
  for (const [x, v, k] of [[36, d.freio, "#ff3a3f"], [440, d.acelerador, "#2fe06a"]] as const) { c.fillStyle = "#232733"; c.fillRect(x, 254, 164, 56); c.fillStyle = k; c.fillRect(x, 254, 164 * Math.max(0, Math.min(1, v)), 56); }
}
let telaParada: THREE.CanvasTexture | null = null;
const novaTela = () => { const c = document.createElement("canvas"); c.width = 640; c.height = 372; const t = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; pintarTela(c.getContext("2d")!, null); return t; };

/** `vivo` = tela, luzes, borboleta, botões e seletores próprios deste carro (cockpit); sem ele o volante é uma peça só, com a tela em EF1. */
export function volanteEF1(vivo: boolean): VolanteEF1 {
  if (!tex) throw new Error("volante_ef1: chame carregarVolanteEF1() antes");
  const g = new THREE.Group() as VolanteEF1; g.name = "volante_ef1";
  const pele = new THREE.MeshStandardMaterial({ map: tex, vertexColors: true, roughness: 0.55, envMapIntensity: 0.35, side: THREE.DoubleSide });
  const poe = (geo: THREE.BufferGeometry, m: THREE.Material, nome: string, sombra = true, pai: THREE.Object3D = g) => { const o = new THREE.Mesh(geo, m); o.name = nome; o.castShadow = sombra; o.receiveShadow = true; o.frustumCulled = false; pai.add(o); return o; };
  const visor = vivo ? novaTela() : (telaParada ??= novaTela()); poe(geos.tela, new THREE.MeshBasicMaterial({ map: visor }), "volante_tela", false);
  const mov: Record<string, THREE.Group> = {}, leds: THREE.Mesh[] = [], k0 = new THREE.Color(), fundo: Record<string, number> = {};
  if (vivo) {
    poe(geos.corpo, pele, "volante_corpo");
    for (const n of Object.keys(geos).filter(movel)) { // cada peça gira ou afunda em volta do próprio centro
      const c = geos[n].boundingBox ?? (geos[n].computeBoundingBox(), geos[n].boundingBox!), p = new THREE.Group(); c.getCenter(p.position); p.name = "volante_" + n; fundo[n] = p.position.z; g.add(p); mov[n] = p;
      poe(geos[n], pele, "volante_" + n + "_malha", true, p).position.copy(p.position).negate();
    }
    for (const n of Object.keys(geos).filter(luz).sort()) leds.push(poe(geos[n], new THREE.MeshBasicMaterial({ color: APAGADA }), "volante_" + n, false));
  } else { poe(inteiro!, pele, "volante_corpo"); poe(apagadas!, new THREE.MeshBasicMaterial({ color: APAGADA }), "volante_luzes", false); }
  let chave = "";
  // os materiais são lidos na malha a cada vez: o vídeo os troca por cópias (o "traje")
  Object.assign(g.userData, {
    tela: (d: DadosDaTela) => { const q = [d.marcha, Math.round(d.kmh), Math.round(d.rpm / 100), Math.round(d.acelerador * 60), Math.round(d.freio * 60)].join(); if (!vivo || q === chave) return; chave = q; pintarTela((visor.image as HTMLCanvasElement).getContext("2d")!, d); visor.needsUpdate = true; },
    luzes: (f: number) => leds.forEach((o, i) => { const on = f * leds.length > i + 0.5; (o.material as THREE.MeshBasicMaterial).color.copy(k0.set(on ? CORES[i] : APAGADA)).multiplyScalar(!on ? 1 : i < 6 ? 0.95 : 1.5); }),
    borboleta: (b: number) => { if (mov.borboleta) mov.borboleta.rotation.y = -0.03 * b; }, // é uma barra só, que balança: 3 mm na ponta
    apertar: (n: Botao, k: number) => { const m = mov["b_" + n]; if (m) m.position.z = fundo["b_" + n] - 0.0015 * k; },
    girar: (n: Seletor, graus: number) => { const m = mov["s_" + n]; if (m) m.rotation.z = (-graus * Math.PI) / 180; },
  });
  return g;
}
