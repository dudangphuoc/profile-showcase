import * as THREE from 'three';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { SweepOptions } from '../../types/SweepOptions';

export function chamferBox(
  width: number,
  height: number,
  depth: number,
  bevel = 0.008
): THREE.BufferGeometry {
  const safeBevel = Math.min(bevel, width * 0.2, height * 0.2, depth * 0.2);
  const innerW = Math.max(0.001, width - safeBevel * 2);
  const innerH = Math.max(0.001, height - safeBevel * 2);
  const innerD = Math.max(0.001, depth - safeBevel * 2);

  const shape = new THREE.Shape();
  const hw = innerW / 2;
  const hh = innerH / 2;
  shape.moveTo(-hw, -hh);
  shape.lineTo(hw, -hh);
  shape.lineTo(hw, hh);
  shape.lineTo(-hw, hh);
  shape.closePath();

  const extruded = new THREE.ExtrudeGeometry(shape, {
    depth: innerD,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: safeBevel,
    bevelThickness: safeBevel,
    curveSegments: 4
  });

  extruded.center();
  const creased = toCreasedNormals(extruded, Math.PI / 4.2);
  extruded.dispose();
  return creased;
}

export function lathe(points: Array<[number, number]>, segments = 28): THREE.BufferGeometry {
  const vecs = points.map(([r, y]) => new THREE.Vector2(Math.max(0, r), y));
  const raw = new THREE.LatheGeometry(vecs, segments);
  const creased = toCreasedNormals(raw, Math.PI / 4.5);
  raw.dispose();
  return creased;
}

export function sweep(
  profile: Array<[number, number]>,
  path: Array<[number, number]>,
  options: SweepOptions = {}
): THREE.BufferGeometry {
  const closed = options.closed ?? true;
  const baseY = options.y ?? 0;
  const nPath = path.length;
  const nProf = profile.length;

  const tangents: THREE.Vector2[] = [];
  for (let i = 0; i < nPath; i += 1) {
    const prev = path[(i - 1 + nPath) % nPath]!;
    const curr = path[i]!;
    const next = path[(i + 1) % nPath]!;
    const dPrev = new THREE.Vector2(curr[0] - prev[0], curr[1] - prev[1]).normalize();
    const dNext = new THREE.Vector2(next[0] - curr[0], next[1] - curr[1]).normalize();
    if (!closed && i === 0) {
      tangents.push(dNext);
    } else if (!closed && i === nPath - 1) {
      tangents.push(dPrev);
    } else {
      const avg = dPrev.clone().add(dNext);
      tangents.push(avg.lengthSq() > 1e-6 ? avg.normalize() : dNext);
    }
  }

  const ringCount = closed ? nPath + 1 : nPath;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let r = 0; r < ringCount; r += 1) {
    const idx = r % nPath;
    const pt = path[idx]!;
    const tan = tangents[idx]!;
    const outX = -tan.y;
    const outZ = tan.x;

    const prev = path[(idx - 1 + nPath) % nPath]!;
    const curr = path[idx]!;
    const segDir = new THREE.Vector2(curr[0] - prev[0], curr[1] - prev[1]).normalize();
    const segOutX = -segDir.y;
    const segOutZ = segDir.x;
    const miterCos = Math.max(0.45, outX * segOutX + outZ * segOutZ);
    const miterScale = closed || (idx > 0 && idx < nPath - 1) ? 1 / miterCos : 1;

    for (let p = 0; p < nProf; p += 1) {
      const [px, py] = profile[p]!;
      const wx = pt[0] + outX * px * miterScale;
      const wy = baseY + py;
      const wz = pt[1] + outZ * px * miterScale;
      positions.push(wx, wy, wz);
      uvs.push(r / Math.max(1, ringCount - 1), p / Math.max(1, nProf - 1));
    }
  }

  for (let r = 0; r < ringCount - 1; r += 1) {
    for (let p = 0; p < nProf; p += 1) {
      const pNext = (p + 1) % nProf;
      const a = r * nProf + p;
      const b = (r + 1) * nProf + p;
      const c = (r + 1) * nProf + pNext;
      const d = r * nProf + pNext;
      indices.push(a, b, c, a, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const creased = toCreasedNormals(geo, Math.PI / 4.2);
  geo.dispose();
  return creased;
}

interface KitBucket {
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
  matrices: THREE.Matrix4[];
  castShadow: boolean;
  receiveShadow: boolean;
}

export class GeometryKit {
  private readonly buckets = new Map<string, KitBucket>();

  public add(
    key: string,
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    matrix: THREE.Matrix4,
    castShadow = true,
    receiveShadow = true
  ): void {
    const existing = this.buckets.get(key);
    if (existing) {
      existing.matrices.push(matrix.clone());
      return;
    }
    this.buckets.set(key, {
      geometry,
      material,
      matrices: [matrix.clone()],
      castShadow,
      receiveShadow
    });
  }

  public buildInto(parent: THREE.Group): THREE.InstancedMesh[] {
    const created: THREE.InstancedMesh[] = [];
    for (const bucket of this.buckets.values()) {
      const mesh = new THREE.InstancedMesh(
        bucket.geometry,
        bucket.material,
        bucket.matrices.length
      );
      bucket.matrices.forEach((mat, idx) => {
        mesh.setMatrixAt(idx, mat);
      });
      mesh.instanceMatrix.needsUpdate = true;
      mesh.castShadow = bucket.castShadow;
      mesh.receiveShadow = bucket.receiveShadow;
      parent.add(mesh);
      created.push(mesh);
    }
    return created;
  }
}
