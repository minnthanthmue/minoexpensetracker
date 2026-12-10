import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Bookmark, Compass, Home, Inbox, UserRound } from 'lucide-react';

export interface LiquidGlassTabItem {
  id: string;
  label: string;
  icon: React.ReactNode;
}

export interface LiquidGlassTabBarProps {
  items?: LiquidGlassTabItem[];
  value?: string;
  onChange?: (id: string) => void;
  className?: string;
}

const DEFAULT_ITEMS: LiquidGlassTabItem[] = [
  { id: 'home', label: 'Home', icon: <Home /> },
  { id: 'explore', label: 'Explore', icon: <Compass /> },
  { id: 'inbox', label: 'Inbox', icon: <Inbox /> },
  { id: 'saved', label: 'Saved', icon: <Bookmark /> },
  { id: 'profile', label: 'Profile', icon: <UserRound /> },
];

function rubberBandClamp(value: number, min: number, max: number, overscroll = 14) {
  if (value < min) return min - overscroll * (1 - Math.exp(-(min - value) / 42));
  if (value > max) return max + overscroll * (1 - Math.exp(-(value - max) / 42));
  return value;
}

/**
 * A draggable, spring-animated liquid-glass tab bar.
 * The component is controlled so Mino remains the single source of navigation state.
 */
