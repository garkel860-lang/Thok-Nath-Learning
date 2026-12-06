
import { createHash, randomBytes } from 'crypto';

export function createReceiptToken(): string {
  return randomBytes(32).toString('hex');
}

export function hashReceiptToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export function isValidReceiptToken(token: string): boolean {
  return /^[a-f0-9]{64}$/i.test(token);
}
