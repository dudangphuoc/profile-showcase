import type * as THREE from 'three';

export interface MaterialSet {
  goldPolished: THREE.MeshStandardMaterial;
  goldSatin: THREE.MeshStandardMaterial;
  goldDeep: THREE.MeshStandardMaterial;
  silverBrushed: THREE.MeshStandardMaterial;
  silverDark: THREE.MeshStandardMaterial;
  cableSlate: THREE.MeshStandardMaterial;
  goldOuterShell: THREE.MeshStandardMaterial;
  goldRibShell: THREE.MeshStandardMaterial;
  silverOuterShell: THREE.MeshStandardMaterial;
  dispose: () => void;
}
