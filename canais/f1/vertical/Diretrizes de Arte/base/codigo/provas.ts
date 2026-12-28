// Quadros de prova (render.py <video> quadros 0 1 2 --provas): cada lugar visto fora do filme, para ajustar modelo e luz.
import * as THREE from "three";
import type { Tomada } from "./cenas";
import { filma } from "./rig";
import type { Palco } from "./palco";
import { CLIMAS, type NomeSet } from "./sets";
type P3 = [number, number, number];
const V = (a: number, b: number, c: number) => new THREE.Vector3(a, b, c);
const ver = (n: NomeSet, clima: keyof typeof CLIMAS, a: P3, b: P3, fov: number, f: (p: Palco) => void): Tomada => ({ t: 0, nome: n, faz: (p) => { p.e.dentro = true; p.sala.ligar(n, CLIMAS[clima]); f(p); filma(p, V(...a), V(...b), fov, { perto: 0.02 }); } });
export const PROVAS: Tomada[] = [
  ver("vestiario", "claro", [0.6, 1.4, 2.7], [0, 1.05, 0], 46, (p) => p.sala.anima.vestir(1, { v: 0.6 })),
  ver("vestiario", "claro", [0.5, 1.7, 1.3], [0, 1.55, 0], 42, (p) => p.sala.anima.vestir(1, { v: 1, z: 1, c: 0.55 })),
  ver("vestiario", "claro", [-0.5, 1.4, 1.6], [0, 1.2, 0], 42, (p) => p.sala.anima.vestir(1, { v: 0, col: 1 })),
  ver("pedal", "claro", [1.3, 0.85, 0.1], [0, 0.22, 0.5], 44, (p) => p.sala.anima.pedal(1, 0.6)),
  ver("saunaCarro", "madeira", [-3.2, 2.0, 4.6], [0, 0.8, 0], 52, (p) => p.sala.anima.saunaCarro(1, 0.95, 3)),
  ver("academia", "quente", [-2.4, 1.5, 2.6], [0.1, 0.95, 0.1], 46, (p) => p.sala.anima.bicicleta(3)),
  ver("sauna", "madeira", [1.5, 1.6, 3.0], [-0.4, 1.0, -1], 46, (p) => p.sala.anima.sauna(4)),
  ver("gelo", "frio", [0.9, 1.4, 2.2], [0, 0.95, -0.3], 42, (p) => p.sala.anima.toalha(1, 1.4)),
  ver("gelo", "frio", [1.3, 1.9, 2.0], [0, 0.75, 0], 44, (p) => p.sala.anima.banho(1, 1.4)),
  ver("tecido", "estudio", [1.7, 1.75, 2.4], [0, 0.95, 0], 42, (p) => p.sala.anima.tecido(1, { abre: 1, sua: 1, m: 0.5 })),
  ver("tecido", "estudio", [1.7, 1.75, 2.4], [0, 0.8, 0], 42, (p) => p.sala.anima.tecido(1, { abre: 0, tubos: 1, quente: 1 })),
  ver("corpo", "estudio", [0.3, 1.2, 3.4], [0, 0.95, 0], 42, (p) => p.sala.anima.corpo(1, 0.55, 0.6, 0.2)),
  ver("bancada", "claro", [0.5, 1.6, 2.2], [0.05, 1.12, 0], 42, (p) => p.sala.anima.bancada(1, 1)),
  ver("papel", "estudio", [0.3, 1.5, 3.2], [0, 1.4, 0], 44, (p) => p.sala.anima.papel(1, 0.4)),
  ver("previsao", "estudio", [0.9, 1.7, 3.9], [0, 1.15, 0], 42, (p) => p.sala.anima.previsao(1, 0.9, 1)),
  ver("box", "garagem", [4.2, 2.4, 5.4], [0, 0.9, 0], 50, (p) => p.sala.anima.box(1, 0.4)),
];
