
import { createHmac, timingSafeEqual } from 'crypto';

export const ADMIN_COOKIE = 'tn_admin_session';
export const SESSION_DURATION = 8 * 60 * 60; // 8 hours

function getSecret(): string {
  const secret = process.env.ADMIN_SESSION_SECRET;

  if (!secret || secret.length < 32) {
    throw new Error('ADMIN_SESSION_SECRET is missing or too short.');
  }

  return secret;
}

export function safeCompare(a: string, b: string): boolean {
  const first = Buffer.from(a);
  const second = Buffer.from(b);

  if (first.length !== second.length) return false;

  return timingSafeEqual(first, second);
}

function sign(timestamp: string): string {
  return createHmac('sha256', getSecret())
    .update(timestamp)
    .digest('hex');
}

export function createAdminSession(): string {
  const timestamp = Date.now().toString();
  return `${timestamp}.${sign(timestamp)}`;
}

export function verifyAdminSession(token?: string): boolean {
  try {
    if (!token) return false;

    const parts = token.split('.');
    if (parts.length !== 2) return false;

    const [timestamp, signature] = parts;
    if (!/^\d+$/.test(timestamp)) return false;

    const issuedAt = Number(timestamp);
    const age = Date.now() - issuedAt;

    if (age < 0 || age > SESSION_DURATION * 1000) {
      return false;
    }

    return safeCompare(signature, sign(timestamp));
  } catch {
    return false;
  }
}
