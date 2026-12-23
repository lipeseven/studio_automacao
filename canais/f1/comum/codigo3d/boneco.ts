// Poses e movimentos do boneco articulado (criarPiloto: pilotos e mecânicos). Pedido do Felipe (2026-11-12): bonecos
// "parecendo 2 pedaços de pau" deslizando → cadeia de verdade: raiz > coluna (gira no quadril) > pescoço > cabeça;
// coluna > ombro > cotovelo > pulso > mão; raiz > quadril > joelho > tornozelo > bota.
// Ângulos no espaço do modelo (ele é modelado olhando para -z): rotation.x positivo em quadril/ombro = membro para a
// FRENTE; joelho negativo = dobra para trás; coluna negativa = inclina para a frente. Cada função começa do repouso
// (`neutro`), então chame UMA por quadro, depois de posicionar o boneco (o grupo de fora: .position e .rotation.y).
import * as THREE from "three";

type J = Record<string, THREE.Object3D>;
const jt = (p: THREE.Object3D): J | null => (p.userData.juntas as J) ?? null;
const COXA = 0.43, CANELA = 0.4, PE = 0.075, ALT = COXA + CANELA + PE;
const lim = (x: number) => Math.max(0, Math.min(1, x));

/** Volta todas as articulações ao repouso (de pé, braços ao lado do corpo). */
export function neutro(p: THREE.Object3D) {
  const j = jt(p);
  if (!j) return;
  for (const [k, o] of Object.entries(j)) {
    if (k === "raiz") continue;
    o.rotation.set(0, 0, 0);
  }
  j.ombroE.rotation.z = -0.1;
  j.ombroD.rotation.z = 0.1;
  j.raiz.position.set(0, 0, 0);
  j.raiz.rotation.set(0, Math.PI, 0);
}

/** Perna: quadril a, joelho b; o tornozelo deixa a sola paralela ao chão. Devolve [altura do quadril, pé à frente]. */
function perna(j: J, l: "E" | "D", a: number, b: number): [number, number] {
  j[`quadril${l}`].rotation.x = a;
  j[`joelho${l}`].rotation.x = b;
  j[`tornozelo${l}`].rotation.x = -(a + b);
  return [COXA * Math.cos(a) + CANELA * Math.cos(a + b) + PE, COXA * Math.sin(a) + CANELA * Math.sin(a + b)];
}

/** Assenta o boneco: o pé de apoio (o mais baixo) fica no chão e no lugar. */
function assentar(j: J, e: [number, number], d: [number, number]) {
  const apoio = e[0] >= d[0] ? e : d;
  j.raiz.position.y = apoio[0] - ALT;
  j.raiz.position.z = -apoio[1]; // frente do modelo = +z do grupo (a raiz está girada 180°)
}

/** Fase do passo para quem andou `metros` (um ciclo = 2 passos ≈ 1,5 m): os pés não escorregam. */
export const faseDoPasso = (metros: number) => (metros / PASSO) * Math.PI * 2; // PASSO = metros por ciclo do clipe "caminhar" (os pés não escorregam)

/** Andar (2026-12-08: clipe "Walking" do Mixamo, ciclo de 2 passos em ~1 s): `fase` = faseDoPasso(distância percorrida) => os pés
 *  não escorregam. `ampl` (0 a 1) suaviza o movimento. `modo`: "livre" (padrão, braços balançando), "carregar" (caixa à frente,
 *  com as duas mãos) ou "empurrar" (braços esticados à frente, tronco inclinado): as pernas são sempre as do clipe. */
export function andar(p: THREE.Object3D, fase: number, ampl = 1, modo: string = "livre") {
  const j = jt(p);
  if (!j) return;
  const cl = CLIPES.caminhar;
  const ciclo = ((fase / (Math.PI * 2)) % 1 + 1) % 1;
  tocar(p, cl, ciclo * cl.n, ampl);
  if (modo === "carregar") segurar(j, 1);
  else if (modo === "empurrar") {
    j.coluna.rotation.x = -0.28;
    for (const l of ["E", "D"]) {
      j[`ombro${l}`].rotation.set(1.25, 0, l === "E" ? -0.1 : 0.1);
      j[`cotovelo${l}`].rotation.set(0.35, 0, 0);
    }
  }
}

