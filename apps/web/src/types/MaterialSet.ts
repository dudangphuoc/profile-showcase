import type * as THREE from 'three';

export interface MaterialSet {
  goldPolished: THREE.MeshStandardMaterial;
  goldSatin: THREE.MeshStandardMaterial;
  goldDeep: THREE.MeshStandardMaterial;
  silverBrushed: THREE.MeshStandardMaterial;
  silverDark: THREE.MeshStandardMaterial;
  cableSlate: THREE.MeshStandardMaterial;
  graphiteFrame: THREE.MeshStandardMaterial;
  graphitePanel: THREE.MeshStandardMaterial;
  glassSlate: THREE.MeshStandardMaterial;
  violetPin: THREE.MeshStandardMaterial;
  goldOuterShell: THREE.MeshStandardMaterial;
  goldRibShell: THREE.MeshStandardMaterial;
  silverOuterShell: THREE.MeshStandardMaterial;
  factoryOuterShell: THREE.MeshStandardMaterial;
  dispose: () => void;
}
