'use client';
import { ChevronDown, Heart, Pause, Play, Repeat, Shuffle, SkipBack, SkipForward, X } from 'lucide-react';
import type { MouseEvent } from 'react';
import type { Track } from '../../lib/types';
import { formatTime } from '../../lib/utils';

type Common = { track: Track; playing: boolean; elapsed: number };

// Mini player menempel di atas navigasi (seperti Spotify). Ketuk untuk membuka pemutar penuh.
export function MiniPlayer({ track, playing, elapsed, video, onOpen, onToggle, onNext, onClose }: Common & { video: boolean; onOpen: () => void; onToggle: () => void; onNext: () => void; onClose: () => void }) {
  const pct = track.duration ? Math.min(100, (elapsed / track.duration) * 100) : 0;
  return <div className="mini" role="region" aria-label="Sedang diputar">
    <button className="mini-main" onClick={onOpen} aria-label="Buka pemutar"><img src={track.thumbnail} alt="" className={video ? 'wide' : ''}/><span><strong>{track.title}</strong><small>{track.artist}</small></span></button>
    <button className="mini-btn" aria-label={playing ? 'Jeda' : 'Putar'} onClick={onToggle}>{playing ? <Pause size={24} fill="currentColor"/> : <Play size={24} fill="currentColor"/>}</button>
    <button className="mini-btn" aria-label="Berikutnya" onClick={onNext}><SkipForward size={22} fill="currentColor"/></button>
    <button className="mini-btn quiet" aria-label="Tutup pemutar mini" onClick={onClose}><X size={18}/></button>
    <div className="mini-bar"><i style={{ width: `${pct}%` }}/></div>
  </div>;
}

type FullProps = Common & {
  next?: Track; liked: boolean; shuffle: boolean; repeat: boolean;
  onClose: () => void; onToggle: () => void; onPrev: () => void; onNext: () => void; onShuffle: () => void; onRepeat: () => void; onLike: () => void;
  onSeek: (e: MouseEvent<HTMLDivElement>) => void;
};

// Pemutar penuh untuk musik: cover besar, warna latar dari cover (var --mc).
export function FullPlayer({ track, playing, elapsed, next, liked, shuffle, repeat, onClose, onToggle, onPrev, onNext, onShuffle, onRepeat, onLike, onSeek }: FullProps) {
  const pct = track.duration ? Math.min(100, (elapsed / track.duration) * 100) : 0;
  return <section className="fp" role="dialog" aria-label="Sedang diputar">
    <div className="fp-top"><button className="icon-btn flat" aria-label="Tutup pemutar" onClick={onClose}><ChevronDown size={28}/></button><span>Sedang diputar</span><i/></div>
    <div className="fp-art-wrap"><img className="fp-art" src={track.thumbnail} alt=""/></div>
    <div className="fp-meta"><div><strong>{track.title}</strong><small>{track.artist}</small></div>
      <button className={liked ? 'fp-like on' : 'fp-like'} aria-pressed={liked} aria-label={liked ? 'Hapus dari favorit' : 'Tambah ke favorit'} onClick={onLike}><Heart size={26} fill={liked ? 'currentColor' : 'none'}/></button></div>
    <div className="fp-bar" onClick={onSeek} role="slider" aria-label="Posisi lagu" aria-valuemin={0} aria-valuemax={track.duration} aria-valuenow={elapsed}><i style={{ width: `${pct}%` }}/><b style={{ left: `${pct}%` }}/></div>
    <div className="fp-times"><span>{formatTime(elapsed)}</span><span>{formatTime(track.duration)}</span></div>
    <div className="fp-controls">
      <button className={shuffle ? 'fp-t on' : 'fp-t'} aria-label="Acak" aria-pressed={shuffle} onClick={onShuffle}><Shuffle size={22}/></button>
      <button aria-label="Sebelumnya" onClick={onPrev}><SkipBack size={32} fill="currentColor"/></button>
      <button className="fp-play" aria-label={playing ? 'Jeda' : 'Putar'} onClick={onToggle}>{playing ? <Pause size={32} fill="currentColor"/> : <Play size={32} fill="currentColor"/>}</button>
      <button aria-label="Berikutnya" onClick={onNext}><SkipForward size={32} fill="currentColor"/></button>
      <button className={repeat ? 'fp-t on' : 'fp-t'} aria-label="Ulangi" aria-pressed={repeat} onClick={onRepeat}><Repeat size={22}/></button>
    </div>
    {next && <div className="fp-next"><small>Berikutnya</small><strong>{next.title}</strong><span>{next.artist}</span></div>}
  </section>;
}
