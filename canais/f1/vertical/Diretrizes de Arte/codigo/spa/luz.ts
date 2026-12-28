// Revelador de Suzuka (dia claro) com as passagens e a lente do de Singapura e, novo, a chuva de um setor só: um cilindro de chuva no mundo.
// Luz e revelação do quadro: sol com sombra fixa do cenário (feita uma vez, 8K) + sombra fina do carro, e o acúmulo de
// subquadros em HDR (borrão de movimento de cinema e contorno liso) com oclusão de contato, névoa com cor de sol, brilho e cor.
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { TexturePass } from "three/addons/postprocessing/TexturePass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";

// sol 0 = cenário (sombra fixa); sol 1 = só a sombra do carro, que escurece o MESMO sol 0
const ALVO = "directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;";
export function duasSombras() {
  const c = THREE.ShaderChunk.lights_fragment_begin;
  if (c.includes("SOMBRA_DO_CARRO")) return;
  if (!c.includes(ALVO)) throw new Error("trecho de sombra do three mudou");
  THREE.ShaderChunk.lights_fragment_begin = c.replace(ALVO, `${ALVO}
    #if ( UNROLLED_LOOP_INDEX == 0 ) && ( NUM_DIR_LIGHT_SHADOWS > 1 ) // SOMBRA_DO_CARRO
      directLight.color *= receiveShadow ? getShadow( directionalShadowMap[ 1 ], directionalLightShadows[ 1 ].shadowMapSize, 1.0, directionalLightShadows[ 1 ].shadowBias, directionalLightShadows[ 1 ].shadowRadius, vDirectionalShadowCoord[ 1 ] ) : 1.0;
    #endif`);
}

const VERT = "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";

export const PALETA = { zenite: "#2b66ad", meio: "#74aad8", horizonte: "#efe0c6", sol: "#fff0cf", nevoaFria: "#a9cdf0", nevoaQuente: "#ffd9a6" };

