import * as THREE from 'three';
import type { MaterialSet } from '../../types/MaterialSet';
import { createBrushedMetalMaps } from './canvasTextures';

export function createMaterialSet(envTexture: THREE.Texture): MaterialSet {
  const brushed = createBrushedMetalMaps();

  const goldPolished = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#E5C158'),
    metalness: 1.0,
    roughness: 0.18,
    envMap: envTexture,
    envMapIntensity: 1.25
  });

  const goldSatin = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#D4A93E'),
    metalness: 1.0,
    roughness: 0.3,
    roughnessMap: brushed.roughnessMap,
    bumpMap: brushed.bumpMap,
    bumpScale: 0.0014,
    envMap: envTexture,
    envMapIntensity: 1.15
  });

  const goldDeep = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#A97E24'),
    metalness: 1.0,
    roughness: 0.34,
    envMap: envTexture,
    envMapIntensity: 1.08
  });

  const silverBrushed = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#DCE2EC'),
    metalness: 0.95,
    roughness: 0.26,
    roughnessMap: brushed.roughnessMap,
    bumpMap: brushed.bumpMap,
    bumpScale: 0.0012,
    envMap: envTexture,
    envMapIntensity: 1.15
  });

  const silverDark = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#B0B8C5'),
    metalness: 0.92,
    roughness: 0.34,
    envMap: envTexture,
    envMapIntensity: 1.0
  });

  const cableSlate = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#737B88'),
    metalness: 0.28,
    roughness: 0.56,
    envMap: envTexture,
    envMapIntensity: 0.78
  });

  const graphiteFrame = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#1E2028'),
    metalness: 0.74,
    roughness: 0.42,
    envMap: envTexture,
    envMapIntensity: 0.95
  });

  const graphitePanel = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#2A2D37'),
    metalness: 0.66,
    roughness: 0.36,
    envMap: envTexture,
    envMapIntensity: 0.98
  });

  const glassSlate = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#DCE2EC'),
    metalness: 0.28,
    roughness: 0.14,
    transparent: true,
    opacity: 0.26,
    depthWrite: false,
    envMap: envTexture,
    envMapIntensity: 1.1
  });

  const violetPin = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#8B5CF6'),
    emissive: new THREE.Color('#A78BFA'),
    emissiveIntensity: 1.35,
    metalness: 0.2,
    roughness: 0.28
  });

  const goldOuterShell = goldPolished.clone();
  const goldRibShell = goldSatin.clone();
  const silverOuterShell = silverBrushed.clone();
  const factoryOuterShell = graphiteFrame.clone();

  const allMaterials: THREE.Material[] = [
    goldPolished,
    goldSatin,
    goldDeep,
    silverBrushed,
    silverDark,
    cableSlate,
    graphiteFrame,
    graphitePanel,
    glassSlate,
    violetPin,
    goldOuterShell,
    goldRibShell,
    silverOuterShell,
    factoryOuterShell
  ];

  const allTextures: THREE.Texture[] = [brushed.roughnessMap, brushed.bumpMap];

  return {
    goldPolished,
    goldSatin,
    goldDeep,
    silverBrushed,
    silverDark,
    cableSlate,
    graphiteFrame,
    graphitePanel,
    glassSlate,
    violetPin,
    goldOuterShell,
    goldRibShell,
    silverOuterShell,
    factoryOuterShell,
    dispose: () => {
      allMaterials.forEach((m) => m.dispose());
      allTextures.forEach((t) => t.dispose());
    }
  };
}
