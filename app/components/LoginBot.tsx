// Robot di halaman login: mengikuti ketikan username, menutup mata saat isi password, mengintip saat password ditampilkan,
// geleng (mata X) saat salah, dan melompat senang saat berhasil.
export type LoginBotMode = 'idle' | 'user' | 'pass' | 'peek' | 'error' | 'success';

export default function LoginBot({ mode, look = 0 }: { mode: LoginBotMode; look?: number }) {
  const gaze = Math.max(-1, Math.min(1, look)) * 6;
  return <svg className={`lbot ${mode}`} viewBox="0 0 120 112" role="img" aria-label="Robot Yuami">
    <ellipse className="lb-shadow" cx="60" cy="108" rx="30" ry="3.5"/>
    <g className="lb-body">
      <path className="lb-ant" d="M60 22V9"/><circle className="lb-ball" cx="60" cy="7" r="5"/>
      <rect className="lb-ear" x="7" y="43" width="10" height="24" rx="5"/><rect className="lb-ear" x="103" y="43" width="10" height="24" rx="5"/>
      <rect className="lb-head" x="14" y="21" width="92" height="76" rx="30"/>
      <rect className="lb-screen" x="23" y="31" width="74" height="56" rx="22"/>
      <g className="lb-face" style={{ transform: `translateX(${gaze}px)` }}>
        <g className="lb-eyes"><ellipse className="lb-eye" cx="45" cy="55" rx="6" ry="8"/><ellipse className="lb-eye" cx="75" cy="55" rx="6" ry="8"/></g>
        <path className="lb-happy" d="M38 58q7-10 14 0M68 58q7-10 14 0"/>
        <path className="lb-x" d="M40 49l10 10m0-10l-10 10M70 49l10 10m0-10l-10 10"/>
        <path className="lb-mouth" d="M52 72q8 6 16 0"/>
        <path className="lb-mouth-sad" d="M52 76q8-6 16 0"/>
      </g>
      <g className="lb-hand l"><circle cx="24" cy="100" r="10"/></g>
      <g className="lb-hand r"><circle cx="96" cy="100" r="10"/></g>
    </g>
  </svg>;
}
