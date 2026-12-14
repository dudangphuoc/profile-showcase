import { ChevronLeft, ChevronRight, Eye, Layers } from 'lucide-react';
import { SESSIONS } from '../data/showcaseData';
import { cn } from '../lib/cn';
import type { ControlDockProps } from '../types/ControlDockProps';

export function ControlDock({
  activeSession,
  explodeActive,
  xrayActive,
  onSelectSession,
  onToggleExplode,
  onToggleXray
}: ControlDockProps) {
  const current = SESSIONS[activeSession] ?? SESSIONS[0];

  return (
    <nav
      aria-label="Architecture layer controls"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-20 safe-bottom px-4 sm:px-10 lg:px-14 xl:px-20 2xl:px-28"
    >
      <div className="flex w-full items-center justify-between gap-2">
        <div className="pointer-events-auto flex min-w-0 items-center gap-1.5 rounded-lg border border-[#27272a] bg-[#111113]/92 px-2 py-1.5 sm:gap-2 sm:px-2.5">
          <div className="flex items-center gap-1 lg:hidden">
            <button
              type="button"
              aria-label="Previous layer"
              disabled={activeSession <= 0}
              onClick={() => onSelectSession(Math.max(0, activeSession - 1))}
              className="rounded p-1 text-[#a1a1aa] hover:bg-[#1c1c1f] hover:text-[#f4f4f5] disabled:opacity-35"
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="Next layer"
              disabled={activeSession >= SESSIONS.length - 1}
              onClick={() => onSelectSession(Math.min(SESSIONS.length - 1, activeSession + 1))}
              className="rounded p-1 text-[#a1a1aa] hover:bg-[#1c1c1f] hover:text-[#f4f4f5] disabled:opacity-35"
            >
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <div data-layer-dock-buttons className="hidden items-center gap-0.5 lg:flex">
            {SESSIONS.map((session) => {
              const isActive = activeSession === session.index;
              return (
                <button
                  key={session.code}
                  type="button"
                  data-layer-btn={session.code}
                  title={`${session.code} · ${session.shortLabel}`}
                  aria-label={`Layer ${session.code}: ${session.shortLabel}`}
                  aria-current={isActive ? 'step' : undefined}
                  onClick={() => onSelectSession(session.index)}
                  className={cn(
                    'flex h-6 min-w-[22px] items-center justify-center rounded px-1 font-mono-tech text-[10px] transition-colors duration-150 ease-out',
                    isActive
                      ? 'bg-[#8b5cf6] font-semibold text-[#ffffff]'
                      : 'text-[#a1a1aa] hover:bg-[#1c1c1f] hover:text-[#f4f4f5]'
                  )}
                >
                  {session.code}
                </button>
              );
            })}
          </div>

          {current && (
            <div className="flex items-center gap-1.5 border-l border-[#27272a] pl-2 font-mono-tech text-[10px] whitespace-nowrap">
              <span className="font-semibold text-[#a78bfa]">
                {current.code}/{String(SESSIONS.length).padStart(2, '0')}
              </span>
              <span className="hidden text-[#f4f4f5]/85 sm:inline">
                · {current.shortLabel}
              </span>
            </div>
          )}
        </div>

        <div className="pointer-events-auto inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#27272a] bg-[#111113]/92 p-1">
          <button
            type="button"
            aria-pressed={explodeActive}
            onClick={onToggleExplode}
            className={cn(
              'inline-flex items-center gap-1 whitespace-nowrap rounded-md px-2 py-1.5 font-mono-tech text-[10px] font-medium tracking-wider uppercase transition-colors duration-150 ease-out sm:px-3 sm:text-[11px]',
              explodeActive
                ? 'bg-[#8b5cf6] text-[#ffffff]'
                : 'text-[#a1a1aa] hover:bg-[#1c1c1f] hover:text-[#f4f4f5]'
            )}
          >
            <Layers className="h-3 w-3 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
            <span>EXPLODE</span>
          </button>

          <button
            type="button"
            aria-pressed={xrayActive}
            onClick={onToggleXray}
            className={cn(
              'inline-flex items-center gap-1 whitespace-nowrap rounded-md px-2 py-1.5 font-mono-tech text-[10px] font-medium tracking-wider uppercase transition-colors duration-150 ease-out sm:px-3 sm:text-[11px]',
              xrayActive
                ? 'bg-[#f4f4f5] text-[#09090b]'
                : 'text-[#a1a1aa] hover:bg-[#1c1c1f] hover:text-[#f4f4f5]'
            )}
          >
            <Eye className="h-3 w-3 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
            <span>X-RAY</span>
          </button>
        </div>
      </div>
    </nav>
  );
}