function segurar(j: J, k: number) {
  j.ombroE.rotation.set(0.6 * k, 0, -0.1 + 0.32 * k);
  j.ombroD.rotation.set(0.6 * k, 0, 0.1 - 0.32 * k);
  j.cotoveloE.rotation.x = 1.0 * k;
  j.cotoveloD.rotation.x = 1.0 * k;
  j.pulsoE.rotation.z = 0.3 * k;
  j.pulsoD.rotation.z = -0.3 * k;
}

/** Parado segurando uma caixa à frente (k 0 = braços soltos, 1 = segurando). Ponto entre as mãos: `maos(p)`. */
export function carregar(p: THREE.Object3D, k = 1) {
  const j = jt(p);
  if (!j) return;
  neutro(p);
  segurar(j, lim(k));
}

/** Agachar (k 0 de pé → 1 de cócoras), tronco à frente e braços para a frente (mexer em algo no chão ou na roda). */
export function agachar(p: THREE.Object3D, k: number) {
  const j = jt(p);
  if (!j) return;
  neutro(p);
  const u = lim(k);
  const e = perna(j, "E", 1.45 * u, -2.15 * u);
  const d = perna(j, "D", 1.3 * u, -2.0 * u);
  assentar(j, e, d);
  j.coluna.rotation.x = -0.45 * u;
  j.pescoco.rotation.x = 0.25 * u;
  for (const l of ["E", "D"]) {
    j[`ombro${l}`].rotation.x = 0.9 * u;
    j[`cotovelo${l}`].rotation.x = 0.5 * u;
  }
}

/** Abaixar para pegar algo no chão (k 0 → 1 = mãos perto do chão) e erguer de volta com a caixa (`comCaixa`). */
export function abaixar(p: THREE.Object3D, k: number, comCaixa = false) {
  const j = jt(p);
  if (!j) return;
  neutro(p);
  const u = lim(k);
  const e = perna(j, "E", 0.75 * u, -1.25 * u);
  const d = perna(j, "D", 0.75 * u, -1.25 * u);
  assentar(j, e, d);
  j.coluna.rotation.x = -1.0 * u;
  j.pescoco.rotation.x = 0.5 * u;
  if (comCaixa) segurar(j, 1);
  else
    for (const l of ["E", "D"]) {
      j[`ombro${l}`].rotation.x = 0.35 * u;
      j[`cotovelo${l}`].rotation.x = 0.15 * u;
    }
}

/** Apontar com um braço (k 0 → 1): braço esticado para a frente e um pouco para cima, cabeça olhando junto. */
export function apontar(p: THREE.Object3D, lado: "esq" | "dir" = "dir", k = 1, altura = 0.3) {
  const j = jt(p);
  if (!j) return;
  neutro(p);
  const u = lim(k);
  const l = lado === "esq" ? "E" : "D";
  j[`ombro${l}`].rotation.x = (1.45 + altura) * u;
  j[`ombro${l}`].rotation.z = (l === "E" ? 0.15 : -0.15) * u;
  j[`cotovelo${l}`].rotation.x = 0.08 * u;
  j[`pulso${l}`].rotation.x = 0.1 * u;
  j.coluna.rotation.y = (l === "E" ? -0.2 : 0.2) * u;
  j.pescoco.rotation.x = -0.1 * u;
}

