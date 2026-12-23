// A prancheta do projetista: papel com quadrícula, régua, compasso e o traçado de Suzuka nascendo na ponta do lápis. O desenho
// está na MESMA projeção do circuito 3D visto de cima, para a fusão cair linha sobre linha.
import * as THREE from "three";
import type { Dados } from "./dados";

export const ESC = 0.00052, CENTRO = new THREE.Vector3(-80, 0, 10); // metros de papel por metro de pista; centro do traçado
export type Prancheta = { cena: THREE.Scene; prog: { value: number }; lapis: THREE.Group; ponta: (k: number) => THREE.Vector3; luz: THREE.SpotLight; quente: { value: number } };
const Y = 0.004;
/** mundo (x, z) → papel: -x do mundo (oeste) fica no alto da folha. */
export const noPapel = (x: number, z: number) => new THREE.Vector3(-(z - CENTRO.z) * ESC, Y, (x - CENTRO.x) * ESC);

function folha() {
  const c = document.createElement("canvas"); c.width = 1536; c.height = 2560; const x = c.getContext("2d")!;
  x.fillStyle = "#efe6cf"; x.fillRect(0, 0, 1536, 2560);
  const g = x.createRadialGradient(768, 1280, 300, 768, 1280, 1700); g.addColorStop(0, "rgba(255,252,238,.8)"); g.addColorStop(1, "rgba(190,164,118,.35)"); x.fillStyle = g; x.fillRect(0, 0, 1536, 2560);
  for (let i = 0; i <= 1536; i += 32) { x.strokeStyle = i % 160 ? "rgba(70,120,150,.13)" : "rgba(70,120,150,.30)"; x.lineWidth = i % 160 ? 1.5 : 2.5; x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 2560); x.stroke(); }
  for (let i = 0; i <= 2560; i += 32) { x.strokeStyle = i % 160 ? "rgba(70,120,150,.13)" : "rgba(70,120,150,.30)"; x.lineWidth = i % 160 ? 1.5 : 2.5; x.beginPath(); x.moveTo(0, i); x.lineTo(1536, i); x.stroke(); }
  x.strokeStyle = "rgba(50,60,75,.75)"; x.lineWidth = 5; x.strokeRect(56, 56, 1424, 2448); x.lineWidth = 2; x.strokeRect(70, 70, 1396, 2420);
  // carimbo da folha, só linhas (sem nomes nem números inventados), e a palavra SUZUKA
  x.lineWidth = 3; x.strokeRect(900, 2270, 566, 220); for (const y of [2350, 2420]) { x.beginPath(); x.moveTo(900, y); x.lineTo(1466, y); x.stroke(); }
  x.fillStyle = "rgba(50,60,75,.85)"; x.font = "700 58px 'Segoe UI', sans-serif"; x.fillText("SUZUKA", 925, 2331);
  // curvas de nível a lápis
  x.strokeStyle = "rgba(90,95,100,.20)"; x.lineWidth = 2.5;
  for (let k = 0; k < 9; k++) { x.beginPath(); for (let a = 0; a <= 64; a++) { const t = (a / 64) * Math.PI * 2, r = 150 + k * 62 + 34 * Math.sin(t * 3 + k * 0.7) + 22 * Math.cos(t * 5 - k); const u = 1130 + Math.cos(t) * r * 0.9, v = 620 + Math.sin(t) * r * 1.2; a ? x.lineTo(u, v) : x.moveTo(u, v); } x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16;
  return t;
}
function madeira() {
  const c = document.createElement("canvas"); c.width = c.height = 1024; const x = c.getContext("2d")!; x.fillStyle = "#8a5f3a"; x.fillRect(0, 0, 1024, 1024);
  for (let k = 0; k < 420; k++) { const y = (k * 137.5) % 1024; x.strokeStyle = `rgba(${k % 2 ? "60,34,16" : "196,146,96"},${0.05 + (k % 7) * 0.018})`; x.lineWidth = 1 + (k % 5); x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(340, y + 14 * Math.sin(k), 680, y - 12 * Math.cos(k), 1024, y); x.stroke(); }
  for (let k = 1; k < 5; k++) { x.fillStyle = "rgba(40,22,10,.5)"; x.fillRect(0, k * 205, 1024, 4); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2); t.anisotropy = 16; return t;
}

