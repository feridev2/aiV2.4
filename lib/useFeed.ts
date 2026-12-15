'use client';
import { useCallback, useRef, useState } from 'react';
import type { Track } from './types';

// Daftar lagu/video: tren (default) atau hasil pencarian. `loaded` jadi true setelah percobaan pertama (berhasil atau gagal).
export function useFeed(video: boolean) {
  const [tracks, setTracks] = useState<Track[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [title, setTitle] = useState<'trending' | 'search'>('trending');
  const [loaded, setLoaded] = useState(false);
  const seq = useRef(0);
  const load = useCallback(async (q?: string) => {
    const id = ++seq.current; setBusy(true); setError(''); setTitle(q ? 'search' : 'trending');
    try {
      const url = q ? `/api/music?q=${encodeURIComponent(q)}${video ? '&video=1' : ''}` : `/api/music?trending=1${video ? '&video=1' : ''}`;
      const res = await fetch(url); const data = await res.json();
      if (id !== seq.current) return;
      if (!res.ok) throw new Error(data.error || 'Gagal memuat.');
      const list: Track[] = data.tracks || [];
      setTracks(list);
      if (!list.length) setError(q ? 'Tidak ada hasil. Coba kata lain.' : 'Belum ada konten tren saat ini.');
    } catch (e) {
      if (id === seq.current) { setTracks([]); setError(e instanceof Error ? e.message : 'Gagal memuat.'); }
    } finally { if (id === seq.current) { setBusy(false); setLoaded(true); } }
  }, [video]);
  return { tracks, busy, error, title, loaded, load };
}
