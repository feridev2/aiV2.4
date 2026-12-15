// Helper Cloudflare Turnstile — aman dipakai di middleware (Edge) maupun route (Node).
// Memakai Web Crypto, tanpa dependensi tambahan.

export const TURNSTILE_COOKIE = 'yuami_ts';
export const TURNSTILE_TTL_SECONDS = 60 * 60 * 12; // verifikasi berlaku 12 jam

const enc = new TextEncoder();

export function turnstileSecret(): string {
  return process.env.CLOUDFLARE_TURNSTILE_SECRET_KEY || '';
}

// Kalau Secret Key belum diisi, gerbang dimatikan supaya aplikasi tetap jalan saat development.
export function turnstileEnabled(): boolean {
  return turnstileSecret().length > 0;
}

async function hmac(message: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(message));
  return Array.from(new Uint8Array(sig)).map(b => b.toString(16).padStart(2, '0')).join('');
}

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

// Nilai cookie: "<waktu-kedaluwarsa>.<tanda-tangan-HMAC>"
export async function createToken(): Promise<string> {
  const exp = String(Date.now() + TURNSTILE_TTL_SECONDS * 1000);
  return `${exp}.${await hmac(exp, turnstileSecret())}`;
}

export async function isValidToken(value: string | undefined | null): Promise<boolean> {
  if (!value || !turnstileEnabled()) return false;
  const [exp, sig] = value.split('.');
  if (!exp || !sig || !/^\d+$/.test(exp) || Number(exp) < Date.now()) return false;
  return safeEqual(sig, await hmac(exp, turnstileSecret()));
}
