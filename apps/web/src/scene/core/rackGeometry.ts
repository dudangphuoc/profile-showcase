import * as THREE from 'three';

export const RACK_WIDTH = 1.44;
export const RACK_HEIGHT = 3.88;
export const RACK_DEPTH = 1.36;
export const SLED_COUNT = 16;
export const SLED_PITCH = 0.215;

export const SLED_HOME_Y: number[] = Array.from(
  { length: SLED_COUNT },
  (_, idx) => Number((1.6125 - idx * SLED_PITCH).toFixed(4))
);

export function createFiberTubeGeometry(
  points: THREE.Vector3[],
  radius = 0.008,
  tubularSegments = 16,
  radialSegments = 6
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points);
  return new THREE.TubeGeometry(curve, tubularSegments, radius, radialSegments, false);
}
