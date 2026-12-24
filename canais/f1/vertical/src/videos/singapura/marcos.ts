// Marcos de Marina Bay feitos em código (o mod traz só caixas).
import * as THREE from "three";
export function marcos(): { grupo: THREE.Group; projetam: THREE.Object3D[]; roda: THREE.Group } { const grupo = new THREE.Group(); return { grupo, projetam: [], roda: new THREE.Group() }; }
