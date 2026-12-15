import { NextRequest, NextResponse } from 'next/server';
import { TURNSTILE_COOKIE, isValidToken, turnstileEnabled } from './lib/turnstile';

// Melindungi API dari bot: request harus membawa cookie hasil verifikasi Turnstile (kalau Turnstile aktif).
export async function middleware(req: NextRequest) {
  if (!turnstileEnabled()) return NextResponse.next();
  if (await isValidToken(req.cookies.get(TURNSTILE_COOKIE)?.value)) return NextResponse.next();
  return NextResponse.json({ error: 'Verifikasi keamanan diperlukan. Muat ulang halaman.', code: 'turnstile' }, { status: 403 });
}

export const config = { matcher: ['/api/chat/:path*', '/api/search/:path*', '/api/music/:path*'] };
