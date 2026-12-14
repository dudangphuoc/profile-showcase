import type { MutableRefObject } from 'react';
import type * as THREE from 'three';
import type { MaterialSet } from './MaterialSet';

export interface ChandelierLayerGroupProps {
  materials: MaterialSet;
  layerRefs: MutableRefObject<Array<THREE.Group | null>>;
}
