// Spray de água atrás dos pneus e chuva caindo, no traço do vertical: leque de fios de água, gotas riscadas e respingo
// pontilhado de contorno marcado, com vãos por onde se veem os carros de trás (nada de fumaça).
//   const spray = new SprayEF1(); cena.add(spray.grupo);                         // desligado até alguém chamar `por`
//   spray.por(t, [{ trilho, forca: 1 }], { chao: dados, cam: cam.position, vCam });  // a cada subquadro
//   spray.por(t, [], ...) ou spray.desligar()                                    // nada na tela
// `forca` por carro: 1 = cheio; na câmera colada atrás do nosso carro use uns 0,5, senão a água tapa o carro.
import * as THREE from "three";
import { Riscos, ac, type Chao, type Risco, type Trilho } from "./riscos";

type Nuvem = { x: number; y: number; z: number; tam: number; alfa: number; chao: number; giro: number };
const MAX = 1100;
export type CarroNaAgua = { trilho: Trilho; forca?: number; id?: number };
export type OpcoesSpray = { chao: Chao; cam: THREE.Vector3; /** velocidade da câmera (m/s): inclina os riscos */ vCam?: THREE.Vector3; /** 0 a 1: chuva caindo em volta da câmera */ chuva?: number; /** eixos do carro, do centro para a frente e para trás */ eixos?: [number, number]; bitola?: number };

