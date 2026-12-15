import type { Account, Message } from './types';

export const toHex = (buf: ArrayBuffer | Uint8Array) =>
  Array.from(new Uint8Array(buf as ArrayBuffer)).map(x => x.toString(16).padStart(2, '0')).join('');

// Password di-hash PBKDF2 di browser, tidak pernah disimpan polos.
export async function hashPassword(password: string, saltHex: string) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const salt = new Uint8Array((saltHex.match(/../g) || []).map(h => parseInt(h, 16)));
  return toHex(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: 150000, hash: 'SHA-256' }, key, 256));
}

export function readAccounts(): Record<string, Account> {
  try { return JSON.parse(localStorage.getItem('feri_accounts') || '{}') as Record<string, Account>; } catch { return {}; }
}

export function newCaptcha() { return { a: 2 + Math.floor(Math.random() * 18), b: 1 + Math.floor(Math.random() * 9) }; }

export function makeId() { return Math.random().toString(36).slice(2, 10); }
export function getTitle(messages: Message[]) { return messages.find(m => m.role === 'user')?.content.slice(0, 34) || 'Percakapan baru'; }

export function weekKey() {
  const now = new Date(); const date = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  const day = date.getUTCDay() || 7; date.setUTCDate(date.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  return `${date.getUTCFullYear()}-W${Math.ceil((((date.getTime() - yearStart.getTime()) / 86400000) + 1) / 7)}`;
}

export function formatTime(seconds: number) {
  const s0 = Math.max(0, seconds);
  const h = Math.floor(s0 / 3600); const m = Math.floor((s0 % 3600) / 60); const s = Math.floor(s0 % 60);
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${m}:${String(s).padStart(2, '0')}`;
}

export function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const k = (n: number) => (n + h / 30) % 12; const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [Math.round(f(0) * 255), Math.round(f(8) * 255), Math.round(f(4) * 255)];
}
export function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255; g /= 255; b /= 255; const max = Math.max(r, g, b), min = Math.min(r, g, b); const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min; const sat = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, sat, l];
}

// Warna dominan dari cover (dipakai untuk header & player). Gagal → warna dari seed.
export function extractColor(url: string, seed: string): Promise<string> {
  return new Promise(resolve => {
    let h = 0; for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) % 360;
    const fallback = () => resolve(hslToRgb(h, 0.55, 0.42).join(','));
    if (!url) return fallback();
    const img = new Image(); img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas'); canvas.width = 24; canvas.height = 24;
        const ctx = canvas.getContext('2d'); if (!ctx) return fallback();
        ctx.drawImage(img, 0, 0, 24, 24);
        const data = ctx.getImageData(0, 0, 24, 24).data; let r = 0, g = 0, b = 0, w = 0;
        for (let i = 0; i < data.length; i += 4) {
          const mx = Math.max(data[i], data[i + 1], data[i + 2]), mn = Math.min(data[i], data[i + 1], data[i + 2]);
          const lum = (mx + mn) / 510; if (lum < 0.12 || lum > 0.93) continue;
          const sat = mx ? (mx - mn) / mx : 0; const weight = sat * sat + 0.02;
          r += data[i] * weight; g += data[i + 1] * weight; b += data[i + 2] * weight; w += weight;
        }
        if (w < 0.3) return fallback();
        const [hh, ss, ll] = rgbToHsl(r / w, g / w, b / w);
        resolve(hslToRgb(hh, Math.min(0.75, Math.max(0.4, ss)), Math.min(0.46, Math.max(0.32, ll))).join(','));
      } catch { fallback(); }
    };
    img.onerror = fallback; img.src = url;
  });
}

// Warna avatar huruf dari nama (stabil).
export function nameHue(name: string) { let h = 0; for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) % 360; return h; }
