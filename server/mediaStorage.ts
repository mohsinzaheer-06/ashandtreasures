import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

export type MediaKind = 'image' | 'video';

export const UPLOAD_ROOT_DIR = path.resolve(process.cwd(), 'public', 'uploads');
const UPLOAD_IMAGES_DIR = path.join(UPLOAD_ROOT_DIR, 'images');
const UPLOAD_VIDEOS_DIR = path.join(UPLOAD_ROOT_DIR, 'videos');

const ALLOWED_IMAGE_MIMES: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/webp': 'webp',
};

const ALLOWED_VIDEO_MIMES: Record<string, { ext: string; videoType: string }> = {
  'video/mp4': { ext: 'mp4', videoType: 'mp4' },
  'video/webm': { ext: 'webm', videoType: 'webm' },
  'video/quicktime': { ext: 'mov', videoType: 'quicktime' },
};

const ALLOWED_IMAGE_EXTS = new Set(['.png', '.jpg', '.jpeg', '.webp']);
const ALLOWED_VIDEO_EXTS = new Set(['.mp4', '.webm', '.mov']);

export function getUploadLimits() {
  const maxVideoMb = Math.max(1, Number(process.env.MAX_VIDEO_UPLOAD_MB) || 50);
  const maxImageMb = Math.max(1, Number(process.env.MAX_IMAGE_UPLOAD_MB) || 10);
  return {
    maxVideoMb,
    maxImageMb,
    maxVideoBytes: maxVideoMb * 1024 * 1024,
    maxImageBytes: maxImageMb * 1024 * 1024,
  };
}

export function isCloudinaryConfigured(): boolean {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );
}

export function ensureUploadDirs(): void {
  [UPLOAD_ROOT_DIR, UPLOAD_IMAGES_DIR, UPLOAD_VIDEOS_DIR].forEach((dir) => {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  });
}

function slugifyFilePart(input: string): string {
  return (
    input
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'media'
  );
}

export function detectMagicMediaType(
  buffer: Buffer,
  kind: MediaKind
): { mime: string; ext: string; videoType?: string } | null {
  if (buffer.length < 12) return null;

  if (kind === 'image') {
    // PNG: 89 50 4E 47 0D 0A 1A 0A
    if (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    ) {
      return { mime: 'image/png', ext: 'png' };
    }
    // JPEG: FF D8 FF
    if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
      return { mime: 'image/jpeg', ext: 'jpg' };
    }
    // WEBP: RIFF....WEBP
    if (
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    ) {
      return { mime: 'image/webp', ext: 'webp' };
    }
    return null;
  }

  // WebM / Matroska EBML header: 1A 45 DF A3
  if (
    buffer[0] === 0x1a &&
    buffer[1] === 0x45 &&
    buffer[2] === 0xdf &&
    buffer[3] === 0xa3
  ) {
    return { mime: 'video/webm', ext: 'webm', videoType: 'webm' };
  }

  // MP4 / QuickTime ISO Base Media File Format: [size 4B][ftyp|moov|wide|mdat]
  const boxType = buffer.subarray(4, 8).toString('ascii');
  if (boxType === 'ftyp') {
    const brand = buffer.subarray(8, 12).toString('ascii').toLowerCase();
    if (brand === 'qt  ') {
      return { mime: 'video/quicktime', ext: 'mov', videoType: 'quicktime' };
    }
    return { mime: 'video/mp4', ext: 'mp4', videoType: 'mp4' };
  }
  if (boxType === 'moov' || boxType === 'wide' || boxType === 'mdat') {
    return { mime: 'video/quicktime', ext: 'mov', videoType: 'quicktime' };
  }

  return null;
}

export interface StoredMediaResult {
  url: string;
  mediaKind: MediaKind;
  mimeType: string;
  videoType?: string;
  bytes: number;
  storageProvider: 'cloudinary' | 'local';
  publicId?: string;
}

