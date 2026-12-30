// A batida do carro AZUL (modelo antigo): escapada, peças que se soltam, barreira de pneus que deforma, brita e poeira. Sem fogo e sem pessoas.
// Tudo é função do instante, nunca do quadro anterior: câmera lenta é só passar um t mais devagar. `lado` = lado do carro que bate (-1 esquerda).
//
// AO MONTAR (o carro pode vir de heroi() ou de carroAntigo(); chamar depois de `vestir`)
//   const chao = (x, z) => d.altura(x, z);           // e, antes de montarMonza(d): tirarBarreiraDeHoje(d.geo, linha, normal)
//   const fuga = new Escapada({ de: p0, rumo: tangente, v: 62, bate: ponto da face da barreira, normal: da barreira para a pista, lado: -1 });
//   const batida = new BatidaAntiga(azul.g, fuga, chao), barreira = new BarreiraDePneus(linha, normal, fuga, chao), brita = new BritaDaBatida(fuga, chao, tBrita);
//   cena.add(batida.grupo, barreira.grupo, brita.malha);
// EM `limpar`:   batida.desligar(); brita.desligar();   (a barreira fica: sem batida ela está inteira; barreira.por(-1))
// NA TOMADA, A CADA SUBQUADRO (t = segundos desde que a traseira escapa; fuga.bateEm = instante do impacto; ele para em fuga.paraEm)
//   fuga.assentar(azul.g, t, chao);                     // no lugar de assentar(): antes disso, rolarRodas(azul.g, metros, velocidade)
//   batida.por(t); barreira.por(t); brita.por(t);       // batida DEPOIS de posicionar o carro: ela também o arria no canto sem roda
//   poeira.por([...fuga.poeira(t, chao, tBrita)], cam.position);        // Tufo[] de volumes.ts
//   enquadrarSombra(luz, sol, cam, [...todos, ...batida.soltas]);       // a sombra fina cobre também o que voou
// t < fuga.bateEm deixa tudo inteiro; para um dano parcial em outro uso, batida.por(t, 0..1).
import * as THREE from "three";

const V3 = THREE.Vector3, CIMA = new THREE.Vector3(0, 1, 0);
export type Chao = (x: number, z: number) => number;
const ac = (i: number, k = 0) => { const x = Math.sin(i * 127.1 + k * 311.7 + 17.3) * 43758.5453; return x - Math.floor(x); };
const lim = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x)), sm = (x: number) => { const k = lim(x); return k * k * (3 - 2 * k); };

/** Peça solta no ar: cai, quica até três vezes e desliza até parar. Devolve o lugar (altura do centro = chão + `meio` + salto) e quanto já assentou (0 a 1). */
function voo(t: number, p0: THREE.Vector3, v0: THREE.Vector3, chao: Chao, meio: number, quica = 0.34, atrito = 2.6) {
  const h0 = Math.max(0, p0.y - chao(p0.x, p0.z) - meio), g = 9.8, t1 = (v0.y + Math.sqrt(v0.y * v0.y + 2 * g * h0)) / g; let salto = 0;
  if (t < t1) salto = h0 + v0.y * t - 0.5 * g * t * t; else { let a = t - t1, v = Math.sqrt(v0.y * v0.y + 2 * g * h0) * quica; for (let k = 0; k < 3; k++) { const d = (2 * v) / g; if (a < d) { salto = v * a - 0.5 * g * a * a; break; } a -= d; v *= quica; } }
  const T = t < t1 ? t : t1 + (1 - Math.exp(-(t - t1) * atrito)) / atrito, x = p0.x + v0.x * T, z = p0.z + v0.z * T;
  return { p: new V3(x, chao(x, z) + meio + Math.max(0, salto), z), para: lim(1 - Math.exp(-t / (t1 + 0.35) * 2.2) * (1 - lim(t / (t1 + 1.6)))), t1 };
}

