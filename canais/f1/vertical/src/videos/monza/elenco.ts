// Pessoas e coisas de cena do filme: a obra de 1922 (tribuna de madeira e operários), a pista fechada de 1980, os tifosi de perto e os
// marcos das 11 curvas. Tudo é função do instante. Cada grupo nasce escondido; a tomada liga o que usa. `fichas` = caixas para a sombra fina.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { neutro as neutroDaCasa } from "../../../../comum/codigo3d/boneco";
import { alcancar, pessoa3D, type Pessoa } from "../../comum/corpo";
import type { Dados } from "./dados";
import { U, material, type Vivos } from "./mundo_monza";

const V3 = THREE.Vector3, lim = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x)), sm = (x: number) => { const k = lim(x); return k * k * (3 - 2 * k); };
const ac = (i: number, k = 0) => { const x = Math.sin(i * 127.1 + k * 311.7 + 3.1) * 43758.5453; return x - Math.floor(x); };
/** Pose neutra com a frente em -z, como os carros (a comum vira o corpo para +z). */
const neutro = (p: Pessoa) => { neutroDaCasa(p); p.userData.juntas.raiz.rotation.y = 0; };
export type Caixa = { g: THREE.Object3D; comp: [number, number]; larg: number; alto: number };
const madeira = (h: string) => new THREE.MeshStandardMaterial({ color: h, roughness: 0.9, envMapIntensity: 0.15, flatShading: true });
const cor = (g: THREE.BufferGeometry, h: string) => { const q = g.index ? g.toNonIndexed() : g, n = q.getAttribute("position").count, a = new Float32Array(n * 3), c = new THREE.Color(h); for (let i = 0; i < n; i++) c.toArray(a, i * 3); q.setAttribute("color", new THREE.BufferAttribute(a, 3)); q.deleteAttribute("uv"); return q; };
const caixa = (l: number, a: number, c: number, x: number, y: number, z: number, h: string) => cor(new THREE.BoxGeometry(l, a, c).translate(x, y, z), h);
const mCor = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, envMapIntensity: 0.2, flatShading: true });
const sombreia = <T extends THREE.Object3D>(o: T): T => { o.traverse((q) => { const m = q as THREE.Mesh; if (m.isMesh) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; } }); return o; };

