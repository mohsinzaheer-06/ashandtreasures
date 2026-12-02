import type { Product, ProductMediaItem, ProductVideoAspectRatio } from '../types';

export interface GalleryMediaEntry {
  id: string;
  type: 'image' | 'video';
  url: string;
  posterUrl?: string;
  aspectRatio?: ProductVideoAspectRatio;
  videoType?: string;
}

export function inferVideoTypeFromUrl(urlOrFilename?: string): string {
  const clean = (urlOrFilename || '').split('?')[0].toLowerCase();
  if (clean.endsWith('.webm')) return 'webm';
  if (clean.endsWith('.mov')) return 'quicktime';
  if (clean.includes('cloudinary.com')) return 'cloudinary';
  return 'mp4';
}

export function inferVideoMimeType(videoType?: string, url?: string): string {
  const kind = (videoType || inferVideoTypeFromUrl(url)).toLowerCase();
  if (kind === 'webm') return 'video/webm';
  if (kind === 'quicktime' || kind === 'mov') return 'video/quicktime';
  return 'video/mp4';
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * Combines product images + optional model video into an ordered gallery array.
 * Preserves 100% compatibility when a product has no videoUrl or no mediaOrder.
 */
export function buildProductGalleryItems(product?: Partial<Product> | null): GalleryMediaEntry[] {
  if (!product) return [];
  const images = Array.isArray(product.images) ? product.images.filter(Boolean) : [];
  const videoUrl = typeof product.videoUrl === 'string' ? product.videoUrl.trim() : '';
  const posterUrl =
    (typeof product.videoThumbnailUrl === 'string' && product.videoThumbnailUrl.trim()) ||
    images[0] ||
    '';
  const aspectRatio: ProductVideoAspectRatio = product.videoAspectRatio || '9:16';

  if (!videoUrl) {
    return images.map((url, idx) => ({
      id: `img-${idx}-${url}`,
      type: 'image' as const,
      url,
    }));
  }

  const ordered: GalleryMediaEntry[] = [];
  const seenImages = new Set<string>();
  let addedVideo = false;

  if (Array.isArray(product.mediaOrder) && product.mediaOrder.length > 0) {
    product.mediaOrder.forEach((entry, idx) => {
      if (!entry || !entry.url) return;
      if (entry.type === 'video') {
        if (!addedVideo && entry.url === videoUrl) {
          ordered.push({
            id: `video-${idx}`,
            type: 'video',
            url: videoUrl,
            posterUrl,
            aspectRatio,
            videoType: product.videoType || inferVideoTypeFromUrl(videoUrl),
          });
          addedVideo = true;
        }
      } else if (entry.type === 'image' && images.includes(entry.url) && !seenImages.has(entry.url)) {
        seenImages.add(entry.url);
        ordered.push({
          id: `img-${idx}-${entry.url}`,
          type: 'image',
          url: entry.url,
        });
      }
    });
  }

  // Append any images not yet listed in mediaOrder
  images.forEach((url, idx) => {
    if (!seenImages.has(url)) {
      seenImages.add(url);
      ordered.push({
        id: `img-extra-${idx}-${url}`,
        type: 'image',
        url,
      });
    }
  });

  // Ensure video is present even if mediaOrder omitted it (default position: second slot if >1 item, or after cover image)
  if (!addedVideo) {
    const videoEntry: GalleryMediaEntry = {
      id: 'video-main',
      type: 'video',
      url: videoUrl,
      posterUrl,
      aspectRatio,
      videoType: product.videoType || inferVideoTypeFromUrl(videoUrl),
    };
    if (ordered.length >= 1) {
      ordered.splice(1, 0, videoEntry);
    } else {
      ordered.push(videoEntry);
    }
  }

  return ordered;
}

export function syncMediaOrder(
  images: string[],
  videoUrl?: string,
  previousOrder?: ProductMediaItem[]
): ProductMediaItem[] {
  const cleanImages = images.filter(Boolean);
  const cleanVideo = videoUrl?.trim() || '';

  const base: ProductMediaItem[] = [];
  const seenImg = new Set<string>();
  let hasVideo = false;

  if (Array.isArray(previousOrder)) {
    for (const item of previousOrder) {
      if (item.type === 'video' && cleanVideo && !hasVideo) {
        base.push({ type: 'video', url: cleanVideo });
        hasVideo = true;
      } else if (item.type === 'image' && cleanImages.includes(item.url) && !seenImg.has(item.url)) {
        seenImg.add(item.url);
        base.push({ type: 'image', url: item.url });
      }
    }
  }

  for (const url of cleanImages) {
    if (!seenImg.has(url)) {
      seenImg.add(url);
      base.push({ type: 'image', url });
    }
  }

  if (cleanVideo && !hasVideo) {
    if (base.length >= 1) {
      base.splice(1, 0, { type: 'video', url: cleanVideo });
    } else {
      base.push({ type: 'video', url: cleanVideo });
    }
  }

  return base;
}
