// Spray e poeira como volume macio: poucas nuvens grandes e transparentes que nascem num ponto do caminho, crescem e somem.
// Nada de pontinho: cada uma tem metros de largura, borda esfumada e encosta no chão sem recorte.
import * as THREE from "three";

export type Tufo = { x: number; y: number; z: number; tam: number; alfa: number; chao: number; giro: number };
const MAX = 260;
export class Volume {
  malha: THREE.Mesh;
  private a: THREE.InstancedBufferAttribute; private b: THREE.InstancedBufferAttribute; private g: THREE.InstancedBufferGeometry;
  constructor(cor: string, sombra: string) {
    this.g = new THREE.InstancedBufferGeometry();
    this.g.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); this.g.setIndex([0, 1, 2, 0, 2, 3]);
    this.a = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4); this.b = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3), 3);
    this.g.setAttribute("onde", this.a); this.g.setAttribute("como", this.b);
    this.malha = new THREE.Mesh(this.g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
      uniforms: { cor: { value: new THREE.Color(cor) }, som: { value: new THREE.Color(sombra) } },
      vertexShader: `attribute vec4 onde; attribute vec3 como; varying vec2 q; varying float al, gi, yM, ch; void main(){ q = position.xy; al = como.x; ch = como.y; gi = como.z;
        vec4 v = viewMatrix * vec4(onde.xyz, 1.0); v.xy += position.xy * onde.w; yM = (vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]) * position.y * onde.w).y + onde.y; gl_Position = projectionMatrix * v; }`,
      fragmentShader: `varying vec2 q; varying float al, gi, yM, ch; uniform vec3 cor, som;
        float r2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(r2(i),r2(i+vec2(1,0)),f.x),mix(r2(i+vec2(0,1)),r2(i+vec2(1,1)),f.x),f.y);}
        void main(){ float l = length(q); if (l > 1.0) discard; vec2 w = mat2(cos(gi), -sin(gi), sin(gi), cos(gi)) * q;
          float n = vn(w * 1.7 + gi * 7.0) * 0.65 + vn(w * 3.6 - gi * 3.0) * 0.35; float m = 1.0 - smoothstep(0.0, 1.0, l + (n - 0.5) * 0.55); m *= m * (3.0 - 2.0 * m) * 0.5 + 0.5;
          float a = al * m * smoothstep(-0.05, 0.7, yM - ch); gl_FragColor = vec4(mix(som, cor, clamp(0.45 + q.y * 0.4 + (n - 0.5) * 0.5, 0.0, 1.0)), a); }`,
    }));
    this.malha.frustumCulled = false; this.malha.renderOrder = 20; this.por([]);
  }
  por(l: Tufo[], cam?: THREE.Vector3) {
    if (cam) l.sort((p, q) => (q.x - cam.x) ** 2 + (q.z - cam.z) ** 2 - (p.x - cam.x) ** 2 - (p.z - cam.z) ** 2);
    const n = Math.min(MAX, l.length);
    for (let i = 0; i < n; i++) { const t = l[i]; this.a.setXYZW(i, t.x, t.y, t.z, t.tam); this.b.setXYZ(i, t.alfa, t.chao, t.giro); }
    this.a.needsUpdate = this.b.needsUpdate = true; this.g.instanceCount = n; this.malha.visible = n > 0;
  }
}
const ac = (i: number, k: number) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
/** Rastro deixado no caminho `onde(t)`: um tufo a cada `dt` s, com vida `vida`; `de`/`ate` = quando solta. */
export function rastro(t: number, onde: (t: number) => { p: THREE.Vector3; chao: number; dir: THREE.Vector3; v: number }, o: { dt: number; vida: number; tam: [number, number]; alfa: number; sobe: number; abre: number; arrasta: number; de?: number; ate?: number; id?: number }): Tufo[] {
  const l: Tufo[] = [], n1 = Math.floor(t / o.dt);
  for (let i = n1; i * o.dt > t - o.vida; i--) {
    const t0 = i * o.dt; if ((o.de !== undefined && t0 < o.de) || (o.ate !== undefined && t0 > o.ate)) continue;
    const a = t - t0, k = a / o.vida, q = onde(t0), h = i + (o.id ?? 0) * 997, freio = (1 - Math.exp(-a * 3)) / 3;
    l.push({ x: q.p.x + q.dir.x * q.v * o.arrasta * freio + (ac(h, 1) - 0.5) * o.abre * (0.4 + a), y: q.p.y + 0.2 + o.sobe * (1 - Math.exp(-a * 1.6)) * (0.6 + 0.8 * ac(h, 2)), z: q.p.z + q.dir.z * q.v * o.arrasta * freio + (ac(h, 3) - 0.5) * o.abre * (0.4 + a),
      tam: (o.tam[0] + (o.tam[1] - o.tam[0]) * Math.pow(k, 0.6)) * (0.8 + 0.4 * ac(h, 4)), alfa: o.alfa * Math.min(1, a / 0.07) * Math.pow(1 - k, 1.4), chao: q.chao, giro: ac(h, 5) * 6.28 + a * 0.25 });
  }
  return l;
}

/** Gotas em volta da câmera: riscos finos presos ao mundo (não andam com a lente), só onde chove (a mesma zona do asfalto molhado). */
export class Gotas {
  malha: THREE.Mesh; u = { t: { value: 0 }, olho: { value: new THREE.Vector3() }, vento: { value: new THREE.Vector3(0, 0, 0) }, forca: { value: 0 } };
  constructor(chuva: { value: THREE.Vector4 }, zona: string, n = 2600) {
    const g = new THREE.InstancedBufferGeometry(), a = new Float32Array(n * 3); g.setAttribute("position", new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    for (let i = 0; i < n * 3; i++) a[i] = ac(i, 3); g.setAttribute("onde", new THREE.InstancedBufferAttribute(a, 3)); g.instanceCount = n;
    this.malha = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { ...this.u, chuva },
      vertexShader: `attribute vec3 onde; uniform float t, forca; uniform vec3 olho, vento; uniform vec4 chuva; varying float al; ${zona}
        void main(){ vec3 cx = vec3(26.0, 15.0, 26.0); vec3 p = onde * cx; p.y -= t * (11.0 + 3.0 * onde.x); p += olho * 0.82; /* acompanham em parte a câmera: a risca não se desmancha no borrão */ p = mod(p - olho + cx * 0.5, cx) - cx * 0.5 + olho;
          vec3 dir = normalize(vec3(0.0, 1.0, 0.0) + vento), v = normalize(p - olho), l = normalize(cross(dir, v)); float d = distance(p, olho); vec3 q = p + dir * position.y * 0.55 + l * position.x * (0.0045 + 0.0009 * d);
          al = zona(p.xz) * forca * smoothstep(0.8, 2.6, d) * smoothstep(13.0, 8.0, d) * (0.4 + 0.6 * position.y); gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.0); }`,
      fragmentShader: "varying float al; void main(){ if (al < 0.01) discard; gl_FragColor = vec4(0.82, 0.90, 1.0, al * 0.62); }" }));
    this.malha.frustumCulled = false; this.malha.renderOrder = 21; this.malha.visible = false;
  }
}
