import { NextRequest } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Result = { title: string; snippet: string; link: string };

function clean(text: string) {
  return text.replace(/<[^>]+>/g, '').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&#039;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();
}

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get('q')?.trim().slice(0, 200);
  if (!q) return Response.json({ results: [], provider: '' });
  const key = process.env.GOOGLE_API_KEY || process.env.YOUTUBE_API_KEY;
  const cx = process.env.GOOGLE_CSE_ID;
  try {
    if (key && cx) {
      const url = new URL('https://www.googleapis.com/customsearch/v1');
      url.search = new URLSearchParams({ key, cx, q, num: '8', hl: 'id' }).toString();
      const res = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(12000) });
      const data = await res.json();
      if (res.ok) {
        const results: Result[] = (data.items || []).map((item: any) => ({ title: clean(item.title || ''), snippet: clean(item.snippet || ''), link: item.link })).filter((r: Result) => r.title && r.link);
        return Response.json({ results, provider: 'google' });
      }
      // Google failed (quota / API not enabled) -> fall through to the free fallback
    }
    const wiki = new URL('https://id.wikipedia.org/w/api.php');
    wiki.search = new URLSearchParams({ action: 'query', list: 'search', srsearch: q, srlimit: '8', format: 'json', utf8: '1' }).toString();
    const res = await fetch(wiki, { cache: 'no-store', signal: AbortSignal.timeout(12000), headers: { 'User-Agent': 'FERI-AI/1.0' } });
    const data = await res.json();
    const results: Result[] = (data.query?.search || []).map((item: any) => ({
      title: clean(item.title || ''),
      snippet: clean(item.snippet || ''),
      link: `https://id.wikipedia.org/wiki/${encodeURIComponent(String(item.title || '').replace(/ /g, '_'))}`,
    })).filter((r: Result) => r.title);
    return Response.json({ results, provider: 'wikipedia' });
  } catch {
    return Response.json({ error: 'Search tidak bisa dijangkau. Coba lagi.' }, { status: 502 });
  }
}
