import type { MutableRefObject } from 'react';
import type * as THREE from 'three';
import type { MaterialSet } from './MaterialSet';

export interface RackSledsProps {
  materials: MaterialSet;
  sledRefs: MutableRefObject<Array<THREE.Group | null>>;
  sledCoverRefs: MutableRefObject<Array<THREE.Group | null>>;
  sledLedRefs: MutableRefObject<Array<THREE.Mesh | null>>;
  sledFiberRefs: MutableRefObject<Array<THREE.Mesh | null>>;
}