export function LiquidGlassTabBar({
  items = DEFAULT_ITEMS,
  value: controlledValue,
  onChange,
  className = '',
}: LiquidGlassTabBarProps) {
  const [internalId, setInternalId] = useState(items[0]?.id ?? 'home');
  const activeId = controlledValue !== undefined ? controlledValue : internalId;
  const activeIndex = Math.max(0, items.findIndex((item) => item.id === activeId));
  const barRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const baseLayerRef = useRef<HTMLDivElement>(null);
  const lensRef = useRef<HTMLDivElement>(null);
  const restFillRef = useRef<HTMLDivElement>(null);
  const glassShellRef = useRef<HTMLDivElement>(null);
  const colorLayerRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | null>(null);
  const settleTimerRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number | null>(null);
  const gestureRef = useRef({ downX: 0, downTime: 0, didDrag: false, startCenterX: 0 });
  const physicsRef = useRef({
    x: 0,
    vx: 0,
    targetX: 0,
    lift: 0,
    vLift: 0,
    targetLift: 0,
    dragging: false,
    initialized: false,
    barWidth: 0,
    barHeight: 64,
    padding: 5,
    slotWidth: 0,
    reducedMotion: false,
  });

  useEffect(() => {
    const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncMotionPreference = () => {
      physicsRef.current.reducedMotion = motionPreference.matches;
    };

    syncMotionPreference();
    motionPreference.addEventListener('change', syncMotionPreference);
    return () => motionPreference.removeEventListener('change', syncMotionPreference);
  }, []);

  const getTabCenter = useCallback((index: number, slotWidth: number, padding: number) => {
    return padding + (index + 0.5) * slotWidth;
  }, []);

  const measureGeometry = useCallback(() => {
    const bar = barRef.current;
    if (!bar) return null;
    const rect = bar.getBoundingClientRect();
    const padding = 5;
    const barWidth = rect.width;
    const barHeight = rect.height || 64;
    const slotWidth = Math.max(0, barWidth - padding * 2) / Math.max(1, items.length);
    return { barWidth, barHeight, padding, slotWidth };
  }, [items.length]);

  const applyDOM = useCallback((centerX: number, velocityX: number, lift: number) => {
    const physics = physicsRef.current;
    const lens = lensRef.current;
    if (!physics.slotWidth || !physics.barWidth || !lens) return;

    const width = physics.barWidth;
    const height = physics.barHeight;
    const visualLift = Math.max(0, Math.min(1, lift));
    const restWidth = physics.slotWidth;
    const restHeight = height - 8;
    const liftedWidth = physics.slotWidth + 24;
    const liftedHeight = height + 18;
    const speed = physics.reducedMotion ? 0 : Math.abs(velocityX);
    const velocityNorm = Math.min(1, speed / 1150);
    const stretchX = 1 + velocityNorm * 0.28 * visualLift;
    const squashY = 1 - velocityNorm * 0.14 * visualLift;
    const lensWidth = (restWidth + (liftedWidth - restWidth) * visualLift) * stretchX;
    const lensHeight = Math.max(restHeight, (restHeight + (liftedHeight - restHeight) * visualLift) * squashY);
    const left = centerX - lensWidth / 2;
    const top = height / 2 - lensHeight / 2;

    lens.style.opacity = '1';
    lens.style.width = `${lensWidth.toFixed(2)}px`;
    lens.style.height = `${lensHeight.toFixed(2)}px`;
    lens.style.transform = `translate3d(${left.toFixed(2)}px, ${top.toFixed(2)}px, 0)`;

    if (restFillRef.current) {
      restFillRef.current.style.opacity = `${Math.max(0, 1 - visualLift * 1.9).toFixed(3)}`;
    }
    if (glassShellRef.current) {
      glassShellRef.current.style.opacity = `${Math.min(1, visualLift * 1.25).toFixed(3)}`;
    }
    if (colorLayerRef.current) {
      const magnification = physics.reducedMotion ? 1 : 1 + 0.16 * visualLift;
      const translateX = lensWidth / 2 - centerX * magnification;
      const translateY = lensHeight / 2 - (height / 2) * magnification;
      colorLayerRef.current.style.width = `${width}px`;
      colorLayerRef.current.style.height = `${height}px`;
      colorLayerRef.current.style.transform = `translate3d(${translateX.toFixed(2)}px, ${translateY.toFixed(2)}px, 0) scale(${magnification.toFixed(4)})`;
    }
    if (baseLayerRef.current) {
      const radius = Math.max(0, Math.min(lensWidth, lensHeight) / 2 - 0.05);
      const x1 = left + radius;
      const x2 = Math.max(x1, left + lensWidth - radius);
      const y1 = top;
      const y2 = top + lensHeight;
      baseLayerRef.current.style.clipPath = `path(evenodd, "M -120 -120 H ${(width + 120).toFixed(1)} V ${(height + 120).toFixed(1)} H -120 Z M ${x1.toFixed(2)} ${y1.toFixed(2)} H ${x2.toFixed(2)} A ${radius.toFixed(2)} ${radius.toFixed(2)} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)} H ${x1.toFixed(2)} A ${radius.toFixed(2)} ${radius.toFixed(2)} 0 0 1 ${x1.toFixed(2)} ${y1.toFixed(2)} Z")`;
    }
  }, []);

  const startLoop = useCallback(() => {
    if (rafRef.current !== null) return;

    const current = physicsRef.current;
    if (current.reducedMotion && !current.dragging) {
      current.x = current.targetX;
      current.vx = 0;
      current.lift = current.targetLift;
      current.vLift = 0;
      applyDOM(current.x, 0, current.lift);
      return;
    }

    lastTimeRef.current = performance.now();
    const step = (now: number) => {
      const previous = lastTimeRef.current ?? now;
      const delta = Math.min(0.032, Math.max(0.001, (now - previous) / 1000));
      lastTimeRef.current = now;
      const physics = physicsRef.current;

      const positionStiffness = physics.dragging ? 540 : 280;
      const positionDamping = physics.dragging ? 31 : 20.5;
      const accelerationX = (physics.targetX - physics.x) * positionStiffness - physics.vx * positionDamping;
      physics.vx += accelerationX * delta;
      physics.x += physics.vx * delta;

      const liftStiffness = physics.targetLift > physics.lift ? 420 : 280;
      const liftDamping = physics.targetLift > physics.lift ? 23 : 22;
      const accelerationLift = (physics.targetLift - physics.lift) * liftStiffness - physics.vLift * liftDamping;
      physics.vLift += accelerationLift * delta;
      physics.lift += physics.vLift * delta;
      if (physics.lift < 0) physics.lift = 0;

      applyDOM(physics.x, physics.vx, physics.lift);
      const settled = !physics.dragging && Math.abs(physics.targetX - physics.x) < 0.06 && Math.abs(physics.vx) < 0.35 && Math.abs(physics.targetLift - physics.lift) < 0.002 && Math.abs(physics.vLift) < 0.015;
      if (settled) {
        physics.x = physics.targetX;
        physics.vx = 0;
        physics.lift = physics.targetLift;
        physics.vLift = 0;
        applyDOM(physics.x, 0, physics.lift);
        rafRef.current = null;
        return;
      }
      rafRef.current = requestAnimationFrame(step);
    };
    rafRef.current = requestAnimationFrame(step);
  }, [applyDOM]);

  useEffect(() => {
    const syncLayout = () => {
      const geometry = measureGeometry();
      if (!geometry || !geometry.slotWidth) return;
      const physics = physicsRef.current;
      physics.barWidth = geometry.barWidth;
      physics.barHeight = geometry.barHeight;
      physics.padding = geometry.padding;
      physics.slotWidth = geometry.slotWidth;
      const center = getTabCenter(activeIndex, geometry.slotWidth, geometry.padding);
      if (!physics.initialized) {
        physics.x = center;
        physics.targetX = center;
        physics.initialized = true;
        applyDOM(center, 0, physics.lift);
      } else if (!physics.dragging) {
        physics.targetX = center;
        startLoop();
      }
    };
    syncLayout();
    const observer = new ResizeObserver(syncLayout);
    if (barRef.current) observer.observe(barRef.current);
    return () => observer.disconnect();
  }, [activeIndex, applyDOM, getTabCenter, measureGeometry, startLoop]);

  useEffect(() => () => {
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    if (settleTimerRef.current !== null) window.clearTimeout(settleTimerRef.current);
  }, []);

  const findNearestIndex = (x: number, slotWidth: number, padding: number) => {
    const rawIndex = Math.round((x - padding) / Math.max(1, slotWidth) - 0.5);
    return Math.max(0, Math.min(items.length - 1, rawIndex));
  };

  const commitTab = (index: number, withLift = false) => {
    if (!items.length) return;
    const clampedIndex = Math.max(0, Math.min(items.length - 1, index));
    const targetItem = items[clampedIndex];
    if (!targetItem) return;
    const physics = physicsRef.current;
    physics.targetX = getTabCenter(clampedIndex, physics.slotWidth, physics.padding);
    if (withLift && !physics.reducedMotion) {
      physics.targetLift = 1;
      if (settleTimerRef.current !== null) window.clearTimeout(settleTimerRef.current);
      settleTimerRef.current = window.setTimeout(() => {
        if (!physicsRef.current.dragging) {
          physicsRef.current.targetLift = 0;
          startLoop();
        }
      }, 210);
    } else {
      physics.targetLift = 0;
    }
    if (controlledValue === undefined) setInternalId(targetItem.id);
    onChange?.(targetItem.id);
    startLoop();
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    const bar = barRef.current;
    if (!bar || !items.length) return;
    bar.setPointerCapture(event.pointerId);
    if (settleTimerRef.current !== null) {
      window.clearTimeout(settleTimerRef.current);
      settleTimerRef.current = null;
    }
    const geometry = measureGeometry();
    const physics = physicsRef.current;
    if (geometry) {
      physics.barWidth = geometry.barWidth;
      physics.barHeight = geometry.barHeight;
      physics.padding = geometry.padding;
      physics.slotWidth = geometry.slotWidth;
    }
    const rect = bar.getBoundingClientRect();
    const localX = event.clientX - rect.left;
    const touchedIndex = findNearestIndex(localX, physics.slotWidth, physics.padding);
    const exactCenter = getTabCenter(touchedIndex, physics.slotWidth, physics.padding);
    physics.dragging = true;
    physics.targetLift = 1;
    physics.targetX = exactCenter;
    gestureRef.current = { downX: event.clientX, downTime: performance.now(), didDrag: false, startCenterX: exactCenter };
    startLoop();
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const physics = physicsRef.current;
    if (!physics.dragging) return;
    const deltaX = event.clientX - gestureRef.current.downX;
    if (!gestureRef.current.didDrag) {
      if (Math.abs(deltaX) <= 3) return;
      gestureRef.current.didDrag = true;
    }
    const minX = getTabCenter(0, physics.slotWidth, physics.padding);
    const maxX = getTabCenter(items.length - 1, physics.slotWidth, physics.padding);
    physics.targetX = rubberBandClamp(gestureRef.current.startCenterX + deltaX, minX, maxX, 14);
    startLoop();
  };

  const handlePointerUp = () => {
    const physics = physicsRef.current;
    if (!physics.dragging) return;
    physics.dragging = false;
    const elapsed = performance.now() - gestureRef.current.downTime;
    const quickTap = !gestureRef.current.didDrag && elapsed < 240;
    const projectedX = gestureRef.current.didDrag ? physics.targetX + physics.vx * 0.03 : physics.targetX;
    const targetIndex = findNearestIndex(projectedX, physics.slotWidth, physics.padding);
    if (quickTap) commitTab(targetIndex, true);
    else {
      physics.targetLift = 0;
      commitTab(targetIndex, false);
    }
  };

  const handlePointerCancel = () => {
    const physics = physicsRef.current;
    if (!physics.dragging) return;
    physics.dragging = false;
    physics.targetX = getTabCenter(activeIndex, physics.slotWidth, physics.padding);
    physics.targetLift = 0;
    startLoop();
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (!items.length) return;
    // Enter and Space use the native button activation path below. Handling
    // them here as well would select the active tab twice.
    let nextIndex: number | null = null;
    if (event.key === 'ArrowRight') nextIndex = (activeIndex + 1) % items.length;
    else if (event.key === 'ArrowLeft') nextIndex = (activeIndex - 1 + items.length) % items.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = items.length - 1;

    if (nextIndex !== null) {
      event.preventDefault();
      commitTab(nextIndex, true);
      tabRefs.current[nextIndex]?.focus();
    }
  };

  return (
    <div className={`relative inline-flex w-full max-w-[450px] select-none ${className}`}>
      <div
        ref={barRef}
        role="tablist"
        aria-label="Mino app navigation"
        onKeyDown={handleKeyDown}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        onContextMenu={(event) => event.preventDefault()}
        className="relative flex h-[64px] w-full cursor-grab touch-none items-center rounded-full px-[5px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A99AD8] active:cursor-grabbing"
      >
        {/* Translucent glass base */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-full" style={{
          background: 'linear-gradient(180deg, rgba(255,255,255,0.80) 0%, rgba(255,255,255,0.58) 55%, rgba(255,255,255,0.72) 100%)',
          backdropFilter: 'blur(28px) saturate(1.8)',
          WebkitBackdropFilter: 'blur(28px) saturate(1.8)',
          boxShadow: [
            '0 16px 40px -12px rgba(99, 82, 135, 0.22)',
            '0 3px 10px rgba(60, 48, 90, 0.08)',
            'inset 0 1.5px 1.5px rgba(255, 255, 255, 0.98)',
            'inset 0 -1.5px 2px rgba(255, 255, 255, 0.72)',
            '0 0 0 1px rgba(148, 130, 176, 0.12)',
          ].join(', '),
        }}>
          <div className="absolute inset-0 rounded-full opacity-60" style={{
            padding: '1.5px',
            background: 'linear-gradient(180deg, rgba(255,255,255,0.98) 0%, rgba(255,255,255,0.25) 50%, rgba(255,255,255,0.92) 100%)',
            WebkitMask: 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)',
            WebkitMaskComposite: 'xor',
            maskComposite: 'exclude',
          }} />
        </div>

        {/* Base icons and labels, clipped around the moving lens */}
        <div ref={baseLayerRef} className="absolute inset-0 z-10 flex items-center px-[5px]">
          <div className="grid h-full w-full items-center" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
            {items.map((item, index) => (
              <button
                key={item.id}
                ref={(element) => { tabRefs.current[index] = element; }}
                id={`mino-tab-${item.id}`}
                type="button"
                role="tab"
                aria-label={item.label}
                aria-selected={index === activeIndex}
                aria-controls="mino-active-panel"
                tabIndex={index === activeIndex ? 0 : -1}
                onClick={(event) => {
                  // Pointer activation is handled by the drag physics on the tablist.
                  // A detail of zero indicates keyboard or assistive-technology activation.
                  if (event.detail === 0) commitTab(index, true);
                }}
                className="flex h-full w-full flex-col items-center justify-center gap-[3px] rounded-2xl border-0 bg-transparent p-0 text-slate-800 focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-[#8068AD]"
              >
                <span className="flex items-center justify-center [&>svg]:h-[21px] [&>svg]:w-[21px]">{item.icon}</span>
                <span className="text-[11px] font-semibold leading-[13px] tracking-[-0.01em]">{item.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Spring-animated liquid lens */}
        <div ref={lensRef} aria-hidden="true" style={{ opacity: 0 }} className="pointer-events-none absolute left-0 top-0 z-20 overflow-hidden rounded-full will-change-transform">
          <div ref={restFillRef} className="absolute inset-0 rounded-full" style={{
            background: 'linear-gradient(145deg, rgba(250,233,243,0.66), rgba(235,229,251,0.70) 52%, rgba(225,240,252,0.70))',
            boxShadow: 'inset 0 1px 1px rgba(255,255,255,0.85)',
          }} />
          <div ref={colorLayerRef} style={{ transformOrigin: '0 0' }} className="absolute left-0 top-0 flex items-center px-[5px] will-change-transform">
            <div className="grid h-full w-full items-center" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
              {items.map((item) => (
                <div key={item.id} className="flex h-full flex-col items-center justify-center gap-[3px] text-[#735EA6]">
                  <span className="flex items-center justify-center [&>svg]:h-[21px] [&>svg]:w-[21px]">{item.icon}</span>
                  <span className="text-[11px] font-semibold leading-[13px] tracking-[-0.01em]">{item.label}</span>
                </div>
              ))}
            </div>
          </div>
          <div ref={glassShellRef} className="absolute inset-0 rounded-full opacity-0" style={{
            backdropFilter: 'saturate(1.8) contrast(1.04) brightness(1.06)',
            WebkitBackdropFilter: 'saturate(1.8) contrast(1.04) brightness(1.06)',
            background: 'radial-gradient(ellipse at 50% 48%, rgba(255,255,255,0.10) 42%, rgba(255,255,255,0.20) 84%, rgba(255,255,255,0.32) 100%)',
            boxShadow: [
              '0 8px 22px rgba(99, 82, 135, 0.16)',
              '0 0 0 0.75px rgba(121, 103, 159, 0.10)',
              'inset 0 1.5px 2px rgba(255,255,255,0.98)',
              'inset 0 -1.5px 2px rgba(255,255,255,0.82)',
              'inset 0 0 10px rgba(255,255,255,0.22)',
            ].join(', '),
          }}>
            <div className="absolute inset-0 rounded-full" style={{
              padding: '1.5px',
              background: 'linear-gradient(180deg, rgba(255,255,255,0.98) 0%, rgba(255,255,255,0.34) 48%, rgba(255,255,255,0.94) 100%)',
              WebkitMask: 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)',
              WebkitMaskComposite: 'xor',
              maskComposite: 'exclude',
            }} />
            <div className="absolute inset-0 rounded-full opacity-50" style={{
              padding: '2px',
              background: 'linear-gradient(90deg, rgba(236,169,204,0.52) 0%, transparent 20%, transparent 80%, rgba(151,176,229,0.48) 100%)',
              WebkitMask: 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)',
              WebkitMaskComposite: 'xor',
              maskComposite: 'exclude',
            }} />
          </div>
        </div>
      </div>
    </div>
  );
}

export const Component = LiquidGlassTabBar;
export default LiquidGlassTabBar;
