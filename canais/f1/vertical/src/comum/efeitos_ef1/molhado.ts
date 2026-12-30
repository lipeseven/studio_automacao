// Asfalto molhado reforçado: poças, reflexo mais limpo dos carros e o rastro curto e tremido das luzes (lanterna, freio, faísca) no chão.
// Entra no material de acúmulo do Revelador (luz.ts) que já tem o reflexo de tela; com `forca` 0 o resultado é o de sempre.
//   const agua = asfaltoMolhado(rev.acumula);      // uma vez, antes do primeiro quadro
//   agua.forca.value = 1; agua.luzes([{ p, cor, forca: 3, dir }], t);   // por subquadro (e p.e.molhado = 1); agua.desligar()
import * as THREE from "three";

export type LuzNoChao = { p: THREE.Vector3; cor: THREE.Color; forca: number; /** para onde a luz aponta; sem isto, para todo lado */ dir?: THREE.Vector3 };
const N = 16;
const troca = (s: string, de: string, para: string) => { if (!s.includes(de)) throw new Error("asfaltoMolhado: trecho do Revelador mudou: " + de.slice(0, 50)); return s.replace(de, para); };
export function asfaltoMolhado(m: THREE.ShaderMaterial) {
  const forca = { value: 0 }, tempo = { value: 0 }, nL = { value: 0 }, lp = { value: Array.from({ length: N }, () => new THREE.Vector4()) }, lc = { value: Array.from({ length: N }, () => new THREE.Vector3()) }, ld = { value: Array.from({ length: N }, () => new THREE.Vector4()) };
  Object.assign(m.uniforms, { forcaM: forca, tempoM: tempo, nLuz: nL, luzP: lp, luzC: lc, luzD: ld });
  let s = m.fragmentShader;
  s = troca(s, "void main() {", `uniform float forcaM, tempoM; uniform int nLuz; uniform vec4 luzP[${N}], luzD[${N}]; uniform vec3 luzC[${N}];
        float rM(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
        float vM(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(rM(i), rM(i + vec2(1, 0)), f.x), mix(rM(i + vec2(0, 1)), rM(i + vec2(1, 1)), f.x), f.y); }
        void main() {`);
  // sorteio por pixel que se completa entre os subquadros: sem a trama de tecido
  s = troca(s, "vec3 no = normalize((vec4(0.006 * sin(mundo.x * 9.0 + mundo.z * 4.0), 1.0, 0.006 * sin(mundo.z * 8.0 - mundo.x * 5.0), 0.0) * invV).xyz);", `if (forcaM > 0.0) gr = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))) + semente * 0.6180339887);
              float poca = forcaM * smoothstep(0.46, 0.60, vM(mundo.xz * 0.21) * 0.7 + vM(mundo.xz * 0.75 + 7.0) * 0.3);
              float ond = 0.006 * mix(1.0, 1.0 / (1.0 + dist * dist * 0.004), forcaM); // de longe a ondinha regular virava listra de lago
              vec3 no = normalize((vec4(ond * sin(mundo.x * 9.0 + mundo.z * 4.0), 1.0, ond * sin(mundo.z * 8.0 - mundo.x * 5.0), 0.0) * invV).xyz);`);
  s = troca(s, "no = normalize(no + vec3((g2 - 0.5) * 0.02, (gr - 0.5) * 0.10, (gr - 0.5) * 0.10));", "no = normalize(no + vec3((g2 - 0.5) * 0.02, (gr - 0.5) * 0.10, (gr - 0.5) * 0.10) * mix(1.0, mix(0.75, 0.22, poca), forcaM));");
  // a lanterna espelhada por inteiro virava uma faixa vermelha reta: ela sai do reflexo da tela (só o vermelho aceso, junto da luz) e quem a
  // mostra no chão é o rastro quebrado lá embaixo. O resto do carro reflete como antes.
  s = troca(s, "{ rf = min(texture2D(tCor, uvq).rgb, vec3(3.0)); break; }", `{ rf = min(texture2D(tCor, uvq).rgb, vec3(3.0));
                  if (forcaM > 0.0) { vec3 qm = (invV * vec4(q, 1.0)).xyz; float aceso = smoothstep(0.22, 0.55, rf.r) * (1.0 - smoothstep(0.30, 0.50, max(rf.g, rf.b) / max(rf.r, 1e-3))), perto = 0.0;
                    for (int i = 0; i < ${N}; i++) { if (i >= nLuz) break; if (luzD[i].w > 0.0) perto = max(perto, 1.0 - smoothstep(0.45, 0.80, distance(qm, luzP[i].xyz))); }
                    rf = mix(rf, vec3(0.030, 0.034, 0.048), aceso * perto * forcaM); }
                  break; }`);
  s = troca(s, "c = mix(c, rf, clamp(agua * fr * 1.25, 0.0, 0.92));", `c = mix(c, rf, clamp(agua * fr * 1.25 * (1.0 + forcaM * 0.25 + poca * 0.75), 0.0, 0.94));
              if (forcaM > 0.0) { vec3 olho = invV[3].xyz, ve = normalize(olho - mundo); vec2 fr2 = normalize(ve.xz + 1e-5), la2 = vec2(-fr2.y, fr2.x);
                for (int i = 0; i < ${N}; i++) { if (i >= nLuz) break; vec3 dl = luzP[i].xyz - mundo; float d2 = dot(dl, dl); vec3 l = dl / sqrt(d2); vec3 hv = normalize(l + ve);
                  float ao = dot(hv.xz, fr2) / hv.y, anda = dot(dl.xz, fr2), fi = float(i) * 5.7; // medidas a partir da luz: o desenho acompanha o carro e não vira risco reto no borrão
                  float tr = dot(hv.xz, la2) / hv.y + (vM(vec2(anda * 2.6 + tempoM * 5.0, fi)) - 0.5) * 0.16 + sin(anda * 7.0 + tempoM * 17.0 + fi) * 0.016, lg = mix(0.080, 0.055, poca) * (0.55 + 0.9 * vM(vec2(anda * 4.5 + tempoM * 8.0, fi + 2.0)));
                  float k = exp(-ao * ao / 0.020) * exp(-tr * tr / (lg * lg)) * smoothstep(0.30, 0.46, vM(vec2(anda * 5.5 + tempoM * 9.0, fi + 9.0))) * 1.25 * exp(-max(0.0, abs(anda) - 0.5) * 0.85) / (1.0 + d2 * 0.05);
                  if (luzD[i].w > 0.0) k *= smoothstep(0.0, 0.35, dot(-l, luzD[i].xyz)) * smoothstep(-0.05, 0.25, dot(normalize(olho - luzP[i].xyz), luzD[i].xyz));
                  c += luzC[i] * luzP[i].w * k * agua * forcaM; } }`);
  m.fragmentShader = s; m.needsUpdate = true;
  return {
    forca, desligar() { forca.value = 0; nL.value = 0; },
    /** `t` = instante: faz a mancha tremer */ luzes(l: LuzNoChao[], t = 0) { tempo.value = t % 200; const v = l.filter((x) => x.forca > 0.01).slice(0, N); nL.value = v.length; v.forEach((x, i) => { lp.value[i].set(x.p.x, x.p.y, x.p.z, x.forca); lc.value[i].set(x.cor.r, x.cor.g, x.cor.b); if (x.dir) ld.value[i].set(x.dir.x, x.dir.y, x.dir.z, 1); else ld.value[i].set(0, 0, 0, 0); }); },
  };
}

