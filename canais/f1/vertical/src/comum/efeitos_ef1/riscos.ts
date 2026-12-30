// Riscos desenhados (gota de spray, chuva, faísca): traço curto com cabeça cheia e cauda que afina, sempre virado para a câmera.
// Serve de base para spray.ts e faiscas.ts. Quem chama entrega a lista do instante; nada fica guardado de um quadro para o outro.
import * as THREE from "three";

/** Cabeça e cauda no mundo, largura em metros, cor linear e opacidade. */
export type Risco = { x: number; y: number; z: number; cx: number; cy: number; cz: number; larg: number; r: number; g: number; b: number; alfa: number };
export const ac = (i: number, k: number) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

export class Riscos {
  malha: THREE.Mesh;
  private g = new THREE.InstancedBufferGeometry(); private at: THREE.InstancedBufferAttribute[];
  /** `luz` = soma na imagem (faísca); sem ela, cobre (água). */
  constructor(private max: number, luz = false, ordem = 21, /** borda azulada, de desenho */ contorno = false) {
    this.g.setAttribute("position", new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); this.g.setIndex([0, 1, 2, 0, 2, 3]);
    this.at = ["cab", "cau", "tom"].map((n, i) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(max * (i === 1 ? 3 : 4)), i === 1 ? 3 : 4).setUsage(THREE.DynamicDrawUsage); this.g.setAttribute(n, a); return a; });
    this.malha = new THREE.Mesh(this.g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: luz ? THREE.OneFactor : THREE.OneMinusSrcAlphaFactor,
      blendSrcAlpha: luz ? THREE.ZeroFactor : THREE.OneFactor, blendDstAlpha: luz ? THREE.OneFactor : THREE.OneMinusSrcAlphaFactor, // o alfa do quadro diz ao asfalto molhado o que está na frente dele
      vertexShader: `attribute vec4 cab, tom; attribute vec3 cau; varying vec2 q; varying vec4 vT; void main() {
        vec4 a = viewMatrix * vec4(cab.xyz, 1.0), b = viewMatrix * vec4(cau, 1.0); q = position.xy; vT = tom;
        if (a.z > -0.35 || b.z > -0.35) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
        vec2 d = a.xy / -a.z - b.xy / -b.z; float l = length(d); d = l > 1e-5 ? d / l : vec2(0.0, 1.0);
        float px = -a.z / (projectionMatrix[1][1] * 960.0), w = max(cab.w, px * 0.9); vT.a *= min(1.0, cab.w / (px * 0.9)); // nunca mais fino que ~2 pixels: não cintila
        vec4 v = mix(b, a, position.y); v.xy += vec2(-d.y, d.x) * position.x * w + d * (position.y * 2.0 - 1.0) * w; gl_Position = projectionMatrix * v; }`,
      fragmentShader: `varying vec2 q; varying vec4 vT; void main() { float larg = mix(0.12, 1.0, smoothstep(0.0, 0.85, q.y)) * sqrt(max(0.0, 1.0 - pow(max(0.0, (q.y - 0.85) / 0.15), 2.0)));
        float f = fwidth(q.x) + 0.04, m = 1.0 - smoothstep(larg - f, larg + f, abs(q.x)); vec3 c = vT.rgb;${contorno ? ' c *= mix(vec3(1.0), vec3(0.50, 0.62, 0.76), smoothstep(larg * 0.45, larg * 0.62, abs(q.x)) * (1.0 - smoothstep(0.25, 0.5, fwidth(q.x))));' : ''}
        gl_FragColor = vec4(c, vT.a * m * smoothstep(0.0, 0.45, q.y)); }`,
    }));
    this.malha.frustumCulled = false; this.malha.renderOrder = ordem; this.por([]);
  }
  por(l: Risco[]) {
    const n = Math.min(this.max, l.length), [a, b, c] = this.at;
    for (let i = 0; i < n; i++) { const t = l[i]; a.setXYZW(i, t.x, t.y, t.z, t.larg); b.setXYZ(i, t.cx, t.cy, t.cz); c.setXYZW(i, t.r, t.g, t.b, t.alfa); }
    for (const x of this.at) x.needsUpdate = true; this.g.instanceCount = n; this.malha.visible = n > 0;
  }
}

/** Onde o carro estava no instante t: metro da volta, lado e velocidade. Tem de responder também a instantes um pouco antes da cena. */
export type Trilho = (t: number) => { s: number; d: number; v: number };
export type Chao = { em: (s: number, d: number) => THREE.Vector3; naLinha: (s: number) => { tx: number; tz: number } };