// ---------------------------------------------------------------- a escapada
export type OpcoesFuga = { de: THREE.Vector3; rumo: THREE.Vector3; v: number; /** velocidade na hora da batida (padrão 0,55 de v) */ vFim?: number; bate: THREE.Vector3; normal: THREE.Vector3; lado?: -1 | 1; /** quanto a traseira sai, em rad */ giro?: number; /** ângulo do nariz com a parede na batida, em rad (1,57 = de frente) */ ataque?: number };
export class Escapada {
  bateEm: number; paraEm: number; normal: THREE.Vector3; rumoFim: THREE.Vector3; centro: THREE.Vector3; ao: THREE.Vector3; lado: -1 | 1; v1: number; ponto: THREE.Vector3; private a0: number; private a1: number;
  constructor(public o: OpcoesFuga) {
    this.lado = o.lado ?? -1; this.normal = o.normal.clone().setY(0).normalize(); this.v1 = o.vFim ?? o.v * 0.55; this.ponto = o.bate.clone();
    // o sentido da pista ao longo da parede, e o nariz apontado para ela com o ângulo de ataque
    this.ao = new V3().crossVectors(this.normal, CIMA); if (this.ao.dot(o.rumo) < 0) this.ao.negate();
    const at = o.ataque ?? 0.95; this.rumoFim = this.ao.clone().multiplyScalar(Math.cos(at)).addScaledVector(this.normal, -Math.sin(at));
    this.centro = o.bate.clone().addScaledVector(this.rumoFim, -2.55); // o bico encosta na face
    const dist = Math.hypot(this.centro.x - o.de.x, this.centro.z - o.de.z); this.bateEm = (2 * dist) / (o.v + this.v1) * 1.02; this.paraEm = this.bateEm + 1.9;
    this.a0 = Math.atan2(o.rumo.z, o.rumo.x); let a1 = Math.atan2(this.rumoFim.z, this.rumoFim.x); while (a1 - this.a0 > Math.PI) a1 -= 2 * Math.PI; while (a1 - this.a0 < -Math.PI) a1 += 2 * Math.PI; this.a1 = a1;
  }
  /** Lugar do carro no plano, rumo do nariz e velocidade. Antes de t = 0 ele segue reto no rumo dado. */
  em(t: number) {
    const { o, bateEm: T, lado } = this, dir = (a: number) => new V3(Math.cos(a), 0, Math.sin(a)), r0 = o.rumo.clone().setY(0).normalize();
    if (t <= 0) return { p: o.de.clone().addScaledVector(r0, o.v * t), rumo: r0, v: r0.clone().multiplyScalar(o.v), kmh: o.v * 3.6 };
    const cam = (x: number) => { const u = x / T, u2 = u * u, u3 = u2 * u, c = this.centro, fim = c.clone().sub(o.de).setY(0).normalize().multiplyScalar(0.55).addScaledVector(this.ao, 0.45).normalize().multiplyScalar(this.v1), h = (a: number, m0: number, b: number, m1: number) => (2 * u3 - 3 * u2 + 1) * a + (u3 - 2 * u2 + u) * T * m0 + (-2 * u3 + 3 * u2) * b + (u3 - u2) * T * m1; return new V3(h(o.de.x, r0.x * o.v, c.x, fim.x), 0, h(o.de.z, r0.z * o.v, c.z, fim.z)); };
    // a traseira sai para fora da curva (nariz para o lado contrário ao da parede), ele corrige e o carro chicoteia para a parede
    const giro = (o.giro ?? 0.42) * -lado, u = Math.min(1, t / T), s1 = giro * Math.sin(Math.PI * sm(u / 0.62)) * (u < 0.62 ? 1 : 0), ang = this.a0 + s1 + (this.a1 - this.a0) * sm((u - 0.42) / 0.58);
    if (t < T) { const p = cam(t), v = cam(t + 0.004).sub(cam(t - 0.004 > 0 ? t - 0.004 : 0)).divideScalar(t - 0.004 > 0 ? 0.008 : t + 0.004); return { p, rumo: dir(ang), v, kmh: v.length() * 3.6 }; }
    // entra na barreira em um piscar; o bico fica preso nos pneus, a traseira segue e o carro para quase ao contrário, com o canto batido virado para a pista
    const k = t - T, entra = PENETRA * (1 - Math.exp(-k / 0.045)), volta = 1 - Math.exp(-Math.max(0, k - 0.07) * 2.7), fim = sm(k / 1.9), roda = lado * 1.95 * (volta * 0.6 + fim * 0.4);
    const p = this.centro.clone().addScaledVector(this.rumoFim, entra).addScaledVector(this.normal, volta * 2.3).addScaledVector(this.ao, volta * 2.6); return { p, rumo: dir(this.a1 + roda), v: this.normal.clone().multiplyScalar(k < 1.9 ? 2.3 * 2.7 * Math.exp(-k * 2.7) : 0), kmh: k < 1.9 ? 22 * Math.exp(-k * 2.7) : 0 };
  }
  /** Assenta o carro (frente -z, chão y = 0) no chão pelos quatro cantos. */
  assentar(g: THREE.Object3D, t: number, chao: Chao) {
    const { p, rumo: f } = this.em(t), l = new V3(-f.z, 0, f.x), y = (a: number, b: number) => chao(p.x + f.x * a + l.x * b, p.z + f.z * a + l.z * b), fd = y(1.55, 0.8), fe = y(1.55, -0.8), td = y(-1.85, 0.8), te = y(-1.85, -0.8);
    const fr = new V3(f.x, (fd + fe - td - te) / 2 / 3.4, f.z).normalize(), di = new V3(l.x, (fd + td - fe - te) / 2 / 1.6, l.z).normalize(), ci = new V3().crossVectors(di, fr).normalize(), tr = fr.negate();
    g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new V3().crossVectors(ci, tr).normalize(), ci, tr)); g.position.set(p.x, ((fd + fe) * 1.85 + (td + te) * 1.55) / 2 / 3.4 + 0.012, p.z); g.visible = true; g.updateMatrixWorld(true);
  }
  /** Nuvens de poeira para o Volume do vídeo: rastro desde que entra na brita (`de`, em segundos) e a explosão de terra na batida. */
  poeira(t: number, chao: Chao, de = 0.4) {
    const l: { x: number; y: number; z: number; tam: number; alfa: number; chao: number; giro: number }[] = [], T = this.bateEm;
    const poe = (i: number, a: number, vida: number, p: THREE.Vector3, v: THREE.Vector3, sobe: number, t0: number, t1: number, alfa: number) => { if (a < 0 || a > vida) return; const f = (1 - Math.exp(-a * 2.6)) / 2.6, x = p.x + v.x * f, z = p.z + v.z * f, c = chao(x, z); l.push({ x, z, y: c + 0.25 + sobe * (1 - Math.exp(-a * 1.7)), tam: (t0 + (t1 - t0) * Math.pow(a / vida, 0.55)) * (0.8 + 0.4 * ac(i, 4)), alfa: alfa * Math.min(1, a / 0.05) * Math.pow(1 - a / vida, 1.3), chao: c, giro: ac(i, 5) * 6.28 + a * 0.3 }); };
    for (let i = Math.max(0, Math.floor((t - 1.9 - de) / 0.022)); de + i * 0.022 < Math.min(t, T); i++) { const q = de + i * 0.022, e = this.em(q), b = (i % 2 ? 0.75 : -0.75), p = e.p.clone().addScaledVector(e.rumo, -1.7).add(new V3(-e.rumo.z * b, 0, e.rumo.x * b)); poe(i, t - q, 1.9, p, e.v.clone().multiplyScalar(0.3).add(new V3(ac(i, 1) - 0.5, 0, ac(i, 2) - 0.5).multiplyScalar(5)), 0.7 + 1.3 * ac(i, 3), 0.5, 3.6, 0.42); }
    for (let i = 0; i < 46; i++) { const a = (ac(i, 7) - 0.5) * 2.9, v = this.normal.clone().applyAxisAngle(CIMA, a).multiplyScalar(3 + 11 * ac(i, 8)); poe(900 + i, t - T - 0.012 * (i % 5), 2.3, this.ponto.clone().addScaledVector(this.ao, (ac(i, 9) - 0.5) * 3), v, 0.8 + 2.7 * ac(i, 10), 0.7, 4.4, 0.5); }
    return l;
  }
}
/** Tira de d.geo (ANTES de montar o mundo) o muro e os pneus de hoje atrás da `linha`, para a nossa barreira ocupar o lugar. */
export function tirarBarreiraDeHoje(geo: Record<string, THREE.BufferGeometry[]>, linha: THREE.Vector3[], normal: THREE.Vector3, fundo = 5.5) {
  const n = normal.clone().setY(0).normalize(), feitos = new Set<unknown>();
  for (const g of [...(geo.muro ?? []), ...(geo.metal ?? [])]) {
    const ix = g.index!.array as Uint32Array, P = g.getAttribute("position") as THREE.BufferAttribute; if (feitos.has(ix)) continue; feitos.add(ix);
    const e = g.boundingSphere; if (e && linha.every((q) => Math.hypot(q.x - e.center.x, q.z - e.center.z) > e.radius + 8)) continue;
    for (let i = 0; i < ix.length; i += 3) { const x = (P.getX(ix[i]) + P.getX(ix[i + 1]) + P.getX(ix[i + 2])) / 3, z = (P.getZ(ix[i]) + P.getZ(ix[i + 1]) + P.getZ(ix[i + 2])) / 3;
      for (let k = 1; k < linha.length; k++) { const a = linha[k - 1], b = linha[k], dx = b.x - a.x, dz = b.z - a.z, u = ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz); if (u < 0 || u > 1) continue; const d = (x - a.x - u * dx) * n.x + (z - a.z - u * dz) * n.z; if (d < 1.2 && d > -fundo) { ix[i + 1] = ix[i + 2] = ix[i]; break; } } }
  }
}
/** Quanto o bico afunda na barreira (m). */
export const PENETRA = 1.25;

