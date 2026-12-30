// Cockpit vivo do carro EF1: tela, luzes de giro e borboleta do volante (volante_ef1.ts), os dedos nelas, os dois pedais com os pés do piloto e o
// corte do bico que deixa vê-los. Só entra com carroEF1({ cockpit: true }); por fora o carro não muda de forma nem de medida.
// Uso: c.userData.cockpit!(tel.em(s)) (telemetria_ef1.ts) e, para ver os pedais, c.userData.corte!(1) (0 = bico fechado; o meio abre da
// frente do cockpit para a ponta). Freio no pé esquerdo, acelerador no direito; F1 não tem pedal de embreagem.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Instante } from "./telemetria_ef1";
import type { VolanteEF1 } from "./volante_ef1";

export type EstadoCockpit = Pick<Instante, "marcha" | "acelerador" | "freio" | "rpm" | "kmh" | "giro" | "borboleta">;
export type Cockpit = { /** `naTela` = o que a tela mostra, se não for o próprio `e`: passe o estado do quadro, não o do subquadro, e os números saem sem borrão */ por: (e: EstadoCockpit, naTela?: EstadoCockpit) => void; corte: (k: number) => void };
export const PARADO: EstadoCockpit = { marcha: 0, acelerador: 0, freio: 0, rpm: 5000, kmh: 0, giro: 0, borboleta: 0 };

const CALC = [0.275, -1.545] as const; // calcanhar (y, z): pé e pedal giram juntos em volta dele
const PE = { solto: 0.13, fundo: -0.11 }, FREIO = { solto: 0.09, fundo: -0.055 }; // rad, + = ponta do pé para o piloto; o freio de F1 é duro e anda menos

/** Acrescenta trechos ao shader de um material já pronto, sem perder os que ele tem. */
function emenda(m: THREE.Material, chave: string, u: Record<string, { value: unknown }>, o: { topoV?: string; vert?: string; topoF?: string; inicio?: string; cor?: string }) {
  const antes = m.onBeforeCompile.bind(m), k = m.customProgramCacheKey.bind(m), nome = k();
  m.onBeforeCompile = (s, r) => {
    antes(s, r); Object.assign(s.uniforms, u);
    if (o.vert) s.vertexShader = (o.topoV ?? "") + s.vertexShader.replace("#include <project_vertex>", `${o.vert}\n#include <project_vertex>`);
    if (o.topoF) s.fragmentShader = o.topoF + s.fragmentShader;
    if (o.inicio) s.fragmentShader = s.fragmentShader.replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>\n${o.inicio}`);
    if (o.cor) s.fragmentShader = s.fragmentShader.replace("#include <lights_physical_fragment>", `${o.cor}\n#include <lights_physical_fragment>`);
  };
  m.customProgramCacheKey = () => chave + nome; return m;
}
const TOPO_CORTE = "uniform float uCorte; varying vec3 vCk;\n";
/** Plano inclinado (mais baixo do lado direito) do cockpit para a ponta: tira a tampa do bico e deixa o piso e a parede esquerda. */
const CORTE = (so: string) => `float zfK = mix(-1.02, -1.90, uCorte), plK = vCk.y - (0.40 - 0.55 * vCk.x), foraK = max(-plK, max(vCk.z + 1.02, zfK - vCk.z)); bool noBico = uCorte > 0.001 && ${so}; if (noBico && foraK < 0.0) discard;`;
const NO_BICO: Record<string, string> = { corpo: "abs(vCk.x) < 0.24", escuro: "abs(vCk.x) < 0.24 && vCk.z < -0.95", carbono: "abs(vCk.x) < 0.10 && vCk.y > 0.50" };

const PES = `{ float aP = position.x > 0.0 ? uPe.x : uPe.y, wP = (1.0 - smoothstep(-1.42, -1.14, position.z)) * step(position.z, -1.0); vec2 dP = transformed.yz - vec2(${CALC[0]}, ${CALC[1]}); float cP = cos(aP), sP = sin(aP);
  transformed.yz += wP * (vec2(cP * dP.x - sP * dP.y, sP * dP.x + cP * dP.y) - dP); }`;

