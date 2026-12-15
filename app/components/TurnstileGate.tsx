'use client';
import { useEffect, useRef, useState } from 'react';

declare global {
  interface Window {
    turnstile?: {
      render: (el: HTMLElement, opts: Record<string, unknown>) => string;
      reset: (id?: string) => void;
      remove: (id?: string) => void;
    };
  }
}

const SITE_KEY = process.env.NEXT_PUBLIC_CLOUDFLARE_TURNSTILE_SITE_KEY || '';
type Phase = 'checking' | 'challenge' | 'leaving' | 'done';

export default function TurnstileGate() {
  const [phase, setPhase] = useState<Phase>('checking');
  const [msg, setMsg] = useState('Memuat verifikasi…');
  const [error, setError] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const widget = useRef<string>();

  function say(text: string, isError = false) { setMsg(text); setError(isError); }

  async function verify(token: string) {
    say('Memeriksa verifikasi…');
    try {
      const res = await fetch('/api/turnstile/verify', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token }) });
      const data = await res.json();
      if (!res.ok || data.success !== true) throw new Error(data.error || 'Verifikasi gagal.');
      say('Verifikasi berhasil.');
      setPhase('leaving');
      setTimeout(() => setPhase('done'), 800);
    } catch (e) {
      say(e instanceof Error ? e.message : 'Verifikasi gagal. Silakan coba lagi.', true);
      if (widget.current) window.turnstile?.reset(widget.current);
    }
  }

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/turnstile/status', { cache: 'no-store' });
        const s = await res.json();
        if (cancelled) return;
        if (s.verified) { setPhase('done'); return; }
        setPhase('challenge');
        if (!SITE_KEY) { say('NEXT_PUBLIC_CLOUDFLARE_TURNSTILE_SITE_KEY belum diisi.', true); return; }
        const render = () => {
          if (cancelled || !box.current || !window.turnstile) return;
          widget.current = window.turnstile.render(box.current, {
            sitekey: SITE_KEY, theme: 'light', callback: verify,
            'error-callback': () => say('Widget bermasalah. Muat ulang halaman.', true),
            'expired-callback': () => say('Token kedaluwarsa. Silakan verifikasi lagi.', true),
          });
          say('Selesaikan verifikasi untuk melanjutkan.');
        };
        if (window.turnstile) { render(); return; }
        const sc = document.createElement('script');
        sc.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
        sc.async = true; sc.defer = true;
        sc.onload = render;
        sc.onerror = () => say('Widget Cloudflare gagal dimuat. Periksa koneksi lalu muat ulang.', true);
        document.head.appendChild(sc);
      } catch {
        if (!cancelled) { setPhase('challenge'); say('Gagal memuat verifikasi. Muat ulang halaman.', true); }
      }
    })();
    return () => { cancelled = true; if (widget.current) window.turnstile?.remove(widget.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (phase === 'done') return null;
  return <div className={`tsg${phase === 'leaving' ? ' leave' : ''}`} role="dialog" aria-modal="true" aria-labelledby="tsg-title">
    <div className="tsg-card">
      <div className="tsg-logo" aria-hidden>Y</div>
      <h2 id="tsg-title">Yuami.ai</h2>
      <p className="tsg-sub">Verifikasi keamanan sebelum melanjutkan.</p>
      <div ref={box} className="tsg-box" />
      <p className={`tsg-msg${error ? ' err' : ''}`} role="status">{msg}</p>
      <div className="tsg-bar" aria-hidden><i /></div>
    </div>
  </div>;
}
