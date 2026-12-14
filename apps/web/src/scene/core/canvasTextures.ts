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

export function createCircuitBoardMaps(): {
  colorMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 256;
  const rand = createRng(8242);
  const [colorCanvas, colorCtx] = makeCanvas(size, size);
  const [roughCanvas, roughCtx] = makeCanvas(size, size);

  colorCtx.fillStyle = '#12161d';
  colorCtx.fillRect(0, 0, size, size);
  roughCtx.fillStyle = 'rgb(148, 148, 148)';
  roughCtx.fillRect(0, 0, size, size);

  colorCtx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
  colorCtx.lineWidth = 1;
  for (let step = 16; step < size; step += 16) {
    colorCtx.beginPath();
    colorCtx.moveTo(step, 0);
    colorCtx.lineTo(step, size);
    colorCtx.stroke();
    colorCtx.beginPath();
    colorCtx.moveTo(0, step);
    colorCtx.lineTo(size, step);
    colorCtx.stroke();
  }

  for (let i = 0; i < 42; i += 1) {
    const startX = Math.floor(rand() * 16) * 16;
    const startY = Math.floor(rand() * 16) * 16;
    const len1 = (2 + Math.floor(rand() * 5)) * 16;
    const diag = (1 + Math.floor(rand() * 2)) * 8;
    const isViolet = i % 5 === 0;
    colorCtx.strokeStyle = isViolet ? 'rgba(167, 139, 250, 0.55)' : 'rgba(212, 182, 92, 0.38)';
    colorCtx.lineWidth = isViolet ? 1.5 : 1.1;
    colorCtx.beginPath();
    colorCtx.moveTo(startX, startY);
    colorCtx.lineTo(startX + len1, startY);
    colorCtx.lineTo(startX + len1 + diag, startY + diag);
    colorCtx.stroke();

    roughCtx.strokeStyle = 'rgb(64, 64, 64)';
    roughCtx.lineWidth = 1.6;
    roughCtx.beginPath();
    roughCtx.moveTo(startX, startY);
    roughCtx.lineTo(startX + len1, startY);
    roughCtx.lineTo(startX + len1 + diag, startY + diag);
    roughCtx.stroke();

    colorCtx.fillStyle = isViolet ? '#a78bfa' : '#d8b75a';
    colorCtx.beginPath();
    colorCtx.arc(startX, startY, 2.2, 0, Math.PI * 2);
    colorCtx.fill();
  }

  for (let i = 0; i < 24; i += 1) {
    const x = Math.floor(rand() * 14) * 16 + 4;
    const y = Math.floor(rand() * 14) * 16 + 4;
    const w = 10 + Math.floor(rand() * 22);
    const h = 8 + Math.floor(rand() * 16);
    colorCtx.fillStyle = '#1c202a';
    colorCtx.fillRect(x, y, w, h);
    colorCtx.strokeStyle = 'rgba(212, 216, 226, 0.35)';
    colorCtx.lineWidth = 0.8;
    colorCtx.strokeRect(x, y, w, h);

    roughCtx.fillStyle = 'rgb(96, 96, 96)';
    roughCtx.fillRect(x, y, w, h);
  }

  const colorMap = new THREE.CanvasTexture(colorCanvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.wrapS = THREE.RepeatWrapping;
  colorMap.wrapT = THREE.RepeatWrapping;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;

  return { colorMap, roughnessMap };
}
