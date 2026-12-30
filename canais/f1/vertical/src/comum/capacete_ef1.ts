// Capacete NOVO do canal (preto perolado, riscos, letreiro "Explicando F1", carrinho atrás e adesivo das redes na viseira).
// É um modelo à parte: o capacete genérico (capacete.ts) e o carro azul continuam como estão.
// Arquivo: acervo/modelos3d/capacetes/capacete_ef1.glb, copiado para a pasta `public` do vídeo. Só a forma e a arte vêm dele; o traço
// de desenho (contorno de luz, cor cheia, viseira que muda de cor com o ângulo) é feito aqui.
// Mesmo encaixe do capacete antigo: origem na junta do pescoço da pessoa3D (metros), frente -z, já na escala do corpo. Uso:
//   await carregarCapaceteEF1();                       // uma vez, ao montar o palco
//   const c = capaceteEF1({ noite: false }); pessoa.userData.juntas.pescoco.add(c);   // pessoa com semCabeca: true
//   capaceteEF1({ sentado: true }) para o piloto no carro.
//   c.userData.noite.value = 1;                        // 0 viseira vermelha (dia), 1 viseira transparente (noite)
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { staticFile } from "remotion";
import { pessoa3D } from "./corpo";
import type { Capacete } from "./capacete";
import { IRISADO_RIVAL, TOPO_CASCO, uniformesCasco, uniformesViseira, type PinturaCapacete } from "./pintura_ef1";

type Peca = "casco" | "casco_letreiro" | "viseira" | "transparente" | "friso" | "botao" | "neutro" | "forro";
type Modelo = Record<Peca, { geo: THREE.BufferGeometry; map: THREE.Texture | null }>;
let modelo: Modelo | null = null, vindo: Promise<void> | null = null;
export function carregarCapaceteEF1(url = staticFile("capacete_ef1.glb")): Promise<void> {
  return (vindo ??= new GLTFLoader().loadAsync(url).then((g) => {
    const m = {} as Modelo; g.scene.updateMatrixWorld(true);
    g.scene.traverse((o) => { const q = o as THREE.Mesh; if (!q.isMesh) return; const mt = q.material as THREE.MeshStandardMaterial, geo = q.geometry.clone().applyMatrix4(q.matrixWorld); if (mt.map) mt.map.anisotropy = 16; m[mt.name.replace("ef1_", "") as Peca] = { geo, map: mt.map }; });
    modelo = m;
  }));
}

