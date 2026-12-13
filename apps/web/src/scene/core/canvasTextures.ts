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
  const size = 512;
  const rand = createRng(4011);
  const [roughCanvas, roughCtx] = makeCanvas(size, size);
  const [bumpCanvas, bumpCtx] = makeCanvas(size, size);

  roughCtx.fillStyle = 'rgb(74, 74, 74)';
  roughCtx.fillRect(0, 0, size, size);
  bumpCtx.fillStyle = 'rgb(128, 128, 128)';
  bumpCtx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 1) {
    const band = Math.floor(54 + rand() * 44);
    roughCtx.fillStyle = `rgba(${band}, ${band}, ${band}, 0.55)`;
    roughCtx.fillRect(0, y, size, 1);

    const bVal = Math.floor(114 + rand() * 28);
    bumpCtx.fillStyle = `rgba(${bVal}, ${bVal}, ${bVal}, 0.65)`;
    bumpCtx.fillRect(0, y, size, 1);
  }

  for (let i = 0; i < 420; i += 1) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 35 + rand() * 140;
    const shade = Math.floor(46 + rand() * 62);
    roughCtx.strokeStyle = `rgba(${shade}, ${shade}, ${shade}, 0.32)`;
    roughCtx.lineWidth = 0.7;
    roughCtx.beginPath();
    roughCtx.moveTo(x, y);
    roughCtx.lineTo(x + len, y + (rand() - 0.5) * 1.6);
    roughCtx.stroke();
  }

  for (let i = 0; i < 6; i += 1) {
    const cx = rand() * size;
    const cy = rand() * size;
    const rad = 28 + rand() * 48;
    const grad = roughCtx.createRadialGradient(cx, cy, 4, cx, cy, rad);
    grad.addColorStop(0, 'rgba(108, 108, 108, 0.22)');
    grad.addColorStop(1, 'rgba(74, 74, 74, 0)');
    roughCtx.fillStyle = grad;
    roughCtx.beginPath();
    roughCtx.arc(cx, cy, rad, 0, Math.PI * 2);
    roughCtx.fill();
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

export function createSiliconDieMaps(): {
  albedoMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 1024;
  const rand = createRng(9027);
  const [albCanvas, alb] = makeCanvas(size, size);
  const [bmpCanvas, bmp] = makeCanvas(size, size);
  const [rghCanvas, rgh] = makeCanvas(size, size);

  alb.fillStyle = '#111318';
  alb.fillRect(0, 0, size, size);
  bmp.fillStyle = 'rgb(112, 112, 112)';
  bmp.fillRect(0, 0, size, size);
  rgh.fillStyle = 'rgb(138, 138, 138)';
  rgh.fillRect(0, 0, size, size);

  alb.strokeStyle = 'rgba(148, 163, 184, 0.08)';
  alb.lineWidth = 1;
  for (let g = 32; g < size; g += 32) {
    alb.beginPath();
    alb.moveTo(g, 0);
    alb.lineTo(g, size);
    alb.stroke();
    alb.beginPath();
    alb.moveTo(0, g);
    alb.lineTo(size, g);
    alb.stroke();
  }

  const drawTrace = (
    points: Array<[number, number]>,
    width: number,
    isCopper: boolean
  ) => {
    alb.strokeStyle = isCopper ? 'rgba(205, 136, 92, 0.62)' : 'rgba(176, 184, 196, 0.45)';
    alb.lineWidth = width;
    alb.beginPath();
    points.forEach(([x, y], idx) => {
      if (idx === 0) alb.moveTo(x, y);
      else alb.lineTo(x, y);
    });
    alb.stroke();

    bmp.strokeStyle = 'rgb(192, 192, 192)';
    bmp.lineWidth = width + 0.5;
    bmp.beginPath();
    points.forEach(([x, y], idx) => {
      if (idx === 0) bmp.moveTo(x, y);
      else bmp.lineTo(x, y);
    });
    bmp.stroke();

    rgh.strokeStyle = 'rgb(68, 68, 68)';
    rgh.lineWidth = width;
    rgh.beginPath();
    points.forEach(([x, y], idx) => {
      if (idx === 0) rgh.moveTo(x, y);
      else rgh.lineTo(x, y);
    });
    rgh.stroke();
  };

  for (let bus = 0; bus < 6; bus += 1) {
    const startY = 128 + bus * 144;
    for (let lane = 0; lane < 5; lane += 1) {
      const y0 = startY + lane * 10;
      const elbowX = 240 + bus * 68 + lane * 12;
      const y1 = y0 + (bus % 2 === 0 ? 44 : -44);
      drawTrace(
        [
          [48, y0],
          [elbowX, y0],
          [elbowX + 36, y1],
          [size - 48, y1]
        ],
        2.2,
        lane % 2 === 0
      );
    }
  }

  for (let i = 0; i < 64; i += 1) {
    const x0 = Math.floor(rand() * 28 + 2) * 32;
    const y0 = Math.floor(rand() * 28 + 2) * 32;
    const dx = (rand() > 0.5 ? 1 : -1) * Math.floor(rand() * 5 + 2) * 32;
    const dy = (rand() > 0.5 ? 1 : -1) * Math.floor(rand() * 4 + 1) * 32;
    drawTrace(
      [
        [x0, y0],
        [x0 + dx, y0],
        [x0 + dx + 20, y0 + dy]
      ],
      1.6,
      i % 3 !== 0
    );
  }

  for (let i = 0; i < 96; i += 1) {
    const px = Math.floor(rand() * 30 + 1) * 32;
    const py = Math.floor(rand() * 30 + 1) * 32;
    alb.fillStyle = i % 3 === 0 ? '#c98a5b' : '#aeb6c2';
    alb.fillRect(px - 4, py - 4, 8, 8);
    alb.fillStyle = '#0c0e13';
    alb.fillRect(px - 1.5, py - 1.5, 3, 3);

    bmp.fillStyle = 'rgb(220, 220, 220)';
    bmp.fillRect(px - 4, py - 4, 8, 8);
    rgh.fillStyle = 'rgb(52, 52, 52)';
    rgh.fillRect(px - 4, py - 4, 8, 8);
  }

  const corners: Array<[number, number]> = [
    [64, 64],
    [size - 64, 64],
    [64, size - 64],
    [size - 64, size - 64]
  ];
  alb.strokeStyle = 'rgba(217, 119, 6, 0.55)';
  alb.lineWidth = 1.5;
  corners.forEach(([cx, cy]) => {
    alb.beginPath();
    alb.arc(cx, cy, 14, 0, Math.PI * 2);
    alb.stroke();
    alb.beginPath();
    alb.moveTo(cx - 22, cy);
    alb.lineTo(cx + 22, cy);
    alb.moveTo(cx, cy - 22);
    alb.lineTo(cx, cy + 22);
    alb.stroke();
  });

  const albedoMap = new THREE.CanvasTexture(albCanvas);
  albedoMap.colorSpace = THREE.SRGBColorSpace;
  albedoMap.anisotropy = 2;

  const bumpMap = new THREE.CanvasTexture(bmpCanvas);
  bumpMap.anisotropy = 2;

  const roughnessMap = new THREE.CanvasTexture(rghCanvas);
  roughnessMap.anisotropy = 2;

  return { albedoMap, bumpMap, roughnessMap };
}

export function createStudioTileMap(): THREE.CanvasTexture {
  const size = 512;
  const [canvas, ctx] = makeCanvas(size, size);

  ctx.fillStyle = '#0A0B0E';
  ctx.fillRect(0, 0, size, size);

  const tiles = 4;
  const step = size / tiles;

  for (let x = 0; x < tiles; x += 1) {
    for (let y = 0; y < tiles; y += 1) {
      const shade = (x + y) % 2 === 0 ? '#0C0E13' : '#0A0B0E';
      ctx.fillStyle = shade;
      ctx.fillRect(x * step + 1, y * step + 1, step - 2, step - 2);
    }
  }

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.032)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= tiles; i += 1) {
    const pos = i * step;
    ctx.beginPath();
    ctx.moveTo(pos, 0);
    ctx.lineTo(pos, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, pos);
    ctx.lineTo(size, pos);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.09)';
  ctx.lineWidth = 1.1;
  for (let x = 0; x <= tiles; x += 1) {
    for (let y = 0; y <= tiles; y += 1) {
      const cx = x * step;
      const cy = y * step;
      ctx.beginPath();
      ctx.moveTo(cx - 4, cy);
      ctx.lineTo(cx + 4, cy);
      ctx.moveTo(cx, cy - 4);
      ctx.lineTo(cx, cy + 4);
      ctx.stroke();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(9, 9);
  texture.anisotropy = 2;
  return texture;
}

export function createFloorRadialAlphaMap(): THREE.CanvasTexture {
  const size = 512;
  const [canvas, ctx] = makeCanvas(size, size);
  ctx.fillStyle = 'rgb(0, 0, 0)';
  ctx.fillRect(0, 0, size, size);

  const half = size * 0.5;
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, 'rgb(255, 255, 255)');
  grad.addColorStop(0.36, 'rgb(255, 255, 255)');
  grad.addColorStop(0.6, 'rgb(88, 88, 88)');
  grad.addColorStop(0.78, 'rgb(0, 0, 0)');
  grad.addColorStop(1, 'rgb(0, 0, 0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.repeat.set(1, 1);
  return texture;
}

export function createFloorContactShadowMap(): THREE.CanvasTexture {
  const size = 256;
  const [canvas, ctx] = makeCanvas(size, size);
  ctx.clearRect(0, 0, size, size);
  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.08,
    size / 2,
    size / 2,
    size * 0.48
  );
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.34)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  return texture;
}

export function createOpticalGlassEtchMap(): THREE.CanvasTexture {
  const size = 512;
  const [canvas, ctx] = makeCanvas(size, size);

  ctx.clearRect(0, 0, size, size);
  ctx.strokeStyle = 'rgba(243, 244, 246, 0.58)';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(18, 18, size - 36, size - 36);

  for (let i = 48; i <= size - 48; i += 24) {
    const len = i % 96 === 0 ? 12 : 6;
    ctx.beginPath();
    ctx.moveTo(i, 18);
    ctx.lineTo(i, 18 + len);
    ctx.moveTo(i, size - 18);
    ctx.lineTo(i, size - 18 - len);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(243, 244, 246, 0.42)';
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, 128, 0.2, Math.PI * 1.4);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, 84, Math.PI * 0.6, Math.PI * 1.9);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(217, 119, 6, 0.85)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(size / 2 - 18, size / 2);
  ctx.lineTo(size / 2 + 18, size / 2);
  ctx.moveTo(size / 2, size / 2 - 18);
  ctx.lineTo(size / 2, size / 2 + 18);
  ctx.stroke();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 2;
  return texture;
}
