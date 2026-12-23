// Suspensão dianteira em close, com os modelos de verdade (2026-12-02, Felipe: "o pneu quadrado, o carro é um cubo...
// nós já temos modelos 3d do carro, do pneu"): roda com o pneu Pirelli e o freio da biblioteca,
// bico/monocoque em casco translúcido e, dentro dele, o mecanismo push-rod / pull-rod que se mexe com a zebra.
// Eixo da roda em z = 0, frente do carro para -z, roda no lado +x, chão em y = 0.
import * as THREE from "three";
import { C, casco, roda } from "./Carro3D";
import { freioDoCarro } from "./freio";
import type { Pintura } from "./Carro3D";

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const PADRAO: Pintura = { base: "#1b2a4a", clara: "#f2f4f8", escura: "#0c1426", faixa: "#ffd23f", acento: "#ffd23f" };
const ZO = 0.08; // plano do mecanismo, um pouco atrás do eixo

const mat = (cor: string, metal = 0.55, rug = 0.34) => new THREE.MeshStandardMaterial({ color: cor, metalness: metal, roughness: rug, transparent: true });

/** Materiais próprios: a cena pode apagar ou deixar translúcido sem mexer nos outros carros do vídeo. */
const soltar = (o: THREE.Object3D) =>
  o.traverse((x) => {
    const m = x as THREE.Mesh;
    if (m.isMesh) m.material = Array.isArray(m.material) ? m.material.map((a) => a.clone()) : m.material.clone();
  });

const barra = (g: THREE.Object3D, nome: string, r: number, cor: string) => {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 20), mat(cor));
  m.name = nome;
  m.castShadow = true;
  g.add(m);
  return m;
};

const bola = (g: THREE.Object3D, nome: string, r: number, cor = "#2a2d34") => {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), mat(cor, 0.7, 0.3));
  m.name = nome;
  g.add(m);
  return m;
};

const seg = (o: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3) => {
  const d = b.clone().sub(a);
  const l = d.length();
  o.position.copy(a).add(b).multiplyScalar(0.5);
  o.scale.set(1, l, 1);
  o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
};

/** Braço em A: duas pernas do chassi (frente e trás) até o montante. */
const PERNAS = [-0.34, 0.26];

/** Altura da roda sobre a zebra (m) quando o centro dela está em `zc` (z da zebra em relação ao eixo). */
export function saltoNaZebra(zc: number) {
  const d = Math.abs(zc) - 0.6;
  if (d <= 0) return 0.05;
  if (d >= 0.183) return 0;
  return Math.max(0, 0.05 - (0.36 - Math.sqrt(0.1296 - d * d)));
}

export function criarSuspensao(p: Pintura = PADRAO) {
  const g = new THREE.Group();

  // bico / monocoque: casco de verdade, um pouco mais alto que o do carro para o mecanismo caber à vista
  const base = C(p.base), clara = C(p.clara), escura = C(p.escura), faixa = C(p.faixa);
  const ch = casco(
    [[-1.17, 0.045, 0.27, 0.18], [-0.95, 0.11, 0.37, 0.15], [-0.6, 0.22, 0.6, 0.11], [-0.25, 0.3, 0.77, 0.09], [0.3, 0.33, 0.8, 0.09], [0.75, 0.32, 0.77, 0.1], [0.98, 0.3, 0.72, 0.12]],
    (x, y) => (Math.abs(x) < 0.05 && y > 0.25 ? faixa : y < 0.2 ? escura : base.clone().lerp(clara, Math.max(0, Math.min(0.45, y - 0.4)))),
    0, 72, 120,
  );
  soltar(ch);
  const mc = ch.material as THREE.MeshStandardMaterial;
  mc.transparent = true;
  mc.depthWrite = false;
  mc.side = THREE.FrontSide;
  // contorno de raio-X: as bordas do casco continuam legíveis mesmo com a opacidade baixa que a cena pede
  mc.emissive = C("#0d1b3f");
  mc.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      "#include <dithering_fragment>",
      `#include <dithering_fragment>
      float borda = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 2.2);
      gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.45, 0.65, 1.0), borda * 0.85);
      gl_FragColor.a = clamp(gl_FragColor.a + 0.07 + borda * 0.6, 0.0, 1.0);`,
    );
  };
  mc.customProgramCacheKey = () => "chassi_raiox";
  ch.name = "chassi";
  ch.renderOrder = 2;
  g.add(ch);

  for (const nome of ["braco_sup", "braco_inf"]) for (let i = 0; i < 2; i++) barra(g, `${nome}_${i}`, 0.015, "#9aa5b8").userData.braco = nome;
  barra(g, "haste", 0.022, "#f4f6fa");
  barra(g, "balancim_a", 0.027, "#c9d1dc");
  barra(g, "balancim_b", 0.027, "#c9d1dc");
  barra(g, "balancim_c", 0.016, "#c9d1dc");
  barra(g, "amortecedor", 0.038, "#2f7fe0");
  barra(g, "amort_haste", 0.016, "#e6eaf0");
  barra(g, "mola", 0.03, "#20c5b5"); // barra de torção, no eixo do balancim
  for (const n of ["no_b", "no_a", "no_d", "no_f"]) bola(g, n, 0.032);
  bola(g, "no_p", 0.045);

  // mola helicoidal em volta do amortecedor (some junto dele)
  const pts = Array.from({ length: 161 }, (_, i) => {
    const t = i / 160;
    return V(0.062 * Math.cos(t * Math.PI * 14), t - 0.5, 0.062 * Math.sin(t * Math.PI * 14));
  });
  const helice = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 320, 0.008, 8), mat("#e7b93a", 0.6, 0.35));
  helice.name = "helice";
  g.add(helice);

  // montante, freio e roda com o pneu Pirelli
  const manga = new THREE.Group();
  manga.name = "manga";
  barra(manga, "montante", 0.034, "#2b2e36").scale.set(1, 0.5, 1);
  g.add(manga);
  const freio = freioDoCarro(1, true, 0.95, 0.36, 0);
  soltar(freio);
  freio.name = "freio";
  g.add(freio);
  const r = roda(0.95, 0, 0.36, 0.32);
  soltar(r);
  r.name = "roda";
  g.add(r);

  const zebra = new THREE.Group();
  zebra.name = "zebra";
  for (let i = 0; i < 6; i++) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.05, 0.2), new THREE.MeshStandardMaterial({ color: i % 2 ? "#f4f4f4" : "#d8262b", roughness: 0.6, transparent: true }));
    b.position.set(0, 0.025, -0.5 + i * 0.2);
    b.receiveShadow = true;
    zebra.add(b);
  }
  g.add(zebra);
  return g;
}

