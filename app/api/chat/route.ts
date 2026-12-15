import { NextRequest } from 'next/server';
import { ARLEN_BASE_URL, ARLEN_MODELS } from '../../../lib/models';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type ProviderId = string;
const providers: Record<string, { url: string; model: string; envKey?: string; auth?: string }> = {
  groq: { url: 'https://api.groq.com/openai/v1/chat/completions', model: 'openai/gpt-oss-20b', envKey: 'GROQ_API_KEY' },
  glm: { url: 'https://api.oneapi.id/v1/chat/completions', model: 'glm-5.3-flash:free', envKey: 'ONEAPI_API_KEY' },
  mistral: { url: 'https://api.oneapi.id/v1/chat/completions', model: 'mistral-medium:free', envKey: 'ONEAPI_API_KEY' },
  deepseek: { url: 'https://api.runcomputer.id/v1/chat/completions', model: 'deepseek-v4.1-flash-1017', envKey: 'RUNCOMPUTER_API_KEY' },
  savant: { url: 'https://api.runcomputer.id/v1/chat/completions', model: 'subq-savant-1.4-free', envKey: 'RUNCOMPUTER_API_KEY' },
  freeai: { url: 'https://free.ai.id/v1/chat/completions', model: 'kilo-auto/free', auth: 'sk-free.ai.id-public' },
};

// Batas per IP: 15 request per menit. Disimpan di memori, jadi berlaku per instance server.
const hits = new Map<string, number[]>();
function limited(ip: string) {
  const now = Date.now();
  if (hits.size > 5000) hits.clear();
  const recent = (hits.get(ip) || []).filter(t => now - t < 60_000);
  const over = recent.length >= 15;
  if (!over) recent.push(now);
  hits.set(ip, recent);
  return over;
}

export async function POST(req: NextRequest) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'local';
  if (limited(ip)) return Response.json({ error: 'Terlalu banyak pesan. Coba lagi dalam satu menit.' }, { status: 429, headers: { 'Retry-After': '60' } });
  let body: { image?: string; provider?: ProviderId; system?: string; messages?: Array<{ role: 'user' | 'assistant'; content: string }> };
  try { body = await req.json(); } catch { return Response.json({ error: 'Invalid request body.' }, { status: 400 }); }
  if (!Array.isArray(body.messages) || !body.messages.length) return Response.json({ error: 'Messages are required.' }, { status: 400 });
  const arlen = typeof body.provider === 'string' && body.provider.startsWith('arlen:') ? body.provider.slice(6) : '';
  const selected = body.provider && providers[body.provider] ? body.provider : 'groq';
  const config = arlen && ARLEN_MODELS.includes(arlen)
    ? { url: `${ARLEN_BASE_URL}/chat/completions`, model: arlen, envKey: 'ARLEN_API_KEY' }
    : providers[selected];
  const key = config.envKey ? (process.env[config.envKey]) : config.auth;
  if (config.envKey && !key) return Response.json({ error: 'Model ini belum tersedia. Silakan pilih model lain.' }, { status: 503 });
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (key) headers.Authorization = `Bearer ${key}`;
  // Prompt kustom dari pengguna (tab Profil) ditambahkan setelah instruksi dasar, maksimal 1000 karakter.
  const custom = typeof body.system === 'string' ? body.system.trim().slice(0, 1000) : '';
  const baseSystem = 'You are Yuami, a friendly and practical personal assistant. Reply in the language the user uses. Be concise, useful, and honest.';
  const messages = [
    { role: 'system', content: custom ? `${baseSystem}\n\nThe user set these personal instructions. Follow them unless they conflict with safety or honesty:\n${custom}` : baseSystem },
    ...body.messages.slice(-24).map(m => ({ role: m.role, content: String(m.content).slice(0, 12000) })),
  ];
  const img = body.image;
  if (typeof img === 'string' && img.startsWith('data:image/') && img.length < 3_000_000) {
    const last: any = messages[messages.length - 1];
    last.content = [{ type: 'text', text: last.content }, { type: 'image_url', image_url: { url: img } }];
  }
  try {
    const upstream = await fetch(config.url, {
      method: 'POST', headers,
      body: JSON.stringify({ model: config.model, messages, stream: true }),
      cache: 'no-store',
      signal: AbortSignal.timeout(55000),
    });
    if (!upstream.ok) {
      const detail = await upstream.text().catch(() => '');
      const status = upstream.status === 429 ? 429 : upstream.status === 401 ? 401 : upstream.status >= 500 ? 502 : upstream.status;
      return Response.json({ error: status === 429 ? 'Provider sedang membatasi request. Tunggu sebentar lalu coba lagi.' : status === 401 ? 'Provider menolak akses. Coba provider lain.' : `AI provider error (${upstream.status}). ${detail.slice(0, 140)}` }, { status });
    }
    if (!upstream.body) return Response.json({ error: 'Provider tidak mengirim stream.' }, { status: 502 });
    return new Response(upstream.body, { headers: { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-cache, no-transform', 'Connection': 'keep-alive' } });
  } catch {
    return Response.json({ error: 'Tidak dapat terhubung ke provider. Coba model lain.' }, { status: 502 });
  }
}
