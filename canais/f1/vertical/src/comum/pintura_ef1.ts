// Pinturas dos rivais, desenhadas no shader (borda nítida de perto e de longe, sem textura por carro): carroceria, asas, macacão,
// capacete e viseira. Equipes, nomes e desenhos são inventados; nada aqui vem de equipe de verdade.
import * as THREE from "three";

export type Pintura = { desenho: number; /** principal, segunda, detalhe */ cores: [string, string, string]; letra: string; nome: string; numero: number; macacao: [string, string, string] };
export type PinturaCapacete = { desenho: number; cores: [string, string, string]; /** centro, meio e borda do vidro */ viseira: [string, string, string] };

const cor = (h: string) => ({ value: new THREE.Color(h) });
const LIM = "float lim(float s) { float w = fwidth(s) * 0.75 + 1e-5; return smoothstep(-w, w, s); }\nfloat dente(float x) { return abs(fract(x) - 0.5) * 2.0; }\n";

// ---------------------------------------------------------------- letreiros: uma textura só para o grid inteiro (vermelho = letra, verde = contorno)
const L = 2048, CN = { w: 1024, h: 160 }, CD = { w: 256, h: 256 }, Y_NUM = 960;
let atlas: THREE.CanvasTexture | null = null, ctx: CanvasRenderingContext2D | null = null;
const lugar = new Map<string, THREE.Vector4>();
function letreiro(texto: string, numero: boolean): THREE.Vector4 {
  const ch = (numero ? "#" : "") + texto, ja = lugar.get(ch); if (ja) return ja;
  if (!ctx) { const c = document.createElement("canvas"); c.width = c.height = L; ctx = c.getContext("2d")!; ctx.fillStyle = "#000"; ctx.fillRect(0, 0, L, L); atlas = new THREE.CanvasTexture(c); atlas.flipY = false; atlas.anisotropy = 16; }
  const n = [...lugar.keys()].filter((k) => k.startsWith("#") === numero).length, q = numero ? CD : CN, col = L / q.w, x = (n % col) * q.w, y = (numero ? Y_NUM : 0) + Math.floor(n / col) * q.h;
  if (y + q.h > (numero ? L : Y_NUM)) throw new Error("pintura_ef1: acabou o espaço dos letreiros");
  const c = ctx; c.save(); c.beginPath(); c.rect(x, y, q.w, q.h); c.clip(); c.font = `italic 900 ${numero ? 190 : 122}px "Segoe UI Black", "Segoe UI", sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round";
  const m = c.measureText(texto), cabe = Math.min(1, (q.w * 0.9) / m.width); c.translate(x + q.w / 2, y + q.h / 2 + (numero ? 4 : 2)); c.scale(cabe, 1);
  c.globalCompositeOperation = "lighter"; c.strokeStyle = c.fillStyle = "#0f0"; c.lineWidth = numero ? 26 : 16; c.strokeText(texto, 0, 0); c.fillText(texto, 0, 0); c.fillStyle = "#f00"; c.fillText(texto, 0, 0); c.restore(); atlas!.needsUpdate = true;
  const v = new THREE.Vector4(x / L, y / L, q.w / L, q.h / L); lugar.set(ch, v); return v;
}

// ---------------------------------------------------------------- carroceria e asas (p em metros: frente -z, chão y = 0)
export const TOPO_CARRO = `uniform vec3 cA, cB, cC, cL, cK; uniform int des; uniform float ehAsa; uniform sampler2D letras; uniform vec4 celN, celD;\n${LIM}
vec2 letra(vec4 cel, vec2 q) { vec2 d = step(vec2(0.0), q) * step(q, vec2(1.0)); return texture2D(letras, cel.xy + vec2(q.x, 1.0 - q.y) * cel.zw).rg * d.x * d.y; }
// n = normal da face virada para quem olha: o letreiro nunca sai espelhado
vec3 pintaCarro(vec3 p, vec3 n) {
  float ax = abs(p.x), z = p.z, y = p.y, b = -1.0, c = -1.0; // b e c: distância com sinal até a segunda cor e a cor de detalhe
  float entra = z + 0.80 - (y - 0.2) * 0.7; // a cor de baixo começa em ponta, não num corte reto
  if (des == 1) { float u = z - 0.30 + (y - 0.45) * 1.1; b = u; c = 0.05 - abs(u + 0.09); if (z < -1.0) { b = -(z + 2.25); c = 0.045 - abs(z + 2.17); } }                          // traseira cortada em diagonal
  else if (des == 2) { float u = z + ax * 0.5 + y * 0.9; b = 0.13 - abs(u - 0.95); b = max(b, 0.08 - abs(u - 1.28)); b = max(b, 0.05 - abs(u - 1.52)); c = 0.035 - abs(u - 0.74); if (z < -1.1) { b = max(b, 0.10 - abs(u + 1.55)); c = -(z + 2.42); } } // faixas que afinam
  else if (des == 3) { float l = 0.055 + 0.05 * smoothstep(-2.8, 0.6, z); b = max(l - ax, 0.36 + 0.05 * z - y); c = max(0.018 - abs(ax - l - 0.034), 0.014 - abs(y - 0.395 - 0.05 * z)); if (z > 0.3 && y > 0.6) b = max(b, l + 0.02 - ax); } // faixa central e saia
  else if (des == 4) { float h = 0.47 - 0.10 * z; b = min(h - y, entra); c = min(0.022 - abs(y - h - 0.03), entra); if (z < -1.0) { b = 0.30 - 0.12 * (z + 2.0) - y; c = -(z + 2.45); } }                    // duas alturas, em cunha
  else if (des == 5) { float r = 0.44 + 0.15 * (dente(z * 1.55 + 0.2) - 0.5); b = min(r - y, entra); c = min(0.028 - abs(y - r - 0.03), entra); if (z < -1.15) { b = 0.42 * (dente(z * 1.7) - 0.2) * 0.2 - ax + 0.03; c = -1.0; } } // raio
  else if (des == 6) { float u = z + (y - 0.4) * 1.5; b = max(0.07 - abs(u - 0.20), 0.07 - abs(u - 0.62)); c = max(0.07 - abs(u - 0.41), 0.07 - abs(u - 0.83)); if (z < -1.0) { b = 0.06 - abs(z + 2.35); c = 0.06 - abs(z + 2.18); } }     // listras alternadas
  else if (des == 7) { b = max(-(z + 1.35 - ax * 1.4), z - 0.55 - (0.62 - y) * 1.3); c = max(0.04 - abs(z + 1.27 - ax * 1.4), 0.03 - abs(z - 0.48 - (0.62 - y) * 1.3)); }            // bico e traseira
  else if (des == 8) { float o = 0.43 + 0.055 * sin(z * 5.2 + 0.6); b = min(o - y, entra); c = min(0.030 - abs(y - o - 0.075 - 0.02 * sin(z * 5.2 - 0.6)), entra); if (z < -1.1) { b = 0.045 + 0.03 * sin(z * 9.0) - abs(ax - 0.10); c = -(z + 2.45); } } // ondas
  else if (des == 9) { vec2 g = vec2(z + y * 0.35, y + ax * 0.6) / 0.115; vec2 f = abs(fract(g) - 0.5); float t = clamp((z + 0.15) / 1.25, 0.0, 1.0) * 1.05; if (z < -1.0) t = clamp((-1.35 - z) / 1.2, 0.0, 1.0) * 1.05; b = t - f.x - f.y; c = z < -2.55 ? 1.0 : -1.0; } // losangos que crescem
  else { float u = z - (y - 0.4) * 0.9; b = 0.056 - 0.024 * clamp(u, 0.0, 1.2) - abs(fract(u / 0.30) - 0.5) * 0.30; b = min(b, min(min(u + 0.45, 1.05 - u), y - 0.24)); if (y > 0.62) c = z - 0.75; if (z < -1.1) { float q = z + ax * 1.6; b = 0.07 - abs(q + 1.75); c = 0.07 - abs(q + 2.05); } } // garras
  vec3 o = mix(mix(cA, cB, lim(b)), cC, lim(c));
  if (ehAsa < 0.5) { float h = min(y - 0.735 - 0.10 * smoothstep(-0.3, 0.0, z), min(-0.05 - z, z + 1.02)); o = mix(o, cC, lim(h)); } // aro de proteção da cabeça
  else if (z < -1.4) { o = mix(cB, cA, lim(z + 2.36)); o = mix(o, cC, lim(ax - 0.845)); }
  else if (z > 1.35) { o = mix(cA, cB, lim(y - 0.80)); o = mix(o, cC, lim(ax - 0.44) * lim(y - 0.80 + (z - 2.0) * 0.5)); }
  vec2 t = vec2(0.0); float s = n.x < 0.0 ? 1.0 : -1.0, lado = step(0.35, abs(n.x)), cima = step(0.35, abs(n.y));
  if (ehAsa < 0.5) {
    t = letra(celN, vec2(s * (z - 0.20) / 1.04 + 0.5, (y - 0.325) / 0.1625)) * lado * step(0.36, ax);
    t = max(t, letra(celD, vec2(s * (z - 0.62) / 0.24 + 0.5, (y - 0.69) / 0.24)) * lado * step(ax, 0.30));
    t = max(t, letra(celD, vec2(-p.x / 0.23 + 0.5, (z + 2.02) / 0.26)) * cima * step(0.2, y));
  } else if (z > 1.35) { t = letra(celN, vec2((n.z > 0.0 ? 1.0 : -1.0) * p.x / 0.74 + 0.5, (y - 0.79) / 0.115)) * step(ax, 0.42) * step(0.79, y); t = max(t, letra(celD, vec2(s * (z - 2.03) / 0.22 + 0.5, (y - 0.56) / 0.22)) * lado * step(0.42, ax)); }
  o = mix(mix(o, cK, t.g), cL, t.r); return o * min(1.0, 0.70 / max(dot(o, vec3(0.2126, 0.7152, 0.0722)), 1e-3)); // branco puro ao sol estouraria em brilho
}\n`;
/** Cor cheia com um clareado leve para cima e na borda, como no nosso carro. */
export const COR_CARRO = `{ vec3 nO = normalize(cross(dFdx(vL), dFdy(vL))); float qd = 1.0 - clamp(abs(dot(normalize(vViewPosition), normal)), 0.0, 1.0), cimaN = clamp(inverseTransformDirection(normal, viewMatrix).y * 0.6 + 0.4, 0.0, 1.0);
  diffuseColor.rgb = pintaCarro(vL, nO) * mix(0.70, 0.84, cimaN) * mix(1.0, 1.12, smoothstep(0.6, 1.0, qd)); }`;
const claro = (h: string) => { const c = new THREE.Color(h); return c.r * 0.21 + c.g * 0.72 + c.b * 0.07; };
export const uniformesCarro = (p: Pintura, asa: boolean): Record<string, { value: unknown }> => {
  const celN = letreiro(p.nome, false), celD = letreiro(String(p.numero), true);
  return { cA: cor(p.cores[0]), cB: cor(p.cores[1]), cC: cor(p.cores[2]), cL: cor(p.letra), cK: cor(claro(p.letra) > 0.35 ? "#12131a" : "#f4f5f8"), des: { value: p.desenho }, ehAsa: { value: asa ? 1 : 0 }, letras: { value: atlas }, celN: { value: celN }, celD: { value: celD } };
};

// ---------------------------------------------------------------- macacão: a mesma textura do piloto com as cores da equipe; os letreiros do canal somem
export const TOPO_MACACAO = "uniform vec3 mA, mB, mC; float caixa(vec2 q, vec4 r) { vec2 d = step(r.xy, q) * step(q, r.zw); return d.x * d.y; }\n";
export const COR_MACACAO = `{ vec3 t = diffuseColor.rgb; float ver = smoothstep(0.10, 0.35, t.r - t.g), cinza = smoothstep(0.03, 0.06, t.r) * (1.0 - ver), cl = smoothstep(0.3, 0.6, t.g);
  vec2 q = vMapUv; float marca = max(max(caixa(q, vec4(0.085, 0.605, 0.180, 0.647)), caixa(q, vec4(0.083, 0.690, 0.183, 0.915))), max(caixa(q, vec4(0.545, 0.768, 0.612, 0.912)), caixa(q, vec4(0.722, 0.963, 0.775, 1.0))));
  vec3 o = mix(mix(mix(mA, mA * 0.55, cinza), mC, cl), mB, ver); diffuseColor.rgb = mix(o, mA, marca);
  float tc = dot(vL - vec3(0.0, 0.665, -0.36), vec3(0.0, -0.707, -0.707)), xc = abs(abs(vL.x) - mix(0.105, 0.045, clamp(tc / 0.34, 0.0, 1.0)));
  if (tc > -0.05 && tc < 0.36 && xc < 0.024 && vL.y > 0.34 && vFr > 0.1) diffuseColor.rgb = xc < 0.018 ? mB : mC; }`;
export const uniformesMacacao = (p: Pintura) => ({ mA: cor(p.macacao[0]), mB: cor(p.macacao[1]), mC: cor(p.macacao[2]) });

// ---------------------------------------------------------------- capacete (vH em metros: frente -z, topo y = 0.33)
export const TOPO_CASCO = `uniform vec3 hA, hB, hC; uniform int hd;\n${LIM}
vec3 pintaCasco(vec3 p) { float ax = abs(p.x), y = p.y, z = p.z, b = -1.0, c = -1.0;
  if (hd == 0) { b = 0.030 - ax; c = 0.007 - abs(ax - 0.042); if (y < 0.13) c = max(c, 0.115 - y); }                                                     // faixa central
  else if (hd == 1) { b = y - 0.262 - z * 0.25; c = 0.008 - abs(y - 0.247 - z * 0.25); c = max(c, 0.012 - abs(y - 0.118 + z * 0.15)); }                // calota
  else if (hd == 2) { float r = 0.215 + 0.035 * (dente(z * 13.0) - 0.5) + z * 0.2; b = r - y; c = 0.007 - abs(y - r - 0.010); }                         // raio
  else if (hd == 3) { float u = z + (y - 0.2) * 0.8; b = max(0.018 - abs(u - 0.035), 0.012 - abs(u - 0.082)); c = u - 0.115; }                          // listras em diagonal
  else if (hd == 4) { b = p.x + 0.12 * (y - 0.2); c = 0.008 - abs(b); }                                                                                 // metade e metade
  else { vec2 g = vec2(atan(p.x, -z) * 0.125, y) / 0.034; vec2 f = abs(fract(g) - 0.5); b = clamp((y - 0.17) / 0.14, 0.0, 1.0) * 1.05 - f.x - f.y; c = 0.108 - y; } // losangos
  vec3 o = mix(mix(hA, hB, lim(b)), hC, lim(c)); return o * min(0.86, 0.48 / max(dot(o, vec3(0.2126, 0.7152, 0.0722)), 1e-3)); }\n`;
export const uniformesCasco = (p: PinturaCapacete) => ({ hA: cor(p.cores[0]), hB: cor(p.cores[1]), hC: cor(p.cores[2]), hd: { value: p.desenho } });
export const uniformesViseira = (p: PinturaCapacete) => ({ v1: cor(p.viseira[0]), v2: cor(p.viseira[1]), v3: cor(p.viseira[2]), vF: cor(p.cores[2]) });
/** Mesma leitura por ângulo da nossa viseira, com três cores do piloto. */
export const IRISADO_RIVAL = "uniform vec3 v1, v2, v3, vF; vec3 irisado(float t) { vec3 c = mix(v1 * 0.62, v1, smoothstep(0.02, 0.22, t)); c = mix(c, v2, smoothstep(0.24, 0.62, t)); return mix(c, v3, smoothstep(0.65, 0.88, t)); }";
