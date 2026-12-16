'use client';
import { useState, ChangeEvent } from 'react';
import { Plus, Bot, Image as Img, FileText, X } from 'lucide-react';

export type Attachment = { name: string; text?: string; image?: string };

export default function Attach({ value, onChange, onModel }: { value: Attachment | null; onChange: (a: Attachment | null) => void; onModel: () => void }) {
  const [open, setOpen] = useState(false);
  const [err, setErr] = useState('');
  async function pick(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]; e.target.value = ''; if (!f) return;
    setOpen(false); setErr('');
    const el = document.documentElement; // balik ke layar penuh setelah pemilih file tertutup
    if (!document.fullscreenElement && el.requestFullscreen) el.requestFullscreen({ navigationUI: 'hide' }).catch(() => { /* perlu ketukan berikutnya */ });
    try {
      if (f.type.startsWith('image/')) {
        const bmp = await createImageBitmap(f);
        const k = Math.min(1, 1024 / Math.max(bmp.width, bmp.height));
        const c = document.createElement('canvas'); c.width = bmp.width * k; c.height = bmp.height * k;
        c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height);
        onChange({ name: f.name, image: c.toDataURL('image/jpeg', 0.8) });
      } else {
        if (f.size > 200_000 || !/\.(txt|md|csv|json|js|ts|tsx|jsx|py|html|css|log)$/i.test(f.name)) { setErr('Hanya file teks/kode di bawah 200 KB'); return; }
        onChange({ name: f.name, text: (await f.text()).slice(0, 8000) });
      }
    } catch { setErr('File gagal dibaca'); }
  }
  return <div className="att">
    <button type="button" aria-label="Tambah" aria-expanded={open} onClick={() => { setOpen(!open); setErr(''); }}><Plus size={20}/></button>
    {open && <div className="att-menu">
      <button type="button" onClick={() => { setOpen(false); onModel(); }}><Bot size={17}/> Pilih model</button>
      <label><Img size={17}/> Upload foto<input hidden type="file" accept="image/*" onChange={pick}/></label>
      <label><FileText size={17}/> Upload file<input hidden type="file" onChange={pick}/></label>
    </div>}
    {(value || err) && <span className="att-chip">{err || value!.name}<button type="button" aria-label="Hapus lampiran" onClick={() => { onChange(null); setErr(''); }}><X size={13}/></button></span>}
  </div>;
}
