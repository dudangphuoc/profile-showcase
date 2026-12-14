import * as THREE from 'three';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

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

export function lathe(points: Array<[number, number]>, segments = 48): THREE.BufferGeometry {
  const vecs = points.map(([r, y]) => new THREE.Vector2(Math.max(0, r), y));
  const raw = new THREE.LatheGeometry(vecs, segments);
  const creased = toCreasedNormals(raw, Math.PI / 4.5);
  raw.dispose();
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
    castShadow = false,
    receiveShadow = false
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
