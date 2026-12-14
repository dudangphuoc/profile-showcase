import * as THREE from 'three';
import { lathe } from './geometryKit';

export function createCrownFlangeGeometry(): THREE.BufferGeometry {
  return lathe(
    [
      [0.98, -0.11],
      [1.14, -0.11],
      [1.16, -0.08],
      [1.16, -0.02],
      [1.23, 0.01],
      [1.25, 0.05],
      [1.32, 0.1],
      [1.32, 0.13],
      [1.24, 0.13],
      [1.18, 0.09],
      [0.98, 0.09],
      [0.98, -0.11]
    ],
    64
  );
}

export function createSteppedCollarGeometry(
  outerRadius: number,
  innerRadius: number,
  height: number
): THREE.BufferGeometry {
  const halfH = height * 0.5;
  return lathe(
    [
      [innerRadius, -halfH],
      [outerRadius - 0.04, -halfH],
      [outerRadius - 0.02, -halfH + 0.02],
      [outerRadius, -halfH + 0.025],
      [outerRadius, halfH - 0.018],
      [outerRadius - 0.018, halfH],
      [innerRadius, halfH],
      [innerRadius, -halfH]
    ],
    56
  );
}

export function createToothedDiskGeometry(
  outerRadius: number,
  innerHoleRadius: number,
  thickness: number,
  teethCount: number,
  toothDepth = 0.032
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  const innerR = outerRadius - toothDepth;
  const step = (Math.PI * 2) / teethCount;

  for (let i = 0; i < teethCount; i += 1) {
    const a0 = i * step;
    const a1 = a0 + step * 0.18;
    const a2 = a0 + step * 0.52;
    const a3 = a0 + step * 0.7;

    const p0x = Math.cos(a0) * innerR;
    const p0y = Math.sin(a0) * innerR;
    const p1x = Math.cos(a1) * outerRadius;
    const p1y = Math.sin(a1) * outerRadius;
    const p2x = Math.cos(a2) * outerRadius;
    const p2y = Math.sin(a2) * outerRadius;
    const p3x = Math.cos(a3) * innerR;
    const p3y = Math.sin(a3) * innerR;

    if (i === 0) {
      shape.moveTo(p0x, p0y);
    } else {
      shape.lineTo(p0x, p0y);
    }
    shape.lineTo(p1x, p1y);
    shape.lineTo(p2x, p2y);
    shape.lineTo(p3x, p3y);
  }
  shape.closePath();

  if (innerHoleRadius > 0.04) {
    const hole = new THREE.Path();
    hole.absarc(0, 0, innerHoleRadius, 0, Math.PI * 2, true);
    shape.holes.push(hole);
  }

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelSegments: 1,
    bevelSize: 0.004,
    bevelThickness: 0.004,
    curveSegments: 16
  });

  geo.rotateX(-Math.PI / 2);
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

export function createHelicalCoilGeometry(
  coilRadius: number,
  height: number,
  turns: number,
  wireRadius: number,
  tubularSegments = 140,
  radialSegments = 7
): THREE.BufferGeometry {
  const points: THREE.Vector3[] = [];
  const sampleCount = Math.max(48, Math.floor(turns * 14));
  const halfH = height * 0.5;

  for (let i = 0; i <= sampleCount; i += 1) {
    const t = i / sampleCount;
    const angle = t * turns * Math.PI * 2;
    const y = halfH - t * height;
    points.push(new THREE.Vector3(Math.cos(angle) * coilRadius, y, Math.sin(angle) * coilRadius));
  }

  const curve = new THREE.CatmullRomCurve3(points);
  return new THREE.TubeGeometry(curve, tubularSegments, wireRadius, radialSegments, false);
}

export function createCurvedRibGeometry(
  topRadius: number,
  bottomRadius: number,
  height: number,
  bowOut: number,
  tubeRadius: number,
  angle: number
): THREE.BufferGeometry {
  const halfH = height * 0.5;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const midR = (topRadius + bottomRadius) * 0.5 + bowOut;

  const points = [
    new THREE.Vector3(cos * topRadius, halfH, sin * topRadius),
    new THREE.Vector3(cos * (topRadius * 0.72 + midR * 0.28), halfH * 0.45, sin * (topRadius * 0.72 + midR * 0.28)),
    new THREE.Vector3(cos * midR, 0, sin * midR),
    new THREE.Vector3(cos * (bottomRadius * 0.72 + midR * 0.28), -halfH * 0.45, sin * (bottomRadius * 0.72 + midR * 0.28)),
    new THREE.Vector3(cos * bottomRadius, -halfH, sin * bottomRadius)
  ];

  const curve = new THREE.CatmullRomCurve3(points);
  return new THREE.TubeGeometry(curve, 22, tubeRadius, 7, false);
}

export function createCableTubeGeometry(
  points: THREE.Vector3[],
  tubeRadius: number,
  tubularSegments = 24,
  radialSegments = 6
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points);
  return new THREE.TubeGeometry(curve, tubularSegments, tubeRadius, radialSegments, false);
}

export function createMixingBellGeometry(): THREE.BufferGeometry {
  return lathe(
    [
      [0.01, -0.22],
      [0.14, -0.22],
      [0.16, -0.19],
      [0.11, -0.17],
      [0.24, -0.14],
      [0.25, -0.1],
      [0.17, -0.07],
      [0.19, -0.01],
      [0.14, 0.03],
      [0.1, 0.09],
      [0.16, 0.14],
      [0.18, 0.2],
      [0.01, 0.2]
    ],
    48
  );
}