/** Acenar (t = segundo do vídeo; k 0 → 1 levanta o braço): braço para o alto e antebraço balançando. */
export function acenar(p: THREE.Object3D, t: number, lado: "esq" | "dir" = "dir", k = 1) {
  const j = jt(p);
  if (!j) return;
  neutro(p);
  const u = lim(k);
  const l = lado === "esq" ? "E" : "D";
  const s = l === "E" ? -1 : 1;
  j[`ombro${l}`].rotation.z = s * (0.1 + 2.3 * u);
  j[`ombro${l}`].rotation.x = 0.25 * u;
  j[`cotovelo${l}`].rotation.z = s * (0.3 + 0.45 * Math.sin(t * 9)) * u;
  j[`pulso${l}`].rotation.z = s * 0.25 * Math.sin(t * 9 + 0.6) * u;
  j.pescoco.rotation.z = -s * 0.08 * u;
}

/** Empurrar parado (k 0 → 1): braços à frente, tronco inclinado e uma perna atrás fazendo força. Andando: andar(p, fase, 0.7, "empurrar"). */
export function empurrar(p: THREE.Object3D, k = 1) {
  const j = jt(p);
  if (!j) return;
  neutro(p);
  const u = lim(k);
  const e = perna(j, "E", 0.35 * u, -0.45 * u);
  const d = perna(j, "D", -0.45 * u, -0.1 * u);
  assentar(j, e, d);
  j.raiz.position.z = 0;
  j.coluna.rotation.x = -0.4 * u;
  for (const l of ["E", "D"]) {
    j[`ombro${l}`].rotation.x = 1.3 * u;
    j[`cotovelo${l}`].rotation.x = 0.3 * u;
  }
}

/** Sentar (k 0 → 1): coxa na horizontal, canela na vertical, pés no chão no lugar de antes e o corpo recuado (quadril a
 *  ~0,5 m do chão, 0,43 m atrás dos pés: ponha a cadeira ali). Chame DEPOIS de `neutro`/`apontar`/`acenar`/`olhar`: só mexe
 *  nas pernas e na posição; os braços vão para a frente (mesa/teclado) SÓ se ainda estiverem em repouso, então um gesto
 *  chamado antes (apontar) é mantido. Pedido do Felipe (2026-11-22): engenheiros do box sentados diante das telas. */
export function sentar(p: THREE.Object3D, k = 1) {
  const j = jt(p);
  if (!j) return;
  const u = lim(k);
  const e = perna(j, "E", 1.5 * u, -1.5 * u);
  const d = perna(j, "D", 1.5 * u, -1.5 * u);
  assentar(j, e, d);
  j.coluna.rotation.x -= 0.06 * u;
  for (const l of ["E", "D"]) {
    if (Math.abs(j[`ombro${l}`].rotation.x) < 0.01) {
      j[`ombro${l}`].rotation.x = 0.7 * u;
      j[`cotovelo${l}`].rotation.x = 1.0 * u;
    }
  }
}

/** Ponto no mundo entre as duas mãos (para pôr a caixa que ele carrega). */
export function maos(p: THREE.Object3D): THREE.Vector3 {
  const j = jt(p);
  if (!j) return p.getWorldPosition(new THREE.Vector3());
  p.updateMatrixWorld(true);
  const a = j.pulsoE.localToWorld(new THREE.Vector3(0, -0.05, 0));
  const b = j.pulsoD.localToWorld(new THREE.Vector3(0, -0.05, 0));
  return a.add(b).multiplyScalar(0.5);
}

/** Cabeça olhando (giro para os lados, inclinação para cima/baixo), por cima de qualquer pose. */
export function olhar(p: THREE.Object3D, giro: number, incl = 0) {
  const j = jt(p);
  if (!j) return;
  j.pescoco.rotation.y += giro;
  j.pescoco.rotation.x += incl;
}

// ---------------------------------------------------------------------------------------------- animações do Mixamo
// animacoes_mixamo.json = ângulos de cada junta, extraídos dos FBX do Mixamo (Canais/F1/comum/codigo3d/mixamo/
// extrair_animacoes.py), a 60 quadros por segundo. Pedido do Felipe (2026-12-08): pódio com um piloto comemorando e dois aplaudindo.
import ANIM from "./animacoes_mixamo.json";

