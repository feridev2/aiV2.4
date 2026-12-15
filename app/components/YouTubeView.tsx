'use client';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { ArrowLeft, Search, X, MoreVertical, Play, RefreshCw, Clapperboard } from 'lucide-react';
import type { Track } from '../../lib/types';
import { formatTime } from '../../lib/utils';
import Avatar from './Avatar';

const CHIPS = ['Semua', 'Musik', 'Gaming', 'Berita', 'Podcast', 'Masak', 'Teknologi', 'Olahraga', 'Film', 'Belajar', 'Komedi'];

export function VideoCard({ t, active, playing, onPlay }: { t: Track; active?: boolean; playing?: boolean; onPlay: () => void }) {
  return <button className={active ? 'yt-card on' : 'yt-card'} onClick={onPlay}>
    <span className="yt-thumb"><img src={t.thumbnail} alt="" loading="lazy"/>{t.duration > 0 && <time>{formatTime(t.duration)}</time>}{active && playing && <span className="eq yt-eq"><b/><b/><b/></span>}</span>
    <span className="yt-info"><Avatar name={t.artist} size={36}/><span className="yt-text"><strong>{t.title}</strong><small>{t.artist}</small></span><MoreVertical size={18} className="yt-more" aria-hidden="true"/></span>
  </button>;
}

type Props = {
  tracks: Track[]; shorts: Track[]; busy: boolean; error: string; currentId?: string; playing: boolean;
  onSearch: (q?: string) => void; onPlay: (t: Track, list: Track[]) => void; onShorts: (i: number) => void; onBack: () => void; searching: boolean;
};

export default function YouTubeView({ tracks, shorts, busy, error, currentId, playing, onSearch, onPlay, onShorts, onBack, searching }: Props) {
  const [q, setQ] = useState('');
  const [chip, setChip] = useState('Semua');
  function submit(e: FormEvent) { e.preventDefault(); setChip(''); if (q.trim()) onSearch(q.trim()); else { setChip('Semua'); onSearch(); } }
  function pick(c: string) { setQ(''); setChip(c); if (c === 'Semua') onSearch(); else onSearch(c); }
  const first = tracks.slice(0, 3); const rest = tracks.slice(3);
  const card = (t: Track) => <VideoCard key={t.id} t={t} active={currentId === t.id} playing={playing} onPlay={() => onPlay(t, tracks)}/>;
  return <div className="yt">
    <div className="yt-bar"><button className="icon-btn flat" aria-label={searching ? 'Kembali ke beranda video' : 'Kembali ke Musik'} onClick={() => { if (searching) { setQ(''); setChip('Semua'); onSearch(); } else onBack(); }}><ArrowLeft size={24}/></button>
    <form className="yt-search" onSubmit={submit}>
      <Search size={20}/>
      <input value={q} onChange={e => setQ(e.target.value)} placeholder="Cari video" enterKeyHint="search" aria-label="Cari video"/>
      {q && <button type="button" aria-label="Hapus" onClick={() => setQ('')}><X size={18}/></button>}
    </form></div>
    <div className="chip-scroll yt-chips" role="tablist" aria-label="Kategori">
      {CHIPS.map(c => <button role="tab" aria-selected={chip === c} key={c} className={chip === c ? 'fchip on' : 'fchip'} onClick={() => pick(c)}>{c}</button>)}
    </div>
    {error && !error.includes('_API_KEY') && <div className="note-card"><span>{error}</span><button className="btn small" onClick={() => onSearch()}><RefreshCw size={15}/>Coba lagi</button></div>}
    {busy && tracks.length === 0 && <div className="yt-feed" aria-hidden="true">{[0, 1].map(i => <div key={i} className="yt-skel"><i/><span><b/><em/></span></div>)}</div>}
    <div className="yt-feed">
      {first.map(card)}
      {shorts.length > 0 && <section className="yt-shorts" aria-label="Shorts">
        <h2><Clapperboard size={22}/>Shorts</h2>
        <div className="yt-shorts-row">{shorts.slice(0, 10).map((s, i) => <button key={s.id} className="yt-short" onClick={() => onShorts(i)}><img src={s.thumbnail} alt="" loading="lazy"/><span><strong>{s.title}</strong></span><Play size={22} fill="currentColor" className="yt-short-play"/></button>)}</div>
      </section>}
      {rest.map(card)}
    </div>
    {!busy && !error && tracks.length === 0 && <div className="empty"><strong>Belum ada video</strong><p>Cari video, channel, atau topik. Pilih kategori di atas untuk mulai.</p></div>}
    <p className="source-note">Video diputar lewat pemutar resmi YouTube, jadi YouTube bisa menampilkan iklannya sendiri. Yuami tidak menambah iklan.</p>
  </div>;
}