/** Tribuna de madeira: comprimento L (ao longo de x), F fileiras subindo para +z; quem senta olha para -z. */
export const TRIB = { L: 26, F: 7, alto: 0.46, fundo: 0.86 };
type Peca = { l: number; a: number; c: number; p: THREE.Vector3; rx: number; quando: number; tom: string };
function pecasDaTribuna(): Peca[] {
  const l: Peca[] = [], { L, F, alto, fundo } = TRIB, nx = 9, tons = ["#c49a63", "#b58a55", "#d0a873", "#a97f4d"], tom = () => tons[Math.floor(ac(l.length, 5) * 4)];
  for (let i = 0; i <= nx; i++) { const x = -L / 2 + (i / nx) * L;
    for (let f = 0; f < F; f += 2) { const h = (f + 1) * alto; l.push({ l: 0.16, a: h, c: 0.16, p: new V3(x, h / 2, f * fundo + 0.3), rx: 0, quando: 0.02 + 0.22 * (i / nx) + 0.05 * f / F, tom: tom() }); }
    const cmp = Math.hypot(F * fundo, F * alto); l.push({ l: 0.13, a: 0.2, c: cmp, p: new V3(x, (F * alto) / 2 - 0.05, (F * fundo) / 2), rx: -Math.atan2(alto, fundo), quando: 0.2 + 0.2 * (i / nx), tom: tom() });
    if (i < nx) for (const s of [0]) l.push({ l: 0.09, a: 0.09, c: Math.hypot(2.4, 2.6), p: new V3(x + s, 1.5, F * fundo - 1.4), rx: 0.8, quando: 0.34 + 0.12 * (i / nx), tom: tom() });
    l.push({ l: 0.15, a: 3.4, c: 0.15, p: new V3(x, F * alto + 1.5, F * fundo), rx: 0, quando: 0.42 + 0.14 * (i / nx), tom: tom() }); }
  for (let f = 0; f < F; f++) for (let j = 0; j < 4; j++) for (const b of [0, 1]) l.push({ l: L / 4 - 0.04, a: 0.06, c: 0.36, p: new V3(-L / 2 + (j + 0.5) * (L / 4), (f + 1) * alto + 0.03, f * fundo + 0.24 + b * 0.4), rx: 0, quando: 0.36 + 0.42 * (f / F) + 0.05 * j / 4 + 0.015 * b, tom: tom() });
  for (let j = 0; j < 13; j++) l.push({ l: L / 13 - 0.05, a: 0.07, c: 4.4, p: new V3(-L / 2 + (j + 0.5) * (L / 13), F * alto + 3.25, F * fundo - 1.7), rx: 0.12, quando: 0.76 + 0.2 * (j / 13), tom: "#8d9a86" });
  return l;
}
/** Anda: `f` em passadas de 1,45 m (dois passos). */
export function caminha(p: Pessoa, f: number, braco = 1) {
  neutro(p); const j = p.userData.juntas, w = f * Math.PI * 2;
  (["E", "D"] as const).forEach((l, i) => { const a = w + i * Math.PI, s = Math.sin(a), sobe = Math.max(0, Math.cos(a)); j["quadril" + l].rotation.x = 0.42 * s + 0.08 * sobe; j["joelho" + l].rotation.x = -0.10 - 0.85 * sobe; j["tornozelo" + l].rotation.x = 0.06 - 0.2 * Math.max(0, -s); if (braco) { j["ombro" + l].rotation.x = -0.4 * s * braco; j["cotovelo" + l].rotation.x = 0.25; } });
  j.coluna.rotation.x = -0.05; j.raiz.position.y = -0.03 + 0.02 * Math.abs(Math.cos(w));
}
const vira = (p: THREE.Object3D, o: THREE.Vector3, para: THREE.Vector3) => { p.visible = true; p.position.copy(o); p.rotation.y = Math.atan2(-(para.x - o.x), -(para.z - o.z)); p.updateMatrixWorld(true); };