type Clipe = { n: number; loop: boolean; passo?: number; q: number[][] };
const CLIPES = ANIM.clipes as unknown as Record<string, Clipe>;
const CANAL: Record<string, number> = Object.fromEntries(ANIM.canais.map((c: string, i: number) => [c, i]));
const SOLA = 0.075; // do tornozelo à sola da bota
const PASSO: number = (CLIPES.caminhar as Clipe).passo ?? 1.5; // metros por ciclo de 2 passos

/** Clipes: "vitoria" (8,5 s, não repete: segura o último quadro), "aplauso_a" (2,1 s, repete sem emenda; só o trecho em
 *  pé de "Standing Clap"), "aplauso_b" (1 s, repete). */
export type NomeClipe = "vitoria" | "aplauso_a" | "aplauso_b" | "caminhar";

/** Toca um clipe do Mixamo no boneco. `t` = segundos desde o começo do clipe (use `c.s`; some um deslocamento para dois
 *  bonecos com o mesmo clipe não baterem palma juntos), `vel` = velocidade (1 = normal). Chame UMA vez por quadro, depois
 *  de posicionar o boneco (.position, .rotation.y); ele fica de frente para +z como os outros. Os pés ficam no chão. */
export function animar(p: THREE.Object3D, clipe: NomeClipe, t: number, vel = 1) {
  const cl = CLIPES[clipe];
  if (!jt(p) || !cl) return;
  tocar(p, cl, Math.max(0, t * ANIM.fps * vel), 1);
}

/** Aplica o quadro `fq` (fracionário) de um clipe: ângulos das juntas (vezes `k`), giro e balanço do corpo, pés no chão. */
function tocar(p: THREE.Object3D, cl: Clipe, fq: number, k: number) {
  const j = jt(p)!;
  const n = cl.n;
  const i0 = cl.loop ? Math.floor(fq) % n : Math.min(Math.floor(fq), n - 1);
  const i1 = cl.loop ? (i0 + 1) % n : Math.min(i0 + 1, n - 1);
  const u = fq - Math.floor(fq);
  const a = cl.q[i0], b = cl.q[i1];
  const v = (nome: string) => a[CANAL[nome]] * (1 - u) + b[CANAL[nome]] * u;
  neutro(p);
  j.coluna.rotation.set(v("coluna.x") * k, v("coluna.y") * k, v("coluna.z") * k);
  j.pescoco.rotation.set(v("pescoco.x") * k, 0, v("pescoco.z") * k);
  for (const l of ["E", "D"]) {
    j[`ombro${l}`].rotation.set(v(`ombro${l}.x`) * k, 0, v(`ombro${l}.z`) * k);
    j[`cotovelo${l}`].rotation.set(v(`cotovelo${l}.x`) * k, 0, v(`cotovelo${l}.z`) * k);
    j[`quadril${l}`].rotation.set(v(`quadril${l}.x`) * k, 0, v(`quadril${l}.z`) * k);
    j[`joelho${l}`].rotation.set(v(`joelho${l}.x`) * k, 0, v(`joelho${l}.z`) * k);
    j[`tornozelo${l}`].rotation.set(v(`tornozelo${l}.x`) * k, 0, v(`tornozelo${l}.z`) * k);
  }
  j.raiz.rotation.y = Math.PI + v("raiz.giro") * k;
  j.raiz.position.set(v("raiz.x") * k, 0, v("raiz.z"));
  // pés no chão: sola mais baixa em y = 0 (medida com o corpo já pousado em y = 0)
  p.updateMatrixWorld(true);
  let baixo = Infinity;
  const w = new THREE.Vector3();
  for (const l of ["E", "D"]) {
    j[`tornozelo${l}`].getWorldPosition(w);
    p.worldToLocal(w);
    baixo = Math.min(baixo, w.y - SOLA);
  }
  j.raiz.position.y = -baixo;
}
