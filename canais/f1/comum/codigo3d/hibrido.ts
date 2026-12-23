// Unidade de potência híbrida de 2026 no espaço do CARRO: V6 turbo a 90° (sem MGU-H), MGU-K ligado ao virabrequim por
// engrenagens, Energy Store selada sob o tanque, eletrônica de controle, câmbio, diferencial e semieixos até as rodas.
// Substitui o esquema de blocos coloridos (card 81, 2026-12-04). Mesmos nomes de peça e mesmos centros do esquema antigo
// (motor z 1,05; mgu_k -0,27/0,26/0,82; bateria 0/0,16/0,42; cambio z 1,62; eixo z 1,85): as cenas antigas continuam mirando certo.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { peca } from "./desmonte";

type P = [number, number, number];

const material = (cor: string, metal: number, rug: number, emis = 0, corEmis = cor) =>
  new THREE.MeshStandardMaterial({ color: cor, metalness: metal, roughness: rug, emissive: corEmis, emissiveIntensity: emis, envMapIntensity: 2.2 });

export function criarHibrido() {
  const g = new THREE.Group();
  const aluminio = material("#b9bfc9", 0.85, 0.34, 0.05);
  const fundido = material("#6f757f", 0.7, 0.55, 0.05);
  const escuro = material("#262a31", 0.55, 0.5, 0.06, "#3a404a");
  const carbono = material("#171a20", 0.35, 0.38, 0.1, "#232936");
  const aco = material("#d5d9e0", 0.95, 0.22, 0.04);
  const escape = material("#9a6b45", 0.85, 0.38, 0.12);
  const escapeQuente = material("#6c5a72", 0.85, 0.34, 0.12);
  const laranja = material("#ff7a1a", 0.15, 0.45, 0.45);
  const cobre = material("#d9894a", 0.9, 0.3, 0.22);
  const ouro = material("#f2c238", 0.8, 0.3, 0.26);
  const azul = material("#2f7bff", 0.4, 0.35, 0.8);
  const tampa = material("#1d2f5c", 0.6, 0.32, 0.18);

  const poe = (pai: THREE.Object3D, geo: THREE.BufferGeometry, m: THREE.Material, p: P, r: P = [0, 0, 0]) => {
    const o = new THREE.Mesh(geo, m);
    o.position.set(...p);
    o.rotation.set(...r);
    pai.add(o);
    return o;
  };
  const caixa = (pai: THREE.Object3D, t: P, m: THREE.Material, p: P, raio = 0.012, r: P = [0, 0, 0]) =>
    poe(pai, new RoundedBoxGeometry(t[0], t[1], t[2], 3, Math.min(raio, Math.min(...t) / 2.1)), m, p, r);
  /** cilindro deitado no eixo z (comprimento do carro) */
  const cilZ = (pai: THREE.Object3D, r: number, h: number, m: THREE.Material, p: P, lados = 32) =>
    poe(pai, new THREE.CylinderGeometry(r, r, h, lados), m, p, [Math.PI / 2, 0, 0]);
  const cilX = (pai: THREE.Object3D, r: number, h: number, m: THREE.Material, p: P, lados = 24) =>
    poe(pai, new THREE.CylinderGeometry(r, r, h, lados), m, p, [0, 0, Math.PI / 2]);
  const tubo = (pai: THREE.Object3D, pts: P[], r: number, m: THREE.Material) =>
    poe(pai, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((v) => new THREE.Vector3(...v))), 40, r, 10), m, [0, 0, 0]);
  const engrenagem = (pai: THREE.Object3D, r: number, esp: number, p: P, dentes: number, m: THREE.Material) => {
    cilZ(pai, r, esp, m, p);
    for (let i = 0; i < dentes; i++) {
      const a = (i / dentes) * Math.PI * 2;
      caixa(pai, [0.012, 0.012, esp], m, [p[0] + Math.cos(a) * r, p[1] + Math.sin(a) * r, p[2]], 0.002, [0, 0, a]);
    }
    cilZ(pai, r * 0.34, esp * 1.5, escuro, p, 16);
  };

  // ------------------------------------------------------------------ V6 turbo
  const motor = peca(new THREE.Group(), "motor", [0, 0.5, 0], 0);
  caixa(motor, [0.26, 0.15, 0.56], fundido, [0, 0.29, 1.05], 0.035); // cárter / bloco
  caixa(motor, [0.2, 0.045, 0.5], escuro, [0, 0.198, 1.05], 0.015);
  for (let i = 0; i < 6; i++) caixa(motor, [0.275, 0.12, 0.012], aluminio, [0, 0.29, 0.82 + i * 0.092], 0.004);
  for (const s of [-1, 1]) {
    const banco = new THREE.Group();
    banco.position.set(s * 0.1, 0.405, 1.05);
    banco.rotation.z = -s * (Math.PI / 4.4);
    motor.add(banco);
    caixa(banco, [0.13, 0.11, 0.48], fundido, [0, 0, 0], 0.02); // camisas
    caixa(banco, [0.145, 0.055, 0.5], aluminio, [0, 0.078, 0], 0.018); // cabeçote
    caixa(banco, [0.12, 0.045, 0.47], tampa, [0, 0.122, 0], 0.02); // tampa de comando
    for (let i = 0; i < 3; i++) {
      poe(banco, new THREE.CylinderGeometry(0.027, 0.027, 0.035, 20), escuro, [0, 0.157, -0.15 + i * 0.15]);
      poe(banco, new THREE.CylinderGeometry(0.012, 0.012, 0.045, 12), aco, [0, 0.176, -0.15 + i * 0.15]);
    }
    for (let i = 0; i < 8; i++) for (const lx of [-0.058, 0.058]) poe(banco, new THREE.SphereGeometry(0.008, 10, 8), aco, [lx, 0.147, -0.21 + i * 0.06]);
    // escapamento: três primários que descem por fora e juntam no coletor, até a turbina atrás do motor
    for (let i = 0; i < 3; i++) {
      const z = 0.9 + i * 0.15;
      tubo(motor, [[s * 0.17, 0.42, z], [s * 0.255, 0.39, z + 0.02], [s * 0.25, 0.3, z + 0.1], [s * 0.19, 0.29, 1.32]], 0.021, i % 2 ? escape : escapeQuente);
    }
    tubo(motor, [[s * 0.19, 0.29, 1.28], [s * 0.15, 0.34, 1.37], [s * 0.06, 0.44, 1.38]], 0.031, escape);
    tubo(motor, [[s * 0.07, 0.54, 0.86], [s * 0.11, 0.5, 0.9], [s * 0.11, 0.49, 1.22]], 0.007, laranja);
  }
  // plênum e dutos de admissão
  poe(motor, new THREE.CapsuleGeometry(0.062, 0.28, 8, 24), carbono, [0, 0.568, 1.0], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) tubo(motor, [[s * 0.03, 0.545, 0.88 + i * 0.12], [s * 0.085, 0.545, 0.89 + i * 0.12], [s * 0.1, 0.51, 0.9 + i * 0.12]], 0.019, aluminio);
  // turbo: caracol do compressor, eixo e turbina
  poe(motor, new THREE.TorusGeometry(0.062, 0.033, 18, 40), aluminio, [0, 0.47, 1.34]);
  cilZ(motor, 0.045, 0.07, aco, [0, 0.47, 1.34]);
  for (let i = 0; i < 9; i++) caixa(motor, [0.006, 0.075, 0.012], escuro, [0, 0.47, 1.298], 0.002, [0, 0, (i / 9) * Math.PI]);
  cilZ(motor, 0.016, 0.09, aco, [0, 0.47, 1.4]);
  poe(motor, new THREE.TorusGeometry(0.05, 0.028, 16, 36), escape, [0, 0.47, 1.45]);
  tubo(motor, [[0.06, 0.5, 1.33], [0.08, 0.58, 1.26], [0.03, 0.595, 1.15]], 0.027, carbono);
  tubo(motor, [[0, 0.47, 1.48], [0, 0.46, 1.62], [0, 0.5, 1.85], [0, 0.5, 2.05]], 0.035, escape);

  // ------------------------------------------------------------------ MGU-K (protagonista: dourado, aletado, engrenado)
  const mgu = peca(new THREE.Group(), "mgu_k", [-0.4, 0.2, 0], 0);
  const mx = -0.27, my = 0.26, mz = 0.82;
  cilZ(mgu, 0.074, 0.2, ouro, [mx, my, mz]);
  for (let i = 0; i < 9; i++) cilZ(mgu, 0.088, 0.008, ouro, [mx, my, mz - 0.08 + i * 0.02]);
  cilZ(mgu, 0.091, 0.026, aluminio, [mx, my, mz - 0.108]);
  cilZ(mgu, 0.091, 0.026, aluminio, [mx, my, mz + 0.108]);
  poe(mgu, new THREE.TorusGeometry(0.058, 0.014, 12, 40), cobre, [mx, my, mz - 0.128]); // enrolamento à mostra na tampa
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    caixa(mgu, [0.018, 0.026, 0.014], cobre, [mx + Math.cos(a) * 0.037, my + Math.sin(a) * 0.037, mz - 0.127], 0.003, [0, 0, a - Math.PI / 2]);
    poe(mgu, new THREE.SphereGeometry(0.0075, 8, 8), escuro, [mx + Math.cos(a) * 0.079, my + Math.sin(a) * 0.079, mz - 0.123]);
  }
  cilZ(mgu, 0.019, 0.33, aco, [mx, my, mz + 0.02]); // eixo
  engrenagem(mgu, 0.06, 0.03, [mx, my, mz + 0.165], 18, aco);
  engrenagem(mgu, 0.05, 0.03, [mx + 0.115, my + 0.012, mz + 0.165], 15, fundido); // intermediária
  engrenagem(mgu, 0.062, 0.03, [mx + 0.228, my + 0.018, mz + 0.165], 18, aco); // no virabrequim
  caixa(mgu, [0.06, 0.04, 0.09], escuro, [mx, my + 0.098, mz - 0.03], 0.01); // caixa de terminais
  for (let i = -1; i <= 1; i++)
    tubo(mgu, [[mx + i * 0.017, my + 0.115, mz - 0.05], [mx + i * 0.019, my + 0.14, mz - 0.14], [-0.19 + i * 0.019, 0.27, 0.64], [-0.16 + i * 0.019, 0.22, 0.54]], 0.0085, laranja);

  // ------------------------------------------------------------------ Energy Store: pacote baixo, selado, sob o tanque
  const bat = peca(new THREE.Group(), "bateria", [0, -0.2, 0], 0);
  caixa(bat, [0.5, 0.035, 0.4], aluminio, [0, 0.095, 0.42], 0.01); // base
  caixa(bat, [0.46, 0.105, 0.36], carbono, [0, 0.16, 0.42], 0.022);
  for (let i = 0; i < 6; i++) {
    const x = -0.18 + i * 0.072;
    caixa(bat, [0.05, 0.02, 0.31], tampa, [x, 0.218, 0.42], 0.006); // tampa dos módulos
    caixa(bat, [0.008, 0.007, 0.27], azul, [x, 0.231, 0.42], 0.002); // friso de estado
  }
  for (const x of [-0.243, 0.243]) for (const z of [0.27, 0.37, 0.47, 0.57]) poe(bat, new THREE.CylinderGeometry(0.011, 0.011, 0.02, 12), aco, [x, 0.118, z]);
  for (const z of [0.239, 0.601]) caixa(bat, [0.4, 0.012, 0.006], azul, [0, 0.165, z], 0.002);
  // eletrônica de controle (entre a bateria e o MGU-K)
  caixa(bat, [0.14, 0.055, 0.11], escuro, [-0.13, 0.265, 0.55], 0.012);
  for (let i = 0; i < 6; i++) caixa(bat, [0.006, 0.022, 0.1], aluminio, [-0.18 + i * 0.02, 0.303, 0.55], 0.002);
  for (let i = -1; i <= 1; i++) cilZ(bat, 0.015, 0.03, laranja, [-0.16 + i * 0.019, 0.22, 0.612], 12);

  // ------------------------------------------------------------------ câmbio
  const camb = peca(new THREE.Group(), "cambio", [0, 0.3, 0.3], 0);
  poe(camb, new THREE.CylinderGeometry(0.1, 0.145, 0.46, 8), fundido, [0, 0.32, 1.62], [Math.PI / 2, Math.PI / 8, 0]);
  for (let i = 0; i < 6; i++) poe(camb, new THREE.TorusGeometry(0.137 - i * 0.0065, 0.0075, 8, 8), aluminio, [0, 0.32, 1.44 + i * 0.072], [0, 0, Math.PI / 8]);
  cilZ(camb, 0.05, 0.1, aco, [0, 0.29, 1.35]); // entrada do virabrequim
  caixa(camb, [0.06, 0.05, 0.2], escuro, [0.085, 0.43, 1.58], 0.012);
  tubo(camb, [[0.09, 0.45, 1.5], [0.15, 0.42, 1.4], [0.13, 0.36, 1.24]], 0.009, aco);

  // ------------------------------------------------------------------ diferencial e semieixos
  const eixo = peca(new THREE.Group(), "eixo_traseiro", [0, 0, 0], 0);
  poe(eixo, new THREE.SphereGeometry(0.105, 32, 20), fundido, [0, 0.35, 1.85]).scale.set(0.9, 1, 1);
  for (const s of [-1, 1]) {
    cilX(eixo, 0.074, 0.025, aluminio, [s * 0.09, 0.355, 1.85]);
    cilX(eixo, 0.027, 0.6, aco, [s * 0.4, 0.36, 1.85]);
    for (const x of [0.15, 0.64]) {
      for (let i = 0; i < 5; i++) cilX(eixo, 0.054 - Math.abs(i - 2) * 0.007, 0.012, escuro, [s * (x + (i - 2) * 0.015), 0.358, 1.85]);
    }
    cilX(eixo, 0.062, 0.03, aluminio, [s * 0.705, 0.36, 1.85]);
  }

  g.add(motor, mgu, bat, camb, eixo);
  // Desenha DEPOIS da casca em vidro (renderOrder 10 do raio-X) e continua gravando profundidade: as peças ficam opacas e
  // nítidas sobre o vidro azul, sem o véu da carroceria por cima. Com a casca opaca, a profundidade dela as esconde.
  g.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    Object.assign(m.material as THREE.Material, { transparent: true, depthWrite: true });
    m.renderOrder = 12;
  });
  return g;
}