// ---------------------------------------------------------------- o carro se desfazendo
type Solta = { nome: string; o: THREE.Object3D[]; c: THREE.Vector3; meio: number; v: THREE.Vector3; atraso: number; roda?: boolean; voltas: number; eixo: THREE.Vector3; ficha: { g: THREE.Object3D; comp: [number, number]; larg: number; alto: number } };
export class BatidaAntiga {
  grupo = new THREE.Group(); /** caixas do que voou, para enquadrarSombra */ soltas: Solta["ficha"][] = [];
  private pecas: Solta[] = []; private bracos: { o: THREE.Object3D; a: THREE.Vector3; ang: number }[] = []; private torta: THREE.Object3D[] = []; private amassa = { value: 0 }; private cacos: THREE.InstancedMesh; private s: -1 | 1;
  constructor(private car: THREE.Object3D, private fuga: Escapada, private chao: Chao) {
    const s = (this.s = fuga.lado), L = s < 0 ? "esquerda" : "direita", l = s < 0 ? "esquerdo" : "direito", { normal: n, ao } = fuga, vt = fuga.v1 * fuga.rumoFim.dot(ao), vn = -fuga.v1 * fuga.rumoFim.dot(n);
    const acha = (nome: string) => { let r: THREE.Object3D | undefined; car.traverse((o) => { if (!r && o.userData.peca === nome) r = o; }); if (!r) throw new Error("batida_antigo: o carro não tem a peça " + nome); return r; };
    const v = (t: number, k: number, y: number) => ao.clone().multiplyScalar(vt * t).addScaledVector(n, vn * k).setY(y);
    const solta = (nome: string, o: THREE.Object3D[], c: [number, number, number], meio: number, vel: THREE.Vector3, voltas: number, eixo: [number, number, number], raio: number, atraso = 0, roda = false) => { const g = new THREE.Group(), ficha = { g, comp: [-raio, raio] as [number, number], larg: raio, alto: raio }; g.visible = false; this.grupo.add(g); this.soltas.push(ficha); this.pecas.push({ nome, o, c: new V3(...c), meio, v: vel, voltas, eixo: new V3(...eixo).normalize(), atraso, roda, ficha }); };
    const asa = acha("asa_dianteira").children, susp = acha("suspensao").children, i0 = s < 0 ? 0 : 12; if (asa.length < 5 || susp.length < 24) throw new Error("batida_antigo: o carro não é o modelo antigo");
    const placa = asa[s < 0 ? 0 : 1], resto = asa.filter((x) => x !== placa && x !== asa[4]);
    solta("asa", resto, [0, 0.15, -2.55], 0.07, v(0.42, 0.24, 4.6), 1, [1, 0, 0.25], 1.0);
    solta("placa da asa", [placa], [s * 0.9, 0.17, -2.52], 0.05, v(0.95, 0.42, 6.4), 3, [0.3, 0, 1], 0.3);
    solta("flap da asa", [asa[4]], [0, 0.2, -2.4], 0.05, v(0.15, 0.5, 6.0), 2, [1, 0, -0.4], 1.0, 0.02);
    solta("roda", [acha(`roda_dianteira_${L}`), acha(`freio_dianteiro_${l}`), susp[i0 + 8]], [s * 0.81, 0.36, -1.55], 0.36, v(0.55, 0.33, 5.2), 0, [0, 1, 0], 0.4, 0.015, true);
    solta("retrovisor", [acha(`retrovisor_${l}`)], [s * 0.55, 0.7, -0.42], 0.05, v(0.8, 0.15, 3.4), 2, [1, 0.2, 0.5], 0.15, 0.05);
    for (const [k, i] of [0, 1, 2, 3, 10, 11].entries()) { const o = susp[i0 + i] as THREE.Mesh, h = (o.geometry as THREE.CylinderGeometry).parameters.height, d = new V3(0, h / 2, 0).applyQuaternion(o.quaternion), a = o.position.clone().sub(d); this.bracos.push({ o, a, ang: [-0.55, -0.2, 0.5, -0.75, -0.95, 0.25][k] }); }
    this.torta = [acha(`roda_traseira_${L}`), acha(`freio_traseiro_${l}`)];
    // bico esmagado e lateral afundada: no vértice, por cima de qualquer material que o vídeo já tenha vestido
    const amassar = (nome: string, glsl: string) => acha(nome).traverse((x) => { const m = (x as THREE.Mesh).material as THREE.Material | undefined; if (!m || Array.isArray(m) || !(m as THREE.MeshStandardMaterial).vertexColors) return; const q = m.clone(), antes = m.onBeforeCompile.bind(m), chave = m.customProgramCacheKey.bind(m), temChave = Object.prototype.hasOwnProperty.call(m, "customProgramCacheKey");
      q.onBeforeCompile = (sh, r) => { antes(sh, r); sh.uniforms.amassa = this.amassa; sh.vertexShader = "uniform float amassa;\n" + sh.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>\n{ vec3 p = position; ${glsl} }`); }; q.customProgramCacheKey = () => (temChave ? chave() : m.uuid) + "_amassa_" + nome + s; (x as THREE.Mesh).material = q; });
    amassar("monocoque", `float f = smoothstep(-1.55, -2.6, p.z) * amassa; transformed.z += f * (0.52 + 0.10 * sin(p.x * 40.0 + p.y * 23.0)); transformed.x += ${(-s).toFixed(1)} * f * f * 0.20; transformed.y += f * (0.05 + 0.055 * sin(p.z * 26.0 + p.x * 9.0)); transformed.x += f * 0.03 * sin(p.z * 31.0 + p.y * 17.0);`);
    amassar(`sidepod_${L}`, `float f = exp(-pow((p.z + 0.28) / 0.30, 2.0)) * smoothstep(0.32, 0.6, abs(p.x)) * amassa; transformed.x -= ${s.toFixed(1)} * f * (0.13 + 0.014 * sin(p.y * 27.0 + p.z * 9.0)); transformed.z += f * 0.10; transformed.y -= f * 0.03;`);
    // cacos de carroceria: lascas de quatro lados nas cores do carro e em carbono
    const f = new THREE.Shape([[-0.5, -0.28], [0.32, -0.42], [0.52, 0.1], [0.05, 0.4], [-0.38, 0.22]].map(([x, y]) => new THREE.Vector2(x, y))), ge = new THREE.ExtrudeGeometry(f, { depth: 0.05, bevelEnabled: false }).rotateX(Math.PI / 2);
    const cores = [...((car.userData.cores as string[] | undefined) ?? ["#1f4cc4", "#ffffff", "#ffc814"]), "#17181d", "#17181d"], c = new THREE.Color();
    this.cacos = new THREE.InstancedMesh(ge, new THREE.MeshStandardMaterial({ roughness: 0.4, envMapIntensity: 0.6, flatShading: true }), 54); for (let i = 0; i < 54; i++) this.cacos.setColorAt(i, c.set(cores[i % cores.length])); this.cacos.castShadow = this.cacos.receiveShadow = true; this.cacos.frustumCulled = false; this.grupo.add(this.cacos); this.desligar();
  }
  desligar() { this.grupo.visible = false; this.amassa.value = 0; for (const p of this.pecas) { p.ficha.g.visible = false; for (const o of p.o) o.matrixAutoUpdate = true; } for (const b of this.bracos) b.o.matrixAutoUpdate = true; for (const o of this.torta) o.matrixAutoUpdate = true; }
  /** `forca` 0 a 1: quanto do amassado e do arriado aparece (as peças soltas saem por inteiro a partir de 0,3). */
  por(t: number, forca = 1) {
    this.desligar(); const { car, fuga, chao, s } = this, k = t - fuga.bateEm; if (k < 0 || forca <= 0) { car.updateMatrixWorld(true); return; }
    this.grupo.visible = true; const e = 1 - Math.exp(-k / 0.035), mola = 1 + 0.5 * Math.exp(-k * 5) * Math.cos(k * 24); this.amassa.value = e * forca;
    // sem a roda, o canto da frente arria até o assoalho raspar
    car.quaternion.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.028 * e * mola * forca, 0, -s * 0.034 * e * mola * forca))); car.position.y -= 0.07 * e * forca; car.updateMatrixWorld(true);
    // o carro como estava no instante da batida: é de lá que as peças saem
    const g0 = new THREE.Object3D(); fuga.assentar(g0, fuga.bateEm, chao); const inv = car.matrixWorld.clone().invert(), M = new THREE.Matrix4(), T0 = new THREE.Matrix4(), Q = new THREE.Quaternion(), um = new V3(1, 1, 1);
    if (forca >= 0.3) for (const p of this.pecas) {
      const a = k - p.atraso; if (a < 0) continue; const p0 = p.c.clone().applyMatrix4(g0.matrixWorld), w = voo(a, p0, p.v, chao, p.meio, p.roda ? 0.42 : 0.3, p.roda ? 0.95 : 2.8);
      if (p.roda) { // corre em pé na direção em que foi jogada, bambeia e deita
        const f0 = new V3(0, 0, -1).applyQuaternion(g0.quaternion).setY(0).normalize(), vh = p.v.clone().setY(0).normalize(), vira = Math.atan2(f0.clone().cross(vh).y, f0.dot(vh)) * sm(a / 0.45), anda = Math.hypot(w.p.x - p0.x, w.p.z - p0.z), deita = sm((a - 1.7) / 0.9), bamba = 0.16 * Math.sin(a * 7) * sm(a / 0.6) * (1 - deita), tomba = deita * 1.5708 + bamba;
        Q.setFromAxisAngle(CIMA, vira).multiply(g0.quaternion).multiply(new THREE.Quaternion().setFromAxisAngle(new V3(0, 0, 1), tomba)).multiply(new THREE.Quaternion().setFromAxisAngle(new V3(1, 0, 0), -anda / 0.36)); w.p.y += 0.36 * Math.abs(Math.cos(tomba)) + 0.15 * Math.abs(Math.sin(tomba)) - 0.36;
      } else { const volta = p.voltas * 6.2832 * w.para, vira = (ac(p.voltas, 3) - 0.3) * 2.4 * w.para; Q.setFromAxisAngle(CIMA, vira).multiply(g0.quaternion).multiply(new THREE.Quaternion().setFromAxisAngle(p.eixo, volta)); w.p.y += Math.abs(Math.sin(volta)) * p.ficha.larg * 0.42; }
      M.compose(w.p, Q, um).multiply(T0.makeTranslation(-p.c.x, -p.c.y, -p.c.z)).premultiply(inv); for (const o of p.o) { o.updateMatrix(); o.matrix.premultiply(M); o.matrixAutoUpdate = false; }
      p.ficha.g.position.copy(w.p); p.ficha.g.visible = true; p.ficha.g.updateMatrixWorld(true);
    }
    const em = (o: THREE.Object3D, c: THREE.Vector3, eu: THREE.Euler) => { o.updateMatrix(); M.makeTranslation(c.x, c.y, c.z).multiply(new THREE.Matrix4().makeRotationFromEuler(eu)).multiply(T0.makeTranslation(-c.x, -c.y, -c.z)); o.matrix.premultiply(M); o.matrixAutoUpdate = false; };
    this.bracos.forEach((b, i) => em(b.o, b.a, new THREE.Euler(0, b.ang * 0.7 * e * forca, s * (b.ang + 0.25 * Math.exp(-k * 3.5) * Math.sin(k * 30 + i)) * e * forca)));
    for (const o of this.torta) em(o, new V3(s * 0.6, 0.36, 1.85), new THREE.Euler(0, s * 0.2 * e * forca, s * 0.16 * e * forca));
    car.updateMatrixWorld(true);
    const boca = new V3(0, 0.35, -2.2).applyMatrix4(g0.matrixWorld), n = fuga.normal, ao = fuga.ao, vt = fuga.v1 * 0.5;
    for (let i = 0; i < 54; i++) {
      const g = 0.10 + 0.27 * ac(i, 1) ** 2, p0 = boca.clone().add(new V3((ac(i, 2) - 0.5) * 1.3, ac(i, 3) * 0.5, (ac(i, 4) - 0.5) * 1.3)), vel = ao.clone().multiplyScalar(vt * (ac(i, 5) * 1.25 - 0.2)).addScaledVector(n, 2 + 11 * ac(i, 6)).setY(2 + 6 * ac(i, 7)), a = k - 0.05 * ac(i, 8);
      if (a < 0) { M.makeScale(0, 0, 0); this.cacos.setMatrixAt(i, M); continue; } const w = voo(a, p0, vel, chao, 0.03, 0.3, 3.2), volta = Math.round(2 + ac(i, 9) * 5) * 6.2832 * w.para;
      Q.setFromAxisAngle(CIMA, ac(i, 10) * 6.28 + a * 0).multiply(new THREE.Quaternion().setFromAxisAngle(new V3(ac(i, 11) - 0.5, 0, ac(i, 12) - 0.5).normalize(), volta)); w.p.y += Math.abs(Math.sin(volta)) * g * 0.4; this.cacos.setMatrixAt(i, M.compose(w.p, Q, new V3(g, 0.6 * g + 0.1, g)));
    }
    this.cacos.instanceMatrix.needsUpdate = true;
  }
}

// ---------------------------------------------------------------- barreira de pneus
/** `linha` = pontos da face (do lado da pista) no chão, em ordem; três fileiras de fundo, quatro pneus de altura e a manta pintada na frente. */
export class BarreiraDePneus {
  grupo = new THREE.Group(); private im: THREE.InstancedMesh; private manta: THREE.Mesh; private pts: { p: THREE.Vector3; n: THREE.Vector3; a: number }[] = []; private NX = 0;
  constructor(linha: THREE.Vector3[], normal: THREE.Vector3, private fuga: Escapada, private chao: Chao) {
    const ac_ = [0]; for (let i = 1; i < linha.length; i++) ac_.push(ac_[i - 1] + Math.hypot(linha[i].x - linha[i - 1].x, linha[i].z - linha[i - 1].z)); const total = ac_[ac_.length - 1], N = Math.max(2, Math.floor(total / 0.66)), em = (a: number) => { let i = 1; while (i < linha.length - 1 && ac_[i] < a) i++; const k = (a - ac_[i - 1]) / (ac_[i] - ac_[i - 1]); return linha[i - 1].clone().lerp(linha[i], k); };
    let melhor = 1e9, a0 = 0; for (let a = 0; a <= total; a += 0.1) { const q = em(a), d = Math.hypot(q.x - fuga.ponto.x, q.z - fuga.ponto.z); if (d < melhor) { melhor = d; a0 = a; } }
    for (let i = 0; i <= N; i++) { const a = (i / N) * total, t = em(Math.min(total, a + 0.4)).sub(em(Math.max(0, a - 0.4))).setY(0).normalize(), n = new V3(-t.z, 0, t.x); if (n.dot(normal) < 0) n.negate(); this.pts.push({ p: em(a), n, a: a - a0 }); }
    const perfil = [[0.17, -0.12], [0.27, -0.145], [0.325, -0.10], [0.335, 0], [0.325, 0.10], [0.27, 0.145], [0.17, 0.12], [0.17, -0.12]].map(([r, y]) => new THREE.Vector2(r, y)), g = new THREE.LatheGeometry(perfil, 16);
    this.im = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.85, envMapIntensity: 0.2, flatShading: true, side: THREE.DoubleSide }), (N + 1) * 12); const c = new THREE.Color();
    for (let i = 0; i < (N + 1) * 12; i++) this.im.setColorAt(i, c.set("#2b303c").offsetHSL(0, 0, (ac(i, 1) - 0.5) * 0.05)); this.NX = N * 2 + 1;
    const pos = new Float32Array(this.NX * 6 * 3), ind: number[] = [];
    for (let i = 0; i < this.NX; i++) for (let k = 0; k < 6; k++) { if (i && k) { const b = i * 6 + k; ind.push(b - 7, b - 6, b - 1, b - 1, b - 6, b); } }
    const gm = new THREE.BufferGeometry(); gm.setAttribute("position", new THREE.BufferAttribute(pos, 3)); gm.setIndex(ind); this.manta = new THREE.Mesh(gm, this.tinta()); const a_ = new Float32Array(this.NX * 6); for (let i = 0; i < a_.length; i++) a_[i] = this.pts[0].a + (Math.floor(i / 6) / (this.NX - 1)) * total; gm.setAttribute("aM", new THREE.BufferAttribute(a_, 1));
    for (const o of [this.im, this.manta]) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; this.grupo.add(o); } this.por(-1);
  }
  /** Manta branca, amarela e azul, em faixas de borda nítida (as mesmas cores dos muros da pista). */
  private tinta() {
    const m = new THREE.MeshStandardMaterial({ roughness: 0.7, envMapIntensity: 0.2, side: THREE.DoubleSide }), v = (h: string) => { const c = new THREE.Color(h); return `vec3(${c.r.toFixed(3)}, ${c.g.toFixed(3)}, ${c.b.toFixed(3)})`; };
    m.onBeforeCompile = (s) => { s.vertexShader = "attribute float aM; varying float vA;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvA = aM;"); s.fragmentShader = "varying float vA;\n" + s.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>\n{ float k = fract(vA / 9.0); diffuseColor.rgb = k < 0.42 ? ${v("#e6e9f0")} : k < 0.5 ? ${v("#ffc814")} : k < 0.92 ? ${v("#1d3f9e")} : ${v("#ffc814")}; }`); };
    m.customProgramCacheKey = () => "manta_batida"; return m;
  }
  /** Deslocamento da face em `a` metros do ponto da batida: para dentro no meio, um calombo para fora dos lados. */
  private empurra(a: number, k: number) { if (k < 0) return { f: 0, l: 0, y: 0 }; const e = 1 - Math.exp(-k / 0.05), fica = 0.8 + 0.2 * Math.exp(-k * 3) * (1 + 0.5 * Math.cos(k * 17)), g = Math.exp(-Math.pow(a / 1.75, 2)), o = Math.exp(-Math.pow((Math.abs(a) - 3.1) / 1.1, 2)); return { f: e * fica * (g * (PENETRA + 0.35) - o * 0.32), l: e * fica * Math.sign(a) * Math.exp(-Math.pow((Math.abs(a) - 1.7) / 1.2, 2)) * 0.34, y: e * fica * (g * 0.16 + o * 0.07) }; }
  por(t: number) {
    const k = t - this.fuga.bateEm, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), um = new V3(1, 1, 1), { normal } = this.fuga; let i = 0;
    for (const q of this.pts) { const d = this.empurra(q.a, k), ao = new V3().crossVectors(CIMA, q.n), sg = Math.sign(ao.dot(this.pts[this.pts.length - 1].p.clone().sub(this.pts[0].p))) || 1;
      for (let r = 0; r < 3; r++) for (let h = 0; h < 4; h++, i++) {
        const fd = d.f * [1, 0.72, 0.45][r] * (0.90 + 0.09 * h + 0.08 * ac(i, 2)), des = (ac(i, 3) - 0.5) * 0.05, p = q.p.clone().addScaledVector(q.n, -0.40 - r * 0.62 - fd + (r ? des : 0)).addScaledVector(ao, sg * d.l * (1 - 0.25 * r) + (r % 2) * 0.3); p.y = this.chao(p.x, p.z) + 0.15 + h * 0.29 + d.y * h * (0.5 + 0.5 * ac(i, 4));
        // os de cima, no meio, saltam para trás da barreira e rolam
        if (h === 3 && k > 0 && Math.abs(q.a) < 1.9 && ac(i, 5) < 0.62) { const w = voo(k, p, normal.clone().multiplyScalar(-(2.5 + 4 * ac(i, 6))).addScaledVector(ao, (ac(i, 7) - 0.5) * 6).setY(3.5 + 3 * ac(i, 8)), this.chao, 0.15, 0.35, 2.2), v = Math.round(1 + ac(i, 9) * 2) * 6.2832 * w.para; Q.setFromAxisAngle(new V3(ac(i, 10) - 0.5, 0, ac(i, 11) - 0.5).normalize(), v); w.p.y += Math.abs(Math.sin(v)) * 0.18; this.im.setMatrixAt(i, M.compose(w.p, Q, um)); continue; }
        const tomba = Math.min(0.5, Math.max(0, d.f) * 0.22) * (h / 3) * (0.6 + 0.8 * ac(i, 12)); Q.setFromAxisAngle(ao, -tomba); this.im.setMatrixAt(i, M.compose(p, Q, um));
      } }
    this.im.instanceMatrix.needsUpdate = true;
    const P = this.manta.geometry.getAttribute("position") as THREE.BufferAttribute, n = this.pts.length;
    for (let x = 0; x < this.NX; x++) { const u = (x / (this.NX - 1)) * (n - 1), a = Math.min(n - 2, Math.floor(u)), b = u - a, A = this.pts[a], B = this.pts[a + 1], p = A.p.clone().lerp(B.p, b), nn = A.n.clone().lerp(B.n, b).normalize(), aq = A.a + (B.a - A.a) * b, d = this.empurra(aq, k), ao = B.p.clone().sub(A.p).setY(0).normalize(); for (const v of [-0.33, 0.33]) d.f = Math.min(d.f, this.empurra(aq + v, k).f); // a manta estica por cima dos pneus, nunca entra neles
      for (let h = 0; h < 6; h++) { const y = h / 5, q = p.clone().addScaledVector(nn, -d.f * (0.84 + 0.30 * y) + 0.02 + (k > 0 ? 0.05 * Math.sin(x * 1.9 + h * 2.3) * Math.min(1, Math.abs(d.f)) : 0)).addScaledVector(ao, d.l); P.setXYZ(x * 6 + h, q.x, this.chao(q.x, q.z) + 0.02 + y * 1.13 + d.y * y * 2.2, q.z); } }
    P.needsUpdate = true; this.manta.geometry.computeVertexNormals();
  }
}

