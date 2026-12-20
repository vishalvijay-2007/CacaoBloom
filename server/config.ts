import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config();

const ephemJwtSecret = crypto.randomBytes(32).toString('hex');

export const config = {
  port: Number(process.env.PORT) || 3000,
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd: process.env.NODE_ENV === 'production',
  appUrl: process.env.APP_URL || '',
  customerUrl: process.env.CUSTOMER_URL || '',
  adminUrl: process.env.ADMIN_URL || '',
  mongoUri: normalizeMongoUri(process.env.MONGODB_URI || ''),
  jwtSecret: (process.env.JWT_SECRET || '').trim() || ephemJwtSecret,
  jwtExpiresInSeconds: parseExpiry(process.env.JWT_EXPIRES_IN || '8h'),
  envAdminEmail: (process.env.ADMIN_EMAIL || '').trim().toLowerCase(),
  envAdminPassword: process.env.ADMIN_PASSWORD || '',
  cloudinaryCloudName: (process.env.CLOUDINARY_CLOUD_NAME || '').trim(),
  cloudinaryApiKey: (process.env.CLOUDINARY_API_KEY || '').trim(),
  cloudinaryApiSecret: (process.env.CLOUDINARY_API_SECRET || '').trim(),
  // External notification services (Email/Resend, Twilio SMS, WhatsApp) are permanently disabled.
  // All business notifications are kept strictly inside the private Admin Website.
  externalNotificationsDisabled: true as const,
  ownerEmail: (process.env.OWNER_EMAIL || 'cacaobloom2026@gmail.com').trim(),
  defaultDeliveryCharge: Math.max(0, Number(process.env.DEFAULT_DELIVERY_CHARGE ?? 50) || 50),
};

export const EXTERNAL_NOTIFICATIONS_DISABLED = true as const;

function normalizeMongoUri(raw: string): string {
  let cleaned = String(raw || '').trim();
  if (/^MONGODB_URI\s*=/i.test(cleaned)) {
    cleaned = cleaned.replace(/^MONGODB_URI\s*=\s*/i, '').trim();
  }
  if (
    (cleaned.startsWith('"') && cleaned.endsWith('"')) ||
    (cleaned.startsWith("'") && cleaned.endsWith("'"))
  ) {
    cleaned = cleaned.slice(1, -1).trim();
  }
  return cleaned;
}

export function isValidMongoUri(uri: string): boolean {
  return /^mongodb(\+srv)?:\/\//i.test(uri.trim());
}

function parseExpiry(val: string): number {
  const match = String(val).trim().match(/^(\d+)([smhd])$/i);
  if (!match) return 8 * 3600;
  const amount = Number(match[1]);
  const unit = match[2].toLowerCase();
  if (unit === 's') return amount;
  if (unit === 'm') return amount * 60;
  if (unit === 'h') return amount * 3600;
  if (unit === 'd') return amount * 86400;
  return 8 * 3600;
}

export function isCloudinaryConfigured(): boolean {
  return Boolean(
    config.cloudinaryCloudName &&
      config.cloudinaryApiKey &&
      config.cloudinaryApiSecret
  );
}

export function isResendConfigured(): boolean {
  return false;
}

export function isSmsConfigured(): boolean {
  return false;
}

export function isWhatsAppConfigured(): boolean {
  return false;
}
