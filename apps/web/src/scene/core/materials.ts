import * as THREE from 'three';
import type { MaterialSet } from '../../types/MaterialSet';
import {
  createBrushedMetalMaps,
  createOpticalGlassEtchMap,
  createSiliconDieMaps
} from './canvasTextures';

export function createMaterialSet(envTexture: THREE.Texture): MaterialSet {
  const brushed = createBrushedMetalMaps();
  const silicon = createSiliconDieMaps();
  const glassEtch = createOpticalGlassEtchMap();

  const steelColor = new THREE.Color().setRGB(0.56, 0.57, 0.58, THREE.LinearSRGBColorSpace);
  const titaniumColor = new THREE.Color().setRGB(0.68, 0.7, 0.73, THREE.LinearSRGBColorSpace);
  const copperColor = new THREE.Color().setRGB(0.92, 0.62, 0.46, THREE.LinearSRGBColorSpace);
  const brassColor = new THREE.Color().setRGB(0.86, 0.72, 0.44, THREE.LinearSRGBColorSpace);

  const steelBrushed = new THREE.MeshStandardMaterial({
    color: steelColor,
    metalness: 1.0,
    roughness: 0.92,
    roughnessMap: brushed.roughnessMap,
    bumpMap: brushed.bumpMap,
    bumpScale: 0.0022,
    envMap: envTexture,
    envMapIntensity: 1.05
  });

  const titaniumSatin = new THREE.MeshStandardMaterial({
    color: titaniumColor,
    metalness: 1.0,
    roughness: 0.28,
    roughnessMap: brushed.roughnessMap,
    envMap: envTexture,
    envMapIntensity: 1.05
  });

  const anodizedGraphite = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#242932'),
    metalness: 0.68,
    roughness: 0.36,
    envMap: envTexture,
    envMapIntensity: 0.92
  });

  const anodizedDark = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#161920'),
    metalness: 0.72,
    roughness: 0.42,
    envMap: envTexture,
    envMapIntensity: 0.85
  });

  const siliconDie = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#ffffff'),
    map: silicon.albedoMap,
    bumpMap: silicon.bumpMap,
    bumpScale: 0.0035,
    roughness: 0.82,
    roughnessMap: silicon.roughnessMap,
    metalness: 0.38,
    envMap: envTexture,
    envMapIntensity: 0.88
  });

  const copperBus = new THREE.MeshStandardMaterial({
    color: copperColor,
    metalness: 1.0,
    roughness: 0.3,
    roughnessMap: brushed.roughnessMap,
    envMap: envTexture,
    envMapIntensity: 1.05
  });

  const brassStandoff = new THREE.MeshStandardMaterial({
    color: brassColor,
    metalness: 1.0,
    roughness: 0.28,
    envMap: envTexture,
    envMapIntensity: 1.0
  });

  const ceramicSmd = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#8e7358'),
    metalness: 0.25,
    roughness: 0.45,
    envMap: envTexture,
    envMapIntensity: 0.75
  });

  const opticalSlab = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#d1d5db'),
    transparent: true,
    opacity: 0.14,
    roughness: 0.1,
    metalness: 0.2,
    depthWrite: false,
    envMap: envTexture,
    envMapIntensity: 1.0
  });

  const opticalSlabEtched = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#e5e7eb'),
    map: glassEtch,
    transparent: true,
    opacity: 0.78,
    roughness: 0.14,
    metalness: 0.2,
    depthWrite: false,
    side: THREE.DoubleSide,
    envMap: envTexture,
    envMapIntensity: 0.92
  });

  const amberFilament = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#D97706'),
    emissive: new THREE.Color('#D97706'),
    emissiveIntensity: 1.35,
    roughness: 0.24,
    metalness: 0.25
  });

  const amberDim = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#30261b'),
    roughness: 0.5,
    metalness: 0.4,
    envMap: envTexture,
    envMapIntensity: 0.6
  });

  const cowlShell = anodizedGraphite.clone();
  const shroudShell = steelBrushed.clone();

  const allMaterials: THREE.Material[] = [
    steelBrushed,
    titaniumSatin,
    anodizedGraphite,
    anodizedDark,
    siliconDie,
    copperBus,
    brassStandoff,
    ceramicSmd,
    opticalSlab,
    opticalSlabEtched,
    amberFilament,
    amberDim,
    cowlShell,
    shroudShell
  ];

  const allTextures: THREE.Texture[] = [
    brushed.roughnessMap,
    brushed.bumpMap,
    silicon.albedoMap,
    silicon.bumpMap,
    silicon.roughnessMap,
    glassEtch
  ];

  return {
    steelBrushed,
    titaniumSatin,
    anodizedGraphite,
    anodizedDark,
    siliconDie,
    copperBus,
    brassStandoff,
    ceramicSmd,
    opticalSlab,
    opticalSlabEtched,
    amberFilament,
    amberDim,
    cowlShell,
    shroudShell,
    dispose: () => {
      allMaterials.forEach((m) => m.dispose());
      allTextures.forEach((t) => t.dispose());
    }
  };
}
