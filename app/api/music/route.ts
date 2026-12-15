import { NextRequest } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function isoDurationToSeconds(value: string): number {
  const match = value.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return 0;
  return Number(match[1] || 0) * 3600 + Number(match[2] || 0) * 60 + Number(match[3] || 0);
}

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get('q')?.trim();
  const key = process.env.YOUTUBE_API_KEY;
  if (!key) return Response.json({ error: 'YOUTUBE_API_KEY belum diisi. Isi di .env.local.' }, { status: 503 });
  if (req.nextUrl.searchParams.get('trending')) {
    try {
      const url = new URL('https://www.googleapis.com/youtube/v3/videos');
      url.search = new URLSearchParams({ part: 'snippet,contentDetails', chart: 'mostPopular', ...(req.nextUrl.searchParams.get('video') ? {} : { videoCategoryId: '10' }), regionCode: 'ID', maxResults: '25', key }).toString();
      const res = await fetch(url, { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) return Response.json({ error: data.error?.message || 'Trending music failed.' }, { status: res.status });
      const tracks = (data.items || []).map((item: any) => ({
        id: item.id,
        title: item.snippet?.title || 'Untitled',
        artist: item.snippet?.channelTitle || 'Unknown artist',
        thumbnail: item.snippet?.thumbnails?.medium?.url || item.snippet?.thumbnails?.default?.url || '',
        duration: isoDurationToSeconds(item.contentDetails?.duration || ''),
      })).filter((item: any) => item.id && item.thumbnail);
      return Response.json({ tracks });
    } catch {
      return Response.json({ error: 'YouTube tidak bisa dijangkau. Coba lagi.' }, { status: 502 });
    }
  }
  if (!q) return Response.json({ tracks: [] });
  try {
    const searchUrl = new URL('https://www.googleapis.com/youtube/v3/search');
    const searchParams: Record<string, string> = { part: 'snippet', type: 'video', videoEmbeddable: 'true', maxResults: '20', q, key };
    if (!req.nextUrl.searchParams.get('video')) searchParams.videoCategoryId = '10';
    if (req.nextUrl.searchParams.get('shorts')) searchParams.videoDuration = 'short';
    searchUrl.search = new URLSearchParams(searchParams).toString();
    const searchRes = await fetch(searchUrl, { cache: 'no-store' });
    const searchData = await searchRes.json();
    if (!searchRes.ok) return Response.json({ error: searchData.error?.message || 'YouTube search failed.' }, { status: searchRes.status });
    const ids = (searchData.items || []).map((item: any) => item.id?.videoId).filter(Boolean);
    if (!ids.length) return Response.json({ tracks: [] });
    const detailUrl = new URL('https://www.googleapis.com/youtube/v3/videos');
    detailUrl.search = new URLSearchParams({ part: 'contentDetails', id: ids.join(','), key }).toString();
    const detailRes = await fetch(detailUrl, { cache: 'no-store' });
    const detailData = detailRes.ok ? await detailRes.json() : { items: [] };
    const durations = new Map((detailData.items || []).map((item: any) => [item.id, isoDurationToSeconds(item.contentDetails?.duration || '')]));
    const tracks = (searchData.items || []).map((item: any) => ({
      id: item.id.videoId,
      title: item.snippet?.title || 'Untitled',
      artist: item.snippet?.channelTitle || 'Unknown artist',
      thumbnail: item.snippet?.thumbnails?.medium?.url || item.snippet?.thumbnails?.default?.url || '',
      duration: durations.get(item.id.videoId) || 0,
    })).filter((item: any) => item.id && item.thumbnail);
    return Response.json({ tracks });
  } catch {
    return Response.json({ error: 'YouTube tidak bisa dijangkau. Coba lagi.' }, { status: 502 });
  }
}
