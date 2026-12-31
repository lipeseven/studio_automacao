// O traçado da pista desenhado por cima do asfalto, os marcos das curvas e a vista do alto. Serve a qualquer pista que dados.ts leia.
//
// AO MONTAR O PALCO (d = Dados da pista; CONTORNO = contorno.json: bordas do asfalto, feito por ferramentas/contorno.py)
//   const tracado = tracadoEF1(d, CONTORNO); cena.add(tracado.malha);
//   const marcos = marcosDeCurva(d, [{ s: 885, lado: 1 }, ...]); cena.add(marcos.grupo);
// EM `limpar`:   tracado.limpar(); marcos.esconder();
// NA TOMADA
//   tracado.cheio(k, 13);                         // faixa cheia, para a vista do alto; k 0 a 1 = quanto da volta já foi desenhada; 13 = meia largura (m)
//   tracado.cheio(1, 13, [[0, 830], [2990, 3790]]);   // até 4 trechos acesos em amarelo; o resto fica branco
//   tracado.contorno(780, 1040, k, 0.8);          // só as duas bordas do asfalto, do metro 780 ao 1040, acendendo em 0,8 s (vista aberta de uma curva)
//   const v = vistaDoAlto(d, 50);                 // câmera a prumo com a volta inteira no quadro em pé, abaixo da legenda: filma(p, v.pos, v.alvo, 50)
//   marcos.por((i) => (k - 3.5 - i * 0.085) / 0.3, 40);   // cada marco estoura na sua hora (0 a 1); 40 = raio em metros
import * as THREE from "three";

type Ponto = { x: number; z: number; tx: number; tz: number };
/** O que se usa dos Dados da pista. */
export type PistaDoTracado = { volta: number; naLinha: (s: number) => Ponto; em: (s: number, d: number) => THREE.Vector3 };
/** Bordas [esquerda, direita] do asfalto, em metros a partir da linha ideal, em passos iguais pela volta. */
export type Contorno = { bordas: number[][] };
const lim = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x)), suave = (x: number) => { const k = lim(x); return k * k * k * (k * (k * 6 - 15) + 10); };

export type Tracado = ReturnType<typeof tracadoEF1>;
export function tracadoEF1(d: PistaDoTracado, c: Contorno, cor = "#ffc21a") {
  // f = (de, até, largura, altura): largura > 0 = faixa cheia com essa meia largura; < 0 = só as bordas, com essa espessura
  const f = { value: new THREE.Vector4() }, tr = { value: Array.from({ length: 4 }, () => new THREE.Vector2()) };
  const pos: number[] = [], m: number[] = [], b: number[] = [], ind: number[] = [], n = c.bordas.length;
  for (let i = 0; i <= n; i++) {
    const s = (i / n) * d.volta, [e, r] = c.bordas[i % n], q = d.naLinha(s), p = d.em(s, (e + r) / 2), y = Math.max(p.y, d.em(s, e).y, d.em(s, r).y);
    for (const l of [-1, 1]) { pos.push(p.x, y, p.z); m.push(s, -q.tz * l, q.tx * l); b.push((r - e) / 2, l); }
    if (i) { const k = i * 2; ind.push(k - 2, k, k - 1, k - 1, k, k + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("m", new THREE.Float32BufferAttribute(m, 3)); g.setAttribute("b", new THREE.Float32BufferAttribute(b, 2)); g.setIndex(ind);
  const malha = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, uniforms: { f, tr, cor: { value: new THREE.Color(cor) } },
    vertexShader: "attribute vec3 m; attribute vec2 b; varying float s, l, w; uniform vec4 f; void main(){ s = m.x; l = b.y; w = f.z > 0.0 ? f.z : b.x - f.z * 0.5; gl_Position = projectionMatrix * viewMatrix * vec4(position + vec3(m.y * w, f.w, m.z * w), 1.0); }",
    fragmentShader: `varying float s, l, w; uniform vec4 f; uniform vec2 tr[4]; uniform vec3 cor; void main(){ if (s < f.x || s > f.y || (f.z < 0.0 && (1.0 - abs(l)) * w > -f.z)) discard; float on = 0.0, ha = 0.0; for (int i = 0; i < 4; i++) { ha = max(ha, step(0.5, tr[i].y)); on = max(on, step(tr[i].x, s) * step(s, tr[i].y)); }
      float p = f.z < 0.0 ? 0.0 : exp(-(f.y - s) / 60.0) * step(f.y, ${(d.volta - 3).toFixed(1)}); vec3 c = ha > 0.5 ? mix(vec3(0.86, 0.90, 0.96), cor * 1.5, on) : cor * 1.5; gl_FragColor = vec4(mix(c, vec3(3.2, 3.0, 2.4), p), 1.0); }` }));
  malha.frustumCulled = false; malha.visible = false;
  return {
    malha,
    limpar() { malha.visible = false; f.value.set(0, 0, 0, 0); tr.value.forEach((x) => x.set(0, 0)); },
    /** Faixa cheia até a fração `ate` da volta (a ponta corre mais clara). Sem `trechos`, tudo amarelo. */
    cheio(ate: number, larg: number, trechos: [number, number][] = []) { malha.visible = ate > 0; f.value.set(0, ate * (d.volta + 1), larg, 6); trechos.forEach(([a, z], i) => tr.value[i].set(a, z)); },
    /** As duas bordas do asfalto acendem do metro `a` ao `z` em `dura` segundos; `k` = segundos na tomada. */
    contorno(a: number, z: number, k: number, dura = 1.0, esp = 1.5) { malha.visible = true; f.value.set(a, a + (z - a) * suave((k + 0.15) / (dura + 0.15)), -esp, 0.3); },
  };
}