export type Elenco = ReturnType<typeof montarElenco>;
export function montarElenco(d: Dados, v: Vivos) {
  const grupo = new THREE.Group(), fichas: Caixa[] = []; const novo = (visivel = false) => { const g = new THREE.Group(); g.visible = visivel; grupo.add(g); return g; };
  const lugar = (s: number, la: number) => { const q = d.em(s, la); if (Math.abs(la) > 26) q.y = d.altura(q.x, q.z); return q; };
  // ---------------------------------------------------------------- tribuna de madeira
  const PT = pecasDaTribuna(), tribuna = novo(), mT = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.92, envMapIntensity: 0.12 }), PT.length), c = new THREE.Color();
  PT.forEach((q, i) => mT.setColorAt(i, c.set(q.tom))); tribuna.add(sombreia(mT)); const plateia = new THREE.Group(); tribuna.add(plateia);
  { const l: number[][] = []; for (let f = 0; f < TRIB.F; f++) for (let i = 0; i < 44; i++) { if (ac(f * 50 + i, 2) < 0.1) continue; l.push([-TRIB.L / 2 + 0.4 + i * ((TRIB.L - 0.8) / 43) + (ac(f * 50 + i) - 0.5) * 0.2, (f + 1) * TRIB.alto + 0.06, f * TRIB.fundo + 0.55, Math.PI, 300]); } v.gente(plateia, l); }
  const cxT: Caixa = { g: tribuna, comp: [-0.2, TRIB.F * TRIB.fundo + 0.6], larg: TRIB.L / 2 + 0.3, alto: TRIB.F * TRIB.alto + 3.6 };
  /** Põe a tribuna no metro `s`, `la` metros ao lado, de frente para a pista; `k` 0 a 1 = quanto está pronta; `cheia` = com gente. */
  const porTribuna = (s: number, la: number, k: number, cheia: boolean) => {
    const o = lugar(s, la), q = d.naLinha(s); tribuna.visible = true; tribuna.position.copy(o).setY(o.y - 0.1); tribuna.rotation.y = Math.atan2(-(q.x - o.x), -(q.z - o.z)); tribuna.updateMatrixWorld(true); plateia.visible = cheia;
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new V3(), P = new V3();
    PT.forEach((x, i) => { const u = lim((k * 1.06 - x.quando) / 0.06), cai = 1 - u; S.set(x.l, x.a, x.c).multiplyScalar(u > 0 ? 1 : 0); P.copy(x.p); P.y += 2.6 * cai * cai; Q.setFromEuler(E.set(x.rx + 0.5 * cai * (ac(i) - 0.5), 0.6 * cai * (ac(i, 1) - 0.5), 0)); mT.setMatrixAt(i, M.compose(P, Q, S)); }); mT.instanceMatrix.needsUpdate = true; fichas.push(cxT);
  };
  // ---------------------------------------------------------------- operários e ferramentas de 1922
  const roupas: [string, string, string, string][] = [["#a08b6a", "#b09a78", "#8a7658", "#5a4c3c"], ["#7d8c98", "#8b9aa6", "#6b7985", "#6b563f"], ["#e2d6bd", "#e9dec8", "#cbbd9f", "#4a3e34"], ["#8d9a72", "#9aa680", "#78845f", "#7a6a50"], ["#b98f6a", "#c59c78", "#a07a58", "#3f362e"], ["#6f7a90", "#7e89a0", "#5d677b", "#8a7450"], ["#d2c3a0", "#dccfb0", "#b5a680", "#4a3e34"], ["#94765c", "#a3856b", "#7d624b", "#6a543f"]];
  const operarios = roupas.map(([base, faixa, detalhe, bone], i) => { const p = pessoa3D({ roupa: "mecanico", base, faixa, detalhe, bone, pele: ["#c98d68", "#d9a27c", "#b97d58"][i % 3], sapato: "#3a2f27", sola: "#1f1a17" }); p.visible = false; grupo.add(p); return p; });
  const caixas = (p: THREE.Object3D, larg = 0.55, alto = 2.1): Caixa => ({ g: p, comp: [-larg, larg], larg, alto });
  const cxO = operarios.map((p) => caixas(p));
  const tabua = () => { const o = sombreia(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, 3.6), madeira("#c49a63"))); o.visible = false; grupo.add(o); return o; }, tabuas = [tabua(), tabua()];
  const martelo = sombreia(new THREE.Mesh(mergeGeometries([caixa(0.035, 0.75, 0.035, 0, 0.34, 0, "#a97f4d"), caixa(0.1, 0.12, 0.24, 0, 0.72, 0, "#4a4a4e")])!, mCor)); martelo.visible = false; grupo.add(martelo);
  const estaca = sombreia(new THREE.Mesh(caixa(0.09, 0.9, 0.09, 0, 0.42, 0, "#b58a55"), mCor)); estaca.visible = false; grupo.add(estaca);
  const pa = sombreia(new THREE.Mesh(mergeGeometries([caixa(0.035, 1.25, 0.035, 0, 0.75, 0, "#a97f4d"), caixa(0.22, 0.3, 0.03, 0, 0.0, 0, "#5a5c60")])!, mCor)); pa.visible = false; grupo.add(pa);
  const carrinho = sombreia(new THREE.Group()); { const r = new THREE.Mesh(cor(new THREE.CylinderGeometry(0.24, 0.24, 0.07, 14).rotateZ(Math.PI / 2), "#4a3a2c"), mCor); r.position.set(0, 0.24, -0.75); r.name = "roda"; carrinho.add(new THREE.Mesh(mergeGeometries([caixa(0.66, 0.08, 0.85, 0, 0.42, -0.2, "#a97f4d"), caixa(0.06, 0.3, 0.85, -0.33, 0.56, -0.2, "#b58a55"), caixa(0.06, 0.3, 0.85, 0.33, 0.56, -0.2, "#b58a55"), caixa(0.66, 0.3, 0.06, 0, 0.56, -0.62, "#b58a55"), caixa(0.05, 0.05, 1.7, -0.3, 0.42, 0.15, "#8c683f"), caixa(0.05, 0.05, 1.7, 0.3, 0.42, 0.15, "#8c683f"), cor(new THREE.IcosahedronGeometry(0.34, 1).scale(0.95, 0.55, 1.1).translate(0, 0.62, -0.2), "#8a7350")])!, mCor), r); sombreia(carrinho); carrinho.visible = false; grupo.add(carrinho); }
  const pilha = sombreia(new THREE.Mesh(mergeGeometries(Array.from({ length: 22 }, (_, i) => caixa(3.8, 0.07, 0.24, (ac(i) - 0.5) * 0.3, 0.05 + Math.floor(i / 6) * 0.08, (i % 6) * 0.27 - 0.7, ["#c49a63", "#b58a55", "#d0a873"][i % 3])))!, mCor)); pilha.visible = false; grupo.add(pilha);
  /** A obra em volta da tribuna do metro s0: dois levam uma tábua, um martela, um cava, um empurra o carrinho, um aponta. */
  const obra = (s0: number, la: number, k: number, t: number) => {
    const lado = Math.sign(la), O = operarios, em = (ds: number, dl: number) => lugar(s0 + ds, la - lado * dl), mao = (p: Pessoa, l: "E" | "D", q: THREE.Vector3) => alcancar(p, l, q), usa = (i: number) => fichas.push(cxO[i]);
    // 0 e 1: tábua no ombro, andando ao longo da pista
    const sT = -9 + 1.35 * k, a0 = em(sT, 2.4), a1 = em(sT + 2.7, 2.4); [a0, a1].forEach((o, i) => { vira(O[i], o, em(sT + 40, 2.4)); caminha(O[i], (sT + i * 0.6) / 1.45, 0); usa(i); });
    const tb = tabuas[0]; tb.visible = true; tb.position.copy(a0).lerp(a1, 0.5); tb.position.y += 1.58; tb.rotation.set(0, O[0].rotation.y, 0); const lad = new V3(1, 0, 0).applyAxisAngle(new V3(0, 1, 0), O[0].rotation.y); tb.position.addScaledVector(lad, 0.24); tb.updateMatrixWorld(true);
    [O[0], O[1]].forEach((p, i) => { p.updateMatrixWorld(true); mao(p, "D", tb.localToWorld(new V3(0.05, -0.04, i ? -1.45 + 0.0 : 1.15))); });
    // 2: martela a estaca
    const e = em(-2.2, 2.0), hm = em(-2.2, 2.9); vira(O[2], hm, e); neutro(O[2]); estaca.visible = true; estaca.position.copy(e); usa(2);
    const c_ = (t * 0.95) % 1, bate = c_ < 0.62 ? sm(c_ / 0.62) : 1 - sm((c_ - 0.62) / 0.13), fr = new V3().subVectors(e, hm).setY(0).normalize(); O[2].userData.juntas.coluna.rotation.x = -0.12 - 0.22 * (1 - bate); O[2].updateMatrixWorld(true);
    const ma = hm.clone().addScaledVector(fr, 0.34 - 0.12 * bate); ma.y += 0.98 + 0.62 * bate; mao(O[2], "D", ma.clone().addScaledVector(fr, 0.03)); mao(O[2], "E", ma); martelo.visible = true; martelo.position.copy(ma).addScaledVector(fr, 0.03); martelo.rotation.set(0, O[2].rotation.y, 0, "YXZ"); martelo.rotation.x = -1.5 + 1.75 * bate; martelo.updateMatrixWorld(true);
    // 3: cava
    const h3 = em(4.6, 3.4), al3 = em(5.5, 3.0); vira(O[3], h3, al3); neutro(O[3]); const w = 0.5 + 0.5 * Math.sin(t * 3.4); O[3].userData.juntas.coluna.rotation.x = -0.32 - 0.24 * w; O[3].updateMatrixWorld(true); usa(3); const f3 = new V3().subVectors(al3, h3).setY(0).normalize(), pe = h3.clone().addScaledVector(f3, 0.62); pe.y += 0.02 + 0.28 * (1 - w); pa.visible = true; pa.position.copy(pe); pa.rotation.set(0, O[3].rotation.y, 0, "YXZ"); pa.rotation.x = 0.5 - 0.25 * (1 - w); pa.updateMatrixWorld(true); mao(O[3], "D", pa.localToWorld(new V3(0, 0.62, 0.02))); mao(O[3], "E", pa.localToWorld(new V3(0, 1.2, 0.02)));
    // 4: carrinho de mão
    const sC = 11 - 1.15 * k, o4 = em(sC, 5.4); vira(O[4], o4, em(sC - 40, 5.4)); caminha(O[4], sC / 1.45, 0); O[4].updateMatrixWorld(true); usa(4); const f4 = new V3(0, 0, -1).applyAxisAngle(new V3(0, 1, 0), O[4].rotation.y); carrinho.visible = true; carrinho.position.copy(o4).addScaledVector(f4, 1.15); carrinho.rotation.set(0, O[4].rotation.y, 0, "YXZ"); carrinho.rotation.x = 0.1; carrinho.getObjectByName("roda")!.rotation.x = sC / 0.24; carrinho.updateMatrixWorld(true); mao(O[4], "D", carrinho.localToWorld(new V3(0.3, 0.45, 0.95))); mao(O[4], "E", carrinho.localToWorld(new V3(-0.3, 0.45, 0.95)));
    // 5 e 6: o mestre aponta para o alto e o ajudante olha
    const o5 = em(-5.6, 4.6), al5 = em(-3.2, -2.5); vira(O[5], o5, al5); neutro(O[5]); O[5].updateMatrixWorld(true); const pt = o5.clone().add(new V3().subVectors(al5, o5).setY(0).normalize().multiplyScalar(0.5)); pt.y += 1.72; mao(O[5], "D", pt); usa(5);
    vira(O[6], em(-6.5, 4.2), al5); neutro(O[6]); O[6].userData.juntas.pescoco.rotation.x = 0.22; usa(6);
    pilha.visible = true; pilha.position.copy(em(8.2, 1.9)); pilha.rotation.y = tribuna.rotation.y; pilha.updateMatrixWorld(true); fichas.push({ g: pilha, comp: [-1, 1], larg: 2.2, alto: 0.6 });
  };
  // ---------------------------------------------------------------- 1980: a pista fechada, com cones, cavaletes e obra
  const fechada = novo(), cone = mergeGeometries([cor(new THREE.ConeGeometry(0.16, 0.62, 14).translate(0, 0.35, 0), "#f0641e"), cor(new THREE.CylinderGeometry(0.108, 0.135, 0.12, 14).translate(0, 0.34, 0), "#f6f4ee"), caixa(0.42, 0.05, 0.42, 0, 0.025, 0, "#26282e")])!;
  const cavalete = mergeGeometries([...[-1, 1].flatMap((s) => [cor(new THREE.BoxGeometry(0.07, 1.15, 0.07).rotateX(0.22).translate(s * 1.05, 0.54, 0.13), "#8c683f"), cor(new THREE.BoxGeometry(0.07, 1.15, 0.07).rotateX(-0.22).translate(s * 1.05, 0.54, -0.13), "#8c683f")]), ...Array.from({ length: 8 }, (_, i) => caixa(0.32, 0.24, 0.05, -1.12 + i * 0.32, 0.92, 0, i % 2 ? "#f6f4ee" : "#d3302a")), ...Array.from({ length: 8 }, (_, i) => caixa(0.32, 0.18, 0.05, -1.12 + i * 0.32, 0.55, 0, i % 2 ? "#d3302a" : "#f6f4ee"))])!;
  const S80 = 60; { const q = d.naLinha(S80), ry = Math.atan2(-q.tx, -q.tz); const poe = (g: THREE.BufferGeometry, s: number, la: number, gi = 0) => { const o = sombreia(new THREE.Mesh(g, mCor)); o.position.copy(d.em(s, la)); o.rotation.y = ry + gi; fechada.add(o); fichasFech.push({ g: o, comp: [-0.4, 0.4], larg: 1.4, alto: 1.2 }); }; var fichasFech: Caixa[] = [];
    [-0.4, 2.3, 5.0].forEach((la, i) => poe(cavalete, S80 + i * 0.25, la, (i - 1) * 0.06)); [[-7, -1.1], [-7.6, 0.8], [-8.2, 2.7], [-8.8, 4.6], [-9.4, 6.4], [22, -1], [30, 0.6], [38, 2.2], [46, 3.8]].forEach(([a, b]) => poe(cone, S80 + a, b)); }
  const porFechada = () => { fechada.visible = true; fechada.updateMatrixWorld(true); fichas.push(...fichasFech); };
  /** Dois operários de 1980 conversam ao lado dos cavaletes. */
  const guardas = (t: number) => { const a = lugar(S80 - 2.6, 4.2), b = lugar(S80 - 1.8, 5.1); for (const [i, o, q] of [[1, a, b], [5, b, a]] as const) { vira(operarios[i], o, q); neutro(operarios[i]); operarios[i].userData.juntas.pescoco.rotation.y = 0.12 * Math.sin(t * 1.7 + i); fichas.push(cxO[i]); } };
  // ---------------------------------------------------------------- tifosi de perto
  const camisas = ["#d8191c", "#c4161a", "#e2342a", "#d8191c", "#f2efe8", "#c4161a", "#d8191c", "#e2342a", "#1d3f9e", "#d8191c", "#ffcf1f", "#c4161a"], peles = ["#d9a27c", "#c98d68", "#e6b48f", "#a8704c", "#8a5a3c"];
  const N = 20, tifosi = Array.from({ length: N }, (_, i) => { const p = pessoa3D({ roupa: "atleta", base: camisas[i % 12], faixa: i % 3 ? "#ffffff" : "#1f8a4c", detalhe: i % 2 ? "#26304a" : "#ffffff", bone: i % 5 < 3 ? ["#d8191c", "#ffffff", "#c4161a"][i % 3] : null, pele: peles[(i * 3) % 5], cabelo: ["#2c1d16", "#5a3a22", "#161214", "#8a5a2c"][i % 4], mao: 0.75 }); p.visible = false; grupo.add(p); return p; }), cxF = tifosi.map((p) => caixas(p, 0.8, 2.6));
  const mFl = v.mPano("pano_perto", 0.26), bandeira = (i: number) => { const g = new THREE.Group(), ge = v.pano(1.15, 0.76, 1.55); ge.setAttribute("fase", new THREE.InstancedBufferAttribute(new Float32Array([[0.02, 0.075, 0.095, 0.035, 0.082, 0.02, 0.09, 0.03][i % 8]]), 1)); const im = new THREE.InstancedMesh(ge, mFl, 1); im.setMatrixAt(0, new THREE.Matrix4()); im.setColorAt(0, new THREE.Color("#dd1c1c")); g.add(im, new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 2.0, 8).translate(0, 0.95, 0), madeira("#efe8da"))); sombreia(g); g.visible = false; grupo.add(g); return g; }, bandeiras = Array.from({ length: 8 }, (_, i) => bandeira(i));
  // lugares: a fileira certa da arquibancada de verdade
  const T = d.torcida, nT = T.length / 5; const perto = (s: number, alto: number, lado: number) => { let m = 1e9, k = 0; for (let i = 0; i < nT; i++) { const e = T[i * 5 + 4]; if (Math.abs(e - s) > 12) continue; const q = d.naLinha(e), la = -(T[i * 5] - q.x) * q.tz + (T[i * 5 + 2] - q.z) * q.tx; if (Math.sign(la) !== lado) continue; const c_ = Math.abs(e - s) + 3 * Math.abs(T[i * 5 + 1] - q.y - alto); if (c_ < m) { m = c_; k = i; } } return k; };
  const setores = new Map<string, { c: THREE.Vector3; l: THREE.Vector3[]; fora: THREE.Vector3; ao: THREE.Vector3 }>();
  /** Um pedaço da arquibancada (metro, altura, lado) refeito com gente de perto. */
  const setor = (s: number, alto: number, lado: number) => { const ch = [s, alto, lado].join(); let r = setores.get(ch); if (!r) { const k = perto(s, alto, lado), c_ = new V3(T[k * 5], T[k * 5 + 1], T[k * 5 + 2]), q = d.naLinha(T[k * 5 + 4]), fora = new V3(q.x - c_.x, 0, q.z - c_.z).normalize(), ao = new V3(q.tx, 0, q.tz); const todos = Array.from({ length: nT }, (_, i) => new V3(T[i * 5], T[i * 5 + 1], T[i * 5 + 2])).filter((x) => x.distanceTo(c_) < 7).sort((a, b) => a.distanceTo(c_) - b.distanceTo(c_)); const l: THREE.Vector3[] = []; for (const x of todos) if (l.length < N && l.every((y) => Math.hypot(x.x - y.x, x.z - y.z) > 0.62)) l.push(x); r = { c: c_, l, fora, ao }; setores.set(ch, r); } return r; };
  /** Festa: pulam, erguem os braços, batem palmas ou agitam a bandeira. `anima` 0 a 1. */
  const festa = (st: ReturnType<typeof setor>, t: number, anima = 1) => {
    let raio = 0; st.l.forEach((x) => (raio = Math.max(raio, x.distanceTo(st.c)))); U.limpa.value.set(st.c.x, st.c.y, st.c.z, raio + 1.0); let nb = 0;
    st.l.forEach((o, i) => { const p = tifosi[i], f = ac(i, 3), w = t * (7.2 + 1.6 * f) + f * 6.28, pula = anima * Math.max(0, Math.sin(w)) ** 1.4 * (0.10 + 0.13 * ac(i, 4)), q = o.clone(); q.y += pula; vira(p, q, q.clone().add(st.fora)); neutro(p); const j = p.userData.juntas; j.coluna.rotation.y = 0.14 * Math.sin(t * 2.1 + f * 9); j.pescoco.rotation.x = 0.06 + 0.08 * Math.sin(w * 0.5); for (const l of ["E", "D"]) j["joelho" + l].rotation.x = -0.25 * (1 - pula * 4), j["quadril" + l].rotation.x = 0.12; p.updateMatrixWorld(true); fichas.push(cxF[i]);
      const dir = new V3(1, 0, 0).applyAxisAngle(new V3(0, 1, 0), p.rotation.y), ponto = (x: number, y: number, z: number) => q.clone().addScaledVector(dir, x).addScaledVector(st.fora, z).setY(q.y + y), tipo = i % 5;
      if ((tipo === 0 || tipo === 3) && nb < 8) { const b = bandeiras[nb++], bal = 0.42 * Math.sin(t * 3.1 + f * 6), m = ponto(0.12 + 0.12 * Math.sin(t * 3.1 + f * 6), 1.62, 0.26), m2 = ponto(0.10, 1.28, 0.24); alcancar(p, "D", m); alcancar(p, "E", m2); b.visible = true; b.position.copy(m2); b.rotation.set(0.18, p.rotation.y + Math.PI + 0.5 * Math.sin(f * 9), 0, "YXZ"); b.rotation.z = -bal * 0.8; b.updateMatrixWorld(true); }
      else if (tipo === 1) { const a = 0.10 + 0.13 * Math.abs(Math.sin(w * 1.1)); alcancar(p, "D", ponto(a, 1.72, 0.3)); alcancar(p, "E", ponto(-a, 1.72, 0.3)); }
      else { const g = 0.13 * Math.sin(w * 0.9); alcancar(p, "D", ponto(0.34 + g, 1.92 + 0.06 * Math.sin(w), 0.08)); alcancar(p, "E", ponto(-0.34 + g, 1.92 + 0.06 * Math.cos(w), 0.08)); } });
  };
  // ---------------------------------------------------------------- marcos das 11 curvas (vista do alto)
  const CURVAS = [885, 925, 1450, 2105, 2150, 2525, 2880, 3890, 3965, 4090, 5180], marcos = novo(), gM = new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), mk = (h: string, o: number) => new THREE.MeshBasicMaterial({ color: new THREE.Color(h).multiplyScalar(1.7), depthTest: false, transparent: true, opacity: 1, toneMapped: false, polygonOffset: true, polygonOffsetUnits: -o });
  // cada marco fica ao lado da pista, preso a ela por uma haste; nas chicanes eles alternam de lado e não se cobrem
  const LADO = [1, -1, -1, -1, 1, -1, -1, 1, -1, 1, -1], FORA = 88, haste = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, 0.5);
  const pts = CURVAS.map((s, i) => { const g = new THREE.Group(), a = new THREE.Mesh(gM, mk("#ffffff", 1)), b = new THREE.Mesh(gM, mk("#1d3f9e", 2)), h = new THREE.Mesh(haste, mk("#ffffff", 1)), o = d.em(s, 0), q = d.naLinha(s), v = new V3(-q.tz, 0, q.tx).multiplyScalar(LADO[i]); a.renderOrder = 7; b.renderOrder = 8; h.renderOrder = 6; b.scale.setScalar(0.62); h.rotation.y = Math.atan2(-v.x, -v.z); h.scale.set(9, 1, FORA); g.add(a, b); g.position.copy(o).addScaledVector(v, FORA); g.position.y += 30; h.position.copy(g.position); marcos.add(g, h); return { g, h }; });
  const porMarcos = (k: (i: number) => number, raio: number) => { marcos.visible = true; pts.forEach(({ g, h }, i) => { const u = lim(k(i)), e = u <= 0 ? 0 : 1 + 0.45 * Math.sin(u * Math.PI) * (1 - u); g.visible = h.visible = u > 0; g.scale.setScalar(Math.max(0.01, raio * Math.min(1, u * 3) * e)); }); };
  const esconder = () => { fichas.length = 0; tribuna.visible = fechada.visible = marcos.visible = false; for (const o of [...operarios, ...tabuas, martelo, estaca, pa, carrinho, pilha, ...tifosi, ...bandeiras]) o.visible = false; U.limpa.value.set(0, 0, 0, 0); };
  esconder();
  // fardos de palha na beira da pista (1950), dos dois lados da reta e na saída da primeira curva
  { const g = new THREE.BoxGeometry(1.15, 0.62, 0.62).translate(0, 0.31, 0), l: [number, number][] = []; for (let s = -60; s < 420; s += 1.35) l.push([s, -4.4 - 0.25 * ac(s * 3)]); for (let s = -60; s < 420; s += 1.35) l.push([s, 9.2 + 0.25 * ac(s * 5)]); for (let s = 1180; s < 1560; s += 1.35) l.push([s, -9.6 - 0.25 * ac(s * 3)]);
    const im = new THREE.InstancedMesh(g, material({ color: "#d9b45c" }, { nome: "palha", vary: "varying vec3 vP;", vert: "vP = position;", frag: "diffuseColor.rgb *= 0.82 + 0.3 * vn(vP.xy * vec2(3.0, 30.0) + vP.z * 9.0);" }), l.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), um = new V3(1, 1, 1); l.forEach(([s, la], i) => { const q = d.naLinha(s); im.setMatrixAt(i, M.compose(d.em(s, la), Q.setFromAxisAngle(new V3(0, 1, 0), Math.atan2(-q.tz, q.tx) + (ac(i, 7) - 0.5) * 0.12), um)); }); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; v.partes.fardos.add(im); }
  return { grupo, fichas, tribuna, operarios, tifosi, porTribuna, obra, porFechada, guardas, setor, festa, porMarcos, esconder, lugar, S80 };
}
