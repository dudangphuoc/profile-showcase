import Lenis from 'lenis';
import { ArrowDown, ArrowRight, ChevronDown, ChevronUp, Mail, MessageSquare } from 'lucide-react';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ControlDock } from './components/ControlDock';
import { LeaderLineOverlay } from './components/LeaderLineOverlay';
import { RecruiterDialog } from './components/RecruiterDialog';
import { SceneErrorBoundary } from './components/SceneErrorBoundary';
import { RUNTIME_BLADES, SESSIONS } from './data/showcaseData';
import { cn } from './lib/cn';
import { ArchitectureStackScene } from './scene/ArchitectureStackScene';
import {
  BLADE_SESSION_INDEX,
  resolveBladeFromSession,
  resolveSessionFromProgress,
  scrollToSession,
  spatialStore,
  syncSpatialFromWindow
} from './store/spatialStore';
import type { DialogTabId } from './types/DialogTabId';
import type { RuntimePrismId } from './types/RuntimePrismId';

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

  const handleSelectBladeSession = useCallback((id: RuntimePrismId) => {
    setMobileSheetExpanded(false);
    scrollToSession(BLADE_SESSION_INDEX[id]);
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
      spatialStore.activeBlade = resolveBladeFromSession(nextSession);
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
      spatialStore.scroll = instance.scroll;
      spatialStore.progress = progress;
      spatialStore.velocity = instance.velocity;
      syncSession(progress);
      spatialStore.requestRender();
    });

    const onNativeScroll = () => {
      syncSpatialFromWindow();
      syncSession(spatialStore.progress);
    };
    const onWheelOrTouch = () => {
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
  const inBladeSession = activeSession >= 6 && activeSession <= 9;

  return (
    <div className="relative min-h-[1540vh] w-full bg-[#0A0B0E] text-[#F3F4F6]">
      {webglSupported ? (
        <SceneErrorBoundary fallback={<div className="fixed inset-0 z-0 bg-[#0A0B0E]" />}>
          <ArchitectureStackScene
            isDocumentVisible={isDocumentVisible}
            onSelectBladeSession={handleSelectBladeSession}
          />
        </SceneErrorBoundary>
      ) : (
        <div className="fixed inset-0 z-0 bg-[#0A0B0E]" />
      )}

      <div
        aria-hidden="true"
        style={{
          background:
            'linear-gradient(90deg, rgba(10,11,14,0.95) 0%, rgba(10,11,14,0.82) 38%, rgba(10,11,14,0) 62%)'
        }}
        className="pointer-events-none fixed inset-0 z-[5] hidden md:block"
      />

      <LeaderLineOverlay />

      <div
        ref={progressBarRef}
        aria-hidden="true"
        style={{ transform: 'scaleX(0)' }}
        className="fixed top-0 right-0 left-0 z-30 h-0.5 origin-left bg-[#D97706]"
      />

      <header
        ref={headerRef}
        className="pointer-events-none fixed inset-x-0 top-0 z-20 safe-top px-4 sm:px-10 lg:px-14 xl:px-20 2xl:px-28"
      >
        <div className="flex w-full items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => scrollToSession(0)}
            className="pointer-events-auto inline-flex items-center gap-2.5 rounded-lg border border-white/10 bg-[#0A0B0E]/80 px-3.5 py-2 text-left transition-colors duration-150 ease-out hover:border-white/25"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-[#D97706]" aria-hidden="true" />
            <span className="font-display text-sm font-semibold tracking-tight text-[#F3F4F6]">
              Vu Vo Hoang
            </span>
            <span className="hidden font-mono-tech text-[10px] tracking-wider text-[#9CA3AF] uppercase sm:inline">
              / Architecture Stack
            </span>
          </button>

          <div className="pointer-events-auto flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleOpenDialog('cv')}
              className="hidden rounded-lg border border-white/10 bg-[#0A0B0E]/80 px-3.5 py-2 text-xs font-medium text-[#D1D5DB] transition-colors duration-150 ease-out hover:border-white/25 hover:text-[#F3F4F6] sm:inline-flex"
            >
              Request CV
            </button>
            <button
              type="button"
              onClick={() => handleOpenDialog('ask')}
              className="inline-flex items-center gap-2 rounded-lg bg-[#F3F4F6] px-3.5 py-2 text-xs font-semibold text-[#0A0B0E] transition-colors duration-150 ease-out hover:bg-white"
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
            className={cn(
              'pointer-events-auto w-full rounded-xl border border-white/12 bg-[#0A0B0E]/92 px-3.5 py-2.5 md:max-h-none md:w-[min(46vw,44rem)] md:overflow-visible md:rounded-none md:border-0 md:bg-transparent md:p-0 2xl:w-[min(44vw,52rem)]',
              mobileSheetExpanded
                ? 'max-h-[46dvh] overflow-y-auto overscroll-contain'
                : 'overflow-hidden'
            )}
          >
            <button
              type="button"
              aria-label={mobileSheetExpanded ? 'Collapse session details' : 'Expand session details'}
              onClick={() => setMobileSheetExpanded((prev) => !prev)}
              className="mx-auto mb-1.5 flex w-16 justify-center py-0.5 md:hidden"
            >
              <span className="h-1 w-8 rounded-full bg-white/25" aria-hidden="true" />
            </button>

            <div className="flex items-start justify-between gap-2 font-mono-tech text-[#9CA3AF] uppercase md:items-center md:gap-4 md:border-t md:border-white/15 md:pt-3">
              <span className="inline-flex min-w-0 flex-1 items-start gap-1.5 text-[9.5px] leading-snug tracking-[0.08em] break-words text-[#D97706] sm:text-[10px] sm:tracking-[0.13em] md:items-center md:gap-2 md:text-[11px] md:tracking-[0.16em]">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#D97706] md:mt-0" aria-hidden="true" />
                <span className="min-w-0 flex-1 break-words">{currentSession.tierTag}</span>
              </span>
              <span className="hidden shrink-0 text-[11px] tracking-[0.16em] md:inline">
                {currentSession.code}/{String(SESSIONS.length).padStart(2, '0')}
              </span>
              <button
                type="button"
                aria-expanded={mobileSheetExpanded}
                onClick={() => setMobileSheetExpanded((prev) => !prev)}
                className="inline-flex shrink-0 items-center gap-1 rounded-md border border-white/12 bg-[#14161C]/90 px-2 py-0.5 font-mono-tech text-[10px] font-medium tracking-wider text-[#F3F4F6] uppercase md:hidden"
              >
                <span>{mobileSheetExpanded ? 'Collapse' : 'Details'}</span>
                {mobileSheetExpanded ? (
                  <ChevronDown className="h-3 w-3 text-[#D97706]" aria-hidden="true" />
                ) : (
                  <ChevronUp className="h-3 w-3 text-[#D97706]" aria-hidden="true" />
                )}
              </button>
            </div>

            {activeSession === 0 ? (
              <h1
                data-session-title
                className={cn(
                  'font-display font-bold tracking-[-0.025em] break-words text-[#F3F4F6] md:mt-3 md:text-[clamp(1.8rem,2.45vw,3.25rem)] md:leading-[1.08]',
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
                  'font-display font-bold tracking-[-0.025em] break-words text-[#F3F4F6] md:mt-3 md:text-[clamp(1.8rem,2.45vw,3.25rem)] md:leading-[1.08]',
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
                'font-mono-tech text-[11px] leading-relaxed text-[#E5E7EB] md:mt-2.5 md:block md:text-[13px]',
                mobileSheetExpanded ? 'mt-1.5 block' : 'hidden'
              )}
            >
              {currentSession.subtitle}
            </p>

            <p
              data-session-body
              className={cn(
                'max-w-[64ch] text-[#D5D9E2] md:mt-4 md:line-clamp-none md:text-[clamp(0.95rem,1.04vw,1.16rem)] md:leading-[1.68]',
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
                'grid-cols-1 gap-x-8 gap-y-3 border-t border-white/12 pt-3 sm:grid-cols-2 md:mt-6 md:grid md:gap-y-4 md:pt-4',
                mobileSheetExpanded ? 'mt-3 grid' : 'hidden'
              )}
            >
              <div>
                <h3 className="font-mono-tech text-[10.5px] font-semibold tracking-[0.16em] text-[#D97706] uppercase">
                  {currentSession.invariantTitle}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#CBD5E1]">
                  {currentSession.invariantText}
                </p>
              </div>
              <div>
                <h3 className="font-mono-tech text-[10.5px] font-semibold tracking-[0.16em] text-[#9CA3AF] uppercase">
                  {currentSession.mechanismTitle}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#CBD5E1]">
                  {currentSession.mechanismText}
                </p>
              </div>
            </div>

            {activeSession === 0 && (
              <div className="mt-2.5 flex flex-nowrap items-center gap-2 md:mt-6 md:flex-wrap md:gap-3">
                <button
                  type="button"
                  onClick={() => scrollToSession(1)}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#F3F4F6] px-3 py-1.5 text-[11px] font-semibold text-[#0A0B0E] transition-colors duration-150 ease-out hover:bg-white md:gap-2 md:px-4 md:py-2.5 md:text-sm"
                >
                  Inspect Tiers
                  <ArrowRight className="h-3.5 w-3.5 md:h-4 md:w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenDialog('cv')}
                  className="inline-flex items-center gap-1.5 rounded-md border border-white/20 bg-[#14161C]/80 px-3 py-1.5 text-[11px] font-semibold text-[#F3F4F6] transition-colors duration-150 ease-out hover:border-white/35 md:gap-2 md:px-4 md:py-2.5 md:text-sm"
                >
                  Request CV
                </button>
                <span className="hidden items-center gap-1.5 pl-1 font-mono-tech text-[11px] text-[#9CA3AF] lg:inline-flex">
                  <ArrowDown className="h-3.5 w-3.5 text-[#D97706]" aria-hidden="true" />
                  Scroll continuously across 14 sessions
                </span>
              </div>
            )}

            {inBladeSession && (
              <div
                data-blade-switcher
                className="mt-2 grid grid-cols-2 gap-1.5 md:mt-5 md:flex md:flex-wrap md:gap-2"
              >
                {RUNTIME_BLADES.map((blade) => {
                  const selected = currentSession.bladeId === blade.id;
                  return (
                    <button
                      key={blade.id}
                      type="button"
                      data-blade-button={blade.id}
                      onClick={() => handleSelectBladeSession(blade.id)}
                      className={cn(
                        'inline-flex w-full items-center justify-center rounded-md border px-2 py-1.5 text-center font-mono-tech text-[10.5px] leading-tight font-medium transition-colors duration-150 ease-out sm:text-[11px] md:w-auto md:px-3',
                        selected
                          ? 'border-[#D97706] bg-[#D97706]/15 text-[#F3F4F6]'
                          : 'border-white/12 bg-[#14161C]/70 text-[#9CA3AF] hover:border-white/30 hover:text-[#F3F4F6]'
                      )}
                    >
                      {blade.code} {blade.label}
                    </button>
                  );
                })}
              </div>
            )}

            {activeSession === 13 && (
              <div className="mt-2.5 space-y-2.5 md:mt-6 md:space-y-3">
                <div
                  className={cn(
                    'grid-cols-1 gap-2 sm:grid-cols-2 md:grid',
                    mobileSheetExpanded ? 'grid' : 'hidden'
                  )}
                >
                  <a
                    href="mailto:graiden.gr@gmail.com"
                    className="flex min-w-0 items-center justify-between gap-2 rounded-md border border-white/15 bg-[#14161C]/80 px-3 py-2 font-mono-tech text-[11px] text-[#F3F4F6] transition-colors duration-150 ease-out hover:border-white/30 sm:px-3.5 sm:text-xs"
                  >
                    <span className="min-w-0 break-all">graiden.gr@gmail.com</span>
                    <Mail className="h-3.5 w-3.5 shrink-0 text-[#D97706]" aria-hidden="true" />
                  </a>
                  <a
                    href="mailto:profile@hexbox.vn"
                    className="flex min-w-0 items-center justify-between gap-2 rounded-md border border-white/15 bg-[#14161C]/80 px-3 py-2 font-mono-tech text-[11px] text-[#F3F4F6] transition-colors duration-150 ease-out hover:border-white/30 sm:px-3.5 sm:text-xs"
                  >
                    <span className="min-w-0 break-all">profile@hexbox.vn</span>
                    <Mail className="h-3.5 w-3.5 shrink-0 text-[#D97706]" aria-hidden="true" />
                  </a>
                </div>

                <div className="flex flex-wrap gap-2 md:gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleOpenDialog('ask')}
                    className="rounded-md bg-[#F3F4F6] px-3 py-1.5 text-[11px] font-semibold text-[#0A0B0E] transition-colors duration-150 ease-out hover:bg-white md:px-4 md:py-2.5 md:text-sm"
                  >
                    <span className="md:hidden">Ask</span>
                    <span className="hidden md:inline">Ask Assistant</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenDialog('cv')}
                    className="rounded-md border border-white/20 bg-[#14161C]/80 px-3 py-1.5 text-[11px] font-semibold text-[#F3F4F6] transition-colors duration-150 ease-out hover:border-white/35 md:px-4 md:py-2.5 md:text-sm"
                  >
                    Request CV
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenDialog('contact')}
                    className="rounded-md border border-white/20 bg-[#14161C]/80 px-3 py-1.5 text-[11px] font-semibold text-[#F3F4F6] transition-colors duration-150 ease-out hover:border-white/35 md:px-4 md:py-2.5 md:text-sm"
                  >
                    <span className="md:hidden">Contact</span>
                    <span className="hidden md:inline">Direct Contact</span>
                  </button>
                </div>
              </div>
            )}

            {activeSession !== 0 && !inBladeSession && activeSession !== 13 && (
              <div className="mt-2.5 flex items-center gap-2 md:hidden">
                <button
                  type="button"
                  onClick={() => handleOpenDialog('cv')}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#F3F4F6] px-3 py-1.5 text-[11px] font-semibold text-[#0A0B0E] transition-colors duration-150 ease-out hover:bg-white"
                >
                  Request CV
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenDialog('ask')}
                  className="inline-flex items-center gap-1.5 rounded-md border border-white/20 bg-[#14161C]/80 px-3 py-1.5 text-[11px] font-semibold text-[#F3F4F6] transition-colors duration-150 ease-out hover:border-white/35"
                >
                  Ask
                </button>
              </div>
            )}
          </article>
        )}
      </div>

      <main aria-label="14 architecture stack scroll anchors" className="pointer-events-none relative z-0">
        {SESSIONS.map((session) => (
          <section
            key={session.code}
            id={`session-${session.code}`}
            aria-label={session.title}
            className="h-[110vh] w-full"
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
