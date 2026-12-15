'use client';
import type { ReactNode } from 'react';
import { Copy } from 'lucide-react';

// Renderer markdown ringan untuk balasan AI: **tebal**, `kode`, blok kode, daftar, judul. Tanpa dangerouslySetInnerHTML.
function inline(text: string, k: string): ReactNode[] {
  const out: ReactNode[] = []; const re = /(`[^`\n]+`|\*\*[^*\n]+\*\*)/g; let last = 0; let m: RegExpExecArray | null; let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const t = m[0];
    out.push(t[0] === '`' ? <code key={`${k}c${i++}`}>{t.slice(1, -1)}</code> : <strong key={`${k}b${i++}`}>{t.slice(2, -2)}</strong>);
    last = m.index + t.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

function textBlock(src: string, key: string): ReactNode[] {
  const nodes: ReactNode[] = []; const lines = src.replace(/^\n+|\n+$/g, '').split('\n'); let i = 0; let n = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }
    const h = line.match(/^(#{1,3})\s+(.*)$/);
    if (h) { nodes.push(<p key={`${key}h${n++}`} className="md-h">{inline(h[2], `${key}h${n}`)}</p>); i++; continue; }
    if (/^\s*([-*•]|\d+[.)])\s+/.test(line)) {
      const ordered = /^\s*\d+[.)]\s+/.test(line); const items: string[] = [];
      while (i < lines.length && /^\s*([-*•]|\d+[.)])\s+/.test(lines[i])) { items.push(lines[i].replace(/^\s*([-*•]|\d+[.)])\s+/, '')); i++; }
      const li = items.map((t, j) => <li key={j}>{inline(t, `${key}l${n}${j}`)}</li>);
      nodes.push(ordered ? <ol key={`${key}o${n++}`}>{li}</ol> : <ul key={`${key}u${n++}`}>{li}</ul>); continue;
    }
    const para: string[] = [];
    while (i < lines.length && lines[i].trim() && !/^(#{1,3})\s+/.test(lines[i]) && !/^\s*([-*•]|\d+[.)])\s+/.test(lines[i])) para.push(lines[i++]);
    nodes.push(<p key={`${key}p${n++}`}>{para.flatMap((t, j) => j ? [<br key={`br${j}`}/>, ...inline(t, `${key}p${n}${j}`)] : inline(t, `${key}p${n}${j}`))}</p>);
  }
  return nodes;
}

export default function Markdown({ text, onCopy }: { text: string; onCopy?: (s: string) => void }) {
  const parts = text.split('```');
  return <div className="md">{parts.map((part, idx) => {
    if (idx % 2 === 0) return <div key={idx}>{textBlock(part, `t${idx}`)}</div>;
    const nl = part.indexOf('\n'); const lang = nl > -1 && nl < 20 ? part.slice(0, nl).trim() : ''; const code = (lang || nl === 0 ? part.slice(nl + 1) : part).replace(/\n$/, '');
    return <figure key={idx} className="md-code"><figcaption><span>{lang || 'kode'}</span>{onCopy && <button type="button" aria-label="Salin kode" onClick={() => onCopy(code)}><Copy size={14}/>Salin</button>}</figcaption><pre><code>{code}</code></pre></figure>;
  })}</div>;
}
