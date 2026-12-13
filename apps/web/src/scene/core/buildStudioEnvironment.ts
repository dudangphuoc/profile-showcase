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

  const roomGeo = new THREE.BoxGeometry(24, 16, 24);
  const roomColor = new THREE.Color().setRGB(0.035, 0.038, 0.044, THREE.LinearSRGBColorSpace);
  const roomMat = new THREE.MeshBasicMaterial({
    color: roomColor,
    side: THREE.BackSide,
    toneMapped: false
  });
  envScene.add(new THREE.Mesh(roomGeo, roomMat));

  const windowGroup = new THREE.Group();
  windowGroup.position.set(-5, 4.2, 4.8);
  windowGroup.lookAt(0, 0, 0);

  const cols = 4;
  const rows = 3;
  const paneW = 1.08;
  const paneH = 0.92;
  const gap = 0.22;
  const totalW = cols * paneW + (cols - 1) * gap;
  const totalH = rows * paneH + (rows - 1) * gap;
  const paneColor = new THREE.Color().setRGB(3.4, 3.25, 3.0, THREE.LinearSRGBColorSpace);
  const paneMat = new THREE.MeshBasicMaterial({
    color: paneColor,
    side: THREE.DoubleSide,
    toneMapped: false
  });
  const paneGeo = new THREE.PlaneGeometry(paneW, paneH);

  for (let c = 0; c < cols; c += 1) {
    for (let r = 0; r < rows; r += 1) {
      const pane = new THREE.Mesh(paneGeo, paneMat);
      const x = -totalW / 2 + paneW / 2 + c * (paneW + gap);
      const y = -totalH / 2 + paneH / 2 + r * (paneH + gap);
      pane.position.set(x, y, 0);
      windowGroup.add(pane);
    }
  }
  envScene.add(windowGroup);

  addEmitterCard(envScene, 5.2, 3.4, [0.5, 0.6, 0.74], [6, 1.6, 2], [0, 0, 0]);
  addEmitterCard(envScene, 5.5, 2.8, [1.35, 1.12, 0.86], [2.5, 2.2, -5.5], [0, 0, 0]);
  addEmitterCard(envScene, 7.0, 1.6, [0.55, 0.56, 0.58], [0, 6, 0], [0, 0, 0]);
  addEmitterCard(envScene, 9.0, 9.0, [0.14, 0.12, 0.1], [0, -4, 0], [0, 0, 0]);
  addEmitterCard(envScene, 3.6, 1.8, [0.75, 0.78, 0.84], [0, 1.8, 6.2], [0, 0, 0]);

  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const renderTarget = pmrem.fromScene(envScene, 0.008);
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
