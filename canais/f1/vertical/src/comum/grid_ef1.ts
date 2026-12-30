// O grid do vertical: 11 equipes de 2 carros. A equipe 0 é a nossa; as outras 10 são inventadas, no mesmo modelo de carro, com
// pintura, macacão, capacete e viseira próprios. Tudo sai da semente: o mesmo quadro é igual em qualquer bloco do render.
//   await carregarCarroEF1(); await carregarGridEF1();              // uma vez, ao montar o palco
//   const vagas = gridEF1({ semente: 7 });                          // 22 vagas, da pole para trás (chuva: true = pneus de chuva)
//   const car = carroDoGrid(vagas[3], { dia: true });               // mesmo objeto do carroEF1: rolar, piloto, capacete...
//   const x = rivalEF1(4, 1, { dia: true, composto: "macio" });     // um rival só: equipe 1 a 10, piloto 0 ou 1
//   nivelDoCarro(car, camera, 1920);                                // por subquadro, com a câmera pronta: malha leve no carro distante
//   enquadrarSombra(luz, direcaoDoSol, cam, fichas);                // sombra fina cobrindo todos os carros do quadro
// O nosso segue sendo carroEF1({ dia, composto }); o companheiro é rivalEF1(0, 1): mesma pintura, capacete branco.
import * as THREE from "three";
import { MEDIDAS, carregarExtrasEF1, carroEF1, type CarroEF1 } from "./carro_ef1";
import type { Pintura, PinturaCapacete } from "./pintura_ef1";
import type { Composto } from "./pneus_ef1";
export type { Composto } from "./pneus_ef1";

type Cores = [string, string, string];
type Equipe = { nome: string; desenho: number; cores: Cores; letra: string; macacao: Cores; numeros: [number, number]; viseiras: [Cores, Cores] };
const V: Record<string, Cores> = { ouro: ["#c98a10", "#ffd24a", "#5a2a08"], gelo: ["#2f86c9", "#a6ecff", "#1a2470"], verde: ["#0c8f4c", "#b9f23a", "#06343a"], roxa: ["#5a20c8", "#f05ad0", "#180a50"], fumê: ["#1b2030", "#5a6785", "#080a12"], cobre: ["#b8431a", "#ffa65a", "#4a0f2a"], rosa: ["#d02a78", "#ffb0c0", "#4a0a50"], prata: ["#7f8ea8", "#eef4ff", "#2a3450"] };
export const EQUIPES: Equipe[] = [
  { nome: "Explicando F1", desenho: 0, cores: ["#101117", "#e2140c", "#f5f5f5"], letra: "#f5f5f5", macacao: ["#22242f", "#da141c", "#eef0f6"], numeros: [1, 2], viseiras: [V.cobre, V.gelo] },
  { nome: "MARÉ", desenho: 8, cores: ["#0fae9f", "#f4f1e6", "#ff5b45"], letra: "#0b2f3a", macacao: ["#0fae9f", "#f4f1e6", "#ff5b45"], numeros: [7, 28], viseiras: [V.cobre, V.gelo] },
  { nome: "GIRASSOL", desenho: 1, cores: ["#ffc615", "#5a2a9d", "#ffffff"], letra: "#2a1250", macacao: ["#ffc615", "#5a2a9d", "#ffffff"], numeros: [9, 36], viseiras: [V.roxa, V.fumê] },
  { nome: "PITANGA", desenho: 9, cores: ["#d81b6a", "#ffffff", "#1c1f55"], letra: "#ffffff", macacao: ["#d81b6a", "#1c1f55", "#ffffff"], numeros: [15, 52], viseiras: [V.prata, V.rosa] },
  { nome: "TROVÃO", desenho: 5, cores: ["#6431cf", "#b6ee2b", "#ffffff"], letra: "#ffffff", macacao: ["#6431cf", "#b6ee2b", "#ffffff"], numeros: [21, 64], viseiras: [V.verde, V.roxa] },
  { nome: "TUCANO", desenho: 6, cores: ["#f6f4ec", "#ff8a12", "#12883f"], letra: "#15171f", macacao: ["#f6f4ec", "#12883f", "#ff8a12"], numeros: [17, 80], viseiras: [V.ouro, V.verde] },
  { nome: "GEADA", desenho: 4, cores: ["#a5dbf6", "#7a1434", "#ffffff"], letra: "#5c0e27", macacao: ["#a5dbf6", "#7a1434", "#ffffff"], numeros: [32, 73], viseiras: [V.gelo, V.rosa] },
  { nome: "SERTÃO", desenho: 10, cores: ["#bf4a26", "#f6e2ba", "#0e6e6b"], letra: "#fff3da", macacao: ["#bf4a26", "#0e6e6b", "#f6e2ba"], numeros: [40, 91], viseiras: [V.verde, V.ouro] },
  { nome: "JADE", desenho: 3, cores: ["#4fbb1f", "#14204f", "#ffffff"], letra: "#ffffff", macacao: ["#4fbb1f", "#14204f", "#ffffff"], numeros: [25, 48], viseiras: [V.fumê, V.prata] },
  { nome: "QUARTZO", desenho: 7, cores: ["#b9b2d6", "#1d6b58", "#ff7fb0"], letra: "#1b2d2a", macacao: ["#b9b2d6", "#1d6b58", "#ff7fb0"], numeros: [38, 57], viseiras: [V.rosa, V.verde] },
  { nome: "VULCÃO", desenho: 2, cores: ["#5e0f2c", "#ff8c1f", "#ffe9b8"], letra: "#ffe9b8", macacao: ["#5e0f2c", "#ff8c1f", "#ffe9b8"], numeros: [66, 85], viseiras: [V.ouro, V.cobre] },
];

