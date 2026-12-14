import Lenis from 'lenis';
import { ArrowDown, ArrowRight, ChevronDown, ChevronUp, Mail, MessageSquare } from 'lucide-react';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ControlDock } from './components/ControlDock';
import { LeaderLineOverlay } from './components/LeaderLineOverlay';
import { RecruiterDialog } from './components/RecruiterDialog';
import { SceneErrorBoundary } from './components/SceneErrorBoundary';
import { SESSIONS } from './data/showcaseData';
import { cn } from './lib/cn';
import { ModularServerRackScene } from './scene/ModularServerRackScene';
import {
  resolveSessionFromProgress,
  scrollToSession,
  spatialStore,
  syncSpatialFromWindow
} from './store/spatialStore';
import type { DialogTabId } from './types/DialogTabId';

function detectWebGlSupport(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'));
  } catch {
    return false;
  }
}

export function App() {
  const [activeSession, setActiveSession] = useState(0);
  const [explodeActive, setExplodeActive] = useState(false);
  const [xrayActive, setXrayActive] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogTab, setDialogTab] = useState<DialogTabId>('ask');
  const [webglSupported] = useState<boolean>(() => detectWebGlSupport());
  const [isDocumentVisible, setIsDocumentVisible] = useState(true);
  const [mobileSheetExpanded, setMobileSheetExpanded] = useState(false);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const headerRef = useRef<HTMLElement | null>(null);
  const sheetRef = useRef<HTMLElement | null>(null);
  const dialogOpenRef = useRef(false);

  useEffect(() => {
    dialogOpenRef.current = dialogOpen;
    if (dialogOpen) {
      spatialStore.lenis?.stop();
    } else {
      spatialStore.lenis?.start();
    }
  }, [dialogOpen]);

  const handleOpenDialog = useCallback((tab: DialogTabId) => {
    setDialogTab(tab);
    setDialogOpen(true);
  }, []);

  const handleToggleExplode = useCallback(() => {
    setExplodeActive((prev) => {
      const next = !prev;
      spatialStore.manualExplode = next ? 1.0 : null;
      spatialStore.requestRender();
      return next;
    });
  }, []);

  const handleToggleXray = useCallback(() => {
    setXrayActive((prev) => {
      const next = !prev;
      spatialStore.xrayMode = next;
      spatialStore.requestRender();
      return next;
    });
  }, []);

  useEffect(() => {
    setMobileSheetExpanded(false);
  }, [activeSession]);

  useEffect(() => {
    spatialStore.onCanvasInteract = () => {
      setMobileSheetExpanded(false);
    };
    return () => {
      spatialStore.onCanvasInteract = () => {};
    };
  }, []);

  const syncStageBounds = useCallback(() => {
    if (window.innerWidth >= 768) {
      return;
    }
    const headerRect = headerRef.current?.getBoundingClientRect();
    const sheetRect = sheetRef.current?.getBoundingClientRect();
    if (!headerRect || !sheetRect) {
      return;
    }
    const nextTop = Math.round(headerRect.bottom + 16);
    const nextBottom = Math.round(sheetRect.top - 16);
    if (
      spatialStore.mobileStageTopPx !== nextTop ||
      spatialStore.mobileStageBottomPx !== nextBottom
    ) {
      spatialStore.mobileStageTopPx = nextTop;
      spatialStore.mobileStageBottomPx = nextBottom;
      spatialStore.requestRender();
    }
  }, []);

  useLayoutEffect(() => {
    syncStageBounds();
  }, [activeSession, mobileSheetExpanded, syncStageBounds]);

  useEffect(() => {
    syncStageBounds();
    const observer = new ResizeObserver(syncStageBounds);
    if (headerRef.current) {
      observer.observe(headerRef.current);
    }
    if (sheetRef.current) {
      observer.observe(sheetRef.current);
    }
    window.addEventListener('resize', syncStageBounds, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', syncStageBounds);
    };
  }, [activeSession, mobileSheetExpanded, syncStageBounds]);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    spatialStore.reducedMotion = media.matches;
    const onMotionChange = (event: MediaQueryListEvent) => {
      spatialStore.reducedMotion = event.matches;
    };
    media.addEventListener('change', onMotionChange);

    const onVisibility = () => {
      setIsDocumentVisible(!document.hidden);
    };
    document.addEventListener('visibilitychange', onVisibility);

    let lastSession = 0;
    const syncSession = (progress: number) => {
      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${progress})`;
      }
      const nextSession = resolveSessionFromProgress(progress);
      spatialStore.activeSession = nextSession;
      if (nextSession !== lastSession) {
        lastSession = nextSession;
        setActiveSession(nextSession);
      }
    };

    const lenis = new Lenis({
      lerp: 0.16,
      smoothWheel: true,
      wheelMultiplier: 1.0
    });
    spatialStore.lenis = lenis;

    let rafId = 0;
    let idleUntil = 0;
    const kickLenis = () => {
      idleUntil = performance.now() + 240;
      if (rafId === 0) {
        rafId = window.requestAnimationFrame(rafLoop);
      }
    };

    const rafLoop = (time: number) => {
      rafId = 0;
      if (document.hidden) {
        return;
      }
      lenis.raf(time);
      if (Math.abs(lenis.velocity) > 0.12 || time < idleUntil) {
        rafId = window.requestAnimationFrame(rafLoop);
      }
    };

    lenis.on('scroll', (instance: Lenis) => {
      const progress = Math.max(0, Math.min(1, instance.progress || 0));
      const changed =
        Math.abs(progress - spatialStore.progress) > 1e-5 ||
        Math.abs(instance.scroll - spatialStore.scroll) > 0.5;
      spatialStore.scroll = instance.scroll;
      spatialStore.progress = progress;
      spatialStore.velocity = instance.velocity;
      syncSession(progress);
      if (changed) {
        spatialStore.requestRender();
      }
    });

    const onNativeScroll = () => {
      if (dialogOpenRef.current) {
        return;
      }
      syncSpatialFromWindow();
      syncSession(spatialStore.progress);
    };
    const onWheelOrTouch = () => {
      if (dialogOpenRef.current) {
        return;
      }
      kickLenis();
    };
    window.addEventListener('scroll', onNativeScroll, { passive: true });
    window.addEventListener('wheel', onWheelOrTouch, { passive: true });
    window.addEventListener('touchmove', onWheelOrTouch, { passive: true });

    syncSpatialFromWindow();
    syncSession(spatialStore.progress);

    return () => {
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
      }
      window.removeEventListener('scroll', onNativeScroll);
      window.removeEventListener('wheel', onWheelOrTouch);
      window.removeEventListener('touchmove', onWheelOrTouch);
      document.removeEventListener('visibilitychange', onVisibility);
      media.removeEventListener('change', onMotionChange);
      lenis.destroy();
      spatialStore.lenis = null;
    };
  }, []);

  const currentSession = SESSIONS[activeSession] ?? SESSIONS[0];
  const lastSessionIndex = SESSIONS.length - 1;

  return (
    <div className="relative min-h-[2160vh] w-full bg-[#09090b] text-[#f4f4f5]">
      <div aria-hidden="true" className="hexbox-backdrop pointer-events-none fixed inset-0 z-0">
        <div className="dot-grid h-full w-full" />
      </div>

      {webglSupported && (
        <SceneErrorBoundary fallback={null}>
          <ModularServerRackScene isDocumentVisible={isDocumentVisible} />
        </SceneErrorBoundary>
      )}

      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-y-0 left-0 z-[5] hidden w-[48vw] md:block"
        style={{
          background:
            'linear-gradient(90deg, rgba(9,9,11,0.92) 0%, rgba(9,9,11,0.82) 56%, rgba(9,9,11,0.34) 80%, transparent 100%)'
        }}
      />

      <LeaderLineOverlay />

      <div
        ref={progressBarRef}
        aria-hidden="true"
        style={{ transform: 'scaleX(0)' }}
        className="fixed top-0 right-0 left-0 z-30 h-0.5 origin-left bg-[#8b5cf6]"
      />

      <header
        ref={headerRef}
        className="pointer-events-none fixed inset-x-0 top-0 z-20 safe-top px-4 sm:px-10 lg:px-14 xl:px-20 2xl:px-28"
      >
        <div className="flex w-full items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => scrollToSession(0)}
            className="pointer-events-auto inline-flex items-center gap-2.5 rounded-lg border border-[#27272a] bg-[#111113]/85 px-3.5 py-2 text-left transition-colors duration-150 ease-out hover:border-[#8b5cf6]/60"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-[#a78bfa]" aria-hidden="true" />
            <span className="font-display text-sm font-semibold tracking-tight text-[#f4f4f5]">
              Vu Vo Hoang
            </span>
            <span className="hidden font-mono-tech text-[10px] tracking-wider text-[#a1a1aa] uppercase sm:inline">
              / Profile
            </span>
          </button>

          <div className="pointer-events-auto flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleOpenDialog('cv')}
              className="hidden rounded-lg border border-[#27272a] bg-[#111113]/85 px-3.5 py-2 text-xs font-medium text-[#a1a1aa] transition-colors duration-150 ease-out hover:border-[#8b5cf6]/60 hover:text-[#f4f4f5] sm:inline-flex"
            >
              Request CV
            </button>
            <button
              type="button"
              onClick={() => handleOpenDialog('ask')}
              className="inline-flex items-center gap-2 rounded-lg bg-[#f4f4f5] px-3.5 py-2 text-xs font-semibold text-[#09090b] transition-colors duration-150 ease-out hover:bg-white"
            >
              <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Ask / Connect</span>
            </button>
          </div>
        </div>
      </header>

      <div className="pointer-events-none fixed inset-x-0 bottom-[3.75rem] z-10 px-4 sm:px-10 md:inset-y-0 md:bottom-0 md:flex md:items-center lg:px-14 xl:px-20 2xl:px-28">
        {currentSession && (
          <article
            ref={sheetRef}
            data-session-panel={currentSession.code}
            data-mobile-expanded={mobileSheetExpanded ? 'true' : 'false'}
            data-lenis-prevent={mobileSheetExpanded ? '' : undefined}
            data-lenis-prevent-wheel={mobileSheetExpanded ? '' : undefined}
            data-lenis-prevent-touch={mobileSheetExpanded ? '' : undefined}
            className={cn(
              'pointer-events-auto w-full rounded-xl border border-[#27272a] bg-[#111113]/94 px-3.5 py-2.5 md:max-h-none md:w-[min(36.5vw,35rem)] md:overflow-visible md:rounded-none md:border-0 md:bg-transparent md:p-0 xl:w-[min(37vw,36rem)] 2xl:w-[min(38vw,46rem)]',
              mobileSheetExpanded
                ? 'dark-scrollbar max-h-[46dvh] overflow-y-auto overscroll-contain'
                : 'overflow-hidden'
            )}
          >
            <button
              type="button"
              aria-label={mobileSheetExpanded ? 'Collapse layer details' : 'Expand layer details'}
              onClick={() => setMobileSheetExpanded((prev) => !prev)}
              className="mx-auto mb-1.5 flex w-16 justify-center py-0.5 md:hidden"
            >
              <span className="h-1 w-8 rounded-full bg-[#27272a]" aria-hidden="true" />
            </button>

            <div className="flex items-start justify-between gap-2 font-mono-tech text-[#a1a1aa] uppercase md:items-center md:gap-4 md:border-t md:border-[#27272a] md:pt-3">
              <span className="inline-flex min-w-0 flex-1 items-start gap-1.5 text-[9.5px] leading-snug tracking-[0.08em] break-words text-[#a78bfa] sm:text-[10px] sm:tracking-[0.13em] md:items-center md:gap-2 md:text-[11px] md:tracking-[0.16em]">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#8b5cf6] md:mt-0" aria-hidden="true" />
                <span className="min-w-0 flex-1 break-words">{currentSession.layerTag}</span>
              </span>
              <span className="hidden shrink-0 text-[11px] tracking-[0.16em] text-[#a1a1aa] md:inline">
                {currentSession.code}/{String(SESSIONS.length).padStart(2, '0')}
              </span>
              <button
                type="button"
                aria-expanded={mobileSheetExpanded}
                onClick={() => setMobileSheetExpanded((prev) => !prev)}
                className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[#27272a] bg-[#18181b] px-2 py-0.5 font-mono-tech text-[10px] font-medium tracking-wider text-[#f4f4f5] uppercase md:hidden"
              >
                <span>{mobileSheetExpanded ? 'Collapse' : 'Details'}</span>
                {mobileSheetExpanded ? (
                  <ChevronDown className="h-3 w-3 text-[#a78bfa]" aria-hidden="true" />
                ) : (
                  <ChevronUp className="h-3 w-3 text-[#a78bfa]" aria-hidden="true" />
                )}
              </button>
            </div>

            {activeSession === 0 ? (
              <h1
                data-session-title
                className={cn(
                  'font-display font-bold tracking-[-0.025em] break-words text-[#f4f4f5] md:mt-3 md:text-[clamp(1.8rem,2.4vw,3.15rem)] md:leading-[1.08]',
                  mobileSheetExpanded
                    ? 'mt-2 text-xl leading-[1.15]'
                    : 'mt-1 text-[0.95rem] leading-[1.18] sm:text-[1.02rem]'
                )}
              >
                {currentSession.title}
              </h1>
            ) : (
              <h2
                data-session-title
                className={cn(
                  'font-display font-bold tracking-[-0.025em] break-words text-[#f4f4f5] md:mt-3 md:text-[clamp(1.8rem,2.4vw,3.15rem)] md:leading-[1.08]',
                  mobileSheetExpanded
                    ? 'mt-2 text-xl leading-[1.15]'
                    : 'mt-1 text-[0.95rem] leading-[1.18] sm:text-[1.02rem]'
                )}
              >
                {currentSession.title}
              </h2>
            )}

            <p
              data-session-subtitle
              className={cn(
                'font-mono-tech text-[11px] leading-relaxed text-[#f4f4f5]/90 md:mt-2.5 md:block md:text-[13px]',
                mobileSheetExpanded ? 'mt-1.5 block' : 'hidden'
              )}
            >
              {currentSession.subtitle}
            </p>

            <p
              data-session-body
              className={cn(
                'max-w-[62ch] text-[#a1a1aa] md:mt-4 md:line-clamp-none md:text-[clamp(0.95rem,1.02vw,1.12rem)] md:leading-[1.68]',
                mobileSheetExpanded
                  ? 'mt-2 text-[13px] leading-relaxed'
                  : 'mt-1 line-clamp-2 text-xs leading-snug'
              )}
            >
              {currentSession.body}
            </p>

            <div
              data-session-breakdown
              className={cn(
                'grid-cols-1 gap-x-8 gap-y-3 border-t border-[#27272a] pt-3 sm:grid-cols-2 md:mt-6 md:grid md:gap-y-4 md:pt-4',
                mobileSheetExpanded ? 'mt-3 grid' : 'hidden'
              )}
            >
              <div>
                <h3 className="font-mono-tech text-[10.5px] font-semibold tracking-[0.16em] text-[#a78bfa] uppercase">
                  {currentSession.invariantTitle}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#a1a1aa]">
                  {currentSession.invariantText}
                </p>
              </div>
              <div>
                <h3 className="font-mono-tech text-[10.5px] font-semibold tracking-[0.16em] text-[#71717a] uppercase">
                  {currentSession.mechanismTitle}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#a1a1aa]">
                  {currentSession.mechanismText}
                </p>
              </div>
            </div>

            {activeSession === 0 && (
              <div className="mt-2.5 flex flex-nowrap items-center gap-2 md:mt-6 md:flex-wrap md:gap-3">
                <button
                  type="button"
                  onClick={() => scrollToSession(1)}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#f4f4f5] px-3 py-1.5 text-[11px] font-semibold text-[#09090b] transition-colors duration-150 ease-out hover:bg-white md:gap-2 md:px-4 md:py-2.5 md:text-sm"
                >
                  Explore 42U Rack
                  <ArrowRight className="h-3.5 w-3.5 md:h-4 md:w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenDialog('cv')}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#27272a] bg-[#18181b] px-3 py-1.5 text-[11px] font-semibold text-[#f4f4f5] transition-colors duration-150 ease-out hover:border-[#8b5cf6]/70 md:gap-2 md:px-4 md:py-2.5 md:text-sm"
                >
                  Request CV
                </button>
                <span className="hidden items-center gap-1.5 pl-1 font-mono-tech text-[11px] text-[#a1a1aa] lg:inline-flex">
                  <ArrowDown className="h-3.5 w-3.5 text-[#a78bfa]" aria-hidden="true" />
                  Scroll to inspect all 16 rack sleds
                </span>
              </div>
            )}

            {activeSession === lastSessionIndex && (
              <div className="mt-2.5 space-y-2.5 md:mt-6 md:space-y-3">
                <div
                  className={cn(
                    'grid-cols-1 gap-2 sm:grid-cols-2 md:grid',
                    mobileSheetExpanded ? 'grid' : 'hidden'
                  )}
                >
                  <a
                    href="mailto:graiden.gr@gmail.com"
                    className="flex min-w-0 items-center justify-between gap-2 rounded-md border border-[#27272a] bg-[#18181b] px-3 py-2 font-mono-tech text-[11px] text-[#f4f4f5] transition-colors duration-150 ease-out hover:border-[#8b5cf6]/70 sm:px-3.5 sm:text-xs"
                  >
                    <span className="min-w-0 break-all">graiden.gr@gmail.com</span>
                    <Mail className="h-3.5 w-3.5 shrink-0 text-[#a78bfa]" aria-hidden="true" />
                  </a>
                  <a
                    href="mailto:profile@hexbox.vn"
                    className="flex min-w-0 items-center justify-between gap-2 rounded-md border border-[#27272a] bg-[#18181b] px-3 py-2 font-mono-tech text-[11px] text-[#f4f4f5] transition-colors duration-150 ease-out hover:border-[#8b5cf6]/70 sm:px-3.5 sm:text-xs"
                  >
                    <span className="min-w-0 break-all">profile@hexbox.vn</span>
                    <Mail className="h-3.5 w-3.5 shrink-0 text-[#a78bfa]" aria-hidden="true" />
                  </a>
                </div>

                <div className="flex flex-wrap gap-2 md:gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleOpenDialog('ask')}
                    className="rounded-md bg-[#f4f4f5] px-3 py-1.5 text-[11px] font-semibold text-[#09090b] transition-colors duration-150 ease-out hover:bg-white md:px-4 md:py-2.5 md:text-sm"
                  >
                    <span className="md:hidden">Ask</span>
                    <span className="hidden md:inline">Ask Assistant</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenDialog('cv')}
                    className="rounded-md border border-[#27272a] bg-[#18181b] px-3 py-1.5 text-[11px] font-semibold text-[#f4f4f5] transition-colors duration-150 ease-out hover:border-[#8b5cf6]/70 md:px-4 md:py-2.5 md:text-sm"
                  >
                    Request CV
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenDialog('contact')}
                    className="rounded-md border border-[#27272a] bg-[#18181b] px-3 py-1.5 text-[11px] font-semibold text-[#f4f4f5] transition-colors duration-150 ease-out hover:border-[#8b5cf6]/70 md:px-4 md:py-2.5 md:text-sm"
                  >
                    <span className="md:hidden">Contact</span>
                    <span className="hidden md:inline">Direct Contact</span>
                  </button>
                </div>
              </div>
            )}

            {activeSession !== 0 && activeSession !== lastSessionIndex && (
              <div className="mt-2.5 flex items-center gap-2 md:hidden">
                <button
                  type="button"
                  onClick={() => handleOpenDialog('cv')}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#f4f4f5] px-3 py-1.5 text-[11px] font-semibold text-[#09090b] transition-colors duration-150 ease-out hover:bg-white"
                >
                  Request CV
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenDialog('ask')}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#27272a] bg-[#18181b] px-3 py-1.5 text-[11px] font-semibold text-[#f4f4f5] transition-colors duration-150 ease-out hover:border-[#8b5cf6]/70"
                >
                  Ask
                </button>
              </div>
            )}
          </article>
        )}
      </div>

      <main aria-label="16 modular server rack sled scroll anchors" className="pointer-events-none relative z-0">
        {SESSIONS.map((session) => (
          <section
            key={session.code}
            id={`bay-${session.code}`}
            aria-label={session.title}
            className="h-[135vh] w-full"
          />
        ))}
      </main>

      <ControlDock
        activeSession={activeSession}
        explodeActive={explodeActive}
        xrayActive={xrayActive}
        onSelectSession={scrollToSession}
        onToggleExplode={handleToggleExplode}
        onToggleXray={handleToggleXray}
      />

      <RecruiterDialog
        open={dialogOpen}
        activeTab={dialogTab}
        onOpenChange={setDialogOpen}
        onTabChange={setDialogTab}
      />
    </div>
  );
}
