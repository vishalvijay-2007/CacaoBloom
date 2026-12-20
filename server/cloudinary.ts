import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { config, isCloudinaryConfigured } from './config.ts';
import { detectImageMime, resolveSafeFile } from './security.ts';

export const UPLOADS_ROOT = path.resolve(process.cwd(), 'uploads');
export const PUBLIC_UPLOADS_DIR = path.join(UPLOADS_ROOT, 'public');
export const PROOFS_UPLOADS_DIR = path.join(UPLOADS_ROOT, 'proofs');

fs.mkdirSync(PUBLIC_UPLOADS_DIR, { recursive: true });
fs.mkdirSync(PROOFS_UPLOADS_DIR, { recursive: true });

export interface StoredUploadResult {
  url: string;
  filename: string;
  mimeType: string;
  storage: 'cloudinary' | 'local';
}

async function uploadToCloudinary(
  buffer: Buffer,
  mimeType: string,
  folder: string,
  isPrivate: boolean
): Promise<string> {
  const timestamp = Math.floor(Date.now() / 1000);
  const uploadType = isPrivate ? 'authenticated' : 'upload';
  const params: Record<string, string> = {
    folder,
    timestamp: String(timestamp),
  };
  if (isPrivate) {
    params.type = 'authenticated';
  }

  const toSign =
    Object.keys(params)
      .sort()
      .map((k) => `${k}=${params[k]}`)
      .join('&') + config.cloudinaryApiSecret;

  const signature = crypto.createHash('sha1').update(toSign).digest('hex');

  const form = new FormData();
  const dataBlob = new Blob([new Uint8Array(buffer)], { type: mimeType });
  form.append('file', dataBlob);
  form.append('api_key', config.cloudinaryApiKey);
  form.append('timestamp', String(timestamp));
  form.append('folder', folder);
  if (isPrivate) {
    form.append('type', 'authenticated');
  }
  form.append('signature', signature);

  const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(
    config.cloudinaryCloudName
  )}/image/${uploadType}`;

  const response = await fetch(endpoint, {
    method: 'POST',
    body: form,
  });

  if (!response.ok) {
    const body = await response.text().catch(() => '');
    throw new Error(`Cloudinary upload failed (${response.status}): ${body.slice(0, 200)}`);
  }

  const json = (await response.json()) as { secure_url?: string };
  if (!json.secure_url) {
    throw new Error('Cloudinary did not return a secure_url.');
  }
  return json.secure_url;
}

export async function saveValidatedImage(
  buffer: Buffer,
  scope: 'product' | 'logo' | 'qr' | 'proof'
): Promise<StoredUploadResult> {
  const maxBytes = 5 * 1024 * 1024;
  if (!buffer || buffer.length === 0) {
    throw new Error('Empty image upload rejected.');
  }
  if (buffer.length > maxBytes) {
    throw new Error('Image exceeds the 5 MB limit.');
  }

  const detected = detectImageMime(buffer);
  if (!detected) {
    throw new Error('Only valid JPG, PNG, or WebP images are accepted.');
  }

  const uniqueName = `${scope}-${Date.now()}-${crypto.randomBytes(6).toString('hex')}.${detected.ext}`;

  if (isCloudinaryConfigured()) {
    try {
      const secureUrl = await uploadToCloudinary(
        buffer,
        detected.mime,
        `cacaobloom/${scope === 'proof' ? 'proofs' : scope}`,
        scope === 'proof'
      );
      return {
        url: secureUrl,
        filename: uniqueName,
        mimeType: detected.mime,
        storage: 'cloudinary',
      };
    } catch (err) {
      console.error('[CacaoBloom Storage] Cloudinary upload failed, falling back to private local disk:', err);
    }
  }

  if (scope === 'proof') {
    // Payment proofs are stored privately and served only via authenticated admin route.
    const safePath = resolveSafeFile(PROOFS_UPLOADS_DIR, uniqueName);
    if (!safePath) throw new Error('Invalid upload path.');
    fs.writeFileSync(safePath, buffer, { mode: 0o600 });
    return {
      url: `/api/admin/proofs/${uniqueName}`,
      filename: uniqueName,
      mimeType: detected.mime,
      storage: 'local',
    };
  }

  const safePath = resolveSafeFile(PUBLIC_UPLOADS_DIR, uniqueName);
  if (!safePath) throw new Error('Invalid upload path.');
  fs.writeFileSync(safePath, buffer, { mode: 0o644 });
  return {
    url: `/api/uploads/public/${uniqueName}`,
    filename: uniqueName,
    mimeType: detected.mime,
    storage: 'local',
  };
}
