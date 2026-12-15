import { NextRequest } from 'next/server';
import { TURNSTILE_COOKIE, TURNSTILE_TTL_SECONDS, createToken, turnstileEnabled, turnstileSecret } from '../../../../lib/turnstile';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  if (!turnstileEnabled()) return Response.json({ success: true, disabled: true });

  let token = '';
  try { token = String((await req.json())?.token || ''); } catch { /* body tidak valid */ }
  if (!token || token.length > 2048) return Response.json({ success: false, error: 'Token verifikasi tidak ada.' }, { status: 400 });

  const form = new URLSearchParams({ secret: turnstileSecret(), response: token });
  const ip = req.headers.get('cf-connecting-ip') || req.headers.get('x-forwarded-for')?.split(',')[0].trim();
  if (ip) form.set('remoteip', ip);

  try {
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST', body: form, cache: 'no-store', signal: AbortSignal.timeout(10000),
    });
    const data = await res.json();
    if (!data?.success) return Response.json({ success: false, error: 'Verifikasi gagal. Silakan coba lagi.' }, { status: 403 });
  } catch {
    return Response.json({ success: false, error: 'Tidak bisa menghubungi Cloudflare. Coba lagi.' }, { status: 502 });
  }

  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  return Response.json({ success: true }, {
    headers: { 'Set-Cookie': `${TURNSTILE_COOKIE}=${await createToken()}; Path=/; Max-Age=${TURNSTILE_TTL_SECONDS}; HttpOnly; SameSite=Lax${secure}` },
  });
}
