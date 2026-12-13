import type { RuntimePrismId } from './RuntimePrismId';
import type { SessionLeaderSpec } from './SessionLeaderSpec';

export interface SessionSpec {
  index: number;
  code: string;
  shortLabel: string;
  tierTag: string;
  title: string;
  subtitle: string;
  body: string;
  invariantTitle: string;
  invariantText: string;
  mechanismTitle: string;
  mechanismText: string;
  progressStart: number;
  progressEnd: number;
  progressStop: number;
  bladeId?: RuntimePrismId;
  leaders: SessionLeaderSpec[];
}
