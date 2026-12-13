import type * as THREE from 'three';

export interface MaterialSet {
  steelBrushed: THREE.MeshStandardMaterial;
  titaniumSatin: THREE.MeshStandardMaterial;
  anodizedGraphite: THREE.MeshStandardMaterial;
  anodizedDark: THREE.MeshStandardMaterial;
  siliconDie: THREE.MeshStandardMaterial;
  copperBus: THREE.MeshStandardMaterial;
  brassStandoff: THREE.MeshStandardMaterial;
  ceramicSmd: THREE.MeshStandardMaterial;
  opticalSlab: THREE.MeshStandardMaterial;
  opticalSlabEtched: THREE.MeshStandardMaterial;
  amberFilament: THREE.MeshStandardMaterial;
  amberDim: THREE.MeshStandardMaterial;
  cowlShell: THREE.MeshStandardMaterial;
  shroudShell: THREE.MeshStandardMaterial;
  dispose: () => void;
}
