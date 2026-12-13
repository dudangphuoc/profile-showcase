import type { RuntimePrismId } from './RuntimePrismId';

export interface StackSceneProps {
  isDocumentVisible: boolean;
  onSelectBladeSession: (id: RuntimePrismId) => void;
}
