// Bonecos NOVOS do canal (pitlane de capacete, homem e mulher da equipe de fone) no traço do Vertical, parados em pose.
// Arquivos na pasta `public` do vídeo: bonecos_ef1/<nome>.glb (de dados/modelos3d/bonecos/desenho/saida). Origem nos pés, frente -z, metros.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { staticFile } from "remotion";
import { capaceteEF1, carregarCapaceteEF1 } from "./capacete_ef1";

export type NomeBoneco = "pitlane" | "homem" | "mulher";
const cenas: Partial<Record<NomeBoneco, THREE.Group>> = {}; let vindo: Promise<void> | null = null;
export const carregarBonecosEF1 = (pasta = "bonecos_ef1"): Promise<void> => (vindo ??= Promise.all([carregarCapaceteEF1(), ...(["pitlane", "homem", "mulher"] as const).map((n) => new GLTFLoader().loadAsync(staticFile(`${pasta}/${n}.glb`)).then((g) => { cenas[n] = g.scene; }))]).then(() => {}));

/** Pano e pele foscos, de cor cheia; só capacete e fone brilham. Fios de cabelo recortados pelo alfa. */
export function bonecoEF1(nome: NomeBoneco): THREE.Group {
  const de = cenas[nome]; if (!de) throw new Error("bonecos_ef1: chame carregarBonecosEF1() antes");
  const g = de.clone(true);
  g.traverse((o) => {
    const m = o as THREE.Mesh; if (!m.isMesh) return; const v = m.material as THREE.MeshStandardMaterial, n = v.name, liso = /ef1_|fone/.test(n), vidro = /transparente/.test(n), cabelo = /hair/i.test(n);
    if (v.map) v.map.anisotropy = 16; const cor = v.color.clone(); if (!v.map && Math.max(cor.r, cor.g, cor.b) < 0.02) cor.set("#23242f"); // preto puro vira grafite, para não sumir
    m.material = new THREE.MeshStandardMaterial({ map: v.map, color: cor, roughness: liso ? 0.3 : 0.95, envMapIntensity: liso ? 0.5 : 0.2, side: THREE.DoubleSide, transparent: vidro, opacity: vidro ? 0.35 : 1, alphaTest: cabelo ? 0.4 : 0 });
    m.castShadow = !vidro; m.receiveShadow = true; m.frustumCulled = false;
  });
  const enc = g.getObjectByName("encaixe_capacete"); if (enc) { const c = capaceteEF1({ cabeca: false }); c.children[0].position.set(0, 0, 0); c.children[0].rotation.set(0, 0, 0); enc.add(c); g.userData.capacete = c; }
  return g;
}
