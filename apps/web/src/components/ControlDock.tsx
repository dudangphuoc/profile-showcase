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
      aria-label="Architecture stack session controls"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-20 safe-bottom px-4 sm:px-10 lg:px-14 xl:px-20 2xl:px-28"
    >
      <div className="flex w-full items-center justify-between gap-2">
        <div className="pointer-events-auto flex min-w-0 items-center gap-1.5 rounded-lg border border-white/10 bg-[#0A0B0E]/92 px-2 py-1.5 sm:gap-2 sm:px-2.5">
          <div className="flex items-center gap-1 md:hidden">
            <button
              type="button"
              aria-label="Previous session"
              disabled={activeSession <= 0}
              onClick={() => onSelectSession(Math.max(0, activeSession - 1))}
              className="rounded p-1 text-[#9CA3AF] hover:bg-white/10 hover:text-[#F3F4F6] disabled:opacity-35"
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="Next session"
              disabled={activeSession >= SESSIONS.length - 1}
              onClick={() => onSelectSession(Math.min(SESSIONS.length - 1, activeSession + 1))}
              className="rounded p-1 text-[#9CA3AF] hover:bg-white/10 hover:text-[#F3F4F6] disabled:opacity-35"
            >
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="hidden items-center gap-0.5 md:flex">
            {SESSIONS.map((session) => {
              const isActive = activeSession === session.index;
              return (
                <button
                  key={session.code}
                  type="button"
                  title={`${session.code} · ${session.shortLabel}`}
                  aria-label={`Session ${session.code}: ${session.shortLabel}`}
                  aria-current={isActive ? 'step' : undefined}
                  onClick={() => onSelectSession(session.index)}
                  className={cn(
                    'flex h-6 min-w-6 items-center justify-center rounded px-1 font-mono-tech text-[10px] transition-colors duration-150 ease-out',
                    isActive
                      ? 'bg-[#D97706] font-semibold text-[#0A0B0E]'
                      : 'text-[#9CA3AF] hover:bg-white/10 hover:text-[#F3F4F6]'
                  )}
                >
                  {session.code}
                </button>
              );
            })}
          </div>

          {current && (
            <div className="flex items-center gap-1.5 border-l border-white/10 pl-2 font-mono-tech text-[10px]">
              <span className="font-semibold text-[#D97706]">
                {current.code}/{String(SESSIONS.length).padStart(2, '0')}
              </span>
              <span className="hidden max-w-24 truncate text-[#D1D5DB] min-[400px]:inline sm:max-w-none">
                · {current.shortLabel}
              </span>
            </div>
          )}
        </div>

        <div className="pointer-events-auto inline-flex shrink-0 items-center gap-1 rounded-lg border border-white/10 bg-[#0A0B0E]/92 p-1">
          <button
            type="button"
            aria-pressed={explodeActive}
            onClick={onToggleExplode}
            className={cn(
              'inline-flex items-center gap-1 whitespace-nowrap rounded-md px-2 py-1.5 font-mono-tech text-[10px] font-medium tracking-wider uppercase transition-colors duration-150 ease-out sm:px-3 sm:text-[11px]',
              explodeActive
                ? 'bg-[#D97706] text-[#0A0B0E]'
                : 'text-[#9CA3AF] hover:bg-white/5 hover:text-[#F3F4F6]'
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
                ? 'bg-[#F3F4F6] text-[#0A0B0E]'
                : 'text-[#9CA3AF] hover:bg-white/5 hover:text-[#F3F4F6]'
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
