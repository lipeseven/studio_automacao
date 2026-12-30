// As fotos do teste do anel, uma por segundo inteiro: `render.py teste_anel quadros 0 1 2 ...`.
import * as THREE from "three";
import { U } from "./mundo_monza";
import type { Palco } from "./palco";
import { filma, polar } from "./rig";

export type Foto = { nome: string; faz: (p: Palco, k: number) => void };
type P3 = [number, number, number];
const V3 = THREE.Vector3;

/** Câmera presa ao anel: [metro, lado, altura acima do concreto ou do chão ao lado] para câmera e alvo. */
const noAnel = (nome: string, uso: number, de: P3, para: P3, fov: number, o: { carro?: [number, number]; sombra?: number } = {}): Foto => ({ nome, faz: (p) => {
  const a = p.anel, q = ([s, l, h]: P3) => { const w = a.meia(s), e = a.em(s, Math.max(-w, Math.min(w, l))); if (Math.abs(l) > w) { const x = new V3(e.dentro.x, 0, e.dentro.z).normalize(); e.p.addScaledVector(x, l - Math.sign(l) * w); e.p.y = a.solo(s, l); } return e.p.add(new V3(0, h, 0)); };
  a.aparencia(uso); if (o.carro) { a.assentar(p.carro.g, ...o.carro); p.carro.g.visible = true; p.carro.u.inv.value.copy(p.carro.g.matrixWorld).invert(); p.e.focoCarro = p.carro.g.position.clone(); }
  p.e.foco = q(para); p.e.raioSombra = o.sombra ?? 160; filma(p, q(de), q(para), fov); } });
const alto = (nome: string, uso: number, de: P3, para: P3, fov: number, o: { fita?: [number, number, number]; sombra?: number; dens?: number } = {}): Foto => ({ nome, faz: (p) => {
  p.anel.aparencia(uso); p.e.foco = new V3(para[0], p.d.altura(para[0], para[2]), para[2]); p.e.raioSombra = o.sombra ?? 420; p.e.dens = o.dens ?? 0.5; if (o.fita) { p.anel.fita(...o.fita, { porCima: true }); p.e.nuvens = false; }
  filma(p, new V3(...de), new V3(...para), fov); } });

export const FOTOS: Foto[] = [
  noAnel("hoje: subindo o concreto", 0, [700, 5, 1.5], [745, -2, 2], 66),
  noAnel("em uso: mesma vista", 1, [700, 5, 1.5], [745, -2, 2], 66),
  noAnel("hoje: perfil da inclinação", 0, [640, 16, 2.4], [668, -4, 1.0], 60),
  noAnel("em uso: perfil, com carro", 1, [600, 13, 2.2], [618, -1, 1.4], 60, { carro: [618, -1.5] }),
  noAnel("hoje: por trás, a estrutura", 0, [730, -13, 2.0], [752, -6, 2.5], 72),
  noAnel("hoje: olhando para cima", 0, [2903, 4.2, 0.8], [2909, -6, 1.8], 74),
  alto("hoje: curva norte do alto", 0, [-330, 110, -330], [-70, 44, -480], 56),
  alto("em uso: curva sul do alto", 1, [-330, 150, 1420], [-150, 35, 1230], 60),
  alto("ponte sobre a pista de hoje", 0, [190, 56, -350], [268, 45, -395], 62, { sombra: 200 }),
  { nome: "ponte vista da pista", faz: (p) => { p.anel.aparencia(0); U.sCarro.value = 3500; polar(p, 3520, 0, { ang: 10, r: 8, h: 1.8, olha: 40, oh: 3, fov: 58 }); p.e.velo = 0; } },
  alto("traçado combinado de cima", 0, [231, 3300, 14], [230, 40, -16], 50, { fita: [0, 10013, 11], sombra: 1500, dens: 0.02 }),
  alto("traçado combinado inclinado", 0, [-900, 900, 1900], [150, 40, -80], 58, { fita: [0, 7300, 9], sombra: 1500, dens: 0.3 }),
  alto("anel inteiro em uso", 1, [900, 700, 1300], [100, 40, 300], 60, { sombra: 1200, dens: 0.2 }),
  alto("emenda norte com a reta", 1, [-330, 60, 120], [-300, 42, -60], 60),
  alto("emenda sul com a reta", 1, [-400, 80, 1000], [-405, 38, 780], 60),
  noAnel("reta leste hoje", 0, [1700, 0, 2.2], [1760, 0, 1], 60),
];
