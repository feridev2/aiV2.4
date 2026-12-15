'use client';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { Search, Play, Pause, RefreshCw, X } from 'lucide-react';
import type { Track } from '../../lib/types';
import { formatTime } from '../../lib/utils';
import Avatar from './Avatar';

const GENRES = ['Pop Indonesia', 'Lo-fi', 'Indie', 'Dangdut', 'K-pop', 'Akustik', 'Rock', 'Jazz'];

type Props = {
  tracks: Track[]; busy: boolean; error: string; title: string; currentId?: string; playing: boolean;
  name: string; avatar?: string | null;
  onSearch: (q?: string) => void; onPlay: (t: Track, list: Track[]) => void; onProfile: () => void;
};

function Eq() { return <span className="eq" aria-label="Sedang diputar"><b/><b/><b/></span>; }

export default function MusicView({ tracks, busy, error, title, currentId, playing, name, avatar, onSearch, onPlay, onProfile }: Props) {
  const [q, setQ] = useState('');
  const [genre, setGenre] = useState('');
  const searching = title === 'search';
  function submit(e: FormEvent) { e.preventDefault(); setGenre(''); if (q.trim()) onSearch(q.trim()); else onSearch(); }
  function pickGenre(g: string) { setQ(''); setGenre(g); if (g) onSearch(`${g} lagu`); else onSearch(); }
  const quick = tracks.slice(0, 6); const shelf = tracks.slice(6, 16); const rest = tracks.slice(16);
  const row = (t: Track, big = false) => <button key={t.id} className={`sp-row ${currentId === t.id ? 'on' : ''} ${big ? 'big' : ''}`} onClick={() => onPlay(t, tracks)}>
    <img src={t.thumbnail} alt="" loading="lazy"/>
    <span className="sp-row-text"><strong>{t.title}</strong><small>{t.artist}</small></span>
    {currentId === t.id && playing ? <Eq/> : t.duration > 0 && <time>{formatTime(t.duration)}</time>}
  </button>;
  return <div className="sp">
    <div className="sp-top">
      <button className="sp-me" aria-label="Buka profil" onClick={onProfile}><Avatar src={avatar} name={name} size={36}/></button>
      <form className="sp-search" onSubmit={submit}>
        <Search size={20}/>
        <input value={q} onChange={e => setQ(e.target.value)} placeholder="Cari lagu atau artis" enterKeyHint="search" aria-label="Cari musik"/>
        {q && <button type="button" aria-label="Hapus" onClick={() => setQ('')}><X size={18}/></button>}
      </form>
    </div>
    <div className="chip-scroll" role="tablist" aria-label="Genre">
      <button role="tab" aria-selected={genre === ''} className={genre === '' ? 'fchip on' : 'fchip'} onClick={() => pickGenre('')}>Semua</button>
      {GENRES.map(g => <button role="tab" aria-selected={genre === g} key={g} className={genre === g ? 'fchip on' : 'fchip'} onClick={() => pickGenre(g)}>{g}</button>)}
    </div>

    {error && !error.includes('_API_KEY') && <div className="note-card"><span>{error}</span><button className="btn small" onClick={() => onSearch()}><RefreshCw size={15}/>Coba lagi</button></div>}
    {busy && tracks.length === 0 && <div className="sp-skel" aria-hidden="true"><div className="sp-tiles">{Array.from({ length: 6 }, (_, i) => <i key={i}/>)}</div><div className="sp-shelf-skel">{Array.from({ length: 4 }, (_, i) => <i key={i}/>)}</div></div>}

    {tracks.length > 0 && !searching && !genre && <>
      <h2 className="sp-h">Putar cepat</h2>
      <div className="sp-tiles">{quick.map(t => <button key={t.id} className={currentId === t.id ? 'sp-tile on' : 'sp-tile'} onClick={() => onPlay(t, tracks)}>
        <img src={t.thumbnail} alt="" loading="lazy"/><strong>{t.title}</strong>{currentId === t.id && playing && <Eq/>}
      </button>)}</div>
      {shelf.length > 0 && <>
        <h2 className="sp-h">Sedang tren di Indonesia</h2>
        <div className="sp-shelf">{shelf.map(t => <button key={t.id} className={currentId === t.id ? 'sp-card on' : 'sp-card'} onClick={() => onPlay(t, tracks)}>
          <span className="sp-art"><img src={t.thumbnail} alt="" loading="lazy"/><span className="sp-fab" aria-hidden="true">{currentId === t.id && playing ? <Pause size={20} fill="currentColor"/> : <Play size={20} fill="currentColor"/>}</span></span>
          <strong>{t.title}</strong><small>{t.artist}</small>
        </button>)}</div>
      </>}
      {rest.length > 0 && <><h2 className="sp-h">Untuk kamu</h2><div className="sp-list">{rest.map(t => row(t))}</div></>}
    </>}

    {tracks.length > 0 && (searching || genre) && <><h2 className="sp-h">{genre ? genre : 'Hasil pencarian'}<span>{tracks.length} lagu</span></h2><div className="sp-list">{tracks.map(t => row(t, true))}</div></>}
    {!busy && !error && tracks.length === 0 && <div className="empty"><strong>Belum ada lagu</strong><p>Coba cari judul, artis, atau pilih genre di atas.</p></div>}
    <p className="source-note">Audio diputar lewat pemutar resmi YouTube di latar belakang, jadi iklan YouTube kadang muncul. Yuami tidak menambah iklan.</p>
  </div>;
}
