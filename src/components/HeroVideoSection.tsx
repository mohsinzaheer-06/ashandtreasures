import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

const DESKTOP_VIDEO_SRC = '/videos/ash-treasures-hero-desktop.mp4';
const MOBILE_VIDEO_SRC = '/videos/ash-treasures-hero-mobile.mp4';
const POSTER_IMAGE_SRC = '/images/ash-treasures-hero-poster.jpg';

export function HeroVideoSection() {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(max-width: 767px)').matches;
  });

  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  const [videoFailed, setVideoFailed] = useState(false);

  // Sync viewport breakpoint so mobile downloads mobile video and desktop downloads desktop video
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mobileQuery = window.matchMedia('(max-width: 767px)');
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

    const onMobileChange = (e: MediaQueryListEvent) => setIsMobileViewport(e.matches);
    const onMotionChange = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);

    setIsMobileViewport(mobileQuery.matches);
    setPrefersReducedMotion(motionQuery.matches);

    mobileQuery.addEventListener('change', onMobileChange);
    motionQuery.addEventListener('change', onMotionChange);
    return () => {
      mobileQuery.removeEventListener('change', onMobileChange);
      motionQuery.removeEventListener('change', onMotionChange);
    };
  }, []);

  const videoSrc = isMobileViewport ? MOBILE_VIDEO_SRC : DESKTOP_VIDEO_SRC;

  // Keep video playback synced with prefers-reduced-motion
  useEffect(() => {
    const video = videoRef.current;
    if (!video || videoFailed) return;

    if (prefersReducedMotion) {
      video.pause();
    } else {
      const playPromise = video.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          // Graceful fallback if browser blocks autoplay
        });
      }
    }
  }, [prefersReducedMotion, videoSrc, videoFailed]);

  return (
    <section
      aria-label="Ash & Treasures Campaign Hero"
      className="relative w-full overflow-hidden bg-[#10251D] min-h-[clamp(440px,calc(100svh-5.25rem),900px)] sm:min-h-[clamp(560px,calc(100svh-5.75rem),920px)] flex items-end md:items-center border-b border-[#E8DDCC]"
    >
      {/* Fallback Poster Image Layer (prevents layout shift and blank frames before first video paint) */}
      <img
        src={POSTER_IMAGE_SRC}
        alt="Model wearing natural green Nephrite Jade gemstone pendant"
        fetchPriority="high"
        decoding="async"
        className="absolute inset-0 w-full h-full object-cover object-top md:object-[55%_top]"
      />

      {/* Responsive Campaign Background Video */}
      {!videoFailed && (
        <video
          ref={videoRef}
          key={videoSrc}
          src={videoSrc}
          poster={POSTER_IMAGE_SRC}
          autoPlay={!prefersReducedMotion}
          muted
          loop
          playsInline
          preload="metadata"
          onError={() => setVideoFailed(true)}
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover object-top md:object-[55%_top]"
        />
      )}

      {/* Subtle Dark Gradient Overlay for WCAG AA+ Text Readability (keeps face & pendant bright on mobile) */}
      <div
        aria-hidden="true"
        className="absolute inset-0 md:hidden bg-gradient-to-t from-[#0D1E17]/90 via-[#0D1E17]/40 via-36% to-transparent pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="hidden md:block absolute inset-0 bg-gradient-to-r from-[#0D1E17]/82 via-[#0D1E17]/42 via-52% to-transparent pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="hidden md:block absolute inset-0 bg-gradient-to-t from-[#0D1E17]/45 via-transparent to-transparent pointer-events-none"
      />

      {/* Hero Editorial Overlay Content */}
      <div className="relative z-10 w-full container-atelier pt-28 pb-5 sm:pt-32 sm:pb-8 md:py-16 lg:py-20">
        <div className="max-w-[min(100%,34rem)] pr-14 sm:pr-0">
          <p className="hidden sm:block text-xs font-semibold tracking-[0.14em] uppercase text-[#E5C98E] mb-3">
            Ash &amp; Treasures · Handcrafted Natural Gemstones
          </p>
          <h1 className="font-serif text-[clamp(1.625rem,6.4vw,2.25rem)] md:text-[clamp(2.5rem,4.4vw,3.75rem)] leading-[1.08] tracking-[-0.02em] font-semibold text-white text-balance drop-shadow-[0_2px_14px_rgba(0,0,0,0.34)] mb-2 sm:mb-4">
            Wear Your Story. Treasure Every Moment.
          </h1>
          <p className="text-xs sm:text-base lg:text-lg text-[#F8F5EF]/95 leading-relaxed max-w-md mb-3.5 sm:mb-7 drop-shadow-[0_1px_8px_rgba(0,0,0,0.28)]">
            Timeless gemstone jewellery for modern life.
          </p>
          <div className="flex items-center">
            <Link
              to="/shop"
              className="min-h-[44px] sm:min-h-[46px] px-5 sm:px-6 py-2.5 sm:py-3 rounded-xl sm:rounded-lg bg-[#F8F5EF] text-[#10251D] hover:bg-[#E8DDCC] text-xs sm:text-sm font-semibold transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B69A65]"
            >
              <span>Explore Collection</span>
              <ArrowRight className="w-4 h-4 text-[#263B32] shrink-0" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
