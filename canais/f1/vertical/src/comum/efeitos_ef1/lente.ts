// Gotas na lente: algumas paradas, outras escorrendo com rastro. A gota mostra a cena de cabeça para baixo, com contorno e brilho
// de desenho. O meio do quadro, onde fica o carro, recebe poucas.
//   const lente = new LenteEF1(1080, 1920); rev.comp.addPass(lente.pass);   // por último, depois da cor final
//   lente.por(t, 0 a 1);   // uma vez por quadro; 0 = passo desligado, imagem intocada
import * as THREE from "three";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { ac } from "./riscos";

const PARADAS = 34, DESCEM = 10, N = PARADAS + DESCEM;
export class LenteEF1 {
  pass: ShaderPass; private g = Array.from({ length: N }, () => new THREE.Vector4()); private r = Array.from({ length: N }, () => new THREE.Vector4());
  constructor(private L = 1080, private A = 1920) {
    this.pass = new ShaderPass({
      uniforms: { tDiffuse: { value: null }, gota: { value: this.g }, rasto: { value: this.r }, tela: { value: new THREE.Vector2(L, A) } }, vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
      fragmentShader: `varying vec2 vUv; uniform sampler2D tDiffuse; uniform vec4 gota[${N}], rasto[${N}]; uniform vec2 tela;
        void main() { vec2 p = vUv * tela; vec3 c = texture2D(tDiffuse, vUv).rgb; float cob = 0.0; vec3 cg = c; float rastro = 0.0; vec2 desv = vec2(0.0);
          for (int i = 0; i < ${N}; i++) { vec4 g = gota[i]; if (g.z < 0.5) continue; vec2 d = p - g.xy; float R = g.z;
            float cp = rasto[i].x; if (cp > 1.0 && abs(d.x) < R * 1.6 && d.y > 0.0 && d.y < cp) { // rastro: fio de água acima da gota, que afina e quebra em bolinhas
              float u = d.y / cp, w = R * mix(0.62, 0.14, u), x = d.x - sin(p.y * 0.021 + g.w) * R * 0.22, m = (1.0 - smoothstep(w - 1.5, w + 1.5, abs(x))) * (1.0 - smoothstep(0.55, 1.0, u)); if (m > rastro) { rastro = m; desv = vec2(x / w, 0.0); } }
            if (abs(d.x) > R * 1.5 || abs(d.y) > R * 1.9) continue;
            vec2 e = d / R; e.y /= e.y > 0.0 ? 1.0 + rasto[i].y : 1.0; e.x *= 1.0 + 0.30 * rasto[i].y * max(0.0, e.y); // escorrendo, a gota estica para cima
            float a = atan(e.y, e.x), bor = 1.0 + 0.055 * sin(a * 2.0 + g.w) + 0.035 * sin(a * 3.0 + g.w * 2.3), l = length(e) / bor, f = 1.6 / R, m = 1.0 - smoothstep(1.0 - f, 1.0 + f, l); if (m <= cob) continue;
            vec2 alvo = (g.xy - e * (150.0 + R * 5.0) * (0.35 + 0.65 * l * l)) / tela; vec3 v = texture2D(tDiffuse, clamp(alvo, 0.002, 0.998)).rgb;
            v = v * 1.06 + 0.035; v *= 1.0 - 0.52 * smoothstep(0.74, 0.98, l) * smoothstep(-0.35, 0.75, e.y); // contorno escuro em cima
            v += 0.30 * smoothstep(0.66, 0.84, l) * (1.0 - smoothstep(0.88, 0.97, l)) * smoothstep(0.35, 0.95, -e.y); // meia-lua clara embaixo
            v = mix(v, vec3(1.0), 0.88 * (1.0 - smoothstep(0.13, 0.13 + 2.5 * f, length((e - vec2(-0.34, 0.40)) * vec2(1.0, 1.35))))); cob = m; cg = v; }
          if (rastro > 0.0) { vec3 v = texture2D(tDiffuse, clamp(vUv - desv * 26.0 / tela, 0.002, 0.998)).rgb; v = v * (1.0 - 0.22 * smoothstep(0.55, 1.0, desv.x)) + 0.13 * smoothstep(0.45, 0.95, -desv.x) + 0.02; c = mix(c, v, rastro); }
          gl_FragColor = vec4(mix(c, cg, cob), 1.0); }`,
    }); this.g = this.pass.uniforms.gota.value; this.r = this.pass.uniforms.rasto.value; this.pass.enabled = false;
  }
  por(t: number, k: number) {
    this.pass.enabled = k > 0.001; const { L, A } = this;
    for (let i = 0; i < N; i++) {
      const desce = i >= PARADAS, j = desce ? i - PARADAS : i, n = desce ? DESCEM : PARADAS, liga = Math.max(0, Math.min(1, k * n - j)), P = desce ? 1.9 + 1.7 * ac(i, 1) : 2.2 + 3.4 * ac(i, 1), w = t / P + ac(i, 2), c = Math.floor(w), u = w - c, h = i * 57 + c * 13, q = Math.min(1, (u * P) / 0.09), mola = q < 1 ? q * (1.6 - 0.6 * q) : 1;
      if (desce) { // anda e para, anda e para, até sair por baixo
        const x0 = ac(h, 3) < 0.5 ? 0.04 + 0.25 * ac(h, 4) : 0.71 + 0.25 * ac(h, 4), y0 = 0.55 + 0.45 * ac(h, 5), pr = Math.max(0, u - 0.10) / 0.90, ps = pr + 0.053 * Math.sin(pr * Math.PI * 2 * 3 + Math.PI), anda = (y0 + 0.08) * Math.pow(Math.max(0, ps), 1.25), R = (13 + 15 * ac(h, 6)) * mola * liga;
        const vel = Math.max(0, 1 - Math.cos(pr * Math.PI * 6)) * 0.45; this.g[i].set((x0 + 0.012 * Math.sin(anda * 13 + h)) * L, (y0 - anda) * A, R, h % 6.28); this.r[i].set(Math.min(anda * A, 330) * liga, 0.25 + 0.75 * Math.min(1, vel), 0, 0);
      } else {
        let x = ac(h, 3), y = ac(h, 4); const dx = (x - 0.5) / 0.30, dy = (y - 0.42) / 0.20, l = Math.hypot(dx, dy) || 1; if (l < 1) { x = 0.5 + (dx / l) * 0.30 * (1 + 0.5 * ac(h, 7)); y = 0.42 + (dy / l) * 0.20 * (1 + 0.6 * ac(h, 8)); }
        const seca = 1 - Math.pow(Math.max(0, (u - 0.86) / 0.14), 2), R = (5 + 24 * Math.pow(ac(h, 5), 2.4)) * mola * seca * liga; this.g[i].set(x * L, y * A, R, h % 6.28); this.r[i].set(0, 0.08, 0, 0);
      }
    }
  }
}
