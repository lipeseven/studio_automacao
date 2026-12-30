// O carro AZUL de sempre do canal (o modelo antigo, feito em código) e os rivais dele: o mesmo carro, com outras cores em tudo (pintura,
// macacão, capacete e viseira), um desenho por dupla. Serve ao vídeo de Monza antes da batida; depois dela o grid é o de grid_ef1.ts,
// e como as cores das equipes são as mesmas (EQUIPES), a equipe que some no modelo antigo pode voltar no novo.
//   const w = { cena, cam, r };                                              // cena, câmera e renderizador do palco
//   const azul = carroAntigo(w, { equipe: 0 });                              // igual ao heroi() de carros.ts
//   const rival = carroAntigo(w, { equipe: 3, piloto: 1, composto: "duro" });
//   const grid = rivaisAntigos(w, 5, 7);                                     // 5 rivais sorteados pela semente: duplas e pneus variados
// O objeto é um Group (frente -z, chão y = 0) já dentro da cena. Para virar Ficha (assentar, contorno de luz, corte), em carros.ts:
//   export const antigo = (car: CarroAntigo, nosso = false): Ficha => { const u = novoTraje(nosso ? 0.62 : 0.22, nosso ? 0.12 : 0.03); vestir(car, u); return { g: car, u, ...MEDIDAS_ANTIGO, moderno: true, giram: [], dianteiras: [] }; };
// Equipes que existem no modelo antigo: 0 (nossa, azul; piloto 1 = branco) e as de RIVAIS_ANTIGOS. Peças soltas, dano e barreira: batida_antigo.ts.
import * as THREE from "three";
import { carro } from "../../../comum/codigo3d/Carro3D";
import { rodasRapidas } from "../../../comum/codigo3d/efeitos3d";
import { poePilotoNoCarro } from "../../../comum/codigo3d/freio_cena";
import type { Mundo } from "../../../comum/codigo3d/mundo";
import { aplicarComposto } from "../../../comum/codigo3d/pneus/pneu";
import { EQUIPES, sorteio } from "./grid_ef1";
import type { Composto } from "./pneus_ef1";

/** Eixos, meia bitola, raio, comprimento em z, meia largura e altura do modelo antigo (metros). */
export const MEDIDAS_ANTIGO = { frente: 1.55, tras: 1.85, bitola: 0.8, raio: 0.36, comp: [-2.78, 2.75] as [number, number], larg: 0.95, alto: 1.05 };
export type CarroAntigo = THREE.Group;
export type Palquinho = { cena: THREE.Scene; cam: THREE.PerspectiveCamera; r: THREE.WebGLRenderer };
/** Equipes do grid_ef1 que ficam bem longe do azul e do preto; a posição na lista escolhe o desenho. */
export const RIVAIS_ANTIGOS = [3, 8, 5, 2, 10, 1];