/** Posiciona o mecanismo: m 0 = push-rod, 1 = pull-rod; h = altura da roda; zc = z da zebra; giro = rolagem da roda (rad). */
export function moverSuspensao(g: THREE.Object3D, m: number, h: number, zc: number, giro: number) {
  const n = (x: string) => g.getObjectByName(x)!;
  const L = (a: number, b: number) => a + (b - a) * m;
  const r = n("roda");
  r.position.set(0.95, 0.36 + h, 0);
  r.rotation.set(-giro, 0, 0);
  n("freio").position.set(0.95, 0.36 + h, 0);
  n("manga").position.set(0.775, 0.36 + h, 0);
  for (const [nome, yd, yf] of [["braco_sup", 0.6, 0.57], ["braco_inf", 0.2, 0.15]] as const)
    PERNAS.forEach((z, i) => seg(n(`${nome}_${i}`), V(0.28, yd, z), V(0.78, yf + h, 0)));
  const P = V(0.12, L(0.66, 0.22), ZO);
  const B0 = V(0.77, L(0.18, 0.54), ZO);
  const B = B0.clone();
  B.y += h;
  const t0 = L(0.91, -0.91), fi = L(-2.48, 2.48);
  const A = (t: number) => V(P.x + 0.1 * Math.cos(t), P.y + 0.1 * Math.sin(t), ZO);
  const l0 = A(t0).distanceTo(B0);
  let t = t0;
  for (let i = 0; i < 8; i++) {
    const f = A(t).distanceTo(B) - l0;
    const d = (A(t + 0.0001).distanceTo(B) - A(t).distanceTo(B)) / 0.0001;
    if (Math.abs(d) > 0.000001) t -= f / d;
  }
  const a = A(t);
  const D = V(P.x + 0.085 * Math.cos(t + fi), P.y + 0.085 * Math.sin(t + fi), ZO);
  seg(n("haste"), B, a);
  seg(n("balancim_a"), P, a);
  seg(n("balancim_b"), P, D);
  seg(n("balancim_c"), a, D);
  const F = V(-0.27, L(0.575, 0.305), ZO);
  const u = D.clone().sub(F).normalize();
  const E = F.clone().add(u.clone().multiplyScalar(0.2));
  seg(n("amortecedor"), F, E);
  seg(n("amort_haste"), E, D);
  seg(n("helice"), F.clone().add(u.clone().multiplyScalar(0.03)), D.clone().sub(u.clone().multiplyScalar(0.02)));
  const mo = n("mola");
  mo.position.set(P.x, P.y, ZO + 0.16);
  mo.rotation.set(Math.PI / 2, t - t0, 0);
  mo.scale.set(1, 0.4, 1);
  n("no_b").position.copy(B);
  n("no_a").position.copy(a);
  n("no_d").position.copy(D);
  n("no_f").position.copy(F);
  n("no_p").position.copy(P);
  const z = n("zebra");
  z.position.set(0.95, 0, zc);
  z.visible = Math.abs(zc) < 1.15;
  return { B, A: a, P, D };
}
