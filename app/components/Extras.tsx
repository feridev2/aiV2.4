'use client';
import { useEffect, useRef, useState } from 'react';
import { Mic, Heart, MessageCircle, Share2, X } from 'lucide-react';

export function Clock() {
  const [t, setT] = useState<Date|null>(null);
  useEffect(() => { const i = setInterval(() => setT(new Date()), 50); return () => clearInterval(i); }, []);
  return <strong className="clock-digital">{t ? t.toLocaleTimeString('en-GB') : '--:--:--'}<sup>.{String(t?.getMilliseconds() || 0).padStart(3,'0')}</sup></strong>;
}

export function Voice({ onText }: { onText: (s: string) => void }) {
  const [on, setOn] = useState(false);
  function start() {
    const R = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!R) { onText('(Browser ini belum mendukung input suara)'); return; }
    const r = new R(); r.lang = 'id-ID';
    r.onresult = (e: any) => onText(e.results[0][0].transcript);
    r.onend = r.onerror = () => setOn(false);
    setOn(true); r.start();
  }
  return <button type="button" className={on ? 'mic on' : 'mic'} aria-label="Bicara" disabled={on} onClick={start}><Mic size={18}/></button>;
}

export function VideoCover({ src }: { src: string }) {
  const [show, setShow] = useState(true);
  useEffect(() => { const t = setTimeout(() => setShow(false), 4500); return () => clearTimeout(t); }, []);
  return <div className={show ? 'cover' : 'cover off'} style={{ backgroundImage: `url(${src})` }}><i/></div>;
}

type Short = { id: string; title: string; artist: string; duration: number; thumbnail: string };
export function Shorts({ onClose, initial = [], start = 0 }: { onClose: () => void; initial?: Short[]; start?: number }) {
  const [list, setList] = useState<Short[]>(initial);
  const [active, setActive] = useState(start);
  const [msg, setMsg] = useState(initial.length ? '' : 'Memuat Shorts…');
  const [liked, setLiked] = useState<Record<string,boolean>>({});
  const [open, setOpen] = useState('');
  const [comments, setComments] = useState<Record<string,string[]>>({});
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { const el = box.current; if (el && start > 0) el.scrollTop = start * el.clientHeight; }, [list.length]);
  useEffect(() => { if (initial.length) return; fetch('/api/music?video=1&shorts=1&q=%23shorts').then(r => r.json())
    .then(d => { setList(d.tracks || []); setMsg(d.error || (d.tracks?.length ? '' : 'Belum ada Shorts.')); }).catch(() => setMsg('Gagal memuat Shorts.')); }, []);
  return <section className="shorts">
    <button className="shorts-x" aria-label="Tutup" onClick={onClose}><X/></button>
    {msg && <p>{msg}</p>}
    <div ref={box} onScroll={() => { const el = box.current!; setActive(Math.round(el.scrollTop / el.clientHeight)); }}>
      {list.map((v,i) => <article key={v.id} style={{ backgroundImage: `url(${v.thumbnail})` }}>
        {i === active && <iframe title={v.title} allow="autoplay; encrypted-media" src={`https://www.youtube-nocookie.com/embed/${v.id}?autoplay=1&controls=0&playsinline=1&rel=0&loop=1&playlist=${v.id}`}/>}
        <aside>
          <button className={liked[v.id] ? 'on' : ''} aria-label="Suka" onClick={() => setLiked({ ...liked, [v.id]: !liked[v.id] })}><Heart/></button>
          <button aria-label="Komentar" onClick={() => setOpen(open === v.id ? '' : v.id)}><MessageCircle/></button>
          <button aria-label="Bagikan" onClick={() => navigator.clipboard?.writeText(`https://youtube.com/shorts/${v.id}`)}><Share2/></button>
        </aside>
        <footer>
          <b><i>{v.artist.slice(0,1)}</i>{v.artist}</b><span>{v.title}</span>
          <small>{Math.floor(v.duration/60)}:{String(v.duration%60).padStart(2,'0')}</small>
          {i === active && <u style={{ animationDuration: `${v.duration || 60}s` }}/>}
          {open === v.id && <div>{comments[v.id]?.map((c,k) => <p key={k}>{c}</p>)}
            <input placeholder="Komentar, lalu Enter" onKeyDown={e => { const x = e.currentTarget; if (e.key === 'Enter' && x.value.trim()) { setComments({ ...comments, [v.id]: [...(comments[v.id] || []), x.value] }); x.value = ''; } }}/></div>}
        </footer>
      </article>)}
    </div>
  </section>;
}
