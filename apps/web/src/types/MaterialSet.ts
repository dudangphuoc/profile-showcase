import type * as THREE from 'three';

export interface MaterialSet {
  obsidianChassis: THREE.MeshStandardMaterial;
  obsidianCover: THREE.MeshStandardMaterial;
  obsidianPanel: THREE.MeshStandardMaterial;
  sledFaceplate: THREE.MeshStandardMaterial;
  titaniumBrushed: THREE.MeshStandardMaterial;
  titaniumDark: THREE.MeshStandardMaterial;
  pcbBoard: THREE.MeshStandardMaterial;
  goldPin: THREE.MeshStandardMaterial;
  cableSlate: THREE.MeshStandardMaterial;
  violetActive: THREE.MeshStandardMaterial;
  violetIdle: THREE.MeshStandardMaterial;
  glassTint: THREE.MeshStandardMaterial;
  dispose: () => void;
}
