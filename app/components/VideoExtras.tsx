'use client';
import { useEffect, useState } from 'react';
import { ThumbsUp, ThumbsDown, Share2, Bookmark, Sparkles, RefreshCw, ChevronDown } from 'lucide-react';
import type { Track } from '../../lib/types';
import Avatar from './Avatar';
import { VideoCard } from './YouTubeView';

type Saved = { vote?: 'up' | 'down'; save?: boolean; sub?: boolean; comments?: string[] };
function read(key: string): Saved { try { return JSON.parse(localStorage.getItem(key) || '{}'); } catch { return {}; } }

// Bagian bawah halaman tonton: judul, channel + Subscribe, tombol aksi, komentar, dan video lainnya (seperti aplikasi YouTube).
export default function VideoExtras({ video, fallback, playing, name, avatar, onPlay, onAsk }: { video: Track; fallback: Track[]; playing: boolean; name: string; avatar?: string | null; onPlay: (v: Track, list: Track[]) => void; onAsk: () => void }) {
  const [data, setData] = useState<Saved>({});
  const [sub, setSub] = useState(false);
  const [text, setText] = useState('');
  const [list, setList] = useState<Track[]>(fallback);
  const [note, setNote] = useState('');
  const [round, setRound] = useState(0);
  const [open, setOpen] = useState(false);
  const key = `yt:${video.id}`, subKey = `ytc:${video.artist}`;

  useEffect(() => { setData(read(key)); setSub(!!read(subKey).sub); setNote(''); setList(fallback); setRound(0); setOpen(false); }, [video.id]);
  useEffect(() => {
    if (video.id.startsWith('demo-')) return;
    let live = true;
    const q = [video.title.split(/[|\-–(]/)[0], video.artist, `${video.artist} terbaru`][round % 3];
    fetch(`/api/music?video=1&q=${encodeURIComponent(q)}`).then(r => r.json())
      .then(d => { if (live && d.tracks?.length) setList([...d.tracks].sort(() => Math.random() - 0.5)); }).catch(() => {});
    return () => { live = false; };
  }, [video.id, round]);

  const store = (k: string, v: Saved) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  const update = (patch: Saved) => { const next = { ...data, ...patch }; setData(next); store(key, next); };
  async function share() { try { await navigator.clipboard.writeText(`https://youtu.be/${video.id}`); setNote('Link disalin'); } catch { setNote('Gagal menyalin link'); } window.setTimeout(() => setNote(''), 2000); }
  const others = list.filter(v => v.id !== video.id);
  const comments = data.comments || [];

  return <div className="vx">
    <h1 className="vx-title">{video.title}</h1>
    <div className="vx-channel">
      <Avatar name={video.artist} size={40}/>
      <strong>{video.artist}</strong>
      <button className={sub ? 'vx-sub on' : 'vx-sub'} aria-pressed={sub} onClick={() => { setSub(!sub); store(subKey, { sub: !sub }); }}>{sub ? 'Berlangganan' : 'Subscribe'}</button>
    </div>
    <div className="vx-actions" role="toolbar" aria-label="Aksi video">
      <span className="vx-pill"><button aria-pressed={data.vote === 'up'} onClick={() => update({ vote: data.vote === 'up' ? undefined : 'up' })}><ThumbsUp size={19} fill={data.vote === 'up' ? 'currentColor' : 'none'}/>Suka</button><i/><button aria-label="Tidak suka" aria-pressed={data.vote === 'down'} onClick={() => update({ vote: data.vote === 'down' ? undefined : 'down' })}><ThumbsDown size={19} fill={data.vote === 'down' ? 'currentColor' : 'none'}/></button></span>
      <button className="vx-chip" onClick={share}><Share2 size={19}/>Bagikan</button>
      <button className="vx-chip" aria-pressed={!!data.save} onClick={() => update({ save: !data.save })}><Bookmark size={19} fill={data.save ? 'currentColor' : 'none'}/>{data.save ? 'Tersimpan' : 'Simpan'}</button>
      <button className="vx-chip ask" onClick={onAsk}><Sparkles size={19}/>Tanya Yuami</button>
    </div>
    {note && <small className="vx-note">{note}</small>}
    <section className={open ? 'vx-comments open' : 'vx-comments'}>
      <button className="vx-comments-head" aria-expanded={open} onClick={() => setOpen(!open)}><strong>Komentar <em>{comments.length}</em></strong><ChevronDown size={20}/></button>
      {!open && <div className="vx-peek"><Avatar src={avatar} name={name} size={28}/><span>{comments[0] || 'Tambahkan komentar…'}</span></div>}
      {open && <>
        <form className="vx-write" onSubmit={e => { e.preventDefault(); if (!text.trim()) return; update({ comments: [text.trim(), ...comments] }); setText(''); }}>
          <Avatar src={avatar} name={name} size={32}/><input value={text} onChange={e => setText(e.target.value)} placeholder="Tambahkan komentar…" aria-label="Komentar"/><button type="submit" disabled={!text.trim()}>Kirim</button>
        </form>
        {comments.map((c, i) => <div className="vx-comment" key={i}><Avatar src={avatar} name={name} size={32}/><div><small>@{name.replace(/\s+/g, '').toLowerCase()}</small><p>{c}</p></div></div>)}
        {comments.length === 0 && <p className="vx-empty">Belum ada komentar. Komentar disimpan di perangkat ini.</p>}
      </>}
    </section>
    <div className="vx-more"><strong>Video lainnya</strong><button aria-label="Muat ulang rekomendasi" onClick={() => setRound(round + 1)}><RefreshCw size={16}/>Ganti</button></div>
    <div className="yt-feed vx-feed">{others.map(v => <VideoCard key={v.id} t={v} playing={playing} onPlay={() => onPlay(v, others)}/>)}</div>
  </div>;
}
