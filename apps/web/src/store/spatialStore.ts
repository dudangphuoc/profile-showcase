import type { SpatialState } from '../types/SpatialState';

export const SESSION_PROGRESS_STOPS: number[] = Array.from({ length: 16 }, (_, idx) =>
  idx === 0 ? 0.0 : idx === 15 ? 0.98 : Number(((idx + 0.35) / 16).toFixed(4))
);

export const spatialStore: SpatialState = {
  scroll: 0,
  progress: 0,
  velocity: 0,
  activeSession: 0,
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
  const clamped = Math.max(0, Math.min(0.9999, progress));
  return Math.min(15, Math.floor(clamped * 16));
}

export function syncSpatialFromWindow(): void {
  const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  const currentScroll = Math.max(0, window.scrollY);
  const clampedProgress = Math.max(0, Math.min(1, currentScroll / maxScroll));
  const session = resolveSessionFromProgress(clampedProgress);
  const changed =
    Math.abs(clampedProgress - spatialStore.progress) > 1e-5 ||
    Math.abs(currentScroll - spatialStore.scroll) > 0.5 ||
    session !== spatialStore.activeSession;
  spatialStore.scroll = currentScroll;
  spatialStore.progress = clampedProgress;
  spatialStore.activeSession = session;
  if (changed) {
    spatialStore.requestRender();
  }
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
