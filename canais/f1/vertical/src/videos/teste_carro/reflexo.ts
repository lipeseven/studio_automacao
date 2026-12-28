// Reflexo da pista de verdade no carro novo e na viseira (teste, desligado por padrão: `reflexo` em video.json ou `p.e.reflexo`).
// Fotografa o entorno em volta do capacete, sem o próprio carro, e a pintura mistura essa foto com o ambiente fixo do palco.
// Cada foto depende só do instante do subquadro, nunca do quadro anterior: os blocos emendam sem salto.
import * as THREE from "three";
import type { Palco } from "./palco";

export const LADO = 512, MAX_LOD = Math.log2(LADO) - 3;
/** Quantas fotos por quadro (os subquadros se dividem entre elas: é o borrão de movimento do reflexo). */
export const FOTOS = { value: 3 };
const R = { foto: { value: null as THREE.Texture | null }, forca: { value: 0 } };
/** Na foto o refletor vale a luz que tem de verdade (na tela ele é só um disco claro); depois volta ao normal. */
const REFLETOR = 9;
let lampadas: THREE.MeshBasicMaterial[] | null = null;
let gera: THREE.PMREMGenerator | null = null, cubo: THREE.CubeCamera | null = null, alvo: ReturnType<THREE.PMREMGenerator["fromCubemap"]> | null = null;

/** Liga a foto nas peças lisas de um objeto já vestido. `ganho` por material: o quanto a peça espelha. */
export function espelhar(raiz: THREE.Object3D, ganho: (m: THREE.MeshStandardMaterial, o: THREE.Mesh) => number) {
  const feitos = new Set<THREE.Material>();
  raiz.traverse((o) => {
    const q = o as THREE.Mesh, m = q.material as THREE.MeshStandardMaterial; if (!q.isMesh || Array.isArray(m) || !m.isMeshStandardMaterial || feitos.has(m)) return;
    const g = ganho(m, q); if (g <= 0) return; feitos.add(m);
    const antes = m.onBeforeCompile.bind(m), chave = m.customProgramCacheKey.bind(m), gR = { value: g };
    m.onBeforeCompile = (s, r) => {
      antes(s, r); Object.assign(s.uniforms, { fotoR: R.foto, forcaR: R.forca, ganhoR: gR });
      s.fragmentShader = "uniform samplerCube fotoR; uniform float forcaR, ganhoR;\n" + s.fragmentShader.replace("#include <lights_fragment_maps>", `#include <lights_fragment_maps>
        if (forcaR > 0.0) { vec3 rR = inverseTransformDirection(reflect(-geometryViewDir, geometryNormal), viewMatrix); float aR = 1.0 - material.roughness * 0.45; // verniz por cima da tinta: mais nítido que o brilho dela
          // o nível nunca é mais fino que o pixel: reflexo pequeno na tela não cintila
          float lR = max(${MAX_LOD.toFixed(1)} * (1.0 - aR * aR), log2(max(length(fwidth(rR)) * ${(LADO / 2).toFixed(1)}, 1.0)));
          vec3 fR = textureLod(fotoR, rR, min(lR, ${MAX_LOD.toFixed(1)})).rgb; float bR = max(fR.r, max(fR.g, fR.b)); fR *= (0.22 + 0.55 * smoothstep(0.12, 0.8, bR) + 2.2 * smoothstep(0.9, 1.6, bR)) * (1.0 - 0.88 * pow(1.0 - saturate(dot(geometryNormal, geometryViewDir)), 2.0)); fR = min(fR, vec3(2.5)); fR *= mix(0.25, 1.0, smoothstep(-0.55, 0.0, rR.y)); // faixa branca no chão não vira clarão na lateral
           // luz acesa salta, parede fica discreta e a borda não estoura
          radiance = mix(radiance, radiance * 0.35 + fR * ganhoR, forcaR); }`);
    };
    m.customProgramCacheKey = () => "foto_" + chave(); m.needsUpdate = true;
  });
}

/** Chamada depois de `aplicar`, a cada subquadro: `i` de `n`. Refaz a foto só na virada de cada grupo. */
export function fotografar(p: Palco, i: number, n: number) {
  R.forca.value = p.e.dentro || !p.carro.g.visible ? 0 : p.e.reflexo; if (p.carro.capacete) p.carro.capacete.userData.passa.value = 0.25 * (1 - R.forca.value);
  if (!R.forca.value) return;
  const k = Math.min(FOTOS.value, n); if (i > 0 && Math.floor((i * k) / n) === Math.floor(((i - 1) * k) / n)) return;
  gera ??= new THREE.PMREMGenerator(p.r);
  if (!cubo) cubo = new THREE.CubeCamera(0.25, 9000, new THREE.WebGLCubeRenderTarget(LADO, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }));
  p.carro.g.updateMatrixWorld(true); cubo.position.set(0, 0.85, -0.45).applyMatrix4(p.carro.g.matrixWorld);
  const ceu = p.v.ceu.position.clone(), s = p.sol2.shadow; p.v.ceu.position.copy(cubo.position); p.carro.g.visible = false;
  s.autoUpdate = false; s.needsUpdate = true; // uma sombra só para as seis faces, já sem o carro
  if (!lampadas) { const l = new Set<THREE.MeshBasicMaterial>(); p.v.partes.postes.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshBasicMaterial; if (m?.isMeshBasicMaterial) l.add(m); }); lampadas = [...l]; }
  const cores = lampadas.map((m) => m.color.clone()); lampadas.forEach((m) => m.color.multiplyScalar(REFLETOR));
  p.r.autoClear = true; cubo.updateMatrixWorld(true); cubo.update(p.r, p.cena); s.autoUpdate = true; lampadas.forEach((m, j) => m.color.copy(cores[j]));
  p.carro.g.visible = true; p.v.ceu.position.copy(ceu);
  alvo = gera.fromCubemap(cubo.renderTarget.texture as THREE.CubeTexture, alvo as never); R.foto.value = alvo.texture;
}
