import type Lenis from 'lenis';
import type { LeaderAnchorData } from './LeaderAnchorData';
import type { MobileStageBounds } from './MobileStageBounds';
import type { RuntimePrismId } from './RuntimePrismId';

export interface SpatialState {
  scroll: number;
  progress: number;
  velocity: number;
  activeSession: number;
  activeBlade: RuntimePrismId | null;
  bladeTeardown: number;
  vaultLift: number;
  quadrantSplit: number;
  finLift: number;
  slabFan: number;
  cartridgeSeat: number;
  camLockClose: number;
  canopyLift: number;
  manualExplode: number | null;
  xrayMode: boolean;
  reducedMotion: boolean;
  mobileStageTopPx: number;
  mobileStageBottomPx: number;
  mobileBoundsPx: MobileStageBounds | null;
  userYaw: number;
  targetYaw: number;
  lenis: Lenis | null;
  leaders: LeaderAnchorData[];
  requestRender: () => void;
  notifyLeaders: () => void;
  onCanvasInteract: () => void;
}
