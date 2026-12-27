// Capacete de F1 genérico: casca com queixeira, viseira de vidro separada, entradas de ar e aerofólio pequeno atrás. Sem marca.
// Origem = junta do pescoço da pessoa3D (metros), frente -z. A viseira reflete as luzes da pista passando (uniform `corre`).
import * as THREE from "three";
import { malhar } from "./corpo";
type V3 = [number, number, number];
const lim = (x: number) => Math.max(0, Math.min(1, x)), su = (a: number, b: number, x: number) => { const k = lim((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const smin = (a: number, b: number, k: number) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; }, smax = (a: number, b: number, k: number) => -smin(-a, -b, k);
const elip = (p: V3, c: V3, r: V3) => { const x = (p[0] - c[0]) / r[0], y = (p[1] - c[1]) / r[1], z = (p[2] - c[2]) / r[2], a = Math.hypot(x, y, z), b = Math.hypot(x / r[0], y / r[1], z / r[2]); return b < 1e-9 ? -r[0] : (a * (a - 1)) / b; };
const caixa = (p: V3, c: V3, m: V3, r: number) => { const x = Math.abs(p[0] - c[0]) - m[0] + r, y = Math.abs(p[1] - c[1]) - m[1] + r, z = Math.abs(p[2] - c[2]) - m[2] + r; return Math.hypot(Math.max(x, 0), Math.max(y, 0), Math.max(z, 0)) + Math.min(Math.max(x, y, z), 0) - r; };
/** Volume de fora, sem abertura. */
const forma = (q: V3) => { const p: V3 = [Math.abs(q[0]), q[1], q[2]]; let d = elip(p, [0, 0.205, 0.012], [0.117, 0.126, 0.143]); d = smin(d, elip(p, [0, 0.112, -0.050], [0.088, 0.066, 0.088]), 0.05); d = smin(d, elip(p, [0.05, 0.095, 0.0], [0.062, 0.05, 0.085]), 0.05); d = smin(d, caixa(p, [0, 0.100, -0.108], [0.034, 0.020, 0.022], 0.016), 0.035); return smax(d, 0.052 + 0.10 * Math.max(0, p[2]) - p[1], 0.014); };
// faixa da viseira: desce no meio e afina para os lados
const alto = (x: number, z: number) => 0.232 - 0.10 * Math.max(0, z + 0.02) - 0.25 * x * x, baixo = (x: number, z: number) => 0.140 + 0.16 * Math.max(0, z + 0.06) + 0.9 * x * x * su(0.0, 0.1, Math.abs(x)) * 0.25;
const viseira = (p: V3) => Math.max(p[1] - alto(p[0], p[2]), baixo(p[0], p[2]) - p[1], p[2] - 0.032);
let gs: { casca: THREE.BufferGeometry; vidro: THREE.BufferGeometry; forro: THREE.BufferGeometry } | null = null;
function geos() {
  if (gs) return gs;
  const casca = (p: V3) => { let d = forma(p); const v = viseira(p); d = smax(d, -Math.max(v, -0.05 - 0), 0.004); d = Math.max(d, -(forma(p) + 0.010)) ;
    const q: V3 = [Math.abs(p[0]), p[1], p[2]]; d = smin(d, smax(caixa(q, [0.030, 0.318, -0.052], [0.016, 0.010, 0.026], 0.006), -100, 0.01), 0.012); // entradas no topo
    const asa = caixa([q[0], p[1] - 0.18 * (p[2] - 0.13), p[2]], [0, 0.270, 0.140], [0.062, 0.0045, 0.034], 0.004); d = smin(d, asa, 0.014);
    d = smax(d, -caixa(q, [0.022, 0.098, -0.136], [0.011, 0.0055, 0.03], 0.003), 0.002); d = smax(d, -caixa(q, [0.050, 0.090, -0.112], [0.009, 0.0045, 0.03], 0.002), 0.002); return d; };
  const vidro = (p: V3) => Math.max(Math.abs(forma(p) - 0.0008) - 0.0022, viseira(p) - 0.013);
  const forro = (p: V3) => Math.max(forma(p) + 0.013, 0.058 - p[1]);
  gs = { casca: malhar(casca, [-0.135, 0.03, -0.165], [0.135, 0.35, 0.195], 0.0043), vidro: malhar(vidro, [-0.135, 0.09, -0.165], [0.135, 0.26, 0.06], 0.0034), forro: malhar(forro, [-0.13, 0.04, -0.16], [0.13, 0.34, 0.17], 0.009) };
  return gs;
}
export type Capacete = THREE.Group & { userData: { corre: { value: number }; passa: { value: number }; calor: { value: number }; vidro: THREE.Mesh } };
export function capacete3D(o: { base?: string; faixa?: string; escuro?: string } = {}): Capacete {
  const g = new THREE.Group() as Capacete, G = geos(), C = (h: string) => ({ value: new THREE.Color(h) }), corre = { value: 0 }, passa = { value: 0.8 }, calor = { value: 0 };
  const mc = new THREE.MeshStandardMaterial({ roughness: 0.2, envMapIntensity: 0.55, side: THREE.DoubleSide });
  mc.onBeforeCompile = (s) => { Object.assign(s.uniforms, { cb: C(o.base ?? "#ffc814"), cf: C(o.faixa ?? "#ffffff"), ce: C(o.escuro ?? "#1a3a9c") });
    s.vertexShader = "varying vec3 vH;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvH = position;");
    s.fragmentShader = "varying vec3 vH; uniform vec3 cb, cf, ce;\n" + s.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
      { float ax = abs(vH.x); vec3 c = cb; float on = vH.y - 0.205 - 0.38 * vH.z + 0.030 * sin(vH.z * 16.0);
        if (on < 0.020 && vH.z > -0.03) c = cf; if (on < 0.002 && vH.z > -0.045) c = ce; if (vH.y < 0.150 && vH.z < 0.05) c = ce; if (abs(vH.y - 0.124) < 0.0045 * smoothstep(0.05, -0.06, vH.z)) c = cf;
        if (ax < 0.022 + 0.05 * max(0.0, vH.z) && vH.y > 0.2) c = ce; else if (ax < 0.030 + 0.05 * max(0.0, vH.z) && vH.y > 0.2) c = cf;
        if (vH.y > 0.262 && vH.y < 0.277 + 0.02 && vH.z > 0.118) c = ce;
        float topo = 0.232 - 0.10 * max(0.0, vH.z + 0.02) - 0.25 * vH.x * vH.x; if (vH.y > topo && vH.y < topo + 0.012 && vH.z < 0.03) c = vec3(0.02, 0.025, 0.05);
        vec2 pv = vec2(vH.z - 0.022, vH.y - 0.186); if (length(pv) < 0.017 && ax > 0.08) c = length(pv) < 0.011 ? vec3(0.5) : vec3(0.03);
        if (vH.y < 0.060 + 0.10 * max(0.0, vH.z)) c = vec3(0.02); diffuseColor.rgb = c; }`).replace("#include <opaque_fragment>", "outgoingLight += diffuseColor.rgb * 0.08;\n#include <opaque_fragment>"); };
  mc.customProgramCacheKey = () => "capacete_casca";
  const mv = new THREE.MeshStandardMaterial({ color: "#0b1026", roughness: 0.06, metalness: 0.35, envMapIntensity: 0.55, side: THREE.DoubleSide });
  mv.onBeforeCompile = (s) => { Object.assign(s.uniforms, { corre, passa, calor }); s.vertexShader = "varying vec3 vH;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvH = position;");
    // reflexos: a pista em miniatura, dobrada na curva do vidro (faixa de asfalto claro, fileira de refletores e janelas que correm para as pontas)
    s.fragmentShader = "varying vec3 vH; uniform float corre, passa, calor; float rv(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}\n" + s.fragmentShader.replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>
      { float ax = abs(vH.x), k1 = smoothstep(0.0, 0.1, ax), tp = 0.2365 - 0.10 * max(0.0, vH.z + 0.02) - 0.25 * ax * ax, bx = 0.1355 + 0.16 * max(0.0, vH.z + 0.06) + 0.225 * ax * ax * k1;
        vec2 qv = vec2(max(vH.y - tp, bx - vH.y), vH.z - 0.034) + 0.022; if (length(max(qv, 0.0)) + min(max(qv.x, qv.y), 0.0) > 0.022) discard; }`).replace("#include <opaque_fragment>", `
      { float a = atan(vH.x, -vH.z), h = (vH.y - 0.185) / 0.05; vec3 lz = vec3(0.0); float ab = abs(a), foge = log(ab + 0.06);
        vec3 ceu = mix(vec3(0.34, 0.15, 0.42), vec3(0.05, 0.07, 0.28), smoothstep(-0.1, 1.0, h)); lz += ceu * smoothstep(-0.25, 0.05, h) * 0.55;
        lz += vec3(0.15, 0.16, 0.24) * smoothstep(-0.05, -0.35, h) * 0.8; float borda = exp(-pow((h + 0.12 + ab * 0.28) / 0.035, 2.0)); lz += vec3(0.9, 0.55, 0.12) * borda * 0.5;
        float u = foge * 2.6 - corre * 1.6, f = fract(u); float lp = smoothstep(0.0, 0.10, f) * smoothstep(0.42, 0.30, f); lz += vec3(1.5, 1.6, 1.9) * lp * exp(-pow((h - 0.55 - ab * 0.45) / 0.075, 2.0)) * smoothstep(0.03, 0.25, ab) * 1.7;
        vec2 jn = vec2(foge * 9.0 - corre * 2.2, (h - 0.05) * 9.0 / (0.5 + ab)); vec2 fj = fract(jn); float ac = step(0.62, rv(floor(jn) + 3.0)) * step(0.0, h) * step(h, 0.42 + 0.25 * rv(vec2(floor(jn.x * 0.4), 2.0))); lz += mix(vec3(1.0, 0.62, 0.22), vec3(0.35, 0.65, 1.1), step(0.9, rv(floor(jn)))) * ac * smoothstep(0.1, 0.25, fj.x) * smoothstep(0.9, 0.75, fj.x) * smoothstep(0.1, 0.3, fj.y) * smoothstep(0.9, 0.7, fj.y) * smoothstep(0.02, 0.2, ab) * 0.75;
        float tr = fract(foge * 1.3 - corre * 1.6); lz += vec3(0.95) * step(0.6, tr) * exp(-pow(a / max(0.004, 0.05 * (-h)), 2.0)) * smoothstep(-0.2, -0.4, h) * 0.8;
        outgoingLight += lz * passa; outgoingLight += vec3(0.9, 0.32, 0.06) * calor * (0.25 + 0.4 * smoothstep(0.3, -0.8, h)); }
      #include <opaque_fragment>`); };
  mv.customProgramCacheKey = () => "capacete_vidro";
  const vidro = new THREE.Mesh(G.vidro, mv); g.add(new THREE.Mesh(G.casca, mc), vidro, new THREE.Mesh(G.forro, new THREE.MeshStandardMaterial({ color: "#0c0f1a", roughness: 0.95, envMapIntensity: 0 })));
  g.traverse((q) => { const m = q as THREE.Mesh; if (m.isMesh) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; } });
  g.userData.corre = corre; g.userData.passa = passa; g.userData.calor = calor; g.userData.vidro = vidro; return g;
}