/** Antes de vestir as malhas: liga o corte e os pés nos materiais. Devolve os uniformes. */
export function prepararCockpit(M: Record<string, THREE.Material>) {
  const u = { uCorte: { value: 0 }, uPe: { value: new THREE.Vector2(PE.solto, FREIO.solto) } };
  for (const n of Object.keys(NO_BICO)) emenda(M[n], "ck_" + n + "_", u, { topoV: "varying vec3 vCk;\n", vert: "vCk = position;", topoF: TOPO_CORTE, inicio: CORTE(NO_BICO[n]),
    cor: `if (noBico) { if (vCk.z < -0.99 && vCk.z > zfK - 0.03 && !gl_FrontFacing) diffuseColor.rgb = vec3(0.060, 0.066, 0.105); ${n === "corpo" ? "if (foraK < 0.007) diffuseColor.rgb = vec3(0.80, 0.012, 0.018);" : ""} }` }); // por dentro, cinza-azulado claro; na borda do corte, um filete vermelho
  emenda(M.piloto, "ck_piloto_", u, { topoV: "uniform vec2 uPe;\n", vert: PES });
  return u;
}
/** Sombra com o mesmo corte e os mesmos pés: sem isto o bico aberto seguiria escuro por dentro. */
function sombra(n: string, u: Record<string, { value: unknown }>) {
  const m = new THREE.MeshDepthMaterial();
  return n === "piloto" ? emenda(m, "cks_piloto_", u, { topoV: "uniform vec2 uPe;\n", vert: PES }) : emenda(m, "cks_" + n + "_", u, { topoV: "varying vec3 vCk;\n", vert: "vCk = position;", topoF: TOPO_CORTE, inicio: CORTE(NO_BICO[n]) });
}

// ---------------------------------------------------------------- peças
const caixa = (l: number, a: number, c: number, x: number, y: number, z: number) => new THREE.BoxGeometry(l, a, c).translate(x, y, z);
const tubo = (a: [number, number, number], b: [number, number, number], r: number) => { const p = new THREE.Vector3(...a), q = new THREE.Vector3(...b), g = new THREE.CylinderGeometry(r, r, p.distanceTo(q), 14); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.clone().sub(p).normalize())); return g.translate((p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2); };
const chapa = (pts: [number, number][], esp: number, chanfro = 0.0015) => new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), { depth: esp, bevelEnabled: true, bevelSize: chanfro, bevelThickness: chanfro, bevelSegments: 2 });
const junta = (l: THREE.BufferGeometry[]) => mergeGeometries(l.map((g) => { const q = g.index ? g.toNonIndexed() : g; for (const a of Object.keys(q.attributes)) if (a !== "position" && a !== "normal") q.deleteAttribute(a); return q; }))!;

