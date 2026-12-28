// Os carros do filme: o genérico atual em várias pinturas lisas, sem marca nem número (sem o halo e mais estreito, vira o de 2016 e 2017).
// Todos no mesmo espaço (frente -z, chão y = 0) e com o mesmo "traje" de shader: contorno de luz na própria pintura, corte
// (um carro vira outro ao longo do comprimento) e fantasma (trama que some na média dos subquadros).
import * as THREE from "three";
import { carro } from "../../../../comum/codigo3d/Carro3D";
import { estercar, rolarRodas, rodasRapidas } from "../../../../comum/codigo3d/efeitos3d";
import { poePilotoNoCarro } from "../../../../comum/codigo3d/freio_cena";
import type { Mundo } from "../../../../comum/codigo3d/mundo";
import type { Dados } from "./dados";
import { pessoa3D, type Pessoa } from "../../../src/comum/corpo";
import { capacete3D, type Capacete } from "../../../src/comum/capacete";

export const SEMENTE = { value: 0 }; // subquadro / total: espalha a trama do fantasma
export type Traje = { inv: { value: THREE.Matrix4 }; corte: { value: THREE.Vector2 }; fantasma: { value: number }; luz: { value: number }; preenche: { value: number }; corLuz: { value: THREE.Color }; corFantasma: { value: THREE.Color } };
export type Ficha = { g: THREE.Group; u: Traje; frente: number; tras: number; bitola: number; raio: number; moderno: boolean; giram: THREE.Object3D[]; dianteiras: THREE.Object3D[]; uP?: Traje; volante?: THREE.Object3D; comp: [number, number]; larg: number; alto: number; piloto?: THREE.Object3D; dono?: Pessoa; casco?: Capacete; halo?: THREE.Object3D };

const novoTraje = (luz: number, preenche: number): Traje => ({ inv: { value: new THREE.Matrix4() }, corte: { value: new THREE.Vector2(0, 0) }, fantasma: { value: 0 }, luz: { value: luz }, preenche: { value: preenche }, corLuz: { value: new THREE.Color("#fff3dc") }, corFantasma: { value: new THREE.Color("#ffe2a8") } });

function vestir(car: THREE.Object3D, u: Traje, fora: Set<THREE.Object3D> = new Set()) {
  const feitos = new Map<THREE.Material, THREE.Material>();
  const veste = (m: THREE.Material) => {
    if (feitos.has(m)) return feitos.get(m)!;
    const n = m.clone(), antes = m.onBeforeCompile.bind(m), chave = m.customProgramCacheKey?.bind(m), padrao = n instanceof THREE.MeshStandardMaterial;
    const temChave = Object.prototype.hasOwnProperty.call(m, "customProgramCacheKey");
    n.onBeforeCompile = (s, r) => {
      antes(s, r);
      Object.assign(s.uniforms, { cInv: u.inv, corte: u.corte, fantasma: u.fantasma, luzC: u.luz, preenche: u.preenche, corLuz: u.corLuz, corF: u.corFantasma, semente: SEMENTE });
      s.vertexShader = "uniform mat4 cInv; varying vec3 vCarro; varying vec3 vOlho;\n" + s.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\n{ vec4 wM = modelMatrix * vec4(transformed, 1.0); vCarro = (cInv * wM).xyz; vOlho = cameraPosition - wM.xyz; }");
      s.fragmentShader = "uniform vec2 corte; uniform float fantasma, luzC, preenche, semente; uniform vec3 corLuz, corF; varying vec3 vCarro; varying vec3 vOlho;\n" + s.fragmentShader
        .replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>
          if (corte.y != 0.0 && (vCarro.z - corte.x) * corte.y > 0.0) discard;`)
        .replace("#include <opaque_fragment>", `${padrao ? `
          { vec3 nC = normalize(cross(dFdx(vCarro), dFdy(vCarro))); float qC = 1.0 - clamp(abs(dot(normalize(vViewPosition), normal)), 0.0, 1.0);
            float altoN = 0.35 + 0.65 * clamp(inverseTransformDirection(normal, viewMatrix).y * 0.7 + 0.45, 0.0, 1.0);
            outgoingLight += corLuz * luzC * pow(qC, 3.4) * altoN + diffuseColor.rgb * preenche;
            if (corte.y != 0.0) outgoingLight += vec3(4.0, 2.6, 1.0) * exp(-abs(vCarro.z - corte.x) * 22.0);
            if (fantasma > 0.0) {
              float gC = fract(fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) + semente);
              if (gC > fantasma * (0.55 + 0.45 * pow(qC, 1.2))) discard;
              outgoingLight = mix(outgoingLight, corF * (0.6 + 1.6 * qC) + outgoingLight * 0.45, 0.72);
            } }` : "if (fantasma > 0.05) discard;"}
          #include <opaque_fragment>`);
    };
    n.customProgramCacheKey = () => "traje_" + (padrao ? "p_" : "b_") + (temChave ? chave!() : "");
    feitos.set(m, n);
    return n;
  };
  car.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && !fora.has(m)) m.material = Array.isArray(m.material) ? m.material.map(veste) : veste(m.material); });
}

