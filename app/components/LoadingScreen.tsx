'use client';
import { useEffect, useState } from 'react';
import { Check, ChevronRight } from 'lucide-react';
import LoginBot from './LoginBot';

const lines = ['Hai, saya Yuami.', 'Ruang kreatif dan asisten cerdasmu.', 'Ngobrol, atur hari, dengarkan musik, tonton video. Semua di satu tempat.'];
const themes: [string, string, string][] = [['default', 'Terang', 'Bersih dan lega'], ['dark', 'Gelap', 'Nyaman di malam hari'], ['glass', 'Kaca', 'Lembut dan tembus pandang']];
const models: [string, string][] = [['arlen:kimi-k3', 'kimi-k3'], ['arlen:gpt-6-luna-free', 'gpt-6-luna-free'], ['arlen:gemini-3.8-flash', 'gemini-3.8-flash'], ['groq', 'GPT-OSS 20B'], ['glm', 'GLM Flash'], ['mistral', 'Mistral Medium'], ['deepseek', 'DeepSeek Flash'], ['savant', 'SubQ Savant'], ['freeai', 'Free AI']];

export default function LoadingScreen() {
  const [step, setStep] = useState(0);
  const [theme, setTheme] = useState('glass');
  const [model, setModel] = useState('groq');
  const [gone, setGone] = useState(false);
  const [leaving, setLeaving] = useState(false);
  useEffect(() => { try { if (localStorage.getItem('yuami_setup')) setGone(true); } catch {} }, []);
  if (gone) return null;
  const send = (detail: object) => window.dispatchEvent(new CustomEvent('yuami:setup', { detail }));
  function finish() { try { localStorage.setItem('yuami_setup', '1'); } catch {} setLeaving(true); window.setTimeout(() => setGone(true), 600); }
  return <div className={`ob theme-${theme} ${leaving ? 'leave' : ''}`} role="dialog" aria-label="Pengenalan Yuami">
    <div className="ob-body" key={step}>
      {step === 0 && <>
        <div className="ob-bot"><LoginBot mode="success"/></div>
        <h1 className="ob-title">{lines[0]}</h1>
        <p className="ob-p">{lines[1]}</p><p className="ob-p dim">{lines[2]}</p>
      </>}
      {step === 1 && <>
        <h1 className="ob-title">Mau tampilan apa?</h1><p className="ob-p dim">Bisa diganti kapan saja di tab Profil.</p>
        <div className="ob-list">{themes.map(([id, name, sub]) => <button key={id} className={theme === id ? `ob-opt on t-${id}` : `ob-opt t-${id}`} onClick={() => { setTheme(id); send({ theme: id }); }}>
          <i className="ob-swatch"/><span><strong>{name}</strong><small>{sub}</small></span>{theme === id && <Check size={20}/>}</button>)}</div>
      </>}
      {step === 2 && <>
        <h1 className="ob-title">Pilih model AI</h1><p className="ob-p dim">Model menentukan gaya dan kecepatan jawaban.</p>
        <div className="ob-list">{models.map(([id, name]) => <button key={id} className={model === id ? 'ob-opt on' : 'ob-opt'} onClick={() => { setModel(id); send({ theme, provider: id }); }}><span><strong>{name}</strong></span>{model === id && <Check size={20}/>}</button>)}</div>
      </>}
      {step === 3 && <>
        <h1 className="ob-title">Siap dipakai</h1>
        <p className="ob-p">Di tab Chat, ketuk tombol + di samping kolom pesan lalu pilih “Pilih model”. Foto profil dan prompt kustom bisa kamu atur di tab Profil.</p>
      </>}
    </div>
    <div className="ob-foot">
      <div className="ob-dots" aria-hidden="true">{[0, 1, 2, 3].map(i => <i key={i} className={i === step ? 'on' : ''}/>)}</div>
      <button className="btn primary big" onClick={() => step < 3 ? setStep(step + 1) : finish()}>{step === 3 ? 'Mulai' : 'Lanjut'}{step < 3 ? <ChevronRight size={20}/> : <Check size={20}/>}</button>
    </div>
  </div>;
}
