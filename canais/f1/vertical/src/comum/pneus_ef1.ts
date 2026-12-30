// Compostos do pneu: a mesma lateral do carro aprovado com a cor da faixa trocada (duro branco, médio amarelo, macio vermelho,
// intermediário verde, chuva azul) e, nos de chuva, o letreiro próprio e a banda sulcada (desenho dos pneus de dados/modelos3d/pneus).
// O médio devolve a textura original, sem tocar em nada.
import * as THREE from "three";

export type Composto = "duro" | "medio" | "macio" | "intermediario" | "chuva";
export const COR_COMPOSTO: Record<Composto, [number, number, number]> = { duro: [206, 208, 214], medio: [255, 196, 30], macio: [232, 26, 34], intermediario: [46, 178, 62], chuva: [36, 108, 232] };
const BORRACHA = [25, 26, 33], AMARELO = [255, 196, 30];
const prontas = new Map<string, THREE.Texture>();

/** Troca o amarelo da textura pela cor do composto; o resto (borracha, aro, transparência) fica como é. */
export function corDoPneu(t: THREE.Texture, composto: Composto): THREE.Texture {
  if (composto === "medio") return t;
  const chave = `${t.uuid}|${composto}`, ja = prontas.get(chave); if (ja) return ja;
  const im = t.image as HTMLImageElement, c = document.createElement("canvas"); c.width = im.width; c.height = im.height;
  const x = c.getContext("2d", { willReadFrequently: true })!; x.drawImage(im, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height), p = d.data, cor = COR_COMPOSTO[composto];
  for (let i = 0; i < p.length; i += 4) {
    const k = Math.max(0, Math.min(1, (p[i] - p[i + 2] + 8) / 233)); if (k < 0.06) continue; // o cinza do aro tem r < b: fica de fora
    for (let j = 0; j < 3; j++) p[i + j] += (cor[j] - AMARELO[j]) * k;
  }
  x.putImageData(d, 0, 0);
  const n = new THREE.CanvasTexture(c); n.flipY = t.flipY; n.colorSpace = t.colorSpace; n.anisotropy = t.anisotropy; n.wrapS = t.wrapS; n.wrapT = t.wrapT;
  prontas.set(chave, n); return n;
}
export { BORRACHA };

/** Banda sulcada, no espaço da própria roda (x = eixo). Girando rápido os sulcos viram um tom só, como o resto da roda. */
export const sulcos = (c: Composto): string | null => {
  if (c !== "intermediario" && c !== "chuva") return null;
  const [passos, larg, recuo, friso] = c === "chuva" ? ["30.0", "0.0062", "0.075", "min(abs(ax - 0.050), abs(ax - 0.100))"] : ["20.0", "0.0048", "0.110", "abs(ax - 0.022) + 0.0015"];
  return `{ float ax = abs(vL.x), per = 6.2831853 * 0.358 / ${passos}, w = length(fwidth(vL)) * 0.7;
    float a = mod(0.358 * atan(vL.y, vL.z) - ${recuo} * pow(ax / 0.15, 1.5) + 0.012 * sin(ax * 60.0) - (vL.x < 0.0 ? per * 0.5 : 0.0), per);
    float ds = min(ax > 0.020 ? min(a, per - a) : 1.0, ${friso});
    float su = 1.0 - smoothstep(${larg} - w, ${larg} + w, ds), quina = (1.0 - smoothstep(0.0, 0.0022 + w, abs(ds - ${larg} - 0.0022))) * (1.0 - smoothstep(0.002, 0.008, w));
    float longe = max(smoothstep(0.006, 0.02, w), borra * 0.92); su = mix(su, 0.30, longe); quina *= 1.0 - longe;
    diffuseColor.rgb = mix(diffuseColor.rgb * 1.25, vec3(0.0012, 0.0013, 0.0020), su) + vec3(0.030, 0.032, 0.042) * quina; }`;
};