/** Sorteio com semente (mulberry32): nunca Math.random, para os blocos emendarem. */
export function sorteio(semente: number) { let s = (semente * 2654435761) >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export const carregarGridEF1 = carregarExtrasEF1;

/** Capacete do piloto: as cores da equipe em outra ordem para cada um; a semente troca o desenho (sempre diferente entre os dois). */
export function capaceteDoPiloto(equipe: number, piloto: number, semente = 1): PinturaCapacete {
  const e = EQUIPES[equipe], [a, b, c] = e.cores, d = (Math.floor(sorteio(semente * 31 + equipe)() * 6) + piloto * 2 + (piloto && equipe % 2 ? 1 : 0)) % 6;
  if (equipe === 0) return { desenho: 3, cores: ["#f3f3f5", "#e2140c", "#14151c"], viseira: e.viseiras[1] };
  return { desenho: d, cores: piloto ? [b, a, c] : [a, c, b], viseira: e.viseiras[piloto] };
}
export type OpcoesRival = { dia?: boolean; composto?: Composto; semente?: number };
/** Carro de outra equipe (1 a 10), ou o companheiro do nosso (0, 1). */
export function rivalEF1(equipe: number, piloto: number, o: OpcoesRival = {}): CarroEF1 {
  const e = EQUIPES[equipe]; if (!e || (piloto !== 0 && piloto !== 1)) throw new Error(`grid_ef1: não há equipe ${equipe}, piloto ${piloto}`);
  if (equipe === 0 && piloto === 0) return carroEF1({ dia: o.dia, composto: o.composto });
  const pintura: Pintura | undefined = equipe ? { desenho: e.desenho, cores: e.cores, letra: e.letra, nome: e.nome, numero: e.numeros[piloto], macacao: e.macacao } : undefined;
  return carroEF1({ dia: o.dia, composto: o.composto, pintura, capacete: capaceteDoPiloto(equipe, piloto, o.semente) });
}

export type Vaga = { equipe: number; piloto: number; composto: Composto; semente: number };
/** As 22 vagas em ordem de largada. `nosso` = posição do nosso carro (1 a 22; padrão 3). Os compostos são sorteados; o nosso sai de `composto`. */
export function gridEF1(o: { semente?: number; chuva?: boolean; nosso?: number; composto?: Composto } = {}): Vaga[] {
  const semente = o.semente ?? 1, r = sorteio(semente), pneu = (): Composto => { const k = r(); return o.chuva ? (k < 0.65 ? "intermediario" : "chuva") : k < 0.42 ? "macio" : k < 0.78 ? "medio" : "duro"; };
  const l: Vaga[] = []; for (let e = 0; e < EQUIPES.length; e++) for (const p of [0, 1]) if (e || p) l.push({ equipe: e, piloto: p, composto: pneu(), semente });
  for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
  l.splice(Math.max(0, Math.min(21, (o.nosso ?? 3) - 1)), 0, { equipe: 0, piloto: 0, composto: o.composto ?? (o.chuva ? "intermediario" : "medio"), semente });
  return l;
}
export const carroDoGrid = (v: Vaga, o: { dia?: boolean } = {}): CarroEF1 => rivalEF1(v.equipe, v.piloto, { dia: o.dia, composto: v.composto, semente: v.semente });

/** Abaixo desta altura na tela (pixels) o carro usa a malha leve. */
export const LIMITE_LEVE = 95;
const q = new THREE.Vector3();
/** Escolhe a malha pelo tamanho na tela. Depende só do instante (carro e câmera), nunca do quadro anterior. */
export function nivelDoCarro(car: CarroEF1, cam: THREE.PerspectiveCamera, alturaTela = 1920) {
  const d = q.setFromMatrixPosition(car.matrixWorld).distanceTo(cam.position), alto = (MEDIDAS.alto / Math.max(0.5, d)) * (alturaTela / 2) / Math.tan((cam.fov * Math.PI) / 360);
  car.userData.leve(alto < LIMITE_LEVE);
}

type ComCaixa = { g: THREE.Object3D; comp: [number, number]; larg: number; alto: number };
const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), M = new THREE.Matrix4(), O = new THREE.Vector3(), CIMA = new THREE.Vector3(0, 1, 0);
/** Ajusta a luz de sombra fina aos carros visíveis: retângulo justo, em degraus e preso ao texel (não treme), com o mapa no formato dele.
 *  A sombra pode entrar no quadro mesmo com o carro fora, então entram todos os visíveis a até `longe` metros da câmera. */