/** Câmera a prumo sobre a volta inteira, no quadro 9:16: o traçado ocupa uns 62% do lado apertado e desce no quadro para livrar a legenda. */
export function vistaDoAlto(d: PistaDoTracado, fov = 50, o: { ocupa?: number; desce?: number } = {}) {
  const c = new THREE.Box3(); for (let s = 0; s < d.volta; s += 20) c.expandByPoint(d.em(s, 0));
  const m = c.getCenter(new THREE.Vector3()), t = c.getSize(new THREE.Vector3()), meia = Math.max(t.z / 2, (t.x / 2) * (16 / 9)) / (o.ocupa ?? 0.62), alto = meia / Math.tan((fov * Math.PI) / 360), z = m.z - meia * (o.desce ?? 0.19);
  return { pos: new THREE.Vector3(m.x, m.y + alto, z + 50), alvo: new THREE.Vector3(m.x, m.y, z) };
}

export type Curva = { /** metro da volta */ s: number; /** 1 = marco à direita da pista, -1 = à esquerda (nas chicanes alterne, para não se cobrirem) */ lado: 1 | -1 };
export type Marcos = ReturnType<typeof marcosDeCurva>;
/** Um disco por curva, ao lado da pista e preso a ela por uma haste, para a vista do alto. */
export function marcosDeCurva(d: PistaDoTracado, curvas: Curva[], o: { fora?: number; fundo?: string; miolo?: string } = {}) {
  const fora = o.fora ?? 88, fundo = o.fundo ?? "#ffffff", grupo = new THREE.Group(), disco = new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), haste = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, 0.5);
  const tinta = (h: string, k: number) => new THREE.MeshBasicMaterial({ color: new THREE.Color(h).multiplyScalar(1.7), depthTest: false, transparent: true, toneMapped: false, polygonOffset: true, polygonOffsetUnits: -k });
  const pts = curvas.map(({ s, lado }) => {
    const g = new THREE.Group(), a = new THREE.Mesh(disco, tinta(fundo, 1)), b = new THREE.Mesh(disco, tinta(o.miolo ?? "#1d3f9e", 2)), h = new THREE.Mesh(haste, tinta(fundo, 1)), q = d.naLinha(s), v = new THREE.Vector3(-q.tz, 0, q.tx).multiplyScalar(lado);
    a.renderOrder = 7; b.renderOrder = 8; h.renderOrder = 6; b.scale.setScalar(0.62); h.rotation.y = Math.atan2(-v.x, -v.z); h.scale.set(9, 1, fora); g.add(a, b); g.position.copy(d.em(s, 0)).addScaledVector(v, fora); g.position.y += 30; h.position.copy(g.position); grupo.add(g, h); return { g, h };
  });
  const esconder = () => { grupo.visible = false; }; esconder();
  return {
    grupo, esconder,
    /** `k(i)` = 0 a 1: quanto o marco `i` já entrou (ele estoura um pouco antes de assentar). */
    por(k: (i: number) => number, raio: number) { grupo.visible = true; pts.forEach(({ g, h }, i) => { const u = lim(k(i)), e = u <= 0 ? 0 : 1 + 0.45 * Math.sin(u * Math.PI) * (1 - u); g.visible = h.visible = u > 0; g.scale.setScalar(Math.max(0.01, raio * Math.min(1, u * 3) * e)); }); },
  };
}
