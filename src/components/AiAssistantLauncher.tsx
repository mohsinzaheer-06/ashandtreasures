import { Suspense, lazy, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { MessageCircle, MessageSquareHeart } from 'lucide-react';
import { AnimatePresence } from 'motion/react';
import gsap from 'gsap';
import { useStore } from '../context/StoreContext';

const LazyAiShoppingAssistant = lazy(() =>
  import('./AiShoppingAssistant').then((m) => ({ default: m.AiShoppingAssistant }))
);

function broadcastChatOpen(isExpanded: boolean) {
  window.dispatchEvent(
    new CustomEvent('ash:ai-chat-state', {
      detail: { expanded: isExpanded },
    })
  );
}

interface RadialActionItem {
  id: 'whatsapp' | 'chat';
  label: string;
  ariaLabel: string;
  accent?: boolean;
}

const RADIAL_ACTIONS: RadialActionItem[] = [
  {
    id: 'whatsapp',
    label: 'WhatsApp',
    ariaLabel: 'Get a Quote or Talk on WhatsApp',
  },
  {
    id: 'chat',
    label: 'AI Chat',
    ariaLabel: 'Open Ash & Treasures AI Chat',
    accent: true,
  },
];

export function AiAssistantLauncher() {
  const { pathname } = useLocation();
  const { cartOpen, searchOpen, quickViewProduct, settings } = useStore();
  const [open, setOpen] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [radialOpen, setRadialOpen] = useState(false);

  const fabWrapRef = useRef<HTMLDivElement>(null);
  const fabIconRef = useRef<SVGSVGElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const radialOpenRef = useRef(false);

  const isPdp = pathname.startsWith('/product/');
  const isAdmin = pathname.startsWith('/admin');
  const hasOverlayOpen = cartOpen || searchOpen || Boolean(quickViewProduct);

  const setRadialState = useCallback((nextOpen: boolean) => {
    radialOpenRef.current = nextOpen;
    setRadialOpen(nextOpen);

    const tl = tlRef.current;
    if (!tl) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      tl.progress(nextOpen ? 1 : 0).pause();
      return;
    }

    if (nextOpen) {
      tl.timeScale(1).play();
    } else {
      tl.timeScale(1.15).reverse();
    }
  }, []);

  useEffect(() => {
    const onOpenRequest = () => {
      setRadialState(false);
      setOpen(true);
      setMinimized(false);
    };
    window.addEventListener('ash:open-ai-chat', onOpenRequest);
    return () => window.removeEventListener('ash:open-ai-chat', onOpenRequest);
  }, [setRadialState]);

  useEffect(() => {
    broadcastChatOpen(open && !minimized);
  }, [open, minimized]);

  // Collapse radial menu cleanly when overlays open, chat opens, or route changes
  useEffect(() => {
    if (open || hasOverlayOpen) {
      radialOpenRef.current = false;
      setRadialOpen(false);
    }
  }, [open, hasOverlayOpen]);

  useEffect(() => {
    if (radialOpenRef.current) {
      setRadialState(false);
    }
  }, [pathname, setRadialState]);

  // Escape key closes the radial menu
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && radialOpenRef.current) {
        setRadialState(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [setRadialState]);

  // Build GSAP radial timeline with elastic.out(1, 0.5), staggered items & easeReverse
  useLayoutEffect(() => {
    if (open || (hasOverlayOpen && !open) || isAdmin) {
      tlRef.current?.kill();
      tlRef.current = null;
      return;
    }

    const wrap = fabWrapRef.current;
    if (!wrap) return;

    const buildTimeline = () => {
      const items = itemRefs.current.filter((el): el is HTMLButtonElement => Boolean(el));
      if (items.length === 0) return;

      const radius = window.innerWidth < 640 ? 70 : 84;
      const startAngle = 200;
      const endAngle = 250;
      const angleStep = items.length > 1 ? (endAngle - startAngle) / (items.length - 1) : 0;

      tlRef.current?.kill();
      gsap.set(items, { x: 0, y: 0, scale: 0, opacity: 0 });
      if (fabIconRef.current) {
        gsap.set(fabIconRef.current, { rotation: 0 });
      }

      const tl = gsap.timeline({ paused: true });

      items.forEach((item, i) => {
        const angle = (startAngle + angleStep * i) * (Math.PI / 180);
        const tx = Math.cos(angle) * radius;
        const ty = Math.sin(angle) * radius;

        tl.to(
          item,
          {
            x: tx,
            y: ty,
            scale: 1,
            opacity: 1,
            duration: 0.6,
            ease: 'elastic.out(1, 0.5)',
            easeReverse: true,
          },
          i * 0.06
        );
      });

      if (fabIconRef.current) {
        tl.to(
          fabIconRef.current,
          {
            rotation: 135,
            duration: 0.35,
            ease: 'back.out(1.7)',
            easeReverse: true,
          },
          0
        );
      }

      if (radialOpenRef.current) {
        tl.progress(1).pause();
      }

      tlRef.current = tl;
    };

    const ctx = gsap.context(() => {
      buildTimeline();
    }, wrap);

    const onResize = () => buildTimeline();
    window.addEventListener('resize', onResize);

    return () => {
      window.removeEventListener('resize', onResize);
      tlRef.current?.kill();
      tlRef.current = null;
      ctx.revert();
    };
  }, [open, hasOverlayOpen, isAdmin]);

  if ((hasOverlayOpen && !open) || isAdmin) {
    return null;
  }

  // Shift above the mobile/tablet PDP sticky purchase bar (< 1024px) so CTA and launcher never overlap
  const positionBottomClass = isPdp
    ? 'bottom-[calc(4.75rem+env(safe-area-inset-bottom))] lg:bottom-5'
    : 'bottom-[max(1rem,env(safe-area-inset-bottom))] sm:bottom-5';

  const cleanWa = settings.whatsappBusinessNumber.replace(/[^0-9]/g, '') || '923001234567';
  const waHref = `https://wa.me/${cleanWa}?text=${encodeURIComponent(
    'Hello Ash & Treasures, I would like a quote or assistance with natural gemstone jewellery.'
  )}`;

  const handleActionClick = (id: RadialActionItem['id']) => {
    setRadialState(false);

    if (id === 'chat') {
      setOpen(true);
      setMinimized(false);
      return;
    }

    if (id === 'whatsapp') {
      window.open(waHref, '_blank', 'noopener,noreferrer');
    }
  };

  const renderActionIcon = (id: RadialActionItem['id']) => {
    switch (id) {
      case 'whatsapp':
        return <MessageSquareHeart className="w-[18px] h-[18px] pointer-events-none" />;
      case 'chat':
        return <MessageCircle className="w-[18px] h-[18px] pointer-events-none" />;
    }
  };

  return (
    <>
      {!open && (
        <>
          {radialOpen && (
            <div
              onClick={() => setRadialState(false)}
              aria-hidden="true"
              className="fixed inset-0 z-30 bg-[#10251D]/15 backdrop-blur-[1px]"
            />
          )}

          <div
            ref={fabWrapRef}
            className={`fixed ${positionBottomClass} right-3.5 sm:right-5 z-40`}
          >
            {/* Radial origin centered on the right-hand 48px hub */}
            <div className="relative flex items-center justify-end">
              {RADIAL_ACTIONS.map((action, index) => (
                <button
                  key={action.id}
                  ref={(el) => {
                    itemRefs.current[index] = el;
                  }}
                  type="button"
                  onClick={() => handleActionClick(action.id)}
                  aria-label={action.ariaLabel}
                  aria-hidden={!radialOpen}
                  tabIndex={radialOpen ? 0 : -1}
                  className={`group absolute bottom-[2px] right-[2px] w-11 h-11 rounded-full flex items-center justify-center shadow-[0_10px_24px_-6px_rgba(16,37,29,0.45)] transition-colors z-10 ${
                    radialOpen ? 'pointer-events-auto' : 'pointer-events-none'
                  } ${
                    action.accent
                      ? 'bg-[#263B32] text-[#B69A65] border border-[#B69A65] hover:bg-[#10251D] hover:text-white'
                      : 'bg-white text-[#263B32] border border-[#B69A65]/75 hover:bg-[#FCF9F3] hover:border-[#263B32]'
                  }`}
                >
                  {renderActionIcon(action.id)}

                  <span
                    className={`pointer-events-none absolute right-full mr-2.5 top-1/2 -translate-y-1/2 px-2.5 py-0.5 rounded-md bg-[#10251D]/95 text-[#F8F5EF] border border-[#B69A65]/40 text-[11px] font-medium whitespace-nowrap shadow-md transition-opacity duration-200 ${
                      radialOpen ? 'opacity-100' : 'opacity-0'
                    }`}
                  >
                    {action.label}
                  </span>
                </button>
              ))}

              {/* Minimal Circular Chat Icon Trigger */}
              <button
                type="button"
                onClick={() => setRadialState(!radialOpen)}
                aria-label={radialOpen ? 'Close quick menu' : 'Open chat and support menu'}
                aria-expanded={radialOpen}
                className="relative z-20 w-12 h-12 rounded-full bg-gradient-to-br from-[#2E483D] via-[#263B32] to-[#10251D] text-[#B69A65] border border-[#B69A65]/80 shadow-[0_10px_28px_-6px_rgba(16,37,29,0.5)] hover:border-[#E1C38A] transition-colors flex items-center justify-center"
              >
                <MessageCircle
                  aria-hidden="true"
                  className={`w-5 h-5 transition-all duration-200 ${
                    radialOpen ? 'opacity-0 scale-75' : 'opacity-100 scale-100'
                  }`}
                />
                <svg
                  ref={fabIconRef}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  aria-hidden="true"
                  className={`w-5 h-5 absolute transition-opacity duration-200 ${
                    radialOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
                  }`}
                >
                  <line x1="12" y1="5" x2="12" y2="19" />
                  <line x1="5" y1="12" x2="19" y2="12" />
                </svg>
              </button>
            </div>
          </div>
        </>
      )}

      <AnimatePresence>
        {open && (
          <Suspense
            fallback={
              <div className="fixed bottom-5 right-5 z-[60] bg-[#263B32] text-white px-4 py-3 rounded-2xl border border-[#B69A65]/60 shadow-xl text-xs font-semibold flex items-center gap-2">
                <div className="w-4 h-4 rounded-full border-2 border-[#E8DDCC]/40 border-t-[#B69A65] animate-spin" />
                <span>Opening chat...</span>
              </div>
            }
          >
            <LazyAiShoppingAssistant
              minimized={minimized}
              onMinimize={() => setMinimized(true)}
              onRestore={() => setMinimized(false)}
              onClose={() => {
                setOpen(false);
                setMinimized(false);
              }}
            />
          </Suspense>
        )}
      </AnimatePresence>
    </>
  );
}
