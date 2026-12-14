import type { MutableRefObject } from 'react';
import type * as THREE from 'three';
import type { MaterialSet } from './MaterialSet';

export interface RackChassisProps {
  materials: MaterialSet;
  leftFrameRef: MutableRefObject<THREE.Group | null>;
  rightFrameRef: MutableRefObject<THREE.Group | null>;
  backplaneRef: MutableRefObject<THREE.Group | null>;
  crownRef: MutableRefObject<THREE.Group | null>;
  plinthRef: MutableRefObject<THREE.Group | null>;
  dockLedRefs: MutableRefObject<Array<THREE.Mesh | null>>;
}
