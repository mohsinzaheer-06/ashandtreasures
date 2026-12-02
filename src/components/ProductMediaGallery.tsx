import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Film,
  Play,
  ZoomIn,
} from 'lucide-react';
import type { Product } from '../types';
import {
  buildProductGalleryItems,
  inferVideoMimeType,
} from '../utils/media';
import { SafeImage } from './SafeImage';

interface ProductMediaGalleryProps {
  product: Product;
}

export function ProductMediaGallery({ product }: ProductMediaGalleryProps) {
  const items = useMemo(() => buildProductGalleryItems(product), [product]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [zoomActive, setZoomActive] = useState(false);
  const [zoomOrigin, setZoomOrigin] = useState({ x: 50, y: 50 });
  const [videoActivated, setVideoActivated] = useState(false);
  const [videoError, setVideoError] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    setActiveIdx(0);
    setZoomActive(false);
    setVideoActivated(false);
    setVideoError(false);
  }, [product.id]);

  // Pause video cleanly when switching to a photo slide
  useEffect(() => {
    const active = items[activeIdx];
    if (!active || active.type !== 'video') {
      if (videoRef.current && !videoRef.current.paused) {
        videoRef.current.pause();
      }
      setVideoActivated(false);
    }
    setZoomActive(false);
  }, [activeIdx, items]);

  const currentItem = items[activeIdx] || items[0];

  const supportsFineHover = () =>
    typeof window !== 'undefined' &&
    window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (!supportsFineHover() || currentItem?.type !== 'image') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
    setZoomOrigin({ x, y });
  };

  const prevSlide = () => {
    if (items.length <= 1) return;
    setActiveIdx((i) => (i - 1 + items.length) % items.length);
  };

  const nextSlide = () => {
    if (items.length <= 1) return;
    setActiveIdx((i) => (i + 1) % items.length);
  };

  const handleActivateVideo = () => {
    setVideoError(false);
    setVideoActivated(true);
    window.setTimeout(() => {
      if (videoRef.current) {
        videoRef.current.play().catch(() => {
          // If autoplay is blocked on some mobile browsers, native controls remain visible to tap Play
        });
      }
    }, 30);
  };

  const isPortraitVideo =
    currentItem?.type === 'video' &&
    (currentItem.aspectRatio === '9:16' ||
      currentItem.aspectRatio === '4:5' ||
      currentItem.aspectRatio === '3:4');

  const aspectBoxClass =
    currentItem?.type === 'video'
      ? currentItem.aspectRatio === '16:9'
        ? 'aspect-video max-h-[min(520px,65dvh)]'
        : currentItem.aspectRatio === '1:1'
        ? 'aspect-square max-h-[min(500px,62dvh)] mx-auto'
        : isPortraitVideo
        ? 'h-[clamp(260px,54dvh,540px)] flex items-center justify-center bg-gradient-to-b from-[#173026] to-[#0D1E17]'
        : 'aspect-[4/3]'
      : 'aspect-[4/3]';

  const portraitInnerAspectClass =
    currentItem?.aspectRatio === '9:16'
      ? 'aspect-[9/16]'
      : currentItem?.aspectRatio === '4:5'
      ? 'aspect-[4/5]'
      : currentItem?.aspectRatio === '3:4'
      ? 'aspect-[3/4]'
      : 'aspect-video';

  return (
    <div className="lg:col-span-7 lg:sticky lg:top-24 space-y-3 sm:space-y-4 min-w-0">
      {/* Main Media Stage */}
      {currentItem?.type === 'video' ? (
        <div className="relative rounded-2xl overflow-hidden bg-[#10251D] border border-[#E8DDCC] select-none">
          <div className={`relative w-full ${aspectBoxClass}`}>
            {!videoActivated ? (
              <button
                type="button"
                onClick={handleActivateVideo}
                aria-label={`Play See It In Motion video for ${product.name}`}
                className="group relative w-full h-full flex items-center justify-center focus:outline-none"
              >
                <div
                  className={`relative h-full ${
                    isPortraitVideo ? `${portraitInnerAspectClass} max-w-full` : 'w-full h-full'
                  } overflow-hidden`}
                >
                  <SafeImage
                    src={currentItem.posterUrl || product.images[0] || ''}
                    alt={`${product.name} worn by model — video preview`}
                    fallbackLabel={product.name}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#10251D]/80 via-[#10251D]/20 to-transparent" />
                </div>

                {/* Centered Play Button */}
                <span className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-4">
                  <span className="w-16 h-16 sm:w-18 sm:h-18 rounded-full bg-[#263B32]/90 border-2 border-[#B69A65] text-white flex items-center justify-center shadow-[0_12px_32px_rgba(0,0,0,0.45)] group-hover:scale-105 group-hover:bg-[#10251D] transition-transform">
                    <Play className="w-7 h-7 text-[#B69A65] fill-[#B69A65] ml-0.5" />
                  </span>
                  <span className="px-3.5 py-1.5 rounded-full bg-[#10251D]/90 border border-[#B69A65]/60 text-white text-xs font-semibold tracking-wide flex items-center gap-1.5 shadow-md">
                    <Film className="w-3.5 h-3.5 text-[#B69A65] shrink-0" />
                    <span>See It In Motion · Tap to Play</span>
                  </span>
                </span>
              </button>
            ) : videoError ? (
              <div className="p-6 text-center text-[#F8F5EF] space-y-3">
                <p className="font-serif text-lg">Video stream unavailable on this connection</p>
                <button
                  type="button"
                  onClick={handleActivateVideo}
                  className="min-h-[44px] px-4 py-2 rounded-lg bg-[#B69A65] text-[#10251D] text-xs font-semibold"
                >
                  Retry Video
                </button>
              </div>
            ) : (
              <video
                ref={videoRef}
                key={currentItem.url}
                poster={currentItem.posterUrl || product.images[0] || undefined}
                controls
                playsInline
                preload="metadata"
                onError={() => setVideoError(true)}
                className={
                  isPortraitVideo
                    ? 'h-full w-auto max-w-full object-contain'
                    : 'w-full h-full object-contain bg-[#10251D]'
                }
              >
                <source
                  src={currentItem.url}
                  type={inferVideoMimeType(currentItem.videoType, currentItem.url)}
                />
                Your browser does not support HTML5 video playback.
              </video>
            )}

            {/* Navigation Arrows */}
            {items.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={prevSlide}
                  aria-label="Previous media"
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 z-10 w-11 h-11 rounded-full bg-white/90 border border-[#E8DDCC] text-[#263B32] flex items-center justify-center hover:bg-white shadow-sm"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={nextSlide}
                  aria-label="Next media"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 z-10 w-11 h-11 rounded-full bg-white/90 border border-[#E8DDCC] text-[#263B32] flex items-center justify-center hover:bg-white shadow-sm"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}

            <span className="absolute top-3 left-3 z-10 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#10251D]/85 border border-[#B69A65]/50 text-[11px] font-semibold text-[#F8F5EF]">
              <Film className="w-3.5 h-3.5 text-[#B69A65]" />
              <span>See It In Motion</span>
            </span>

            {!videoActivated && (
              <span className="absolute bottom-3 left-3 z-10 px-2.5 py-1 rounded-lg bg-white/90 border border-[#E8DDCC] text-[11px] font-semibold text-[#263B32] tabular-nums">
                {activeIdx + 1} / {items.length}
              </span>
            )}
          </div>
        </div>
      ) : (
        <div
          onMouseEnter={() => {
            if (supportsFineHover()) setZoomActive(true);
          }}
          onMouseLeave={() => {
            if (supportsFineHover()) setZoomActive(false);
          }}
          onMouseMove={handleMouseMove}
          onClick={() => setZoomActive((z) => !z)}
          className="relative aspect-[4/3] max-h-[70dvh] rounded-2xl overflow-hidden bg-white border border-[#E8DDCC] cursor-zoom-in select-none"
        >
          <SafeImage
            src={currentItem?.url || product.images[0] || ''}
            alt={product.name}
            priority
            sizes="(max-width: 1023px) 100vw, 58vw"
            className={`w-full h-full object-cover transition-transform duration-200 ${
              zoomActive ? 'scale-[1.75]' : 'scale-100'
            }`}
          />
          {zoomActive && currentItem?.url && (
            <div
              className="pointer-events-none absolute inset-0 bg-no-repeat"
              style={{
                backgroundImage: `url("${currentItem.url}")`,
                backgroundSize: '200%',
                backgroundPosition: `${zoomOrigin.x}% ${zoomOrigin.y}%`,
              }}
            />
          )}

          {items.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  prevSlide();
                }}
                aria-label="Previous media"
                className="absolute left-2.5 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/90 border border-[#E8DDCC] text-[#263B32] flex items-center justify-center hover:bg-white shadow-sm"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  nextSlide();
                }}
                aria-label="Next media"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/90 border border-[#E8DDCC] text-[#263B32] flex items-center justify-center hover:bg-white shadow-sm"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}

          <span className="absolute bottom-2.5 left-2.5 sm:bottom-3 sm:left-3 px-2.5 py-1 rounded-lg bg-white/90 border border-[#E8DDCC] text-[11px] font-semibold text-[#263B32] tabular-nums">
            {items.length > 0 ? activeIdx + 1 : 0} / {items.length}
          </span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setZoomActive((z) => !z);
            }}
            className="absolute bottom-2.5 right-2.5 sm:bottom-3 sm:right-3 min-h-[36px] inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg bg-white/90 border border-[#E8DDCC] text-[11px] sm:text-xs font-medium text-[#263B32]"
          >
            <ZoomIn className="w-3.5 h-3.5 text-[#B69A65]" />
            <span>{zoomActive ? 'Zoomed' : 'Tap to zoom'}</span>
          </button>
        </div>
      )}

      {/* Thumbnail Strip */}
      {items.length > 1 && (
        <div className="flex overflow-x-auto no-scrollbar sm:grid sm:grid-cols-4 md:grid-cols-5 gap-2 sm:gap-3 pb-1 sm:pb-0">
          {items.map((item, i) => {
            const isSelected = activeIdx === i;
            if (item.type === 'video') {
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveIdx(i)}
                  aria-label={`See It In Motion video for ${product.name}`}
                  className={`relative shrink-0 w-20 min-[380px]:w-24 sm:w-auto aspect-[4/3] min-h-[54px] rounded-xl overflow-hidden border-2 transition-all bg-[#10251D] ${
                    isSelected
                      ? 'border-[#263B32] ring-2 ring-[#B69A65]/50'
                      : 'border-[#E8DDCC] opacity-85 hover:opacity-100'
                  }`}
                >
                  <SafeImage
                    src={item.posterUrl || product.images[0] || ''}
                    alt={`${product.name} video thumbnail`}
                    className="w-full h-full object-cover opacity-80"
                  />
                  <div className="absolute inset-0 bg-[#10251D]/45 flex flex-col items-center justify-center gap-0.5 px-1">
                    <span className="w-7 h-7 rounded-full bg-[#263B32]/90 border border-[#B69A65] flex items-center justify-center">
                      <Play className="w-3.5 h-3.5 text-[#B69A65] fill-[#B69A65] ml-0.5" />
                    </span>
                    <span className="text-[9px] font-semibold tracking-wide text-white uppercase leading-tight">
                      In Motion
                    </span>
                  </div>
                </button>
              );
            }

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveIdx(i)}
                aria-label={`View photo ${i + 1}`}
                className={`shrink-0 w-20 min-[380px]:w-24 sm:w-auto aspect-[4/3] min-h-[54px] rounded-xl overflow-hidden border-2 transition-all ${
                  isSelected
                    ? 'border-[#263B32] ring-2 ring-[#B69A65]/40'
                    : 'border-[#E8DDCC] opacity-75 hover:opacity-100'
                }`}
              >
                <SafeImage
                  src={item.url}
                  alt={`${product.name} view ${i + 1}`}
                  className="w-full h-full object-cover"
                />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
