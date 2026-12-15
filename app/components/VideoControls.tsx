'use client';
import { useEffect, useState } from 'react';
import type { RefObject } from 'react';
import { Play, Pause, Volume2, VolumeX, Maximize } from 'lucide-react';
import { formatTime } from '../../lib/utils';

type Props = {
  frame: RefObject<HTMLIFrameElement>; playing: boolean; elapsed: number; duration: number;
  onToggle: () => void; onSeek: (s: number) => void;
};

// Kontrol di bawah video, seperti aplikasi YouTube: garis merah untuk posisi, lalu tombol utama.
export default function VideoControls({ frame, playing, elapsed, duration, onToggle, onSeek }: Props) {
  const [volume, setVolume] = useState(100);
  const [muted, setMuted] = useState(false);
  const send = (func: string, args: unknown[] = []) =>
    frame.current?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args }), '*');
  useEffect(() => { send(muted ? 'mute' : 'unMute'); send('setVolume', [volume]); }, [volume, muted]);
  const pct = duration ? Math.min(100, (elapsed / duration) * 100) : 0;
  return <div className="vc">
    <input className="vc-seek" aria-label="Posisi video" type="range" min={0} max={duration || 1} value={Math.min(elapsed, duration || 1)} style={{ ['--p' as string]: `${pct}%` }} onChange={e => onSeek(+e.target.value)} />
    <div className="vc-row">
      <button aria-label={playing ? 'Jeda' : 'Putar'} onClick={onToggle}>{playing ? <Pause size={24} fill="currentColor"/> : <Play size={24} fill="currentColor"/>}</button>
      <span className="vc-time">{formatTime(elapsed)} <em>/ {formatTime(duration)}</em></span>
      <input aria-label="Volume" className="vc-vol" type="range" min={0} max={100} value={muted ? 0 : volume} onChange={e => { setVolume(+e.target.value); setMuted(false); }} />
      <button aria-label={muted ? 'Bunyikan' : 'Bisukan'} onClick={() => setMuted(!muted)}>{muted ? <VolumeX size={22}/> : <Volume2 size={22}/>}</button>
      <button aria-label="Layar penuh" onClick={() => frame.current?.requestFullscreen?.()}><Maximize size={22}/></button>
    </div>
  </div>;
}