export function montarCockpit(carro: THREE.Object3D, piloto: THREE.Object3D, luvas: THREE.Object3D, direcao: VolanteEF1, u: ReturnType<typeof prepararCockpit>): Cockpit {
  const D = THREE.DoubleSide, mat = (cor: string, r = 0.6, env = 0.3) => new THREE.MeshStandardMaterial({ color: cor, roughness: r, envMapIntensity: env, side: D });
  const metal = mat("#aab0c2", 0.42, 0.6), carbono = mat("#2c2e3a", 0.7), escuro = mat("#171922", 0.9, 0.15), vermelho = mat("#e0141b", 0.6), verde = mat("#19b65a", 0.6);
  const malha = (g: THREE.BufferGeometry, m: THREE.Material, pai: THREE.Object3D, nome: string) => { const o = new THREE.Mesh(g, m); o.name = nome; o.castShadow = o.receiveShadow = true; o.frustumCulled = false; pai.add(o); return o; };
  for (const [raiz, nomes] of [[carro, ["corpo", "escuro", "carbono"]], [piloto, ["piloto"]]] as const) raiz.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; const n = nomes.find((x) => m.name === x || m.name === `piloto_corpo_d` && x === "piloto"); if (n) m.customDepthMaterial = sombra(n, u); });

  // --- pedais: chapa com abas, frisos de borracha e braço, girando no calcanhar; atrás, a parede com os cilindros
  const bico = new THREE.Group(); bico.name = "cockpit_bico"; bico.visible = false; carro.add(bico);
  const pedal = (x: number, larg: number, alto: number, cor: THREE.Material, vaza: boolean) => {
    const g = new THREE.Group(); g.position.set(x, CALC[0], CALC[1]); bico.add(g); const w = larg / 2, z = -0.011, y0 = 0.085;
    malha(chapa([[-w, y0], [w, y0], [w, alto - 0.012], [w - 0.012, alto], [-w + 0.012, alto], [-w, alto - 0.012]], 0.005).translate(0, 0, z - 0.005), metal, g, "pedal_chapa");
    malha(junta([caixa(0.006, alto - y0, 0.034, -w - 0.002, (alto + y0) / 2, z + 0.013), caixa(0.006, alto - y0, 0.034, w + 0.002, (alto + y0) / 2, z + 0.013), caixa(larg, 0.008, 0.012, 0, alto + 0.003, z)]), cor, g, "pedal_abas");
    malha(junta(Array.from({ length: 6 }, (_, i) => caixa(larg * 0.8, 0.007, 0.005, 0, y0 + 0.022 + i * 0.028, z + 0.003))), escuro, g, "pedal_frisos");
    malha(junta([caixa(vaza ? 0.026 : 0.042, 0.10, 0.012, 0, 0.045, z - 0.006), tubo([-w, 0.004, z - 0.006], [w, 0.004, z - 0.006], 0.009), caixa(0.02, 0.05, 0.03, 0, 0.13, z - 0.024)]), carbono, g, "pedal_braco");
    return g;
  };
  const gas = pedal(0.087, 0.094, 0.292, verde, true), freio = pedal(-0.087, 0.100, 0.292, vermelho, false);
  malha(junta([caixa(0.38, 0.29, 0.012, 0, 0.425, -1.80), caixa(0.36, 0.012, 0.82, 0, 0.283, -1.39)]), carbono, bico, "bico_parede");
  malha(junta([-0.115, -0.059, 0.087].flatMap((x) => [tubo([x, 0.405, -1.795], [x, 0.405, -1.70], 0.019), tubo([x, 0.405, -1.70], [x, 0.405, -1.685], 0.023)])), metal, bico, "bico_cilindros");
  const hastes = [-0.115, -0.059, 0.087].map((x) => { const m = malha(new THREE.CylinderGeometry(0.007, 0.007, 1, 12).rotateX(Math.PI / 2), metal, bico, "bico_haste"); m.position.x = x; return m; });

  // puxar a borboleta: só as pontas do indicador e do médio, uns 3 mm (forma `puxa` das luvas, luva.py)
  const dedo = (n: string, k: number) => { const m = luvas.getObjectByName(n) as THREE.Mesh | undefined; if (m?.morphTargetInfluences) m.morphTargetInfluences[0] = k; };
  const por = (e: EstadoCockpit, naTela = e) => {
    direcao.userData.tela(naTela); direcao.userData.luzes(e.giro); direcao.userData.borboleta(e.borboleta); dedo("luva_d", Math.max(0, e.borboleta)); dedo("luva_e", Math.max(0, -e.borboleta));
    const a = PE.solto + (PE.fundo - PE.solto) * e.acelerador, b = FREIO.solto + (FREIO.fundo - FREIO.solto) * e.freio; u.uPe.value.set(a, b); gas.rotation.x = a; freio.rotation.x = b;
    hastes.forEach((h, i) => { const r = i < 2 ? b : a, z1 = CALC[1] + 0.13 * Math.sin(r) - 0.045 * Math.cos(r), z0 = -1.69; h.scale.z = Math.max(0.01, z1 - z0); h.position.set(h.position.x, 0.405, (z1 + z0) / 2); });
  };
  const corte = (k: number) => { u.uCorte.value = Math.max(0, Math.min(1, k)); bico.visible = k > 0.001; };
  por(PARADO); return { por, corte };
}