export function enquadrarSombra(luz: THREE.DirectionalLight, sol: THREE.Vector3, cam: THREE.Camera, carros: ComCaixa[], longe = 320) {
  M.lookAt(sol, O, CIMA).extractBasis(X, Y, Z); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (const f of carros) {
    if (!f.g.visible || q.setFromMatrixPosition(f.g.matrixWorld).distanceTo(cam.position) > longe) continue;
    for (const a of f.comp) for (const b of [-f.larg, f.larg]) for (const h of [0, f.alto]) { q.set(b, h, a).applyMatrix4(f.g.matrixWorld); const x = q.dot(X), y = q.dot(Y), z = q.dot(Z); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  }
  if (x0 > x1) return false;
  const degrau = (m: number) => Math.pow(1.25, Math.ceil(Math.log(m) / Math.log(1.25))), rx = degrau((x1 - x0) / 2 + 0.6), ry = degrau((y1 - y0) / 2 + 0.6), razao = rx / ry;
  const w = razao > 2 ? 8192 : razao < 0.5 ? 2048 : 4096, h = razao > 2 ? 2048 : razao < 0.5 ? 8192 : 4096, s = luz.shadow;
  if (s.mapSize.x !== w || s.mapSize.y !== h) { s.mapSize.set(w, h); s.map?.dispose(); (s as { map: unknown }).map = null; }
  const tx = (2 * rx) / w, ty = (2 * ry) / h, cx = Math.round((x0 + x1) / 2 / tx) * tx, cy = Math.round((y0 + y1) / 2 / ty) * ty;
  luz.target.position.set(0, 0, 0).addScaledVector(X, cx).addScaledVector(Y, cy).addScaledVector(Z, z0); luz.position.copy(luz.target.position).addScaledVector(Z, z1 - z0 + 20); luz.target.updateMatrixWorld(); luz.updateMatrixWorld();
  Object.assign(s.camera, { left: -rx, right: rx, top: ry, bottom: -ry, near: 1, far: z1 - z0 + 60 }); s.camera.updateProjectionMatrix();
  s.normalBias = 0.004 * Math.max(1, Math.max(tx, ty) / 0.003); s.bias = -0.0003 * Math.min(1, 140 / (z1 - z0 + 59));
  return true;
}
