import type { MutableRefObject } from 'react';
import type * as THREE from 'three';
import type { MaterialSet } from './MaterialSet';

export interface FactoryZonesProps {
  materials: MaterialSet;
  zoneRefs: MutableRefObject<Array<THREE.Group | null>>;
}
