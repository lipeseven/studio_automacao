// Disco de freio em brasa no carro EF1 (nosso ou rival), visto pelos vãos da roda. A cor por temperatura é a de comum/codigo3d/freio.ts.
//   const brasa = new BrasaEF1(car);          // uma vez, com o carro pronto; nasce apagado
//   const graus = calorDoFreio((t) => v, 0, 22);   // temperatura do disco a partir da velocidade do carro
//   brasa.por(graus(t), v);                   // a cada subquadro; brasa.por(0) apaga
import * as THREE from "three";
import { corDoCalor } from "../../../../comum/codigo3d/freio";

export class BrasaEF1 {
  private u = { cor: { value: new THREE.Color() }, forca: { value: 0 }, borra: { value: 0 } }; private pecas: { o: THREE.Object3D; peso: number }[] = []; /** centro dos discos dianteiros, para o reflexo no chão */ rodas: THREE.Object3D[] = [];
  forca = 0; cor = this.u.cor.value;
  constructor(car: THREE.Object3D) {
    const anel = new THREE.RingGeometry(0.082, 0.200, 72, 1), halo = new THREE.PlaneGeometry(1, 1);
    const mat = (peso: number, h: boolean) => new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: h ? THREE.OneFactor : THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
      uniforms: { ...this.u, peso: { value: peso } }, vertexShader: "varying vec2 q; void main() { q = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: h ? "varying vec2 q; uniform vec3 cor; uniform float forca, peso; void main() { float l = length(q) * 2.0; gl_FragColor = vec4(cor * forca, peso * 0.30 * pow(max(0.0, 1.0 - l), 2.2) * min(1.0, forca)); }"
        : `varying vec2 q; uniform vec3 cor; uniform float forca, peso, borra; void main() { float r = length(q), a = atan(q.y, q.x), x = (r - 0.082) / 0.118;
          float raio = smoothstep(0.10, 0.16, abs(fract(a * 10.0 / 6.2831853) - 0.5)); raio = mix(raio, 0.42 + 0.58 * raio, borra); // os raios da roda passam na frente; girando, viram um véu
          float furo = 1.0 - 0.45 * smoothstep(0.35, 0.2, length(vec2(fract(a * 36.0 / 6.2831853 + step(0.5, fract(x * 2.0)) * 0.5) - 0.5, fract(x * 4.0) - 0.5))) * (1.0 - borra);
          float quente = smoothstep(0.0, 0.25, x) * (1.0 - smoothstep(0.84, 1.0, x)); vec3 c = mix(cor, cor * vec3(1.15, 1.7, 2.2) + vec3(0.12, 0.05, 0.0), smoothstep(0.2, 0.55, x) * (1.0 - smoothstep(0.62, 0.95, x)) * 0.75) * mix(0.45, 1.0, smoothstep(0.0, 0.35, x)) * forca * 1.7 * furo;
          gl_FragColor = vec4(c, quente * raio * peso * clamp(forca * 1.5, 0.0, 1.0)); }`,
    });
    for (const n of ["de", "dd", "te", "td"]) {
      const raiz = car.getObjectByName("giro_" + n); // gira com a roda: os raios da brasa são os dela
      if (!raiz) { console.error("BrasaEF1: roda não encontrada: " + n); continue; }
      const lado = n[1] === "e" ? -1 : 1, frente = n[0] === "d", peso = frente ? 1 : 0.45, fora = frente ? 0.1245 : 0.1605;
      for (const [x, h] of [[lado * fora, false], [-lado * 0.09, false], [lado * (fora + 0.05), true]] as const) {
        const m = new THREE.Mesh(h ? halo : anel, mat(peso, h)); m.rotation.y = Math.PI / 2; m.position.x = x; m.renderOrder = h ? 19 : 18; m.frustumCulled = false; if (h) m.scale.setScalar(1.05); m.visible = false; raiz.add(m); this.pecas.push({ o: m, peso });
      }
      if (frente) this.rodas.push(raiz);
    }
  }
  por(graus: number, v = 60) {
    const { cor, forca } = corDoCalor(graus); this.u.cor.value.copy(cor); this.u.forca.value = this.forca = forca; this.u.borra.value = Math.max(0, Math.min(1, (Math.abs(v) - 8) / 30));
    for (const p of this.pecas) p.o.visible = forca > 0.01;
  }
}

/** Temperatura (°C) do disco ao longo da cena, só pela velocidade: esquenta com a potência da freada e esfria no vento. */
export function calorDoFreio(v: (t: number) => number, de: number, ate: number, o: { base?: number; pico?: number } = {}) {
  const h = 1 / 120, n = Math.ceil((ate - de) / h) + 2, base = o.base ?? 360, T = new Float64Array(n); let q = 0, topo = 1e-6;
  for (let i = 0; i < n; i++) { const t = de + i * h, a = Math.max(0, (v(t - 0.02) - v(t + 0.02)) / 0.04 - 4); q += (a * v(t) * 0.02 - q * 0.42) * h; T[i] = q; topo = Math.max(topo, q); }
  const pico = o.pico ?? 940; return (t: number) => { const u = Math.max(0, Math.min(n - 1.001, (t - de) / h)), i = Math.floor(u); return base + (pico - base) * ((T[i] + (T[i + 1] - T[i]) * (u - i)) / topo); };
}
