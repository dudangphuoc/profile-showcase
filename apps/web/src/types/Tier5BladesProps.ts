import type { MaterialSet } from './MaterialSet';
import type { RuntimePrismId } from './RuntimePrismId';

export interface Tier5BladesProps {
  materials: MaterialSet;
  onSelectBlade: (id: RuntimePrismId) => void;
}