async function uploadToCloudinary(
  buffer: Buffer,
  kind: MediaKind,
  mimeType: string,
  filename: string
): Promise<StoredMediaResult> {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME!;
  const apiKey = process.env.CLOUDINARY_API_KEY!;
  const apiSecret = process.env.CLOUDINARY_API_SECRET!;
  const folder = (process.env.CLOUDINARY_FOLDER || 'ash-treasures').replace(/[^a-zA-Z0-9_/-]/g, '');

  const timestamp = Math.floor(Date.now() / 1000);
  const publicIdBase = `${slugifyFilePart(path.parse(filename).name)}-${timestamp}`;
  const paramsToSign = `folder=${folder}&public_id=${publicIdBase}&timestamp=${timestamp}${apiSecret}`;
  const signature = crypto.createHash('sha1').update(paramsToSign).digest('hex');

  const form = new FormData();
  form.append('file', new Blob([new Uint8Array(buffer)], { type: mimeType }), filename);
  form.append('api_key', apiKey);
  form.append('timestamp', String(timestamp));
  form.append('folder', folder);
  form.append('public_id', publicIdBase);
  form.append('signature', signature);

  const resourceType = kind === 'video' ? 'video' : 'image';
  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`, {
    method: 'POST',
    body: form,
  });
  const json = (await res.json()) as {
    secure_url?: string;
    public_id?: string;
    error?: { message?: string };
  };

  if (!res.ok || !json.secure_url) {
    throw new Error(json.error?.message || `Cloudinary upload failed (${res.status})`);
  }

  return {
    url: json.secure_url,
    mediaKind: kind,
    mimeType,
    videoType: kind === 'video' ? 'cloudinary' : undefined,
    bytes: buffer.length,
    storageProvider: 'cloudinary',
    publicId: json.public_id,
  };
}

export async function validateAndStoreMedia(params: {
  buffer: Buffer;
  filename: string;
  declaredMime?: string;
  kind: MediaKind;
}): Promise<StoredMediaResult> {
  const { buffer, filename, declaredMime = '', kind } = params;
  const limits = getUploadLimits();
  const maxBytes = kind === 'video' ? limits.maxVideoBytes : limits.maxImageBytes;

  if (!buffer || buffer.length === 0) {
    throw new Error('Uploaded file is empty.');
  }
  if (buffer.length > maxBytes) {
    const limitMb = kind === 'video' ? limits.maxVideoMb : limits.maxImageMb;
    throw new Error(`File exceeds maximum allowed size of ${limitMb} MB.`);
  }

  const ext = path.extname(filename || '').toLowerCase();
  const cleanMime = declaredMime.split(';')[0].trim().toLowerCase();

  if (kind === 'image') {
    if (cleanMime && !ALLOWED_IMAGE_MIMES[cleanMime] && cleanMime !== 'application/octet-stream') {
      throw new Error('Unsupported image format. Please upload PNG, JPG, or WebP.');
    }
    if (ext && !ALLOWED_IMAGE_EXTS.has(ext)) {
      throw new Error('Unsupported image file extension. Use .png, .jpg, .jpeg, or .webp.');
    }
  } else {
    if (cleanMime && !ALLOWED_VIDEO_MIMES[cleanMime] && cleanMime !== 'application/octet-stream') {
      throw new Error('Unsupported video format. Please upload MP4, WebM, or QuickTime (MOV).');
    }
    if (ext && !ALLOWED_VIDEO_EXTS.has(ext)) {
      throw new Error('Unsupported video extension. Use .mp4, .webm, or .mov.');
    }
  }

  const detected = detectMagicMediaType(buffer, kind);
  if (!detected) {
    throw new Error(
      kind === 'video'
        ? 'Invalid video file signature. Upload a valid MP4, WebM, or QuickTime video.'
        : 'Invalid image file signature. Upload a valid PNG, JPEG, or WebP image.'
    );
  }

  if (isCloudinaryConfigured()) {
    return uploadToCloudinary(buffer, kind, detected.mime, filename || `upload.${detected.ext}`);
  }

  ensureUploadDirs();
  const subDir = kind === 'video' ? UPLOAD_VIDEOS_DIR : UPLOAD_IMAGES_DIR;
  const publicPrefix = kind === 'video' ? '/uploads/videos' : '/uploads/images';
  const baseName = slugifyFilePart(path.parse(filename || kind).name);
  const uniqueSuffix = `${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
  const outName = `${baseName}-${uniqueSuffix}.${detected.ext}`;
  const resolvedOut = path.resolve(subDir, outName);

  // Strict path confinement check
  if (!resolvedOut.startsWith(subDir + path.sep)) {
    throw new Error('Invalid destination path.');
  }

  await fs.promises.writeFile(resolvedOut, buffer);

  return {
    url: `${publicPrefix}/${outName}`,
    mediaKind: kind,
    mimeType: detected.mime,
    videoType: detected.videoType,
    bytes: buffer.length,
    storageProvider: 'local',
  };
}

export async function deleteLocalUploadByUrl(url?: string): Promise<boolean> {
  if (!url || typeof url !== 'string' || !url.startsWith('/uploads/')) {
    return false;
  }
  const relative = url.replace(/^\/uploads\//, '');
  const resolved = path.resolve(UPLOAD_ROOT_DIR, relative);
  if (!resolved.startsWith(UPLOAD_ROOT_DIR + path.sep)) {
    return false;
  }
  if (!fs.existsSync(resolved)) {
    return false;
  }
  await fs.promises.unlink(resolved);
  return true;
}