export type CapaceteEF1 = Capacete & { userData: { noite: { value: number } } };
type Troca = { chave: string; topo?: string; vertice?: string; cor?: string; metal?: string; fim?: string; u?: Record<string, { value: unknown }> };
/** Material no traço do Vertical: a cor da peça, um pouco de luz própria e o contorno claro na borda (como corpo.ts e o traje do carro). */
function traco(p: THREE.MeshStandardMaterialParameters, contorno: number, preenche: number, t: Troca) {
  const m = new THREE.MeshStandardMaterial(p);
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, t.u ?? {});
    s.vertexShader = "varying vec3 vH;\n" + s.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>\nvH = position; ${t.vertice ?? ""}`);
    s.fragmentShader = "varying vec3 vH;\n" + (t.topo ?? "") + "\n" + s.fragmentShader
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>\nfloat bd = 1.0 - clamp(abs(dot(normalize(vViewPosition), normal)), 0.0, 1.0); ${t.cor ?? ""}`)
      .replace("#include <metalnessmap_fragment>", `#include <metalnessmap_fragment>\n${t.metal ?? ""}`)
      .replace("#include <opaque_fragment>", `{ float altoN = 0.35 + 0.65 * clamp(inverseTransformDirection(normal, viewMatrix).y * 0.7 + 0.45, 0.0, 1.0); outgoingLight += diffuseColor.rgb * ${preenche.toFixed(3)} + vec3(0.72, 0.80, 1.0) * pow(bd, 3.2) * altoN * ${contorno.toFixed(3)}; }\n${t.fim ?? ""}\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => "ef1_" + t.chave;
  return m;
}

// cor da viseira pelo ângulo de visão (as mesmas paradas do material do Blender): vinho, vermelho, laranja, dourado, roxo na borda
const VISEIRA = `uniform float noite, corre, passa, calor; float faixaV = 0.0, vidroV = 0.0; vec3 corV = vec3(0.0);
  vec3 irisado(float t) { vec3 c = mix(vec3(0.45, 0.003, 0.02), vec3(0.68, 0.008, 0.006), smoothstep(0.02, 0.18, t)); c = mix(c, vec3(0.80, 0.07, 0.005), smoothstep(0.18, 0.45, t)); c = mix(c, vec3(0.85, 0.24, 0.008), smoothstep(0.45, 0.65, t)); return mix(c, vec3(0.14, 0.004, 0.09), smoothstep(0.65, 0.88, t)); }`;
// o vidro dos rivais: a mesma conta, com as cores do piloto
const VISEIRA_RIVAL = VISEIRA.slice(0, VISEIRA.indexOf("vec3 irisado")) + IRISADO_RIVAL;
// preto perolado: onde não há pintura (alfa 0) a cor ganha um tom azulado conforme o ângulo
const ARTE = "diffuseColor.rgb += mix(vec3(0.0010, 0.0010, 0.0022), vec3(0.016, 0.014, 0.040), smoothstep(0.15, 0.85, bd)) * (1.0 - texture2D(map, vMapUv).a);";

// Encaixe no corpo (medido contra o tronco de corpo.ts): desce até a borda encostar na gola, sem pescoço à mostra, com o queixo um pouco para baixo.
const DESCE = 0.035, INCLINA = -0.07, EIXO = 0.15, FRENTE_SENTADO = 0.02;

/** `sentado`: no carro, 2 cm à frente para a nuca não encostar na tampa do motor.
 *  `cabeca`: balaclava e pele por dentro, para a viseira transparente não mostrar um capacete vazio (use com `semCabeca` no corpo). */
export function capaceteEF1(o: { noite?: boolean; sentado?: boolean; cabeca?: boolean; pele?: string; balaclava?: string; /** outro piloto: casco, viseira e faixa nas cores dele, sem os letreiros do canal */ pintura?: PinturaCapacete } = {}): CapaceteEF1 {
  if (!modelo) throw new Error("capacete_ef1: chame carregarCapaceteEF1() antes");
  const M = modelo, g = new THREE.Group() as CapaceteEF1, noite = { value: o.noite ? 1 : 0 }, corre = { value: 0 }, passa = { value: 0.25 }, calor = { value: 0 };
  const enc = new THREE.Group(); enc.rotation.x = INCLINA; enc.position.set(0, EIXO * (1 - Math.cos(INCLINA)) - DESCE, -EIXO * Math.sin(INCLINA) - (o.sentado ? FRENTE_SENTADO : 0)); g.add(enc);
  const poe = (p: Peca, m: THREE.Material, sombra = true) => { const q = new THREE.Mesh(M[p].geo, m); q.name = "ef1_" + p; q.castShadow = sombra; q.receiveShadow = true; q.frustumCulled = false; enc.add(q); return q; };
  for (const p of ["casco", "casco_letreiro"] as const) poe(p, o.pintura ? traco({ color: "#ffffff", roughness: 0.2, envMapIntensity: 0.6, side: THREE.DoubleSide }, 0.3, 0.12, { chave: "casco_rival", topo: TOPO_CASCO, cor: "diffuseColor.rgb = pintaCasco(vH);", u: uniformesCasco(o.pintura) }) : traco({ map: M[p].map, roughness: 0.2, envMapIntensity: 0.6, side: THREE.DoubleSide }, 0.34, 0.12, { chave: "casco", cor: ARTE }));
  poe("friso", traco({ color: "#0b0b0f", roughness: 0.25, envMapIntensity: 0.6 }, 0.3, 0.1, { chave: "liso" }));
  poe("neutro", traco({ color: "#2b2c33", roughness: 0.5, envMapIntensity: 0.5 }, 0.25, 0.1, { chave: "liso" }));
  poe("botao", traco({ color: o.pintura?.cores[2] ?? "#d3131a", roughness: 0.18, metalness: 0.35, envMapIntensity: 0.8 }, 0.25, 0.25, { chave: "liso" }));
  poe("forro", traco({ color: "#14151c", roughness: 0.95, envMapIntensity: 0.05, side: THREE.DoubleSide }, 0, 0.05, { chave: "forro" }));
  if (o.cabeca !== false) {
    const cab = pessoa3D({ roupa: "macacao", cabelo: null }).userData.cabeca, geo = (cab.children[0] as THREE.Mesh).geometry, d = new THREE.Group(); d.scale.copy(cab.scale);
    const pele = new THREE.Mesh(geo, traco({ color: o.pele ?? "#c98d68", roughness: 0.6, envMapIntensity: 0.4 }, 0.1, 0.12, { chave: "liso" }));
    const pano = new THREE.Mesh(geo, traco({ color: o.balaclava ?? "#23252f", roughness: 0.95, envMapIntensity: 0.35 }, 0.1, 0.1, { chave: "balaclava", vertice: "transformed += normalize(normal) * 0.0035;", cor: "{ vec2 qo = vec2(max(abs(vH.x) - 0.040, 0.0), vH.y - 0.184); if (vH.z < -0.02 && length(qo) < 0.021) discard; }" }));
    for (const q of [pele, pano]) { q.receiveShadow = true; q.frustumCulled = false; d.add(q); } enc.add(d);
  }
  const vidro = poe("viseira", traco({ map: M.viseira.map, roughness: 0.08, envMapIntensity: 0.75, transparent: true }, 0.12, 0, {
    chave: o.pintura ? "viseira_rival" : "viseira", topo: o.pintura ? VISEIRA_RIVAL : VISEIRA, u: { noite, corre, passa, calor, ...(o.pintura ? uniformesViseira(o.pintura) : {}) },
    cor: `{ vec4 ad = texture2D(map, vMapUv); ${o.pintura ? "ad.rgb = vF;" : ""} vec2 dn = step(vec2(0.0), vMapUv) * step(vMapUv, vec2(1.0)); faixaV = ad.a * dn.x * dn.y; vidroV = noite * (1.0 - faixaV);
      float alt = clamp(((vH.y - 0.068) / 0.122 - 0.878) * 1.475 + 0.105, 0.0, 1.0), ry = inverseTransformDirection(reflect(-normalize(vViewPosition), normal), viewMatrix).y;
      float br = 0.62 + 0.38 * smoothstep(-0.45, -0.1, ry) - 0.28 * smoothstep(-0.12, -0.04, ry) * (1.0 - smoothstep(0.02, 0.10, ry)) + 0.15 * smoothstep(0.05, 0.15, ry);
      corV = irisado(0.85 * bd + 0.18 * (alt - 0.5)) * br * 1.25; diffuseColor.rgb = mix(mix(corV, vec3(0.02, 0.03, 0.05), vidroV), ad.rgb, faixaV); diffuseColor.a = mix(1.0, 0.07 + 0.5 * pow(bd, 3.0), vidroV); }`,
    metal: "",
    fim: `outgoingLight += corV * 0.42 * (1.0 - vidroV) * (1.0 - faixaV) + diffuseColor.rgb * 0.12 * faixaV;
      { float a = atan(vH.x, -vH.z), h = (vH.y - 0.185) / 0.05, ab = abs(a), foge = log(ab + 0.06), f = fract(foge * 2.6 - corre * 1.6); // refletores da pista correndo na curva do vidro
        vec3 lz = vec3(1.5, 1.6, 1.9) * smoothstep(0.0, 0.10, f) * smoothstep(0.42, 0.30, f) * exp(-pow((h - 0.30 - ab * 0.35) / 0.075, 2.0)) * smoothstep(0.03, 0.25, ab) * 1.7;
        lz *= passa * (1.0 - faixaV); outgoingLight += lz + vec3(0.9, 0.32, 0.06) * calor * (0.25 + 0.4 * smoothstep(0.3, -0.8, h)) * (1.0 - faixaV);
        diffuseColor.a = clamp(max(diffuseColor.a, dot(reflectedLight.directSpecular + reflectedLight.indirectSpecular + lz, vec3(0.35)) * 1.2), 0.0, 1.0); }`,
  }), false);
  // asa e entradas de ar: plástico transparente, quase invisível de frente e claro na borda
  const asa = poe("transparente", traco({ color: "#b9cdf0", roughness: 0.08, envMapIntensity: 0.9, transparent: true, depthWrite: false }, 0.5, 0.05, { chave: "transparente", cor: "diffuseColor.a = 0.07 + 0.62 * pow(bd, 2.0);", fim: "diffuseColor.a = clamp(max(diffuseColor.a, dot(reflectedLight.directSpecular + reflectedLight.indirectSpecular, vec3(0.35)) * 0.8), 0.0, 1.0);" }), false);
  asa.renderOrder = 1; vidro.renderOrder = 2;
  Object.assign(g.userData, { corre, passa, calor, vidro, noite });
  return g;
}
