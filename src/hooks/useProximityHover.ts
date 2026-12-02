import { useEffect, type RefObject } from 'react';
import gsap from 'gsap';

interface ProximityHoverOptions {
  selector?: string;
  radius?: number;
  maxScale?: number;
  duration?: number;
  elevateOnHover?: boolean;
  minViewportWidth?: number;
}

export function useProximityHover(
  stageRef: RefObject<HTMLElement | null>,
  {
    selector = '.proximity-card',
    radius = 200,
    maxScale = 1.75,
    duration = 0.35,
    elevateOnHover = false,
    minViewportWidth = 768,
  }: ProximityHoverOptions = {}
) {
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || typeof window === 'undefined') return;

    const prefersReducedMotion =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const supportsHover =
      window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    if (prefersReducedMotion || !supportsHover) return;

    let rafId = 0;
    let lastClientX = 0;
    let lastClientY = 0;

    const applyProximity = () => {
      rafId = 0;
      if (window.innerWidth < minViewportWidth) return;

      const cards = gsap.utils.toArray<HTMLElement>(selector, stage);
      if (!cards.length) return;

      // Batch layout reads before writing styles/tweens to avoid layout thrashing
      const rects = cards.map((card) => card.getBoundingClientRect());

      cards.forEach((card, idx) => {
        const r = rects[idx];
        const d = Math.hypot(
          lastClientX - (r.left + r.width / 2),
          lastClientY - (r.top + r.height / 2)
        );
        const p = gsap.utils.clamp(0, 1, gsap.utils.mapRange(0, radius, 1, 0, d));

        if (elevateOnHover) {
          card.style.zIndex = p > 0.25 ? String(Math.round(10 + p * 20)) : '1';
        }

        gsap.to(card, {
          scale: 1 + (maxScale - 1) * p,
          duration,
          overwrite: true,
          ease: 'power2.out',
        });
      });
    };

    const handleMouseMove = (e: MouseEvent) => {
      lastClientX = e.clientX;
      lastClientY = e.clientY;
      if (!rafId) {
        rafId = window.requestAnimationFrame(applyProximity);
      }
    };

    const handleMouseLeave = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      const cards = gsap.utils.toArray<HTMLElement>(selector, stage);
      if (!cards.length) return;

      cards.forEach((card) => {
        if (elevateOnHover) {
          card.style.zIndex = '1';
        }
        gsap.to(card, {
          scale: 1,
          duration: duration * 1.6,
          overwrite: true,
          ease: 'power2.out',
        });
      });
    };

    stage.addEventListener('mousemove', handleMouseMove, { passive: true });
    stage.addEventListener('mouseleave', handleMouseLeave);

    return () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
      }
      stage.removeEventListener('mousemove', handleMouseMove);
      stage.removeEventListener('mouseleave', handleMouseLeave);
      const cards = gsap.utils.toArray<HTMLElement>(selector, stage);
      gsap.killTweensOf(cards);
      cards.forEach((card) => {
        gsap.set(card, { clearProps: 'transform,zIndex' });
      });
    };
  }, [stageRef, selector, radius, maxScale, duration, elevateOnHover, minViewportWidth]);
}