export class SprayEF1 {
  grupo = new THREE.Group(); private gotas = new Riscos(5200, false, 22, true); private g = new THREE.InstancedBufferGeometry(); private a: THREE.InstancedBufferAttribute; private b: THREE.InstancedBufferAttribute; private nuvem: THREE.Mesh;
  constructor(claro = "#e9eff4", escuro = "#8699aa") {
    this.g.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); this.g.setIndex([0, 1, 2, 0, 2, 3]);
    this.a = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4); this.b = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3), 3); this.g.setAttribute("onde", this.a); this.g.setAttribute("como", this.b);
    this.nuvem = new THREE.Mesh(this.g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
      uniforms: { claro: { value: new THREE.Color(claro) }, escuro: { value: new THREE.Color(escuro) } },
      vertexShader: `attribute vec4 onde; attribute vec3 como; varying vec2 q; varying float al, gi, yM, ch; void main(){ q = position.xy; al = como.x; ch = como.y; gi = como.z;
        vec4 v = viewMatrix * vec4(onde.xyz, 1.0); al *= smoothstep(1.2, 4.5, -v.z); v.xy += position.xy * onde.w; yM = (vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]) * position.y * onde.w).y + onde.y; gl_Position = projectionMatrix * v; }`,
      // respingo: bolinhas cheias em duas escalas sobre um véu quase transparente; longe, onde a bolinha some, fica só o véu
      fragmentShader: `varying vec2 q; varying float al, gi, yM, ch; uniform vec3 claro, escuro;
        float r2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(r2(i),r2(i+vec2(1,0)),f.x),mix(r2(i+vec2(0,1)),r2(i+vec2(1,1)),f.x),f.y);}
        vec2 bolha(vec2 p, float lim) { vec2 i = floor(p), f = fract(p) - 0.5; float h = r2(i), R = 0.14 + 0.30 * r2(i + 7.7); vec2 c = (vec2(r2(i + 3.1), r2(i + 5.3)) - 0.5) * (0.9 - 2.0 * R); float d = length(f - c), e = fwidth(p.x) + 0.02;
          float m = step(h, lim) * (1.0 - smoothstep(R - e, R + e, d)); return vec2(m, m * smoothstep(R * 0.50 - e, R * 0.50 + e, d)); } // cobertura e borda
        void main(){ float l = length(q); if (l > 1.0) discard; vec2 w = mat2(cos(gi), -sin(gi), sin(gi), cos(gi)) * q; float n = vn(w * 2.1 + gi * 7.0) - 0.5, cheio = 1.0 - l - n * 0.55;
          vec2 a1 = bolha(w * 4.2 + gi * 11.0, smoothstep(0.02, 0.62, cheio) * 0.85), a2 = bolha(w * 9.0 - gi * 5.0, smoothstep(-0.02, 0.50, cheio) * 0.80); float pequeno = smoothstep(0.10, 0.30, fwidth(w.x) * 9.0);
          float veu = 0.13 * smoothstep(0.0, 0.55, cheio), gota = max(a1.x * 0.80, a2.x * 0.66 * (1.0 - pequeno)), a = al * max(veu + pequeno * veu * 0.9, gota) * smoothstep(-0.03, 0.25, yM - ch); if (a < 0.003) discard;
          float borda = a1.x > 0.4 ? a1.y : a2.y; vec3 c = mix(claro, escuro, gota > 0.1 ? borda * 0.62 : 0.30); gl_FragColor = vec4(c, a); }`,
    }));
    this.nuvem.frustumCulled = false; this.nuvem.renderOrder = 20; this.grupo.add(this.nuvem, this.gotas.malha); this.desligar();
  }
  desligar() { this.g.instanceCount = 0; this.nuvem.visible = false; this.gotas.por([]); }
  por(t: number, carros: CarroNaAgua[], o: OpcoesSpray) {
    const nv: Nuvem[] = [], gt: Risco[] = [], [fr, tr] = o.eixos ?? [1.69, 1.715], bit = o.bitola ?? 0.79, vc = o.vCam ?? new THREE.Vector3(), E = 0.013;
    carros.forEach((c, ic) => {
      const forca = c.forca ?? 1, id = c.id ?? ic, agora = c.trilho(t); if (forca <= 0) return;
      const aqui = o.chao.em(agora.s, agora.d), dist = aqui.distanceTo(o.cam); if (dist > 260) return;
      for (const lado of [-1, 1]) for (const [eixo, z, peso] of [[0, -tr, 1], [1, fr, 0.4]] as const) {
        // nuvem: nasce colada no pneu, abre para trás e para cima
        const dt = (eixo ? 0.05 : 0.026) * (dist > 90 ? 2 : 1), vida = eixo ? 0.32 : 0.80;
        for (let i = Math.floor(t / dt); i * dt > t - vida; i--) {
          const t0 = i * dt, a = t - t0, q = c.trilho(t0), k = a / vida, h = i * 1.0 + id * 1931 + (lado + 1) * 317 + eixo * 7919, f = Math.max(0, Math.min(1, (q.v - 9) / 52)); if (f <= 0) continue;
          const anda = q.v * 0.42 * (1 - Math.exp(-a * 2.6)) / 2.6, p = o.chao.em(q.s + z - 0.25 + anda, q.d + lado * (bit + 0.05 + a * (0.5 + 1.3 * ac(h, 1))) + (ac(h, 6) - 0.5) * 0.9 * a);
          const sobe = (0.12 + (eixo ? 0.4 : 1.55) * (1 - Math.exp(-a * 2.4)) * (0.45 + 0.8 * ac(h, 2))) * (0.35 + 0.65 * f), tam = (0.22 + (eixo ? 0.8 : 2.3) * Math.pow(k, 0.62)) * 0.86 * (0.75 + 0.5 * ac(h, 4)) * (0.5 + 0.5 * f);
          nv.push({ x: p.x, y: p.y + sobe, z: p.z, tam, alfa: Math.min(1, a / 0.05) * Math.pow(1 - k, 1.25) * 0.62 * peso * f * forca, chao: p.y, giro: ac(h, 5) * 6.28 + a * 0.6 });
        }
        // leque: feixes de fios que saem juntos da banda, sobem em arco e se abrem para fora
        if (!eixo && dist < 90) for (let i = Math.floor(t * 34); i / 34 > t - 0.34; i--) {
          const t0 = i / 34, a = t - t0, q = c.trilho(t0), f = Math.max(0, Math.min(1, (q.v - 9) / 52)); if (f <= 0) continue;
          const n = o.chao.naLinha(q.s), p0 = o.chao.em(q.s - tr - 0.25, q.d + lado * bit), hb = i * 5.0 + id * 1511 + (lado + 1) * 433, vf = q.v * (0.50 + 0.12 * ac(hb, 1)), alto = 0.65 + 0.5 * ac(hb, 2);
          for (let j = 0; j < 7; j++) {
            const u = j / 6, h = hb * 7 + j, dura = 0.20 + 0.13 * ac(h, 3); if (a > dura) continue;
            const vl = lado * (-0.8 + 5.6 * u) * (0.4 + 0.6 * f), vy = (1.6 + 4.6 * Math.sin(0.5 + u * 1.9)) * alto * (0.35 + 0.65 * f), x0 = (u - 0.5) * 0.30, e = 0.020;
            const em = (x: number): [number, number, number] => [p0.x + n.tx * vf * x - n.tz * (vl * x + x0), p0.y + 0.05 + vy * x - 4.9 * x * x, p0.z + n.tz * vf * x + n.tx * (vl * x + x0)], A = em(a), B = em(Math.max(0, a - e)), ee = Math.min(e, a); if (A[1] < p0.y) continue;
            gt.push({ x: A[0], y: A[1], z: A[2], cx: B[0] + vc.x * ee, cy: B[1] + vc.y * ee, cz: B[2] + vc.z * ee, larg: 0.016 + 0.020 * ac(h, 4), r: 0.86, g: 0.93, b: 1.0, alfa: Math.min(1, forca * 1.5) * 0.85 * (1 - Math.pow(a / dura, 2.5)) });
          }
        }
        // gotas: riscos soltos que saem da banda que sai da banda; só perto, onde dá para ver
        if (dist > 55 || eixo) continue;
        const dg = 1 / 300, vg = 0.42;
        for (let i = Math.floor(t / dg); i * dg > t - vg; i--) {
          const t0 = i * dg, a = t - t0, q = c.trilho(t0), h = i * 3.0 + id * 2221 + (lado + 1) * 907, f = Math.max(0, Math.min(1, (q.v - 9) / 52)), dura = 0.16 + 0.26 * ac(h, 1); if (a > dura || f <= 0) continue;
          const n = o.chao.naLinha(q.s), vf = q.v * (0.25 + 0.55 * ac(h, 2)), vl = lado * (ac(h, 3) - 0.25) * 5.5 * (0.4 + f), vy = (1.2 + 6.8 * Math.pow(ac(h, 4), 1.6)) * (0.3 + 0.7 * f), p0 = o.chao.em(q.s - tr - 0.2, q.d + lado * (bit + (ac(h, 5) - 0.5) * 0.36));
          const em = (x: number): [number, number, number] => [p0.x + n.tx * vf * x - n.tz * vl * x, p0.y + 0.06 + 0.32 * ac(h, 7) + vy * x - 4.9 * x * x, p0.z + n.tz * vf * x + n.tx * vl * x], A = em(a), B = em(a - E); if (A[1] < p0.y) continue;
          const w = 0.008 + 0.017 * ac(h, 6), claro = 0.62 + 0.38 * ac(h, 8);
          gt.push({ x: A[0], y: A[1], z: A[2], cx: B[0] + vc.x * E, cy: B[1] + vc.y * E, cz: B[2] + vc.z * E, larg: w, r: claro * 0.93, g: claro * 0.97, b: claro, alfa: Math.min(1, forca * 1.5) * 0.8 * (1 - Math.pow(a / dura, 3)) });
        }
      }
    });
    if (o.chuva) { // chuva: caixa presa ao mundo que se repete em volta da câmera
      const L = 26, H = 13, e = 0.011, n = Math.round(620 * Math.min(1, o.chuva)), volta = (v: number, c: number, l: number) => c + ((((v - c) % l) + l * 1.5) % l) - l / 2;
      for (let i = 0; i < n; i++) {
        const cai = 8.5 + 2.5 * ac(i, 4), x = volta(ac(i, 1) * L + t * 1.2, o.cam.x, L), y = volta(ac(i, 2) * H - t * cai, o.cam.y + 2.5, H), z = volta(ac(i, 3) * L, o.cam.z, L), d = Math.max(Math.abs(x - o.cam.x), Math.abs(z - o.cam.z)) / (L / 2);
        gt.push({ x, y, z, cx: x + (vc.x - 1.2) * e, cy: y + (vc.y + cai) * e, cz: z + vc.z * e, larg: 0.0045, r: 0.80, g: 0.86, b: 0.93, alfa: 0.42 * (1 - Math.pow(d, 4)) });
      }
    }
    const cam = o.cam; nv.sort((p, q) => (q.x - cam.x) ** 2 + (q.z - cam.z) ** 2 - (p.x - cam.x) ** 2 - (p.z - cam.z) ** 2); const sobra = Math.max(0, nv.length - MAX), n = nv.length - sobra; // se passar do limite, saem as mais distantes
    for (let i = 0; i < n; i++) { const v = nv[i + sobra]; this.a.setXYZW(i, v.x, v.y, v.z, v.tam); this.b.setXYZ(i, v.alfa, v.chao, v.giro); }
    this.a.needsUpdate = this.b.needsUpdate = true; this.g.instanceCount = n; this.nuvem.visible = n > 0; this.gotas.por(gt);
  }
}
