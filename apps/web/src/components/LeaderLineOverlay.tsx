import { useEffect, useRef } from 'react';
import { spatialStore } from '../store/spatialStore';

const MAX_SLOTS = 7;

export function LeaderLineOverlay() {
  const svgLineRefs = useRef<Array<SVGPolylineElement | null>>([]);
  const svgDotRefs = useRef<Array<SVGCircleElement | null>>([]);
  const labelBoxRefs = useRef<Array<HTMLDivElement | null>>([]);
  const codeRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const titleRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const detailRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const mobileChipRef = useRef<HTMLDivElement | null>(null);
  const mobileCodeRef = useRef<HTMLSpanElement | null>(null);
  const mobileLabelRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    const syncOverlay = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      const leaders = spatialStore.leaders.filter((item) => item.visible);

      if (width < 768) {
        const primary = leaders.find((item) => item.active) ?? leaders[0];
        if (mobileChipRef.current) {
          mobileChipRef.current.style.opacity = primary ? '1' : '0';
        }
        if (primary) {
          if (mobileCodeRef.current && mobileCodeRef.current.textContent !== primary.code) {
            mobileCodeRef.current.textContent = primary.code;
          }
          if (mobileLabelRef.current && mobileLabelRef.current.textContent !== primary.label) {
            mobileLabelRef.current.textContent = primary.label;
          }
        }
        return;
      }

      const rightGutter = Math.max(28, Math.min(112, width * 0.045));
      const labelWidth = Math.round(Math.max(260, Math.min(340, width * 0.17)));
      const rightRailX = width - rightGutter - labelWidth;
      const count = Math.min(MAX_SLOTS, leaders.length);
      const isDense = count >= 6;
      const topStart = isDense ? Math.max(88, height * 0.13) : Math.max(128, height * 0.22);
      const usableHeight = isDense ? height * 0.72 : height * 0.54;
      const slotGap = Math.min(isDense ? 92 : 96, usableHeight / Math.max(1, count));

      for (let i = 0; i < MAX_SLOTS; i += 1) {
        const item = leaders[i];
        const line = svgLineRefs.current[i];
        const dot = svgDotRefs.current[i];
        const box = labelBoxRefs.current[i];

        if (!item || !line || !dot || !box) {
          if (line) line.style.opacity = '0';
          if (dot) dot.style.opacity = '0';
          if (box) box.style.opacity = '0';
          continue;
        }

        const targetY = topStart + i * slotGap;
        const anchorX = Math.max(width * 0.46, Math.min(rightRailX - 28, item.screenX));
        const anchorY = Math.max(76, Math.min(height - 92, item.screenY));
        const elbowX = rightRailX - 20;

        line.setAttribute(
          'points',
          `${anchorX.toFixed(1)},${anchorY.toFixed(1)} ${elbowX.toFixed(1)},${targetY.toFixed(1)} ${rightRailX.toFixed(1)},${targetY.toFixed(1)}`
        );
        line.style.opacity = item.active ? '0.94' : '0.42';
        line.setAttribute('stroke', item.active ? '#D97706' : '#9CA3AF');

        dot.setAttribute('cx', anchorX.toFixed(1));
        dot.setAttribute('cy', anchorY.toFixed(1));
        dot.style.opacity = '0.96';
        dot.setAttribute('fill', item.active ? '#D97706' : '#F3F4F6');

        box.style.opacity = '1';
        box.style.width = `${labelWidth}px`;
        box.style.borderLeftColor = item.active ? '#D97706' : 'rgba(255, 255, 255, 0.22)';
        box.style.transform = `translate3d(${Math.round(rightRailX)}px, ${Math.round(targetY - 22)}px, 0)`;

        const codeEl = codeRefs.current[i];
        const titleEl = titleRefs.current[i];
        const detailEl = detailRefs.current[i];
        if (codeEl && codeEl.textContent !== item.code) {
          codeEl.textContent = item.code;
        }
        if (codeEl) {
          codeEl.style.color = item.active ? '#D97706' : '#9CA3AF';
        }
        if (titleEl && titleEl.textContent !== item.label) {
          titleEl.textContent = item.label;
        }
        if (detailEl && detailEl.textContent !== item.detail) {
          detailEl.textContent = item.detail;
        }
      }
    };

    spatialStore.notifyLeaders = syncOverlay;
    syncOverlay();
    return () => {
      spatialStore.notifyLeaders = () => {};
    };
  }, []);

  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-10 hidden overflow-hidden md:block"
      >
        <svg className="h-full w-full">
          {Array.from({ length: MAX_SLOTS }).map((_, idx) => (
            <g key={idx}>
              <polyline
                ref={(el) => {
                  svgLineRefs.current[idx] = el;
                }}
                fill="none"
                stroke="#9CA3AF"
                strokeWidth="1"
                style={{ opacity: 0 }}
              />
              <circle
                ref={(el) => {
                  svgDotRefs.current[idx] = el;
                }}
                r="2.5"
                fill="#F3F4F6"
                style={{ opacity: 0 }}
              />
            </g>
          ))}
        </svg>

        {Array.from({ length: MAX_SLOTS }).map((_, idx) => (
          <div
            key={idx}
            ref={(el) => {
              labelBoxRefs.current[idx] = el;
            }}
            data-leader-slot={idx}
            style={{ opacity: 0 }}
            className="fixed top-0 left-0 border-l-2 border-white/25 bg-[#0A0B0E]/68 py-1.5 pr-2 pl-3"
          >
            <div className="flex items-baseline gap-2">
              <span
                ref={(el) => {
                  codeRefs.current[idx] = el;
                }}
                data-leader-code
                className="font-mono-tech text-[10.5px] font-semibold tracking-wider text-zinc-400"
              />
              <span
                ref={(el) => {
                  titleRefs.current[idx] = el;
                }}
                data-leader-title
                className="text-xs font-medium text-zinc-100"
              />
            </div>
            <span
              ref={(el) => {
                detailRefs.current[idx] = el;
              }}
              data-leader-detail
              className="mt-0.5 block font-mono-tech text-[10px] leading-snug text-zinc-400"
            />
          </div>
        ))}
      </div>

      <div
        ref={mobileChipRef}
        aria-hidden="true"
        style={{ opacity: 0 }}
        className="pointer-events-none fixed top-16 right-5 z-10 inline-flex items-center gap-2 rounded-md border border-white/10 bg-[#0A0B0E]/88 px-2.5 py-1 md:hidden"
      >
        <span
          ref={mobileCodeRef}
          className="font-mono-tech text-[10px] font-semibold text-[#D97706]"
        />
        <span ref={mobileLabelRef} className="text-[11px] font-medium text-[#F3F4F6]" />
      </div>
    </>
  );
}
