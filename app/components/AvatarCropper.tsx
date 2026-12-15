'use client';
import { useEffect, useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import { Check, X, ZoomIn } from 'lucide-react';

const VIEW = 280;   // diameter lingkaran di layar
const OUT = 320;    // ukuran gambar hasil (px), selalu persegi → ditampilkan bulat

// Pilih area foto: geser untuk memposisikan, geser slider untuk zoom. Hasilnya persegi 320×320 dan selalu dipotong bulat di UI.
export default function AvatarCropper({ file, onCancel, onSave }: { file: File; onCancel: () => void; onSave: (dataUrl: string) => void }) {
  const [url, setUrl] = useState('');
  const [nat, setNat] = useState<{ w: number; h: number } | null>(null);
  const [zoom, setZoom] = useState(1);
  const [off, setOff] = useState({ x: 0, y: 0 });
  const [err, setErr] = useState('');
  const img = useRef<HTMLImageElement>(null);
  const drag = useRef<{ sx: number; sy: number; ox: number; oy: number } | null>(null);

  useEffect(() => {
    const u = URL.createObjectURL(file); setUrl(u);
    const i = new Image();
    i.onload = () => setNat({ w: i.naturalWidth, h: i.naturalHeight });
    i.onerror = () => setErr('Foto tidak bisa dibuka. Coba foto lain.');
    i.src = u;
    return () => URL.revokeObjectURL(u);
  }, [file]);

  const base = nat ? VIEW / Math.min(nat.w, nat.h) : 1;
  const w = nat ? nat.w * base * zoom : VIEW; const h = nat ? nat.h * base * zoom : VIEW;
  const clamp = (o: { x: number; y: number }, ww = w, hh = h) => ({
    x: Math.max(-(ww - VIEW) / 2, Math.min((ww - VIEW) / 2, o.x)),
    y: Math.max(-(hh - VIEW) / 2, Math.min((hh - VIEW) / 2, o.y)),
  });
  function down(e: PointerEvent<HTMLDivElement>) { e.currentTarget.setPointerCapture(e.pointerId); drag.current = { sx: e.clientX, sy: e.clientY, ox: off.x, oy: off.y }; }
  function move(e: PointerEvent<HTMLDivElement>) { const d = drag.current; if (!d) return; setOff(clamp({ x: d.ox + e.clientX - d.sx, y: d.oy + e.clientY - d.sy })); }
  function up() { drag.current = null; }
  function changeZoom(z: number) {
    if (!nat) return; const ww = nat.w * base * z; const hh = nat.h * base * z;
    setZoom(z); setOff(o => clamp(o, ww, hh));
  }
  function save() {
    if (!nat || !img.current) return;
    const k = OUT / VIEW; const c = document.createElement('canvas'); c.width = OUT; c.height = OUT;
    const ctx = c.getContext('2d'); if (!ctx) return;
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, OUT, OUT);
    ctx.drawImage(img.current, (VIEW / 2 - w / 2 + off.x) * k, (VIEW / 2 - h / 2 + off.y) * k, w * k, h * k);
    onSave(c.toDataURL('image/jpeg', 0.86));
  }
  return <div className="sheet-backdrop" onClick={onCancel}>
    <section className="sheet crop-sheet" role="dialog" aria-label="Atur foto profil" onClick={e => e.stopPropagation()}>
      <div className="sheet-handle"/>
      <div className="sheet-head"><h2>Atur foto profil</h2><button className="icon-btn" aria-label="Tutup" onClick={onCancel}><X size={18}/></button></div>
      {err ? <p className="crop-err">{err}</p> : <>
        <div className="crop-view" style={{ width: VIEW, height: VIEW }} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
          {url && nat && <img ref={img} src={url} alt="" draggable={false} style={{ width: w, height: h, left: VIEW / 2 - w / 2 + off.x, top: VIEW / 2 - h / 2 + off.y }}/>}
        </div>
        <p className="crop-hint">Geser foto untuk mengatur posisi. Foto akan tampil bulat.</p>
        <label className="crop-zoom"><ZoomIn size={18}/><input type="range" min={1} max={3} step={0.01} value={zoom} onChange={e => changeZoom(+e.target.value)} aria-label="Zoom"/></label>
      </>}
      <div className="sheet-actions"><button className="btn ghost" onClick={onCancel}>Batal</button><button className="btn primary" onClick={save} disabled={!nat}><Check size={18}/>Pakai foto</button></div>
    </section>
  </div>;
}
