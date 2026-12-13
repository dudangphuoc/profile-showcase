import type { RuntimePrismId } from './RuntimePrismId';

export interface RuntimePrismSpec {
  id: RuntimePrismId;
  code: string;
  label: string;
  tenure: string;
  accentHex: string;
  summary: string;
  items: string[];
  xOffset: number;
  zOffset: number;
}
