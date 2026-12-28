// O sistema de resfriamento do piloto: colete com serpentina de tubos, mangueiras, bomba e reservatório térmico. Peça genérica,
// sem marca. `FLUXO` 0..1 acende o fluido correndo; `FRIO` pinta de azul (frio) ou de laranja (voltando quente) conforme o caminho.
import * as THREE from "three";
import { malhar, tronco } from "../../../src/comum/corpo";
type P3 = [number, number, number];
export const FLUXO = { value: 0 }, TEMPO = { value: 0 }, /** abaixo desta altura (m do corpo) o colete já está coberto pelo macacão */ COBRE = { value: -9 };
export function mTubo(passo: number, cor = "#9fe2ff", opaco = true) {
  const m = new THREE.MeshStandardMaterial({ color: cor, roughness: 0.18, envMapIntensity: 0.7, transparent: !opaco, opacity: opaco ? 1 : 0.6 });
  m.onBeforeCompile = (s) => { s.uniforms.fluxo = FLUXO; s.uniforms.tt = TEMPO; s.uniforms.cobre = COBRE; s.vertexShader = "varying float vU; varying float vY;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvU = uv.x; vY = position.y;");
    s.fragmentShader = "uniform float fluxo, tt, cobre; varying float vU; varying float vY;\n" + s.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\nif (vY < cobre) discard; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.02, 0.30, 0.95), fluxo * 0.85);")
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>\n{ float u = fract(vU * ${passo.toFixed(1)} - tt * 1.5); float g = smoothstep(0.0, 0.18, u) * smoothstep(0.60, 0.34, u); totalEmissiveRadiance += fluxo * (vec3(0.0, 0.16, 0.42) + vec3(0.30, 0.85, 1.15) * g); }`); };
  m.customProgramCacheKey = () => "tubo_" + passo; return m;
}
export const canoCurvo = (pts: THREE.Vector3[], r: number, m: THREE.Material, tens = 0.5) => { const o = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, "catmullrom", tens), Math.max(80, pts.length * 7), r, 10), m); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; return o; };
let base: THREE.BufferGeometry | null = null, linhas: THREE.Vector3[][] = [];
export const TOMADA_COLETE = new THREE.Vector3(-0.150, 1.035, 0.03); // por onde as mangueiras saem (lado esquerdo do piloto)
/** Ponto na superfície do tronco: ângulo 0 = frente (-z). */
export function noTronco(a: number, y: number, folga: number) { const f = tronco("camada"), dx = Math.sin(a), dz = -Math.cos(a); let r = 0.26; for (let i = 0; i < 40; i++) { const d = f([dx * r, y, dz * r]) - folga; if (d < 0.0005) break; r -= Math.max(0.0008, d * 0.6); } return new THREE.Vector3(dx * r, y, dz * r); }
export function colete3D(): THREE.Group {
  const g = new THREE.Group(), f = tronco("camada");
  // pano: casca do tronco com cavas dos braços, decote e barra
  base ??= malhar((p: P3) => { const ax = Math.abs(p[0]), cava = Math.hypot((ax - 0.215) / 0.080, (p[1] - 1.385) / 0.125) - 1, dec = Math.hypot(ax / 0.082, (p[1] - 1.505) / (p[2] < 0 ? 0.125 : 0.055)) - 1; return Math.max(Math.abs(f(p) - 0.0075) - 0.0045, 1.0 - p[1], -cava * 0.08, -dec * 0.08); }, [-0.22, 0.98, -0.18], [0.22, 1.52, 0.18], 0.0062);
  const pano = new THREE.MeshStandardMaterial({ color: "#22408f", roughness: 0.9, envMapIntensity: 0.3, side: THREE.DoubleSide });
  pano.onBeforeCompile = (s) => { s.uniforms.cobre = COBRE; s.vertexShader = "varying vec3 vC;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvC = position;"); s.fragmentShader = "uniform float cobre; varying vec3 vC;\n" + s.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
      if (vC.y < cobre) discard;
      { float ax = abs(vC.x); float cava = length(vec2((ax - 0.215) / 0.080, (vC.y - 1.385) / 0.125)), dec = length(vec2(ax / 0.082, (vC.y - 1.505) / (vC.z < 0.0 ? 0.125 : 0.055))); vec2 q = fract(vC.xy * 95.0) - 0.5; diffuseColor.rgb *= 0.90 + 0.12 * smoothstep(0.32, 0.2, length(q));
        if (cava < 1.13 || dec < 1.10 || vC.y < 1.012) diffuseColor.rgb = vec3(1.0, 0.58, 0.01); if (ax < 0.006 && vC.z < 0.0) diffuseColor.rgb = vec3(0.75); }`).replace("#include <opaque_fragment>", "outgoingLight += diffuseColor.rgb * 0.10;\n#include <opaque_fragment>"); }; pano.customProgramCacheKey = () => "colete_pano";
  const c = new THREE.Mesh(base, pano); c.castShadow = c.receiveShadow = true; c.frustumCulled = false; g.add(c);
  if (!linhas.length) for (const [a0, a1, n] of [[-1.18, -0.14, 9], [0.14, 1.18, 9], [Math.PI - 0.98, Math.PI + 0.98, 9]] as const) { const pts: THREE.Vector3[] = []; for (let k = 0; k < n; k++) { const y = 1.035 + k * 0.034, lim = y > 1.27 ? 0.72 : 1, m = (a0 + a1) / 2, h = ((a1 - a0) / 2) * (a0 > 2 ? lim : 1), e0 = a0 > 2 ? m - h : a0 < -0.5 ? Math.max(a0, -1.18 * lim) : a0, e1 = a0 > 2 ? m + h : a0 > 0 ? Math.min(a1, 1.18 * lim) : a1, [i, j] = k % 2 ? [e1, e0] : [e0, e1]; for (let q = 0; q <= 8; q++) pts.push(noTronco(i + ((j - i) * q) / 8, y + (q === 8 ? 0.010 : q === 0 ? -0.004 : 0), 0.0155)); } linhas.push(pts); }
  const mt = mTubo(16); for (const l of linhas) g.add(canoCurvo(l, 0.0056, mt)); g.userData.pano = pano; return g;
}
/** Bomba + reservatório térmico (origem no meio, base em y = 0). Partes em userData. */
export function unidade3D(): THREE.Group {
  const g = new THREE.Group(), mm = (c: string, r = 0.4, m = 0, e = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, envMapIntensity: 0.6, emissive: c, emissiveIntensity: e });
  const poe = (pai: THREE.Object3D, ge: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(ge, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; pai.add(o); return o; };
  const bomba = new THREE.Group(), res = new THREE.Group(); g.add(bomba, res);
  poe(bomba, malhar((p) => { const q: P3 = [Math.abs(p[0]) - 0.066, Math.abs(p[1] - 0.05) - 0.03, Math.abs(p[2]) - 0.044]; return Math.hypot(Math.max(q[0], 0), Math.max(q[1], 0), Math.max(q[2], 0)) + Math.min(Math.max(...q), 0) - 0.016; }, [-0.1, -0.01, -0.08], [0.1, 0.11, 0.08], 0.006), mm("#33417a", 0.35));
  const rotor = new THREE.Group(); rotor.position.set(0, 0.098, 0); bomba.add(rotor); poe(bomba, new THREE.CylinderGeometry(0.044, 0.05, 0.035, 32), mm("#c7d0e6", 0.25, 0.6), 0, 0.105, 0);
  rotor.position.y = 0.125; for (let k = 0; k < 6; k++) { const o = poe(rotor, new THREE.BoxGeometry(0.036, 0.006, 0.010).translate(0.018, 0, 0), mm("#ffc814", 0.4, 0, 0.25)); o.rotation.y = (k / 6) * 6.283; }
  poe(rotor, new THREE.CylinderGeometry(0.010, 0.010, 0.012, 16), mm("#ffffff")); poe(bomba, new THREE.BoxGeometry(0.05, 0.016, 0.004), mm("#29e0c4", 0.4, 0, 1.2), 0, 0.05, 0.061);
  res.position.set(0.34, 0, 0); poe(res, new THREE.CapsuleGeometry(0.082, 0.13, 10, 36), new THREE.MeshStandardMaterial({ color: "#dfe9ff", roughness: 0.08, transparent: true, opacity: 0.30, envMapIntensity: 1.1 }), 0, 0.155, 0);
  const agua = poe(res, new THREE.CapsuleGeometry(0.074, 0.115, 10, 36), new THREE.MeshStandardMaterial({ color: "#1c86f2", emissive: "#0d4fb8", emissiveIntensity: 0.55, roughness: 0.2, transparent: true, opacity: 0.9 }), 0, 0.145, 0);
  for (let i = 0; i < 11; i++) { const a = i * 2.4, r = 0.043 * Math.sqrt(((i * 0.37) % 1) + 0.1); const o = poe(res, new THREE.BoxGeometry(0.030, 0.030, 0.030), new THREE.MeshStandardMaterial({ color: "#eafaff", emissive: "#8fd8ff", emissiveIntensity: 0.55, roughness: 0.15 }), Math.cos(a) * r, 0.085 + i * 0.0115, Math.sin(a) * r); o.rotation.set(i, i * 1.7, i * 0.6); }
  for (const y of [0.052, 0.258]) poe(res, new THREE.CylinderGeometry(0.0865, 0.0865, 0.026, 40), mm("#1d3f9e", 0.35), 0, y, 0); poe(res, new THREE.CylinderGeometry(0.03, 0.03, 0.035, 24), mm("#ffc814", 0.4), 0, 0.262 + 0.025, 0); poe(res, new THREE.CylinderGeometry(0.07, 0.078, 0.03, 32), mm("#2a3763", 0.5), 0, 0.018, 0);
  g.userData = { bomba, res, rotor, agua }; return g;
}