export type Tinta = { base: string; clara: string; escura: string; /** faixa do meio */ faixa: string; /** pontas e flechas */ acento: string; capacete: string; listra: string; macacao: string };
export const TINTAS = {
  azul: { base: "#1f4cc4", clara: "#3f78ee", escura: "#10256c", faixa: "#ffffff", acento: "#ffc814", capacete: "#ffc814", listra: "#ffffff", macacao: "#1d3f9e" },
  branco: { base: "#eef0f4", clara: "#ffffff", escura: "#1b2a55", faixa: "#17307c", acento: "#ffc814", capacete: "#ffffff", listra: "#ffc814", macacao: "#1d3f9e" },
  amarelo: { base: "#f5b512", clara: "#ffcf3a", escura: "#1a2550", faixa: "#17307c", acento: "#ffffff", capacete: "#17307c", listra: "#ffffff", macacao: "#17307c" },
  marinho: { base: "#1a2f6e", clara: "#2f4c9c", escura: "#0b1536", faixa: "#ffc814", acento: "#ffffff", capacete: "#eef0f4", listra: "#1f4cc4", macacao: "#eef0f4" },
} satisfies Record<string, Tinta>;
/** Carro atual genérico (o nosso modelo), na pintura pedida. */
export function heroi(cena: THREE.Scene, cam: THREE.PerspectiveCamera, r: THREE.WebGLRenderer, nome: keyof typeof TINTAS = "azul"): Ficha {
  const ti: Tinta = TINTAS[nome];
  const car = carro({ base: ti.base, clara: ti.clara, escura: ti.escura, faixa: ti.faixa, acento: ti.acento });
  const antes = new Set(cena.children);
  cena.add(car);
  poePilotoNoCarro({ cena, cam, r } as unknown as Mundo, car, 0, { chave: "piloto:" + nome, cores: { macacao: ti.macacao, capacete: ti.capacete, detalhe: "#ffffff", faixa: ti.listra } });
  for (const o of [...cena.children]) if (o !== car && !antes.has(o)) car.attach(o);
  // piloto novo (malha única, macacão com cinto) e capacete de verdade no lugar dos simples: copia a pose que a biblioteca calculou
  let velho: THREE.Object3D | null = null; car.traverse((o) => { if (!velho && o.userData.juntas) velho = o; });
  const dono = pessoa3D({ roupa: "macacao", base: ti.macacao, faixa: "#ffc814", detalhe: ti.macacao === "#eef0f4" ? "#1d3f9e" : "#ffffff", semCabeca: true }), casco = capacete3D(nome === "azul" ? {} : { base: ti.capacete, faixa: ti.listra, escuro: ti.escura });
  { const v = velho as unknown as THREE.Object3D, a = v.userData.juntas as Record<string, THREE.Object3D>, b = dono.userData.juntas; car.add(dono); dono.position.copy(v.position); dono.quaternion.copy(v.quaternion); dono.scale.copy(v.scale);
    for (const k of Object.keys(b)) { b[k].quaternion.copy(a[k].quaternion); if (k.startsWith("ombro")) b[k].position.x = a[k].position.x; } b.raiz.position.copy(a.raiz.position); casco.position.set(0, 0.018, 0); b.pescoco.add(casco); v.visible = false; v.traverse((o) => { o.visible = false; }); for (const l of ["E", "D"]) dono.userData.maos[l].visible = false; dono.userData.ajuste.cinto.value = 1; }
  // o briefing deste vídeo não quer marca na tela: saem o letreiro dos flancos dos pneus e o nome no volante
  car.traverse((o) => {
    if (o.name === "lateral_pneu") o.visible = false;
    const img = ((o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined)?.map?.image as { width: number; height: number } | undefined;
    if (img && img.width === 1024 && img.height <= 160) o.visible = false;
  });
  rodasRapidas(car, 40); // cria os discos borrados já aqui (o traje cobre tudo)
  car.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    m.castShadow = m.receiveShadow = true;
    m.frustumCulled = false;
    for (const x of Array.isArray(m.material) ? m.material : [m.material]) if (x instanceof THREE.MeshStandardMaterial) { x.envMapIntensity = x.roughness < 0.45 ? 0.7 : 0.25; x.roughness = x.roughness >= 0.45 ? 1 : Math.min(x.roughness, 0.22); }
  });
  const L3 = (h: string, k = 1) => { const c = new THREE.Color(h).multiplyScalar(k); return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`; };
  // pintura: flechas na lateral e na tampa, ponta do bico (no shader: borda nítida, sem serrilhado)
  const pintar = (peca: string, corpo: string) => car.traverse((g) => g.userData.peca === peca && g.traverse((o) => {
    const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
    if (!m?.vertexColors) return;
    m.onBeforeCompile = (x) => {
      x.vertexShader = "varying vec3 vL;\n" + x.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvL = position;");
      x.fragmentShader = "varying vec3 vL;\n" + x.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>\n{ vec3 branco = ${L3(ti.faixa, 0.8)}, amarelo = ${L3(ti.acento, ti.acento === "#ffffff" ? 0.8 : 1)}; ${corpo} }`);
    };
    m.customProgramCacheKey = () => "pintura_" + peca + nome;
  }));
  const flecha = "float u = vL.z - 0.22 + (vL.y - 0.4) * 1.3; if (vL.y > 0.24 && u > 0.0 && u < 0.64) diffuseColor.rgb = u < 0.2 ? branco : amarelo;";
  for (const l of ["sidepod_esquerda", "sidepod_direita"]) pintar(l, flecha);
  // casca e tampa repintadas no shader: a faixa do meio e a barriga escura saem com borda nítida (antes, dentes por vértice)
  const tinta = [ti.base, ti.clara, ti.escura];
  const chapa = `vec3 pn = mix(${L3(tinta[0])}, ${L3(tinta[1])}, clamp((vL.y - 0.42) * 0.9, 0.0, 0.6)); if (vL.y < 0.2) pn = ${L3(tinta[2])}; if (abs(vL.x) < 0.055 + max(0.0, -vL.z) * 0.004 && vL.y > 0.3) pn = branco;`;
  pintar("tampa_do_motor", chapa + " if (diffuseColor.r + diffuseColor.g + diffuseColor.b > 0.04) diffuseColor.rgb = pn; " + "if (vL.y > 0.24 && vL.z > 0.95 + (0.75 - vL.y) * 0.9) diffuseColor.rgb = amarelo; else if (vL.y > 0.24 && vL.z > 0.78 + (0.75 - vL.y) * 0.9) diffuseColor.rgb = branco;");
  pintar("monocoque", chapa + " { float ec = pow(vL.x / 0.235, 2.0) + pow((vL.z + 0.34) / 0.42, 2.0); if (ec > 1.0) diffuseColor.rgb = pn; } if (vL.z < -2.22) diffuseColor.rgb = amarelo; else if (vL.z < -2.02) diffuseColor.rgb = branco;");
  const u = novoTraje(0.34, 0.10);
  // o piloto (corpo, capacete, luvas) tem traje próprio: continua inteiro quando a carroceria vira fantasma
  const uP = novoTraje(0.2, 0.06); uP.inv = u.inv; const dele = new Set<THREE.Object3D>(); dono.traverse((o) => dele.add(o)); const vol = (velho as unknown as THREE.Object3D).userData.volante as THREE.Object3D | null; if (vol) { vestir(vol, uP); vol.traverse((q) => dele.add(q)); } else car.traverse((o) => { if (o.name === "mao_E" || o.name === "mao_D") { vestir(o, uP); o.traverse((q) => dele.add(q)); } }); vestir(dono, uP); vestir(car, u, dele);
  return { g: car, u, uP, frente: 1.55, tras: 1.85, bitola: 0.8, raio: 0.36, moderno: true, giram: [], dianteiras: [], comp: [-2.78, 2.75], larg: 0.95, alto: 1.05, dono, casco, halo: car.children.find((o) => o.userData.peca === "halo") };
}

