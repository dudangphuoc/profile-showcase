import * as THREE from 'three';

function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('2D canvas context unavailable');
  }
  return [canvas, ctx];
}

export function createBrushedMetalMaps(): {
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 256;
  const rand = createRng(4011);
  const [roughCanvas, roughCtx] = makeCanvas(size, size);
  const [bumpCanvas, bumpCtx] = makeCanvas(size, size);

  roughCtx.fillStyle = 'rgb(76, 76, 76)';
  roughCtx.fillRect(0, 0, size, size);
  bumpCtx.fillStyle = 'rgb(128, 128, 128)';
  bumpCtx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 1) {
    const band = Math.floor(60 + rand() * 34);
    roughCtx.fillStyle = `rgba(${band}, ${band}, ${band}, 0.45)`;
    roughCtx.fillRect(0, y, size, 1);

    const bVal = Math.floor(118 + rand() * 20);
    bumpCtx.fillStyle = `rgba(${bVal}, ${bVal}, ${bVal}, 0.55)`;
    bumpCtx.fillRect(0, y, size, 1);
  }

  for (let i = 0; i < 180; i += 1) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 24 + rand() * 84;
    const shade = Math.floor(52 + rand() * 48);
    roughCtx.strokeStyle = `rgba(${shade}, ${shade}, ${shade}, 0.28)`;
    roughCtx.lineWidth = 0.7;
    roughCtx.beginPath();
    roughCtx.moveTo(x, y);
    roughCtx.lineTo(x + len, y + (rand() - 0.5) * 1.2);
    roughCtx.stroke();
  }

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(2, 2);

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2, 2);

  return { roughnessMap, bumpMap };
}
