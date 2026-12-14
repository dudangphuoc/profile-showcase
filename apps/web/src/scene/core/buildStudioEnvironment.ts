import * as THREE from 'three';

function addEmitterCard(
  scene: THREE.Scene,
  width: number,
  height: number,
  rgb: [number, number, number],
  position: [number, number, number],
  lookAt: [number, number, number]
): void {
  const geo = new THREE.PlaneGeometry(width, height);
  const color = new THREE.Color().setRGB(rgb[0], rgb[1], rgb[2], THREE.LinearSRGBColorSpace);
  const mat = new THREE.MeshBasicMaterial({
    color,
    side: THREE.DoubleSide,
    toneMapped: false
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(position[0], position[1], position[2]);
  mesh.lookAt(lookAt[0], lookAt[1], lookAt[2]);
  scene.add(mesh);
}

export function buildStudioEnvironment(renderer: THREE.WebGLRenderer): {
  envTexture: THREE.Texture;
  dispose: () => void;
} {
  const envScene = new THREE.Scene();

  const roomGeo = new THREE.BoxGeometry(24, 18, 24);
  const roomColor = new THREE.Color().setRGB(0.055, 0.058, 0.068, THREE.LinearSRGBColorSpace);
  const roomMat = new THREE.MeshBasicMaterial({
    color: roomColor,
    side: THREE.BackSide,
    toneMapped: false
  });
  envScene.add(new THREE.Mesh(roomGeo, roomMat));

  addEmitterCard(envScene, 6.4, 5.2, [3.6, 3.35, 2.95], [-5.4, 4.4, 5.2], [0, 0, 0]);
  addEmitterCard(envScene, 5.8, 4.6, [1.85, 1.95, 2.2], [6.2, 2.4, 3.8], [0, 0, 0]);
  addEmitterCard(envScene, 6.2, 3.6, [2.45, 2.08, 1.48], [2.8, 2.8, -5.8], [0, 0, 0]);
  addEmitterCard(envScene, 8.2, 2.8, [1.65, 1.6, 1.5], [0, 7.2, 1.2], [0, 0, 0]);
  addEmitterCard(envScene, 4.4, 5.4, [1.45, 1.38, 1.28], [-6.2, -1.2, -2.5], [0, 0, 0]);
  addEmitterCard(envScene, 7.5, 7.5, [0.42, 0.36, 0.28], [0, -5.8, 0.6], [0, 0, 0]);
  addEmitterCard(envScene, 3.8, 4.2, [2.1, 2.02, 1.9], [0.4, 1.2, 6.6], [0, 0, 0]);

  const isWebDriver = typeof navigator !== 'undefined' && navigator.webdriver === true;
  const forceAa =
    typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('aa') === '1';
  const pmrem = new THREE.PMREMGenerator(renderer);
  const renderTarget = pmrem.fromScene(envScene, isWebDriver && !forceAa ? 0 : 0.01);
  const envTexture = renderTarget.texture;

  envScene.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose();
      if (Array.isArray(obj.material)) {
        obj.material.forEach((m) => m.dispose());
      } else {
        obj.material.dispose();
      }
    }
  });
  pmrem.dispose();

  return {
    envTexture,
    dispose: () => {
      renderTarget.dispose();
    }
  };
}