// ---------------------------------------------------------------- brita
/** Pedras levantadas pelas rodas desde que o carro entra na caixa de brita (`de`, em segundos) e o jato da batida. Ficam no chão onde caem. */
export class BritaDaBatida {
  malha: THREE.InstancedMesh; private N = 620;
  constructor(private fuga: Escapada, private chao: Chao, private de = 0.4) {
    this.malha = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ roughness: 0.95, envMapIntensity: 0.1, flatShading: true }), this.N); const c = new THREE.Color();
    for (let i = 0; i < this.N; i++) this.malha.setColorAt(i, c.set(["#e8d3a0", "#cdb27c", "#f3e4bd", "#a98f63"][i % 4])); this.malha.castShadow = true; this.malha.receiveShadow = true; this.malha.frustumCulled = false; this.desligar();
  }
  desligar() { this.malha.visible = false; }
  por(t: number) {
    const { fuga: f, chao, de, N } = this, T = f.bateEm, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), rastro = 440; this.malha.visible = t > de; if (t <= de) return;
    for (let i = 0; i < N; i++) {
      const t0 = i < rastro ? de + ((T - de) * (i + ac(i, 1))) / rastro : T + 0.05 * ac(i, 1), a = t - t0; if (a < 0) { this.malha.setMatrixAt(i, M.makeScale(0, 0, 0)); continue; }
      const e = f.em(Math.min(t0, T)), b = i % 2 ? 0.8 : -0.8, z = i % 4 < 2 ? 1.5 : -1.8, p = e.p.clone().addScaledVector(e.rumo, i < rastro ? z : 1.6).add(new V3(-e.rumo.z * b, 0, e.rumo.x * b)); p.y = chao(p.x, p.z) + 0.05;
      const v = i < rastro ? e.v.clone().multiplyScalar(0.12 + 0.36 * ac(i, 2)).add(new V3(ac(i, 3) - 0.5, 0, ac(i, 4) - 0.5).multiplyScalar(6)).setY(1.4 + 4.6 * ac(i, 5) ** 1.5) : f.normal.clone().applyAxisAngle(CIMA, (ac(i, 6) - 0.5) * 2.6).multiplyScalar(3 + 10 * ac(i, 7)).setY(2 + 6 * ac(i, 8));
      const g = 0.014 + 0.034 * ac(i, 9) ** 2, w = voo(a, p, v, chao, g * 0.5, 0.25, 6); Q.setFromAxisAngle(new V3(ac(i, 10) - 0.5, 0.2, ac(i, 11) - 0.5).normalize(), 14 * w.para * (1 + ac(i, 12))); this.malha.setMatrixAt(i, M.compose(w.p, Q, new V3(g, g * 0.75, g)));
    }
    this.malha.instanceMatrix.needsUpdate = true;
  }
}
