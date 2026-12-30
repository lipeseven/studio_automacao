// As fotos do teste dos rivais antigos e da batida, uma por segundo inteiro: `render.py teste_batida quadros 0 1 2 ...`.
import * as THREE from "three";
import { rolarRodas } from "../../../../comum/codigo3d/efeitos3d";
import { U } from "./mundo_monza";
import type { Palco } from "./palco";
import { anda, filma, polar } from "./rig";

export type Foto = { nome: string; faz: (p: Palco, k: number) => void };
type P3 = [number, number, number];
const V3 = THREE.Vector3, RETA = 330;
const olhar = (p: Palco, s: number, de: P3, para: P3, fov: number) => { const e = (q: P3) => p.d.em(s + q[0], q[1]).add(new V3(0, q[2], 0)); filma(p, e(de), e(para), fov, { perto: 0.05 }); };
const par = (i: number, j: number): Foto => ({ nome: `rivais ${i} e ${j}`, faz: (p) => { anda(p, p.todos[i], RETA, 0, 3.2); anda(p, p.todos[j], RETA - 3.4, 0, 6.4); olhar(p, RETA, [6.4, -0.9, 3.1], [-1.4, 4.7, 0.35], 40); } });
/** O instante `q` da batida (0 = a batida); câmera em metros a partir do ponto do impacto: [ao longo da pista, para dentro da pista, altura]. */
const bate = (nome: string, q: number, de: P3, para: P3, fov: number, segue = false): Foto => ({ nome, faz: (p, k) => {
  const { fuga: f } = p, t = f.bateEm + q + k, c = (x: number, z: number) => p.d.altura(x, z), e = f.em(t), lugar = (v: P3) => { const r = (segue ? e.p : f.ponto).clone().addScaledVector(f.ao, v[0]).addScaledVector(f.normal, v[1]); r.y = c(r.x, r.z) + v[2]; return r; };
  rolarRodas(p.carro.g, 0, e.kmh / 3.6 > 3 ? 30 : 0); p.carro.g.traverse((o) => { if (o.name === "borrao") o.visible = e.kmh > 30; }); f.assentar(p.carro.g, t, c); p.batida.por(t); p.barreira.por(t); p.brita.por(t); filma(p, lugar(de), lugar(para), fov); p.poeira.por(f.poeira(t, c, 0.45), p.cam.position);
  p.carro.u.inv.value.copy(p.carro.g.matrixWorld).invert(); p.e.foco = f.ponto.clone(); p.e.raioSombra = 160; U.sCarro.value = 5400; } });

export const FOTOS: Foto[] = [
  par(0, 1), par(2, 3), par(4, 5), par(6, 7),
  { nome: "disputa na reta", faz: (p, k) => { const s0 = 560, v = 80; [[1.6, 0.2], [0, 3.0], [-8.5, 3.4], [-10, 0.2], [-18, 2.6], [-26, 0.8]].forEach(([ds, d], i) => anda(p, p.todos[i], s0 + ds + v * k, v, d)); U.sCarro.value = s0; polar(p, s0 + v * k, 1.2, { ang: 163, r: 12.5, h: 2.5, olha: 0, oh: 0.7, fov: 56 }, { perto: 0.1 }); } },
  bate("antes: a traseira saiu", -1.35, [9, 5, 1.5], [0, 0, 0.5], 52, true),
  bate("antes: na brita", -0.35, [8, 6, 1.6], [0, 0, 0.5], 56, true),
  bate("impacto", 0.05, [5, 9, 1.7], [-2, 0.5, 0.6], 50),
  bate("0,15 s", 0.15, [5, 9, 1.7], [-1, 1.0, 0.8], 58),
  bate("0,4 s", 0.4, [6, 11, 1.7], [0, 1.5, 1.1], 62),
  bate("0,9 s", 0.9, [7, 12, 1.9], [2, 2, 0.8], 62),
  bate("parado", 3.5, [8, 11, 2.0], [2, 2.0, 0.5], 58),
  bate("parado de perto", 6, [-4.6, 5.2, 1.5], [-1.3, 0.2, 0.4], 50, true),
  bate("parado do alto", 6, [10, 22, 13], [4, 2, 0], 56),
  bate("barreira por cima", 6, [-7, 7, 4.5], [1, -1.5, 0.2], 56),
];
