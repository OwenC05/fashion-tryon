import { promises as fs } from 'fs';
import path from 'path';
import { v4 as uuid } from 'uuid';
import { put } from '@vercel/blob';
import { hasBlob, serverEnv, siteUrl } from './env';

const MAX_FILE_SIZE = 8 * 1024 * 1024; // 8MB
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export function validateImage(file: File) {
  if (!ALLOWED_TYPES.includes(file.type)) {
    throw new Error('Only JPEG, PNG, or WEBP images are allowed.');
  }

  if (file.size > MAX_FILE_SIZE) {
    throw new Error('Images must be 8 MB or smaller.');
  }
}

export async function uploadFile(formData: FormData): Promise<{ url: string }> {
  const file = formData.get('file');

  if (!file || !(file instanceof File)) {
    throw new Error('No file provided.');
  }

  validateImage(file);

  if (hasBlob) {
    const blob = await put(file.name || `upload-${Date.now()}`, file, {
      access: 'public',
      token: serverEnv.blobToken,
      contentType: file.type
    });

    return { url: blob.url };
  }

  if (process.env.NODE_ENV === 'production') {
    throw new Error('Blob storage is required in production.');
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const ext = file.type.split('/')[1] || 'png';
  const filename = `${uuid()}.${ext}`;
  const uploadsDir = path.join(process.cwd(), 'public', 'uploads');
  await fs.mkdir(uploadsDir, { recursive: true });
  await fs.writeFile(path.join(uploadsDir, filename), buffer);

  const normalizedSiteUrl = siteUrl.replace(/\/$/, '');
  return { url: `${normalizedSiteUrl}/uploads/${filename}` };
}
