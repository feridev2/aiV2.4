import { NextRequest } from 'next/server';
import { TURNSTILE_COOKIE, isValidToken, turnstileEnabled } from '../../../../lib/turnstile';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const enabled = turnstileEnabled();
  const verified = !enabled || await isValidToken(req.cookies.get(TURNSTILE_COOKIE)?.value);
  return Response.json({ enabled, verified }, { headers: { 'Cache-Control': 'no-store' } });
}