/** Lanterna de chuva: pisca devagar, como a de verdade, e acende a peça vermelha do carro. Chamar com forca 0 devolve o normal. */
export class LanternaEF1 {
  private m: { m: THREE.MeshStandardMaterial; antes: number }[] = []; private p = new THREE.Vector3(); private d = new THREE.Vector3(); static COR = new THREE.Color("#ff1a14");
  constructor(private car: THREE.Object3D) { const v = new Set<unknown>(); car.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; if (m?.emissive?.getHexString() === "ff1a14" && !v.has(m)) { v.add(m); this.m.push({ m, antes: m.emissiveIntensity }); } }); if (!this.m.length) console.error("LanternaEF1: luz traseira não encontrada"); }
  por(t: number, forca: number, fase = 0): LuzNoChao {
    const k = forca * (0.35 + 0.65 * Math.max(0, Math.min(1, 0.5 + 1.6 * Math.sin((t * 3.2 + fase) * Math.PI * 2)))); for (const x of this.m) x.m.emissiveIntensity = x.antes + 5.5 * k;
    this.car.updateMatrixWorld(true); return { p: this.p.set(0, 0.42, 2.42).applyMatrix4(this.car.matrixWorld).clone(), cor: LanternaEF1.COR, forca: 1.9 * k, dir: this.d.set(0, 0, 1).transformDirection(this.car.matrixWorld).clone() };
  }
}
