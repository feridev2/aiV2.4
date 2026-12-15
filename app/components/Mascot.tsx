'use client';
import { useEffect, useRef, useState } from 'react';
import type { PointerEvent } from 'react';

const W = 58, H = 70;
const pokes = [['Aduh, sakit tau!','sad'],['Hehe, geli!','happy'],['Ih, kaget!','wow'],['Jangan dicolek terus!','angry'],['Sayang kamu deh','love'],['Hai! Mau ngobrol?','happy'],['Ngantuk nih…','sleep'],['Pusing aku diputar-putar','dizzy']];
const idle = ['', 'happy', 'wink', 'sleep', 'wow'];
const mouths: Record<string,string> = { sad:'M42 66q8-8 16 0', angry:'M42 65h16', wow:'M46 63a4 5 0 1 0 8 0a4 5 0 1 0-8 0', happy:'M40 61q10 11 20 0', love:'M40 61q10 11 20 0', sleep:'M45 65h10', dizzy:'M40 65q5-6 10 0t10 0', talk:'M43 61q7 12 14 0z' };
type Puff = { id: number; x: number; y: number };

// Robot kecil yang bisa diterbangkan: miring mengikuti arah gerak, jetpack menyala, jejak asap, lalu mendarat di sisi layar terdekat.
export default function Mascot({ talking, listening }: { talking: boolean; listening: boolean }) {
  const [pos, setPos] = useState<{x:number;y:number}|null>(null);
  const [poke, setPoke] = useState<string[]|null>(null);
  const [mood, setMood] = useState('');
  const [flying, setFlying] = useState(false);
  const [glide, setGlide] = useState(false);
  const [landed, setLanded] = useState(false);
  const [tilt, setTilt] = useState(0);
  const [puffs, setPuffs] = useState<Puff[]>([]);
  const locked = useRef(false);
  const drag = useRef<{dx:number;dy:number;sx:number;sy:number;moved:boolean}|null>(null);
  const motion = useRef({ x: 0, t: 0, puff: 0, tilt: 0 });
  const pid = useRef(0);

  useEffect(() => { const t = setInterval(() => setMood(idle[Math.floor(Math.random()*idle.length)]), 3500); return () => clearInterval(t); }, []);
  useEffect(() => { if (!poke) return; const t = setTimeout(() => setPoke(null), 3200);
    const u = setTimeout(() => { locked.current = false; }, 4000);
    return () => { clearTimeout(t); clearTimeout(u); }; }, [poke]);
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('yuami_bot') || 'null') as { x: number; y: number } | null;
      if (saved) setPos({ x: Math.max(8, Math.min(innerWidth - W - 8, saved.x)), y: Math.max(64, Math.min(innerHeight - H - 110, saved.y)) });
    } catch { /* ignore */ }
  }, []);

  const face = flying ? 'happy' : poke?.[1] || (talking ? 'talk' : listening ? 'wow' : mood);
  function down(e: PointerEvent<HTMLButtonElement>) {
    const r = e.currentTarget.getBoundingClientRect(); e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { dx:e.clientX-r.left, dy:e.clientY-r.top, sx:e.clientX, sy:e.clientY, moved:false };
    motion.current = { x: r.left, t: performance.now(), puff: 0, tilt: 0 };
  }
  function move(e: PointerEvent) {
    const d = drag.current; if (!d) return;
    if (!d.moved && Math.hypot(e.clientX-d.sx, e.clientY-d.sy) > 6) { d.moved = true; setGlide(false); setFlying(true); }
    if (!d.moved) return;
    const x = Math.max(0, Math.min(innerWidth-W, e.clientX-d.dx)); const y = Math.max(0, Math.min(innerHeight-H, e.clientY-d.dy));
    const now = performance.now(); const m = motion.current;
    const vx = (x - m.x) / Math.max(8, now - m.t) * 16;            // px per frame
    m.tilt = m.tilt * 0.7 + Math.max(-26, Math.min(26, vx * 2.2)) * 0.3; m.x = x; m.t = now;
    setTilt(m.tilt); setPos({ x, y });
    if (now - m.puff > 55) {
      m.puff = now; const id = ++pid.current;
      setPuffs(p => [...p.slice(-9), { id, x: x + W / 2 - 5 + (Math.random() * 10 - 5), y: y + H - 4 }]);
      window.setTimeout(() => setPuffs(p => p.filter(q => q.id !== id)), 700);
    }
  }
  function up() {
    const d = drag.current; drag.current = null;
    if (d && !d.moved && !locked.current) { locked.current = true; setPoke(pokes[Math.floor(Math.random()*pokes.length)]); return; }
    if (!d?.moved) return;
    setFlying(false); setTilt(0);
    const el = pos || { x: innerWidth - W - 12, y: innerHeight - H - 160 };
    const x = el.x + W / 2 < innerWidth / 2 ? 10 : innerWidth - W - 10;
    const y = Math.max(64, Math.min(innerHeight - H - 110, el.y));
    setGlide(true); setPos({ x, y });
    try { localStorage.setItem('yuami_bot', JSON.stringify({ x, y })); } catch { /* ignore */ }
    window.setTimeout(() => { setGlide(false); setLanded(true); window.setTimeout(() => setLanded(false), 650); }, 460);
  }
  const eye = (x: number, right?: boolean) =>
    face === 'happy' || (face === 'wink' && right) ? <path d={`M${x-5} 49q5-7 10 0`}/> :
    face === 'sleep' ? <path d={`M${x-5} 48h10`}/> :
    face === 'dizzy' || face === 'sad' ? <path d={`M${x-4} 43l8 8m0-8l-8 8`}/> :
    face === 'love' ? <path className="heart" d={`M${x} 52l-6-6c-3-4 3-8 6-3c3-5 9-1 6 3z`}/> :
    <ellipse className="eye" cx={x} cy="47" rx={face === 'wow' ? 6 : 4.5} ry={face === 'angry' ? 3 : 6}/>;
  const cls = ['bot', pos && pos.x + W / 2 < innerWidth / 2 ? 'bot-l' : '',  talking && 'talking', poke && 'poked', flying && 'fly', glide && 'glide', landed && 'landed', face === 'love' && 'love'].filter(Boolean).join(' ');
  return <>
    {puffs.map(p => <i key={p.id} className="bot-puff" style={{ left: p.x, top: p.y }}/>)}
    <button className={cls} aria-label="Robot Yuami" style={{ ...(pos ? { left: pos.x, top: pos.y, right: 'auto', bottom: 'auto' } : {}), ['--tilt' as string]: `${tilt}deg` }}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { drag.current = null; setFlying(false); setTilt(0); }}>
      <small>{flying ? 'Wuiii!' : poke?.[0] || (talking ? 'Menjawab…' : listening ? 'Aku dengerin…' : '')}</small>
      <span className="bot-shadow"/>
      <span className="bot-inner">
        <svg viewBox="0 0 100 120">
          <path className="flame" d="M36 111q5 24 10 0M54 111q5 24 10 0"/>
          <path className="line" d="M50 24V12"/><circle className="accent" cx="50" cy="10" r="5"/>
          <g className="arm l"><path className="limb" d="M26 84Q10 88 11 102"/><circle className="shell" cx="11" cy="104" r="7"/></g>
          <g className="arm r"><path className="limb" d="M74 84Q90 88 89 102"/><circle className="shell" cx="89" cy="104" r="7"/></g>
          <rect className="shell" x="28" y="76" width="44" height="36" rx="16"/><circle className="accent" cx="50" cy="93" r="6"/>
          <rect className="accent" x="9" y="40" width="10" height="22" rx="5"/><rect className="accent" x="81" y="40" width="10" height="22" rx="5"/>
          <rect className="shell" x="15" y="22" width="70" height="55" rx="25"/><rect className="screen" x="23" y="32" width="54" height="39" rx="17"/>
          <g className="face">{eye(39)}{eye(61,true)}<path d={mouths[face] || 'M43 62q7 6 14 0'}/>{face === 'angry' && <path d="M32 37l12 4M68 37l-12 4"/>}</g>
          <g className="lovehands"><path className="pink" d="M50 108C22 92 30 72 50 86C70 72 78 92 50 108"/><path className="limb" d="M27 84Q22 100 46 107M73 84Q78 100 54 107"/></g>
        </svg>
      </span>
    </button>
  </>;
}