export class Revelador {
  cena: THREE.WebGLRenderTarget;
  soma: THREE.WebGLRenderTarget;
  acumula: THREE.ShaderMaterial;
  quad: THREE.Mesh;
  mini = new THREE.Scene();
  orto = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  comp: EffectComposer;
  final: ShaderPass;
  constructor(public r: THREE.WebGLRenderer, public L: number, public A: number, sol: THREE.Vector3) {
    this.cena = new THREE.WebGLRenderTarget(L, A, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(L, A, THREE.FloatType) });
    this.soma = new THREE.WebGLRenderTarget(L, A, { type: THREE.FloatType, depthBuffer: false });
    const cor = (h: string) => new THREE.Color(h);
    this.acumula = new THREE.ShaderMaterial({
      uniforms: {
        tCor: { value: this.cena.texture }, tProf: { value: this.cena.depthTexture }, peso: { value: 1 }, semente: { value: 0 }, invP: { value: new THREE.Matrix4() }, P: { value: new THREE.Matrix4() },
        invV: { value: new THREE.Matrix4() }, sol: { value: sol }, fria: { value: cor(PALETA.nevoaFria) }, quente: { value: cor(PALETA.nevoaQuente) }, tela: { value: new THREE.Vector2(L, A) }, chao: { value: -20 },
        onda: { value: new THREE.Vector4() }, epoca: { value: 0 }, epocaCeu: { value: 0 }, molhado: { value: 0 }, refCeu: { value: cor("#aebccb") }, dens: { value: 1 }, chuva: { value: new THREE.Vector4(0, 0, 1, 0) }, nuvem: { value: 200 }, tempo: { value: 0 }, foco: { value: new THREE.Vector2(0, 0) }, corte: { value: new THREE.Vector4(0, 0, 0, 0) },
      },
      vertexShader: VERT, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation,
      fragmentShader: `
        varying vec2 vUv; uniform sampler2D tCor, tProf; uniform float peso, semente, chao, epoca, epocaCeu, molhado, dens; uniform vec2 foco; uniform vec4 corte, chuva; uniform float nuvem, tempo; uniform vec4 onda; uniform vec3 refCeu; uniform mat4 invP, P, invV; uniform vec3 sol, fria, quente; uniform vec2 tela;
        vec3 vista(vec2 uv) { vec4 p = invP * vec4(vec3(uv, texture2D(tProf, uv).x) * 2.0 - 1.0, 1.0); return p.xyz / p.w; }
        // foto antiga: pouca cor, luz de fim de rolo, creme no claro e petróleo no escuro
        vec3 antiga(vec3 c, float k) { float l = dot(c, vec3(0.25, 0.65, 0.10)); vec3 a = mix(vec3(l), c, 0.30) * mix(vec3(0.86, 0.93, 0.92), vec3(1.13, 1.0, 0.77), smoothstep(0.02, 0.7, l)); return mix(c, a, k); }
        void main() {
          vec4 bruto = texture2D(tCor, vUv);
          vec3 c = min(bruto.rgb, vec3(24.0));
          // passagem de uma tomada para a outra: cada uma pinta só o seu lado da máscara (x tipo, y avanço, z lado, w sentido)
          float mk = 1.0, fio = 0.0;
          if (corte.x > 0.5) { vec2 q = (vUv - 0.5) * vec2(tela.x / tela.y, 1.0); float d = corte.x < 1.5 ? length(q) - corte.y * 0.66 : dot(q, normalize(vec2(corte.w, 0.42))) - mix(-0.62, 0.62, corte.y);
            float lado = corte.z > 0.5 ? step(d, 0.0) : step(0.0, d); if (lado < 0.5) { gl_FragColor = vec4(0.0); return; } fio = step(abs(d), 0.007) * step(0.01, corte.y) * step(corte.y, 0.99); }
          // profundidade de campo: o que está fora do plano de foco se espalha (16 amostras em espiral, giradas a cada subquadro)
          if (foco.y > 0.0) {
            float z0 = -vista(vUv).z, cz = clamp(abs(z0 - foco.x) / max(z0, 0.05) * foco.y, 0.0, 26.0), gd = 6.2831853 * fract(52.9829189 * fract(dot(gl_FragCoord.xy + semente * 3.71, vec2(0.06711056, 0.00583715)))); vec3 so = c; float pe = 1.0;
            for (int i = 0; i < 16; i++) { float rr = sqrt((float(i) + 0.5) / 16.0) * 26.0, aa = gd + float(i) * 2.39996; vec2 uq = vUv + vec2(cos(aa), sin(aa)) * rr / tela; float zi = -vista(uq).z, ci = clamp(abs(zi - foco.x) / max(zi, 0.05) * foco.y, 0.0, 26.0); if (zi > z0 + 0.02) ci = min(ci, cz); float w = smoothstep(rr - 2.0, rr + 1.0, ci); so += min(texture2D(tCor, uq).rgb, vec3(6.0)) * w; pe += w; }
            c = so / pe; }
          float ep = epocaCeu;
          float z = texture2D(tProf, vUv).x;
          if (z < 1.0) {
            vec3 p = vista(vUv);
            float dist = length(p);
            vec3 mundo = (invV * vec4(p, 1.0)).xyz;
            // asfalto molhado: reflexo do que está na tela, marchado no espaço da câmera (o alfa diz onde e quanto)
            float agua = clamp(1.0 - bruto.a, 0.0, 1.0);
            if (agua > 0.02) {
              float gr = fract(52.9829189 * fract(dot(gl_FragCoord.xy + semente * 7.13, vec2(0.06711056, 0.00583715))));
              vec3 no = normalize((vec4(0.006 * sin(mundo.x * 9.0 + mundo.z * 4.0), 1.0, 0.006 * sin(mundo.z * 8.0 - mundo.x * 5.0), 0.0) * invV).xyz);
              float g2 = fract(gr * 7.31 + semente * 0.618); no = normalize(no + vec3((g2 - 0.5) * 0.02, (gr - 0.5) * 0.10, (gr - 0.5) * 0.10));
              vec3 dv = normalize(p), rr = reflect(dv, no), rf = refCeu;
              float passo = 0.16 * (0.6 + 0.8 * gr); vec3 q = p + no * 0.03;
              for (int i = 0; i < 30; i++) {
                q += rr * passo; vec4 h = P * vec4(q, 1.0); vec2 uvq = h.xy / h.w * 0.5 + 0.5;
                if (h.w <= 0.0 || uvq.x < 0.0 || uvq.x > 1.0 || uvq.y < 0.0 || uvq.y > 1.0) break;
                float zs = vista(uvq).z;
                if (zs > q.z + 0.02 && zs - q.z < passo * 2.2 + 0.25) { rf = min(texture2D(tCor, uvq).rgb, vec3(3.0)); break; }
                passo *= 1.2;
              }
              float fr = 0.22 + 0.78 * pow(1.0 - clamp(dot(-dv, no), 0.0, 1.0), 3.0);
              c = mix(c, rf, clamp(agua * fr * 1.25, 0.0, 0.92));
            }
            float ko = onda.w * smoothstep(0.0, 26.0, onda.z - distance(mundo.xz, onda.xy));
            ep = max(epoca, ko);
            // oclusão de contato: 9 amostras em espiral, giradas por pixel e por subquadro (a média dos subquadros alisa)
            vec2 e = 1.0 / tela;
            vec3 dx = vista(vUv + vec2(e.x, 0.0)) - p, dx2 = p - vista(vUv - vec2(e.x, 0.0));
            vec3 dy = vista(vUv + vec2(0.0, e.y)) - p, dy2 = p - vista(vUv - vec2(0.0, e.y));
            vec3 n = normalize(cross(abs(dx.z) < abs(dx2.z) ? dx : dx2, abs(dy.z) < abs(dy2.z) ? dy : dy2));
            float raio = clamp(dist * 0.045, 0.45, 7.0);
            float g = fract(52.9829189 * fract(dot(gl_FragCoord.xy + semente * 5.588238, vec2(0.06711056, 0.00583715)))) * 6.2831853;
            float oc = 0.0;
            float rt = raio * P[1][1] * 0.5 / max(-p.z, 0.1);
            for (int i = 0; i < 9; i++) {
              float f = (float(i) + 0.5) / 9.0, a = g + float(i) * 2.4;
              vec2 q = vUv + vec2(cos(a) * tela.y / tela.x, sin(a)) * rt * f;
              vec3 d = vista(q) - p;
              float l = length(d);
              oc += max(0.0, dot(n, d / max(l, 1e-3)) - 0.08) * smoothstep(raio * 1.6, raio * 0.3, l);
            }
            c *= mix(vec3(1.0), vec3(0.30, 0.34, 0.50), clamp(oc / 9.0 * 2.1, 0.0, 1.0));
            // névoa: fria longe do sol, dourada na direção dele, mais densa rente ao chão
            vec3 dir = normalize((invV * vec4(p, 0.0)).xyz);
            float alto = invV[3].y + dir.y * dist - chao;
            float nv = 1.0 - exp(-max(0.0, dist - 60.0) * 0.00036 * dens * mix(1.0, 0.55, clamp(alto / 90.0, 0.0, 1.0)));
            vec3 cn = mix(fria, quente * 1.12, pow(max(dot(dir, sol), 0.0), 2.5));
            c = mix(c, cn, min(nv, 0.93));
            // a crista da onda: um fio de luz quente no chão e nas coisas
            float cr = onda.w * exp(-pow((onda.z - 13.0 - distance(mundo.xz, onda.xy)) / 5.0, 2.0)); c += vec3(1.0, 0.72, 0.34) * cr * 0.55;
          }
          // chuva de um setor: o raio da câmera atravessa o cilindro entre o chão e a nuvem; o que está debaixo dela perde a luz do sol
          if (chuva.w > 0.0) {
            vec4 pv = invP * vec4(vUv * 2.0 - 1.0, 1.0, 1.0); vec3 rd = normalize((invV * vec4(pv.xyz / pv.w, 0.0)).xyz), ro = invV[3].xyz; float fim = z < 1.0 ? length(vista(vUv)) : 20000.0;
            if (z < 1.0) { vec3 q = ro + rd * fim; float sob = chuva.w * (1.0 - smoothstep(0.86, 1.12, distance(q.xz, chuva.xy) / chuva.z)) * (1.0 - smoothstep(nuvem - 30.0, nuvem + 10.0, q.y)); c *= mix(vec3(1.0), vec3(0.40, 0.47, 0.60), sob); }
            vec2 oc2 = ro.xz - chuva.xy; float a2 = max(dot(rd.xz, rd.xz), 1e-6), b2 = dot(oc2, rd.xz), c2 = dot(oc2, oc2) - chuva.z * chuva.z, h2 = b2 * b2 - a2 * c2;
            if (h2 > 0.0) { h2 = sqrt(h2); float t0 = max(0.0, (-b2 - h2) / a2), t1 = min(fim, (-b2 + h2) / a2);
              if (rd.y > 1e-4) t1 = min(t1, (nuvem - ro.y) / rd.y); else if (ro.y > nuvem) t0 = max(t0, (nuvem - ro.y) / rd.y);
              if (t1 > t0) { float L = t1 - t0, so = 0.0; float gj = fract(52.9829189 * fract(dot(gl_FragCoord.xy + semente * 3.3, vec2(0.06711056, 0.00583715))));
                for (int i = 0; i < 6; i++) { vec3 q = ro + rd * (t0 + L * (float(i) + gj) / 6.0); float rr = distance(q.xz, chuva.xy) / chuva.z; vec2 fx = vec2(atan(q.z - chuva.y, q.x - chuva.x) * 46.0 + q.y * 0.012, q.y * 0.010 + tempo * 0.9); vec2 ip = floor(fx), fp = fract(fx); fp = fp * fp * (3.0 - 2.0 * fp);
                  #define HR(p) fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453)
                  float n = mix(mix(HR(ip), HR(ip + vec2(1.0, 0.0)), fp.x), mix(HR(ip + vec2(0.0, 1.0)), HR(ip + vec2(1.0, 1.0)), fp.x), fp.y); so += (1.0 - smoothstep(0.55, 1.0, rr)) * (0.35 + 1.3 * n) / 6.0; }
                float veu = chuva.w * (1.0 - exp(-L * so * 0.0030)); c = mix(c, vec3(0.36, 0.44, 0.56), min(veu, 0.86)); } }
          }
          c = antiga(c, ep); c = mix(c, vec3(1.6, 0.95, 0.05), fio);
          gl_FragColor = vec4(c * peso, 1.0);
        }`,
    });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.acumula);
    this.quad.frustumCulled = false;
    this.mini.add(this.quad);
    this.comp = new EffectComposer(r, new THREE.WebGLRenderTarget(L, A, { type: THREE.HalfFloatType }));
    this.comp.setPixelRatio(1);
    this.comp.setSize(L, A);
    this.comp.addPass(new TexturePass(this.soma.texture));
    this.comp.addPass(new UnrealBloomPass(new THREE.Vector2(L, A), 0.32, 0.55, 1.15));
    this.final = new ShaderPass({
      uniforms: { tDiffuse: { value: null }, velo: { value: 0 }, centro: { value: new THREE.Vector2(0.5, 0.5) }, grao: { value: 0 }, tv: { value: 0 }, sat: { value: 1 }, escuro: { value: 0 }, tom: { value: new THREE.Vector3(1, 1, 1) }, desbota: { value: 0 }, quadro: { value: 0 }, chicote: { value: new THREE.Vector2() }, clarao: { value: 0 } },
      vertexShader: VERT,
      fragmentShader: `
        varying vec2 vUv; uniform sampler2D tDiffuse; uniform float velo, grao, tv, sat, escuro, desbota, quadro; uniform vec2 centro, chicote; uniform float clarao; uniform vec3 tom;
        float ru(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
        float gv(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(ru(i), ru(i + vec2(1, 0)), f.x), mix(ru(i + vec2(0, 1)), ru(i + vec2(1, 1)), f.x), f.y); }
        vec3 filme(vec3 x) { x *= 0.68; return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
        void main() {
          // borrão radial só na borda do quadro (velocidade): o centro, onde está o carro, fica limpo
          vec2 d = vUv - centro; float b = velo * smoothstep(0.28, 0.75, length(d * vec2(0.8, 1.0)));
          vec3 c = vec3(0.0);
          if (dot(chicote, chicote) > 1e-7) { float jt = ru(gl_FragCoord.xy + quadro) - 0.5; for (int i = 0; i < 28; i++) { vec2 q = vUv + chicote * ((float(i) + jt) / 28.0 - 0.5); q = 1.0 - abs(1.0 - mod(q, 2.0)); c += texture2D(tDiffuse, q).rgb; } c /= 28.0; }
          else { for (int i = 0; i < 10; i++) c += texture2D(tDiffuse, vUv - d * b * float(i) / 10.0).rgb; c /= 10.0; }
          c += vec3(1.9, 1.75, 1.55) * clarao;
          if (tv > 0.0) { // transmissão antiga: a cor escorre para o lado, a luz perde definição
            vec3 e = vec3(0.0); for (int i = -6; i <= 6; i++) e += texture2D(tDiffuse, vUv + vec2(float(i) * 1.5 - 5.0, 0.0) / vec2(1080.0, 1920.0)).rgb; e /= 13.0;
            vec3 n = (texture2D(tDiffuse, vUv + vec2(1.6, 0.0) / vec2(1080.0, 1920.0)).rgb + texture2D(tDiffuse, vUv - vec2(1.6, 0.0) / vec2(1080.0, 1920.0)).rgb + c) / 3.0;
            float ln = dot(n, vec3(0.3, 0.59, 0.11)), le = max(dot(e, vec3(0.3, 0.59, 0.11)), 1e-3); c = mix(c, e * (ln / le), tv);
          }
          c *= tom;
          // curva de filme na luminância + um pouco por canal: a cor chapada continua viva
          float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
          vec3 porCanal = filme(c), porLuz = c * (filme(vec3(l)).r / max(l, 1e-4));
          c = mix(porCanal, clamp(porLuz, 0.0, 1.0), 0.35);
          l = dot(c, vec3(0.2126, 0.7152, 0.0722));
          c = mix(vec3(l), c, 0.9 * sat); c = mix(c, c * c * (3.0 - 2.0 * c), 0.2);
          c += vec3(-0.012, 0.0, 0.03) * (1.0 - smoothstep(0.0, 0.45, l)) + vec3(0.02, 0.008, -0.015) * smoothstep(0.55, 1.0, l);
          vec2 v = (vUv - 0.5) * vec2(0.9, 1.0);
          c *= 1.0 - 0.26 * smoothstep(0.35, 0.8, length(v));
          c *= 1.0 - escuro;
          c = pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2));
          c = mix(c, c * 0.88 + vec3(0.075, 0.068, 0.062), desbota);
          c *= 1.0 - tv * 0.10 * (0.5 + 0.5 * sin(gl_FragCoord.y * 1.5708));
          float g1 = gv(gl_FragCoord.xy / 2.1 + vec2(mod(quadro * 173.0, 911.0), mod(quadro * 317.0, 977.0))) - 0.5; c += g1 * grao * (0.10 - 0.05 * dot(c, vec3(0.333)));
          c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
          gl_FragColor = vec4(c, 1.0);
        }`,
    });
    this.comp.addPass(this.final);
  }
  /** Cada amostra põe a cena no instante dela e devolve o que filmar; os pesos somam 1 (duas cenas = fusão). */
  quadro(amostras: { peso: number; mascara?: [number, number, number, number]; desenha: () => { cena: THREE.Scene; cam: THREE.PerspectiveCamera } }[], velo: () => number) {
    const { r, acumula: a, L, A } = this;
    amostras.forEach(({ peso, mascara, desenha }, i) => {
      const { cena, cam } = desenha();
      const halton = (b: number) => { let f = 1, x = 0, k = i + 1; while (k > 0) { f /= b; x += f * (k % b); k = Math.floor(k / b); } return x - 0.5; };
      cam.setViewOffset(L, A, halton(2), halton(3), L, A);
      cam.updateProjectionMatrix();
      cam.updateMatrixWorld(true);
      r.setRenderTarget(this.cena);
      r.autoClear = true;
      r.render(cena, cam);
      const u = a.uniforms;
      u.peso.value = peso; u.corte.value.set(...(mascara ?? [0, 0, 0, 0]));
      u.semente.value = i;
      u.invP.value.copy(cam.projectionMatrixInverse);
      u.P.value.copy(cam.projectionMatrix);
      u.invV.value.copy(cam.matrixWorld);
      r.setRenderTarget(this.soma);
      r.autoClear = false;
      if (i === 0) { r.setClearColor(0, 0); r.clear(true, false, false); }
      r.render(this.mini, this.orto);
      r.autoClear = true;
      cam.clearViewOffset();
    });
    r.setRenderTarget(null);
    this.final.uniforms.velo.value = velo();
    this.comp.render();
  }
}