export type Pose = { s: number; d?: number; giro?: number; v?: number; esterco?: number; rodas?: number };
/** Assenta o carro no piso de verdade: metro `s`, `d` metros à direita da linha, `giro` rad (+ = nariz para a direita). As 4
 *  rodas dizem a altura e a inclinação. `rodas` = metros rolados (padrão: o próprio metro); v = 0 deixa as rodas paradas. */
export function assentar(dd: Dados, f: Ficha, o: Pose) {
  const { s, d = 0, giro = 0, v = 60 } = o, c = dd.naLinha(s), cs = Math.cos(giro), sn = Math.sin(giro);
  const y = (fr: number, la: number) => dd.piso(s + fr * cs - la * sn, d + fr * sn + la * cs);
  const fd = y(f.frente, f.bitola), fe = y(f.frente, -f.bitola), td = y(-f.tras, f.bitola), te = y(-f.tras, -f.bitola), ent = f.frente + f.tras;
  const yf = (fd + fe) / 2, yt = (td + te) / 2, alt = (yf * f.tras + yt * f.frente) / ent, sobe = (yf - yt) / ent, rola = (fd + td - fe - te) / 4 / f.bitola;
  const hx = c.tx * cs - c.tz * sn, hz = c.tz * cs + c.tx * sn;
  const fr = new THREE.Vector3(hx, sobe, hz).normalize(), di = new THREE.Vector3(-hz, rola, hx).normalize(), ci = new THREE.Vector3().crossVectors(di, fr).normalize(), tr = fr.clone().negate();
  f.g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(ci, tr).normalize(), ci, tr));
  f.g.position.set(c.x - c.tz * d, alt + 0.012, c.z + c.tx * d);
  const est = o.esterco ?? -Math.sign(c.curv) * 0.3 * (1 - Math.exp(-Math.abs(c.curv) * 3.4 / 0.09)), m = o.rodas ?? s;
  if (f.moderno) {
    f.g.traverse((x) => { if (x.name === "borrao") x.visible = false; });
    estercar(f.g, est);
    rolarRodas(f.g, m, v);
  } else {
    for (const r of f.giram) r.rotation.x = -((m / f.raio) % (Math.PI * 2));
    for (const r of f.dianteiras) r.rotation.y = est;
  }
  f.g.visible = true;
  f.g.updateMatrixWorld(true);
  f.u.inv.value.copy(f.g.matrixWorld).invert();
}

