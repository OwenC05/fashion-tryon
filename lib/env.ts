import { z } from 'zod';

const EnvSchema = z.object({
  FASHN_API_KEY: z.string().optional(),
  BLOB_READ_WRITE_TOKEN: z.string().optional(),
  NEXT_PUBLIC_SITE_URL: z.string().url().optional()
});

const parsed = EnvSchema.parse({
  FASHN_API_KEY: process.env.FASHN_API_KEY,
  BLOB_READ_WRITE_TOKEN: process.env.BLOB_READ_WRITE_TOKEN,
  NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL
});

function normalizeToken(token?: string | null) {
  if (!token) return '';
  const trimmed = token.trim();
  if (!trimmed) return '';
  if (/^your[_-]?/i.test(trimmed)) return '';
  return trimmed;
}

const blobToken = normalizeToken(parsed.BLOB_READ_WRITE_TOKEN);

export const siteUrl = parsed.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';
export const isMock = !parsed.FASHN_API_KEY;
export const hasBlob = Boolean(blobToken);

export const serverEnv = {
  fashnApiKey: parsed.FASHN_API_KEY ?? '',
  blobToken
};

export const publicFlags = {
  isMock: process.env.NEXT_PUBLIC_IS_MOCK === 'true',
  siteUrl
};
