import type Lenis from 'lenis';
import type { LeaderAnchorData } from './LeaderAnchorData';
import type { MobileStageBounds } from './MobileStageBounds';

export interface SpatialState {
  scroll: number;
  progress: number;
  velocity: number;
  activeSession: number;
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