const lin = (h: string) => { const c = new THREE.Color(h); return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`; };
type Desenho = { lado: string; tampa: string; bico: string };
// cada trecho mexe em diffuseColor.rgb; vL = posição no carro (z cresce para trás), B e C = 2ª e 3ª cores. y > 0,24: a saia escura fica
const DESENHOS: Desenho[] = [
  { lado: "float u = vL.z - 0.22 + (vL.y - 0.4) * 1.3; if (vL.y > 0.24 && u > 0.0 && u < 0.64) diffuseColor.rgb = u < 0.2 ? B : C;", // flechas (o azul)
    tampa: "if (vL.y > 0.24 && vL.z > 0.95 + (0.75 - vL.y) * 0.9) diffuseColor.rgb = C; else if (vL.y > 0.24 && vL.z > 0.78 + (0.75 - vL.y) * 0.9) diffuseColor.rgb = B;", bico: "if (vL.z < -2.22) diffuseColor.rgb = C; else if (vL.z < -2.02) diffuseColor.rgb = B;" },
  { lado: "if (vL.y > 0.24 && vL.y < 0.30 + (vL.z + 0.5) * 0.10) diffuseColor.rgb = B; else if (vL.y > 0.24 && vL.y < 0.325 + (vL.z + 0.5) * 0.115) diffuseColor.rgb = C;", // cunha embaixo
    tampa: "if (vL.y > 0.24 && vL.y < 0.66 - (vL.z - 0.2) * 0.12) diffuseColor.rgb = B;", bico: "if (vL.y > 0.24 && abs(vL.x) > 0.055 + (vL.z + 2.6) * 0.055 && vL.z < -0.7) diffuseColor.rgb = B;" },
  { lado: "if (vL.y > 0.24 && fract((vL.z + vL.y * 0.9) * 2.6) < 0.42 && vL.z > 0.1) diffuseColor.rgb = B;", // listras inclinadas
    tampa: "if (vL.y > 0.24 && fract((vL.z + vL.y * 0.9) * 2.6) < 0.42 && vL.z > 0.45) diffuseColor.rgb = B;", bico: "if (vL.z < -1.7 && fract((vL.z + abs(vL.x)) * 4.2) < 0.45) diffuseColor.rgb = B; else if (vL.z < -2.4) diffuseColor.rgb = C;" },
  { lado: "if (vL.y > 0.24 && vL.z > 0.34 - (vL.y - 0.4) * 0.8) diffuseColor.rgb = vL.z < 0.46 - (vL.y - 0.4) * 0.8 ? C : B;", // metade e metade
    tampa: "if (vL.y > 0.24 && vL.z > 0.02) diffuseColor.rgb = B;", bico: "if (vL.z < -1.75) diffuseColor.rgb = B; else if (vL.z < -1.62) diffuseColor.rgb = C;" },
  { lado: "float w = 0.41 + 0.05 * sin(vL.z * 5.0); if (vL.y > w) diffuseColor.rgb = B; else if (vL.y > w - 0.035) diffuseColor.rgb = C;", // onda
    tampa: "float w = 0.62 + 0.06 * sin(vL.z * 5.0 + 1.0); if (vL.y > w) diffuseColor.rgb = B; else if (vL.y > w - 0.035) diffuseColor.rgb = C;", bico: "if (vL.y > 0.24 && abs(vL.x) < 0.075 && vL.z < -0.6) diffuseColor.rgb = B; if (vL.z < -2.35) diffuseColor.rgb = C;" },
  { lado: "vec2 q = vec2(vL.z - 0.35, vL.y - 0.42); if (vL.y > 0.24 && abs(abs(q.x) + abs(q.y) * 1.6 - 0.30) < 0.07) diffuseColor.rgb = B; else if (vL.y > 0.24 && abs(q.x) + abs(q.y) * 1.6 < 0.12) diffuseColor.rgb = C;", // losango
    tampa: "if (vL.y > 0.24 && vL.z > 0.62 && vL.z < 1.12) diffuseColor.rgb = vL.z < 0.74 || vL.z > 1.0 ? C : B;", bico: "if (vL.z < -2.1) diffuseColor.rgb = B; else if (vL.y > 0.24 && vL.z > -1.5 && vL.z < -1.2) diffuseColor.rgb = C;" },
];

/** Branco e creme cheios estouram no sol de dia: baixam um pouco. */
const doma = (h: string) => { const c = new THREE.Color(h), l = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b; return l > 0.6 ? `#${c.multiplyScalar(0.62 / l).getHexString()}` : h; };
export type OpcoesAntigo = { equipe?: number; piloto?: number; composto?: Composto };
let feitos = 0;
export function carroAntigo(w: Palquinho, o: OpcoesAntigo = {}): CarroAntigo {
  const { cena } = w, eq = o.equipe ?? 0, pil = o.piloto ?? 0, e = EQUIPES[eq], k = RIVAIS_ANTIGOS.indexOf(eq); if (eq && k < 0) throw new Error(`carro_antigo: a equipe ${eq} não existe no modelo antigo (use ${RIVAIS_ANTIGOS.join(", ")})`);
  const [a, b, c] = e.cores.map(doma), nosso = eq === 0, claro = nosso && pil === 1, clara = new THREE.Color(a).lerp(new THREE.Color("#ffffff"), 0.28), escura = new THREE.Color(a).multiplyScalar(0.28);
  const tinta = claro ? { base: "#eef0f4", clara: "#ffffff", escura: "#1b2a55", faixa: "#17307c", acento: "#ffc814" } : nosso ? { base: "#1f4cc4", clara: "#4a86f8", escura: "#10256c", faixa: "#ffffff", acento: "#ffc814" } : { base: a, clara: `#${clara.getHexString()}`, escura: `#${escura.getHexString()}`, faixa: b, acento: c };
  const B = claro ? "vec3(0.012, 0.035, 0.22)" : nosso ? "vec3(0.95)" : lin(b), C = nosso ? "vec3(1.0, 0.57, 0.005)" : lin(c), des = DESENHOS[nosso ? 0 : 1 + (k % (DESENHOS.length - 1))];
  // capacete e macacão: cada piloto da dupla leva as cores da equipe em outra ordem, e a viseira é a dele
  const cores = nosso ? { macacao: "#1d3f9e", capacete: claro ? "#ffffff" : "#ffc814", detalhe: "#ffffff", faixa: claro ? "#ffc814" : "#ffffff" } : { macacao: e.macacao[0], detalhe: e.macacao[2], faixa: e.macacao[1], capacete: pil ? c : b };
  const car = carro(tinta), antes = new Set(cena.children); cena.add(car);
  poePilotoNoCarro(w as unknown as Mundo, car, 0, { chave: `piloto_antigo:${feitos++}`, cores });
  for (const x of [...cena.children]) if (x !== car && !antes.has(x)) car.attach(x);
  if (!nosso) car.traverse((x) => { const m = (x as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; if (m?.isMeshStandardMaterial && m.metalness > 0.65 && m.metalness < 0.75 && m.roughness < 0.1 && m.color.getHexString() === "0a0c10") { const v = m.clone(); v.color.set(e.viseiras[pil][0]); v.emissive.set(e.viseiras[pil][0]); v.emissiveIntensity = 0.12; v.metalness = 0.35; (x as THREE.Mesh).material = v; } });
  aplicarComposto(car, o.composto ?? "medio"); rodasRapidas(car, 40);
  car.traverse((x) => {
    const m = x as THREE.Mesh; if (!m.isMesh) return; m.castShadow = m.receiveShadow = true; m.frustumCulled = false;
    for (const y of Array.isArray(m.material) ? m.material : [m.material]) if (y instanceof THREE.MeshStandardMaterial) { y.envMapIntensity = y.roughness < 0.45 ? 1.15 : 0.35; y.roughness = y.roughness >= 0.45 ? 1 : Math.min(y.roughness, 0.22); }
  });
  const pintar = (peca: string, corpo: string) => car.traverse((g) => g.userData.peca === peca && g.traverse((x) => {
    const m = (x as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; if (!m?.vertexColors) return;
    m.onBeforeCompile = (s) => { s.vertexShader = "varying vec3 vL;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvL = position;"); s.fragmentShader = "varying vec3 vL;\n" + s.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>\n{ vec3 B = ${B}, C = ${C}; ${corpo} }`); };
    m.customProgramCacheKey = () => `antigo_${peca}_${eq}_${claro}`;
  }));
  for (const l of ["sidepod_esquerda", "sidepod_direita"]) pintar(l, des.lado);
  pintar("tampa_do_motor", des.tampa); pintar("monocoque", des.bico);
  car.userData.cores = nosso ? [tinta.base, tinta.faixa, tinta.acento] : [a, b, c];
  return car;
}

/** Alguns rivais do modelo antigo, sorteados pela semente: as duas vagas de uma equipe só saem depois que todas apareceram uma vez. */
export function rivaisAntigos(w: Palquinho, n = 5, semente = 1): CarroAntigo[] {
  const r = sorteio(semente), l = [...RIVAIS_ANTIGOS]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
  const pneus: Composto[] = ["macio", "duro", "medio"], p0 = Math.floor(r() * 3);
  return Array.from({ length: Math.min(n, l.length * 2) }, (_, i) => carroAntigo(w, { equipe: l[i % l.length], piloto: (i >= l.length ? 1 : 0) ^ (l[i % l.length] % 2), composto: pneus[(p0 + i) % 3] }));
}
