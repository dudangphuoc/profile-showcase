import type { RuntimePrismId } from '../types/RuntimePrismId';
import type { SpatialState } from '../types/SpatialState';

export const SESSION_PROGRESS_STOPS: number[] = [
  0.0,
  0.075,
  0.15,
  0.225,
  0.3,
  0.375,
  0.45,
  0.525,
  0.6,
  0.675,
  0.75,
  0.825,
  0.9,
  0.975
];

export const BLADE_SESSION_INDEX: Record<RuntimePrismId, number> = {
  dotnet: 6,
  golang: 7,
  nodejs: 8,
  ai: 9
};

export const spatialStore: SpatialState = {
  scroll: 0,
  progress: 0,
  velocity: 0,
  activeSession: 0,
  activeBlade: null,
  bladeTeardown: 0,
  vaultLift: 0,
  quadrantSplit: 0,
  finLift: 0,
  slabFan: 0,
  cartridgeSeat: 0,
  camLockClose: 0,
  canopyLift: 0.16,
  manualExplode: null,
  xrayMode: false,
  reducedMotion: false,
  mobileStageTopPx: 68,
  mobileStageBottomPx: 580,
  mobileBoundsPx: null,
  userYaw: 0,
  targetYaw: 0,
  lenis: null,
  leaders: [],
  requestRender: () => {},
  notifyLeaders: () => {},
  onCanvasInteract: () => {}
};

export function resolveSessionFromProgress(progress: number): number {
  if (progress < 0.07) return 0;
  if (progress < 0.14) return 1;
  if (progress < 0.21) return 2;
  if (progress < 0.28) return 3;
  if (progress < 0.35) return 4;
  if (progress < 0.42) return 5;
  if (progress < 0.5) return 6;
  if (progress < 0.57) return 7;
  if (progress < 0.64) return 8;
  if (progress < 0.71) return 9;
  if (progress < 0.78) return 10;
  if (progress < 0.85) return 11;
  if (progress < 0.93) return 12;
  return 13;
}

export function resolveBladeFromSession(sessionIndex: number): RuntimePrismId | null {
  if (sessionIndex === 6) return 'dotnet';
  if (sessionIndex === 7) return 'golang';
  if (sessionIndex === 8) return 'nodejs';
  if (sessionIndex === 9) return 'ai';
  return null;
}

export function syncSpatialFromWindow(): void {
  const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  const currentScroll = Math.max(0, window.scrollY);
  const clampedProgress = Math.max(0, Math.min(1, currentScroll / maxScroll));
  const session = resolveSessionFromProgress(clampedProgress);
  spatialStore.scroll = currentScroll;
  spatialStore.progress = clampedProgress;
  spatialStore.activeSession = session;
  spatialStore.activeBlade = resolveBladeFromSession(session);
  spatialStore.requestRender();
}

export function scrollToSession(index: number): void {
  const safeIndex = Math.max(0, Math.min(SESSION_PROGRESS_STOPS.length - 1, index));
  const targetProgress = SESSION_PROGRESS_STOPS[safeIndex] ?? 0;
  const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  const targetY = Math.round(targetProgress * maxScroll);

  spatialStore.requestRender();

  window.scrollTo({
    top: targetY,
    behavior: 'smooth'
  });
}