/** Assenta o carro num ponto qualquer do chão (fora da linha): posição no mundo, direção do nariz e metros rolados. */
export function assentarLivre(dd: Dados, f: Ficha, o: { x: number; z: number; tx: number; tz: number; metros: number; v: number; esterco?: number; sobe?: number }) {
  const L = Math.hypot(o.tx, o.tz), hx = o.tx / L, hz = o.tz / L, h = (a: number, b: number) => dd.altura(o.x + hx * a - hz * b, o.z + hz * a + hx * b), y = (h(1.5, 0) + h(-1.8, 0)) / 2;
  const fr = new THREE.Vector3(hx, (h(1.5, 0) - h(-1.8, 0)) / 3.3, hz).normalize(), di = new THREE.Vector3(-hz, (h(0, 0.9) - h(0, -0.9)) / 1.8, hx).normalize(), ci = new THREE.Vector3().crossVectors(di, fr).normalize(), tr = fr.clone().negate();
  f.g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(ci, tr).normalize(), ci, tr)); f.g.position.set(o.x, y + 0.012 + (o.sobe ?? 0), o.z);
  f.g.traverse((x) => { if (x.name === "borrao") x.visible = false; }); estercar(f.g, o.esterco ?? 0); rolarRodas(f.g, o.metros, o.v); f.g.visible = true; f.g.updateMatrixWorld(true); f.u.inv.value.copy(f.g.matrixWorld).invert();
}
