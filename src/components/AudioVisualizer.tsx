import { useEffect, useRef } from 'react';
import type { PlaybackStatus } from '../types/radio';

interface AudioVisualizerProps {
  status: PlaybackStatus;
  volume: number;
  isMuted: boolean;
}

const BAR_COUNT = 22;

export function AudioVisualizer({ status, volume, isMuted }: AudioVisualizerProps) {
  const barsRef = useRef<Array<HTMLSpanElement | null>>([]);

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (status !== 'playing' || prefersReducedMotion) {
      barsRef.current.forEach((bar, i) => {
        if (!bar) return;
        const idleScale = status === 'loading' ? 0.32 + (i % 3) * 0.14 : 0.18 + (i % 4) * 0.05;
        bar.style.transform = `scaleY(${idleScale})`;
      });
      return;
    }

    let rafId = 0;
    const start = performance.now();
    const effectiveVol = isMuted ? 0.15 : Math.max(0.25, volume);

    const animate = (now: number) => {
      const t = (now - start) / 1000;
      for (let i = 0; i < BAR_COUNT; i++) {
        const bar = barsRef.current[i];
        if (!bar) continue;
        // Courbe acoustique organique multi-harmonique
        const wave1 = Math.sin(t * 5.2 + i * 0.65);
        const wave2 = Math.cos(t * 8.7 - i * 0.42);
        const wave3 = Math.sin(t * 12.1 + i * 1.15);
        const envelope = 1 - Math.abs(i - BAR_COUNT / 2) / (BAR_COUNT * 0.72);
        const raw = 0.48 + 0.24 * wave1 + 0.16 * wave2 + 0.12 * wave3;
        const scale = Math.max(0.16, Math.min(1, raw * envelope * effectiveVol + 0.14));
        bar.style.transform = `scaleY(${scale.toFixed(3)})`;
      }
      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafId);
  }, [status, volume, isMuted]);

  return (
    <div
      className="flex h-7 items-end gap-[2.5px] px-1"
      aria-hidden="true"
    >
      {Array.from({ length: BAR_COUNT }).map((_, i) => (
        <span
          key={i}
          ref={(el) => {
            barsRef.current[i] = el;
          }}
          className={`w-[2.5px] h-full origin-bottom rounded-full transition-colors duration-200 ${
            status === 'playing'
              ? 'bg-sky-400'
              : status === 'loading'
                ? 'bg-amber-400/80'
                : 'bg-slate-600/70'
          }`}
          style={{ transform: 'scaleY(0.22)' }}
        />
      ))}
    </div>
  );
}
