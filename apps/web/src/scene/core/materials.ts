import * as THREE from 'three';
import type { MaterialSet } from '../../types/MaterialSet';
import { createBrushedMetalMaps, createCircuitBoardMaps } from './canvasTextures';

export function createMaterialSet(envTexture: THREE.Texture): MaterialSet {
  const brushed = createBrushedMetalMaps();
  const pcb = createCircuitBoardMaps();

  const obsidianChassis = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#18181b'),
    metalness: 0.56,
    roughness: 0.4,
    envMap: envTexture,
    envMapIntensity: 1.08
  });

  const obsidianCover = obsidianChassis.clone();

  const obsidianPanel = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#23242c'),
    metalness: 0.54,
    roughness: 0.35,
    envMap: envTexture,
    envMapIntensity: 1.12
  });

  const titaniumBrushed = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#D4D8E2'),
    metalness: 0.94,
    roughness: 0.28,
    roughnessMap: brushed.roughnessMap,
    bumpMap: brushed.bumpMap,
    bumpScale: 0.0014,
    envMap: envTexture,
    envMapIntensity: 1.24
  });

  const titaniumDark = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#8E97A8'),
    metalness: 0.9,
    roughness: 0.34,
    envMap: envTexture,
    envMapIntensity: 1.08
  });

  const pcbBoard = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#ffffff'),
    map: pcb.colorMap,
    roughnessMap: pcb.roughnessMap,
    metalness: 0.3,
    roughness: 0.5,
    envMap: envTexture,
    envMapIntensity: 0.92
  });

  const goldPin = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#E2BE5B'),
    metalness: 1.0,
    roughness: 0.2,
    envMap: envTexture,
    envMapIntensity: 1.24
  });

  const cableSlate = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#5A6170'),
    metalness: 0.34,
    roughness: 0.5,
    envMap: envTexture,
    envMapIntensity: 0.85
  });

  const violetActive = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#8B5CF6'),
    emissive: new THREE.Color('#A78BFA'),
    emissiveIntensity: 1.45,
    metalness: 0.18,
    roughness: 0.24
  });

  const violetIdle = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#3F3163'),
    emissive: new THREE.Color('#6D28D9'),
    emissiveIntensity: 0.3,
    metalness: 0.28,
    roughness: 0.38
  });

  const glassTint = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#D8E0EC'),
    metalness: 0.26,
    roughness: 0.14,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
    envMap: envTexture,
    envMapIntensity: 1.15
  });

  const allMaterials: THREE.Material[] = [
    obsidianChassis,
    obsidianCover,
    obsidianPanel,
    titaniumBrushed,
    titaniumDark,
    pcbBoard,
    goldPin,
    cableSlate,
    violetActive,
    violetIdle,
    glassTint
  ];

  const allTextures: THREE.Texture[] = [
    brushed.roughnessMap,
    brushed.bumpMap,
    pcb.colorMap,
    pcb.roughnessMap
  ];

  return {
    obsidianChassis,
    obsidianCover,
    obsidianPanel,
    titaniumBrushed,
    titaniumDark,
    pcbBoard,
    goldPin,
    cableSlate,
    violetActive,
    violetIdle,
    glassTint,
    dispose: () => {
      allMaterials.forEach((m) => m.dispose());
      allTextures.forEach((t) => t.dispose());
    }
  };
}