export function montarPrancheta(d: Dados): Prancheta {
  const cena = new THREE.Scene(); cena.background = new THREE.Color("#2b2118");
  const mesa = new THREE.Mesh(new THREE.PlaneGeometry(5, 5).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: madeira(), roughness: 0.55 })); mesa.position.y = -0.03; mesa.receiveShadow = true;
  const papel = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.003, 1.43), new THREE.MeshStandardMaterial({ map: folha(), roughness: 0.95 })); papel.receiveShadow = true; papel.castShadow = true;
  const tabua = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.028, 1.62), new THREE.MeshStandardMaterial({ color: "#c79a66", roughness: 0.7 })); tabua.position.y = -0.016; tabua.receiveShadow = tabua.castShadow = true;
  cena.add(mesa, tabua, papel);
  // traçado: fita de grafite que segue `prog`; por baixo, a linha de construção fina
  const N = 1500, prog = { value: 0 }, quente = { value: 0 };
  const eixo = Array.from({ length: N + 1 }, (_, i) => { const q = d.naLinha((i / N) * d.volta); return noPapel(q.x, q.z); });
  const risco = (meia: number, cor: string, alfa: number, y: number, off: number) => {
    const p: number[] = [], m: number[] = [], ix: number[] = [];
    eixo.forEach((q, i) => { const a = eixo[(i + 1) % N], b = eixo[(i - 1 + N) % N], tx = a.x - b.x, tz = a.z - b.z, L = Math.hypot(tx, tz) || 1; for (const s of [-1, 1]) { const o = off + s * meia; p.push(q.x - (tz / L) * o, y, q.z + (tx / L) * o); m.push(i / N, s); } if (i) { const k = i * 2; ix.push(k - 2, k, k - 1, k - 1, k, k + 1); } });
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("m", new THREE.Float32BufferAttribute(m, 2)); g.setIndex(ix);
    const o = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, uniforms: { k: prog, q: quente, cor: { value: new THREE.Color(cor) }, al: { value: alfa } },
      vertexShader: "attribute vec2 m; varying vec2 u; varying vec3 w; void main(){ u = m; w = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: "varying vec2 u; varying vec3 w; uniform float k, q, al; uniform vec3 cor; float r(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} void main(){ if (u.x > k) discard; float g = r(floor(w.xz * 1500.0)); float b = smoothstep(1.0, 0.55, abs(u.y)); gl_FragColor = vec4(mix(cor, vec3(1.35, 0.86, 0.10), q), al * b * mix(0.72 + 0.28 * g, 1.0, q)); }" }));
    o.frustumCulled = false; cena.add(o);
  };
  risco(0.0042, "#1d222b", 0.95, Y, 0); risco(0.0009, "#2a3340", 0.55, Y, 0.0085); risco(0.0009, "#2a3340", 0.55, Y, -0.0085);
  // objetos do desenhista (na borda, fora do traçado)
  const m = (cor: string, r = 0.5, me = 0) => new THREE.MeshStandardMaterial({ color: cor, roughness: r, metalness: me });
  const por = (g: THREE.BufferGeometry, mt: THREE.Material, x: number, y: number, z: number, ry = 0) => { const o = new THREE.Mesh(g, mt); o.position.set(x, y, z); o.rotation.y = ry; o.castShadow = o.receiveShadow = true; cena.add(o); return o; };
  por(new THREE.BoxGeometry(1.0, 0.006, 0.05), m("#d9b06f"), 0.02, 0.006, 0.665); por(new THREE.BoxGeometry(0.05, 0.012, 0.26), m("#b98a4b"), -0.5, 0.008, 0.665);
  { const f = new THREE.Shape(); f.moveTo(0, 0); f.lineTo(0.3, 0); f.lineTo(0, 0.17); f.closePath(); const h = new THREE.Path(); h.moveTo(0.04, 0.03); h.lineTo(0.18, 0.03); h.lineTo(0.04, 0.11); h.closePath(); f.holes.push(h); const o = por(new THREE.ExtrudeGeometry(f, { depth: 0.004, bevelEnabled: false }).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: "#e9b75c", roughness: 0.2, transparent: true, opacity: 0.55 }), 0.12, 0.004, 0.6, 0.12); o.receiveShadow = false; }
  { const g = new THREE.Group(); for (const s of [-1, 1]) { const o = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.0015, 0.19, 10).translate(0, -0.095, 0), m("#c9ced6", 0.25, 0.8)); o.rotation.z = s * 0.2; o.castShadow = true; g.add(o); } const c = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.03, 14), m("#c9ced6", 0.25, 0.8)); c.position.y = 0.012; g.add(c); g.rotation.set(-Math.PI / 2 + 0.06, 0, 0.7); g.position.set(-0.34, 0.012, 0.47); cena.add(g); }
  por(new THREE.CylinderGeometry(0.042, 0.036, 0.085, 28, 1, true), m("#f2efe6", 0.35), 0.62, 0.012, -0.42).material.side = THREE.DoubleSide; por(new THREE.CylinderGeometry(0.04, 0.04, 0.004, 28), m("#3a2114", 0.15), 0.62, 0.04, -0.42); por(new THREE.TorusGeometry(0.024, 0.006, 10, 20), m("#f2efe6", 0.35), 0.67, 0.012, -0.42);
  por(new THREE.CylinderGeometry(0.02, 0.02, 1.0, 18).rotateX(Math.PI / 2), m("#f0e7d2", 0.9), -0.62, 0.0, -0.1, 0.03); por(new THREE.CylinderGeometry(0.018, 0.018, 0.9, 18).rotateX(Math.PI / 2), m("#dfe6ea", 0.9), -0.67, 0.0, -0.05, -0.04);
  por(new THREE.BoxGeometry(0.05, 0.016, 0.028), m("#d98f86", 0.9), 0.36, 0.01, 0.42, 0.5);
  // lápis amarelo: a ponta é a origem
  const lapis = new THREE.Group();
  for (const [g, c] of [[new THREE.ConeGeometry(0.0012, 0.006, 8).rotateX(Math.PI).translate(0, 0.003, 0), "#1d222b"], [new THREE.ConeGeometry(0.0058, 0.022, 6).rotateX(Math.PI).translate(0, 0.0155, 0), "#e6c69a"], [new THREE.CylinderGeometry(0.0058, 0.0058, 0.16, 6).translate(0, 0.1065, 0), "#f2b51e"], [new THREE.CylinderGeometry(0.006, 0.006, 0.012, 12).translate(0, 0.1925, 0), "#b9c0ca"], [new THREE.CylinderGeometry(0.0055, 0.0055, 0.014, 12).translate(0, 0.2055, 0), "#d9776d"]] as [THREE.BufferGeometry, string][]) { const o = new THREE.Mesh(g, m(c, 0.45)); o.castShadow = true; lapis.add(o); }
  lapis.scale.setScalar(1.7); cena.add(lapis);
  cena.add(new THREE.HemisphereLight("#cfe0f4", "#6b4a2c", 1.15));
  const luz = new THREE.SpotLight("#ffd9a0", 26, 0, 0.75, 0.55, 2); luz.position.set(-1.0, 1.9, 0.55); luz.target.position.set(0.05, 0, 0.05); luz.castShadow = true; luz.shadow.mapSize.set(2048, 2048); luz.shadow.radius = 5; luz.shadow.bias = -0.0004; luz.shadow.camera.near = 0.3; cena.add(luz, luz.target);
  const ponta = (k: number) => { const u = Math.max(0, Math.min(1, k)) * N, i = Math.min(N - 1, Math.floor(u)); return eixo[i].clone().lerp(eixo[i + 1], u - i); };
  return { cena, prog, lapis, ponta, luz, quente };
}
