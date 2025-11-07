import { promises as fs } from 'fs';
import path from 'path';
import { v4 as uuid } from 'uuid';
import { put } from '@vercel/blob';
import { hasBlob, serverEnv, siteUrl } from './env';

const MAX_FILE_SIZE = 8 * 1024 * 1024; // 8MB
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const RELATIVE_ROOT = 'uploads';
const PATH_PATTERN = /^[A-Za-z0-9/_\-.]+$/;

export function validateImage(file: File) {
  if (!ALLOWED_TYPES.includes(file.type)) {
    throw new Error('Only JPEG, PNG, or WEBP images are allowed.');
  }

  if (file.size > MAX_FILE_SIZE) {
    throw new Error('Images must be 8 MB or smaller.');
  }
}

function inferExtension(file: File) {
  const fromName = (file.name?.split('.').pop() || '').toLowerCase();
  if (fromName) return fromName;
  const fromType = (file.type?.split('/')[1] || '').toLowerCase();
  if (fromType) return fromType;
  return 'bin';
}

function sanitizeOverridePath(entry: FormDataEntryValue | null, fallbackExt: string) {
  if (!entry || typeof entry !== 'string') return null;
  let raw = entry.trim();
  if (!raw) return null;

  // Allow callers to pass a full URL that we've previously returned.
  if (/^https?:\/\//i.test(raw)) {
    try {
      const url = new URL(raw);
      raw = url.pathname || '';
    } catch {
      return null;
    }
  }

  raw = raw.replace(/\\/g, '/');
  raw = raw.replace(/^\/+/, '');
  if (!raw || raw.includes('..')) return null;

  if (!raw.startsWith(`${RELATIVE_ROOT}/`)) {
    raw = `${RELATIVE_ROOT}/${raw}`;
  }

  const normalized = raw
    .split('/')
    .map((segment) => segment.trim())
    .filter(Boolean)
    .join('/');

  if (!normalized || normalized.includes('..')) return null;
  if (!PATH_PATTERN.test(normalized)) return null;

  if (!/\.[A-Za-z0-9]+$/.test(normalized)) {
    return `${normalized}.${fallbackExt}`;
  }
  return normalized;
}

function resolveRelativePath(file: File, formData: FormData) {
  const ext = inferExtension(file);
  const override =
    sanitizeOverridePath(formData.get('path'), ext) ||
    sanitizeOverridePath(formData.get('filepath'), ext) ||
    sanitizeOverridePath(formData.get('blobPath'), ext);

  if (override) return override;
  return `${RELATIVE_ROOT}/${uuid()}.${ext}`;
}

export async function uploadFile(formData: FormData): Promise<{ url: string }> {
  const file = formData.get('file');

  if (!file || !(file instanceof File)) {
    throw new Error('No file provided.');
  }

  validateImage(file);
  const relativePath = resolveRelativePath(file, formData);

  if (hasBlob) {
    const blob = await put(relativePath, file, {
      access: 'public',
      token: serverEnv.blobToken,
      contentType: file.type,
      addRandomSuffix: false
    });

    return { url: blob.url };
  }

  if (process.env.NODE_ENV === 'production') {
    throw new Error('Blob storage is required in production.');
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const uploadsRoot = path.join(process.cwd(), 'public');
  const diskPath = path.join(uploadsRoot, ...relativePath.split('/'));
  await fs.mkdir(path.dirname(diskPath), { recursive: true });
  await fs.writeFile(diskPath, buffer);

  const normalizedSiteUrl = siteUrl.replace(/\/$/, '');
  return { url: `${normalizedSiteUrl}/${relativePath}` };
}
