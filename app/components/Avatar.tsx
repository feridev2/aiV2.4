import type { CSSProperties } from 'react';
import { nameHue } from '../../lib/utils';

// Foto profil selalu bulat: kotak 1:1, border-radius 50%, gambar di-crop ke tengah.
export default function Avatar({ src, name, size = 40, className = '' }: { src?: string | null; name: string; size?: number; className?: string }) {
  const initial = (name.trim()[0] || '?').toUpperCase();
  const style = { width: size, height: size, fontSize: Math.round(size * 0.42), '--h': nameHue(name || '?') } as CSSProperties;
  return <span className={`avatar ${className}`} style={style} aria-hidden="true">{src ? <img src={src} alt="" draggable={false}/> : initial}</span>;
}
