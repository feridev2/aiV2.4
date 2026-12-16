'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, ChangeEvent, FormEvent, MouseEvent, PointerEvent } from 'react';
import {
  Search, MessageCircle, CalendarDays, Music2, UserRound, Plus, Send, Copy, Trash2, X, Check, ChevronRight, ChevronDown,
  Lightbulb, Bot, Zap, Gauge, Youtube, Menu, SquarePen, ArrowLeft, RefreshCw, LogOut, Eye, EyeOff, Lock, Camera, Palette, Sun, Moon, Droplets,
  GraduationCap, Code2, Bookmark, Sparkles, ExternalLink, Pencil, KeyRound, Cpu, BarChart3, Info, Download,
} from 'lucide-react';
import type { Account, Auth, AuthMode, Chat, CustomPrompt, Message, MusicMode, ProviderId, Profile, Stage, Tab, Theme, Track, WebResult } from '../lib/types';
import { extractColor, formatTime, getTitle, hashPassword, makeId, newCaptcha, readAccounts, toHex, weekKey } from '../lib/utils';
import { useFeed } from '../lib/useFeed';
import { PROVIDERS } from '../lib/models';
import Mascot from './components/Mascot';
import Avatar from './components/Avatar';
import AvatarCropper from './components/AvatarCropper';
import LoginBot from './components/LoginBot';
import type { LoginBotMode } from './components/LoginBot';
import Markdown from './components/Markdown';
import MusicView from './components/MusicView';
import YouTubeView from './components/YouTubeView';
import VideoExtras from './components/VideoExtras';
import VideoControls from './components/VideoControls';
import { MiniPlayer, FullPlayer } from './components/Players';
import Attach from './components/Attach';
import type { Attachment } from './components/Attach';
import { Clock, Voice, VideoCover, Shorts } from './components/Extras';

const APP_VERSION = '2.4.2';
const BLANK = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='90'%3E%3Crect width='160' height='90' fill='%23c9d8ee'/%3E%3C/svg%3E";
const DEMO: Track[] = [1, 2, 3, 4, 5, 6, 7, 8].map(n => ({ id: `demo-${n}`, title: `Contoh judul ${n}`, artist: 'Nama channel', thumbnail: BLANK, duration: 210 }));
const ROLES = ['Pelajar', 'Pekerja', 'Kreator', 'Lainnya'];
const USES = ['Ngobrol', 'Perencanaan', 'Musik', 'Video', 'Belajar'];
const WEEKLY_LIMIT = 100;
const TABS: Tab[] = ['Chat', 'Today', 'Music', 'Profile'];
const TAB_LABEL: Record<Tab, string> = { Chat: 'Chat', Today: 'Hari ini', Music: 'Media', Profile: 'Profil' };
const PROMPT_MAX = 1000;
const PROMPT_PRESETS: [string, string][] = [
  ['Santai & singkat', 'Jawab dengan gaya santai, singkat, dan langsung ke inti. Pakai bahasa sehari-hari.'],
  ['Guru yang sabar', 'Jelaskan seperti guru yang sabar: pakai contoh sederhana, langkah demi langkah, lalu cek pemahamanku dengan satu pertanyaan.'],
  ['Programmer', 'Bantu soal koding. Beri kode yang bisa langsung dijalankan, jelaskan singkat, dan sebutkan kemungkinan error.'],
  ['Rapi & terstruktur', 'Susun jawaban dengan poin-poin ringkas dan judul pendek bila perlu. Hindari basa-basi.'],
];
const starters = [
  { icon: CalendarDays, title: 'Buat rencana yang pas untuk harimu', desc: 'Atur prioritas dan waktumu.' },
  { icon: Lightbulb, title: 'Jelaskan sesuatu dengan kata sederhana', desc: 'Jawaban jelas tanpa istilah rumit.' },
  { icon: Bookmark, title: 'Ubah hari ini jadi catatan harian', desc: 'Simpan hal kecil yang ingin kamu ingat.' },
  { icon: Code2, title: 'Bantu aku memikirkan proyek baru', desc: 'Cari ide dan tempat untuk mulai.' },
];
const THEMES: { id: Theme; name: string; sub: string; icon: typeof Sun }[] = [
  { id: 'default', name: 'Terang', sub: 'Bersih dan lega', icon: Sun },
  { id: 'dark', name: 'Gelap', sub: 'Nyaman di malam hari', icon: Moon },
  { id: 'glass', name: 'Kaca', sub: 'Lembut, tembus pandang', icon: Droplets },
];

function groupChats(list: Chat[]) {
  const day = 86400000; const start = new Date(); start.setHours(0, 0, 0, 0); const t0 = start.getTime();
  const defs: [string, (u: number) => boolean][] = [['Hari ini', u => u >= t0], ['Kemarin', u => u >= t0 - day && u < t0], ['7 hari terakhir', u => u >= t0 - 7 * day && u < t0 - day], ['Lebih lama', u => u < t0 - 7 * day]];
  const sorted = [...list].sort((a, b) => b.updated - a.updated);
  return defs.map(([label, f]) => ({ label, items: sorted.filter(c => f(c.updated)) })).filter(g => g.items.length);
}

export default function Home() {
  const [tab, setTab] = useState<Tab>('Chat');
  const [chats, setChats] = useState<Chat[]>([]);
  const [activeId, setActiveId] = useState('');
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [modelPickerOpen, setModelPickerOpen] = useState(false);
  const [chatControlsVisible, setChatControlsVisible] = useState(true);
  const [notice, setNotice] = useState('');
  const [extraModels, setExtraModels] = useState<string[]>([]);
  const providers = useMemo(() => {
    const taken = new Set(PROVIDERS.map(p => p.name));
    return [...PROVIDERS, ...extraModels.map(m => ({ id: `e:${m}`, name: taken.has(m) ? `${m} v2` : m, model: '' }))];
  }, [extraModels]);
  const [provider, setProvider] = useState<ProviderId>('groq');
  const [usage, setUsage] = useState({ week: weekKey(), count: 0 });
  const [hydrated, setHydrated] = useState(false);
  const [now, setNow] = useState(new Date());
  const [theme, setTheme] = useState<Theme>('glass');
  // media
  const [musicMode, setMusicMode] = useState<MusicMode>('music');
  const musicFeed = useFeed(false);
  const videoFeed = useFeed(true);
  const [shortsList, setShortsList] = useState<Track[]>([]);
  const [shorts, setShorts] = useState<{ open: boolean; start: number }>({ open: false, start: 0 });
  const shortsTried = useRef(false);
  const [queue, setQueue] = useState<Track[]>([]);
  const [currentTrack, setCurrentTrack] = useState<Track | null>(null);
  const [playing, setPlaying] = useState(false);
  const [miniVisible, setMiniVisible] = useState(true);
  const [elapsed, setElapsed] = useState(0);
  const [playerOpen, setPlayerOpen] = useState(false);
  const [playMode, setPlayMode] = useState<'audio' | 'video'>('audio');
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState(false);
  const [liked, setLiked] = useState<string[]>([]);
  const [trackColor, setTrackColor] = useState('34,160,100');
  // today search
  const [googleQuery, setGoogleQuery] = useState('');
  const [googleResults, setGoogleResults] = useState<WebResult[]>([]);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [googleError, setGoogleError] = useState('');
  const [googleProvider, setGoogleProvider] = useState('');
  const [googleSearched, setGoogleSearched] = useState(false);
  const [frameUrl, setFrameUrl] = useState('');
  // auth
  const [stage, setStage] = useState<Stage>('boot');
  const [auth, setAuth] = useState<Auth | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [avatar, setAvatar] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState('');
  const [cap, setCap] = useState({ a: 0, b: 0 });
  const [capAns, setCapAns] = useState('');
  const [loginUser, setLoginUser] = useState('');
  const [loginPass, setLoginPass] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [authMode, setAuthMode] = useState<AuthMode>('in');
  const [loginError, setLoginError] = useState('');
  const [focusField, setFocusField] = useState<'' | 'user' | 'pass' | 'cap'>('');
  const [botFlash, setBotFlash] = useState<'' | 'error' | 'success'>('');
  const [pName, setPName] = useState('');
  const [pAge, setPAge] = useState('');
  const [pRole, setPRole] = useState('');
  const [pUses, setPUses] = useState<string[]>([]);
  const [pAvatar, setPAvatar] = useState<string | null>(null);
  const [profileError, setProfileError] = useState('');
  // profile page
  const [profOpen, setProfOpen] = useState<'' | 'profile' | 'password'>('');
  const [eName, setEName] = useState('');
  const [eAge, setEAge] = useState('');
  const [eRole, setERole] = useState('');
  const [eUses, setEUses] = useState<string[]>([]);
  const [oldPass, setOldPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [newPass2, setNewPass2] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [passBusy, setPassBusy] = useState(false);
  const [customPrompt, setCustomPrompt] = useState<CustomPrompt>({ text: '', on: false });
  const [promptDraft, setPromptDraft] = useState('');
  const [cropFile, setCropFile] = useState<File | null>(null);
  const [dialog, setDialog] = useState<{ title: string; text: string; yes: string; run: () => void } | null>(null);
  const [attach, setAttach] = useState<Attachment | null>(null);
  // nav bubble
  const [navDragX, setNavDragX] = useState<number | null>(null);
  const navRef = useRef<HTMLElement>(null);
  const navPress = useRef<{ x: number; id: number; timer: number; dragging: boolean } | null>(null);
  const navSuppress = useRef(false);
  const cropTarget = useRef<'setup' | 'profile'>('profile');
  const fileRef = useRef<HTMLInputElement>(null);
  const endedRef = useRef('');
  const latest = useRef({ end: () => {}, setPlay: (_on: boolean) => {}, step: (_d: number) => {} });
  const endRef = useRef<HTMLDivElement>(null);
  const musicFrame = useRef<HTMLIFrameElement>(null);

  const activeChat = chats.find(c => c.id === activeId);
  const messages = activeChat?.messages || [];
  const remaining = Math.max(0, WEEKLY_LIMIT - usage.count);
  const limitReached = remaining === 0;
  const greeting = now.getHours() < 11 ? 'Selamat pagi' : now.getHours() < 15 ? 'Selamat siang' : now.getHours() < 18 ? 'Selamat sore' : 'Selamat malam';
  const filteredChats = useMemo(() => chats.filter(c => c.title.toLowerCase().includes(search.toLowerCase())), [chats, search]);
  const providerName = providers.find(p => p.id === provider)?.name || '';
  const musicDemo = musicFeed.tracks.length === 0 && musicFeed.error.includes('_API_KEY');
  const videoDemo = videoFeed.tracks.length === 0 && videoFeed.error.includes('_API_KEY');
  const musicTracks = musicDemo ? DEMO : musicFeed.tracks;
  const videoTracks = videoDemo ? DEMO : videoFeed.tracks;

  /* ---------- load & persist ---------- */
  useEffect(() => {
    try {
      const c = JSON.parse(localStorage.getItem('feri_chats') || '[]') as Chat[];
      const savedUsage = JSON.parse(localStorage.getItem('feri_usage') || 'null') as { week: string; count: number } | null;
      setChats(c.filter(x => x.messages.length)); setActiveId('');
      const savedProvider = localStorage.getItem('feri_provider') as ProviderId | null;
      if (savedProvider && (savedProvider.startsWith('e:') || PROVIDERS.some(p => p.id === savedProvider))) setProvider(savedProvider);
      if (savedUsage?.week === weekKey()) setUsage(savedUsage);
      const savedTheme = localStorage.getItem('feri_theme_v2'); if (savedTheme === 'glass' || savedTheme === 'default' || savedTheme === 'dark') setTheme(savedTheme);
      const mode = localStorage.getItem('yuami_media_mode'); if (mode === 'music' || mode === 'video') setMusicMode(mode);
      setLiked(JSON.parse(localStorage.getItem('yuami_liked') || '[]') as string[]);
    } catch { /* ignore invalid local data */ }
    setHydrated(true);
    fetch('/api/models').then(r => r.json()).then(d => setExtraModels(Array.isArray(d.models) ? d.models : [])).catch(() => { /* optional */ });
  }, []);
  function loadAccountData(sub: string) {
    try { setAvatar(localStorage.getItem(`feri_avatar_${sub}`) || null); } catch { setAvatar(null); }
    try {
      const p = JSON.parse(localStorage.getItem(`feri_prompt_${sub}`) || 'null') as CustomPrompt | null;
      const next = p && typeof p.text === 'string' ? { text: p.text, on: !!p.on } : { text: '', on: false };
      setCustomPrompt(next); setPromptDraft(next.text);
    } catch { setCustomPrompt({ text: '', on: false }); setPromptDraft(''); }
  }
  useEffect(() => {
    setCap(newCaptcha());
    try {
      const key = localStorage.getItem('feri_session') || '';
      const acc = readAccounts()[key];
      if (key && acc) {
        setAuth({ sub: key, name: acc.name }); loadAccountData(key);
        const saved = JSON.parse(localStorage.getItem(`feri_profile_${key}`) || 'null') as Profile | null;
        if (saved) { setProfile(saved); setStage('app'); } else { setPName(acc.name); setStage('profile'); }
        return;
      }
    } catch { /* ignore */ }
    setStage('login');
  }, []);
  useEffect(() => { if (!profile) return; setEName(profile.name); setEAge(String(profile.age)); setERole(profile.role); setEUses(profile.interests); }, [profile]);
  useEffect(() => { if (hydrated) localStorage.setItem('feri_chats', JSON.stringify(chats)); }, [chats, hydrated]);
  useEffect(() => { if (hydrated) localStorage.setItem('feri_provider', provider); }, [provider, hydrated]);
  useEffect(() => { if (hydrated) localStorage.setItem('feri_usage', JSON.stringify(usage)); }, [usage, hydrated]);
  useEffect(() => { if (hydrated) localStorage.setItem('feri_theme_v2', theme); }, [theme, hydrated]);
  useEffect(() => { if (hydrated) localStorage.setItem('yuami_media_mode', musicMode); }, [musicMode, hydrated]);
  useEffect(() => { if (hydrated) localStorage.setItem('yuami_liked', JSON.stringify(liked.slice(-500))); }, [liked, hydrated]);
  useEffect(() => {
    if (!currentTrack) return; let alive = true;
    extractColor(currentTrack.thumbnail, currentTrack.id).then(c => { if (alive) setTrackColor(c); });
    return () => { alive = false; };
  }, [currentTrack]);
  useEffect(() => { const timer = window.setInterval(() => setNow(new Date()), 1000); return () => window.clearInterval(timer); }, []);
  useEffect(() => {
    let previous = window.scrollY;
    const onScroll = () => { const current = window.scrollY; if (current < 18 || current < previous - 3) setChatControlsVisible(true); else if (current > previous + 3) setChatControlsVisible(false); previous = current; };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, busy, tab]);

  /* ---------- media feeds ---------- */
  useEffect(() => {
    if (tab !== 'Music' || stage !== 'app') return;
    if (musicMode === 'music') { if (!musicFeed.loaded && !musicFeed.busy) musicFeed.load(); return; }
    if (!videoFeed.loaded && !videoFeed.busy) videoFeed.load();
    if (!shortsTried.current) {
      shortsTried.current = true;
      fetch('/api/music?video=1&shorts=1&q=%23shorts').then(r => r.json()).then(d => setShortsList(d.tracks || [])).catch(() => { /* shelf is optional */ });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, musicMode, stage, musicFeed.loaded, videoFeed.loaded]);

  /* ---------- playback ---------- */
  useEffect(() => {
    if (!currentTrack || !playing) return;
    const timer = window.setInterval(() => setElapsed(v => (v + 1 >= currentTrack.duration ? currentTrack.duration : v + 1)), 1000);
    return () => window.clearInterval(timer);
  }, [currentTrack, playing]);
  useEffect(() => {
    if (currentTrack && musicFrame.current) {
      musicFrame.current.src = currentTrack.id.startsWith('demo-') ? 'about:blank' : `https://www.youtube-nocookie.com/embed/${currentTrack.id}?autoplay=1&controls=0&disablekb=1&modestbranding=1&rel=0&playsinline=1&enablejsapi=1&origin=${encodeURIComponent(window.location.origin)}`;
      endedRef.current = ''; setPlaying(!currentTrack.id.startsWith('demo-')); setElapsed(0);
    }
  }, [currentTrack]);
  useEffect(() => { if (currentTrack && playing && currentTrack.duration > 0 && elapsed >= currentTrack.duration) latest.current.end(); }, [elapsed, playing, currentTrack]);
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (!String(e.origin).includes('youtube')) return;
      let d: { event?: string; info?: { currentTime?: number; playerState?: number } | number } | null = null;
      try { d = typeof e.data === 'string' ? JSON.parse(e.data) : e.data; } catch { return; }
      if (!d) return;
      const state = d.event === 'onStateChange' && typeof d.info === 'number' ? d.info : d.event === 'infoDelivery' && typeof d.info === 'object' ? d.info?.playerState : undefined;
      if (d.event === 'infoDelivery' && typeof d.info === 'object' && typeof d.info?.currentTime === 'number') setElapsed(Math.floor(d.info.currentTime));
      if (state === 0) latest.current.end(); else if (state === 1) setPlaying(true); else if (state === 2) setPlaying(false);
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);
  useEffect(() => {
    if (!currentTrack || !('mediaSession' in navigator)) return;
    const ms = navigator.mediaSession;
    try {
      ms.metadata = new MediaMetadata({ title: currentTrack.title, artist: currentTrack.artist, artwork: currentTrack.thumbnail ? [{ src: currentTrack.thumbnail }] : [] });
      ms.setActionHandler('play', () => latest.current.setPlay(true));
      ms.setActionHandler('pause', () => latest.current.setPlay(false));
      ms.setActionHandler('previoustrack', () => latest.current.step(-1));
      ms.setActionHandler('nexttrack', () => latest.current.step(1));
    } catch { /* media session not fully supported */ }
  }, [currentTrack]);
  useEffect(() => { if ('mediaSession' in navigator) navigator.mediaSession.playbackState = currentTrack ? (playing ? 'playing' : 'paused') : 'none'; }, [playing, currentTrack]);
  // Layar penuh: dipasang lagi di setiap ketukan, karena pemilih file/foto/video bisa mengeluarkan browser dari layar penuh.
  useEffect(() => {
    const goFullscreen = () => {
      const el = document.documentElement;
      if (document.fullscreenElement || window.matchMedia('(display-mode: fullscreen)').matches || !el.requestFullscreen) return;
      el.requestFullscreen({ navigationUI: 'hide' }).catch(() => { /* fullscreen blocked */ });
    };
    window.addEventListener('pointerup', goFullscreen);
    window.addEventListener('keydown', goFullscreen);
    return () => { window.removeEventListener('pointerup', goFullscreen); window.removeEventListener('keydown', goFullscreen); };
  }, []);
  useEffect(() => {
    const on = (e: Event) => { const d = (e as CustomEvent).detail; if (d.theme) setTheme(d.theme); if (d.provider) setProvider(d.provider); };
    window.addEventListener('yuami:setup', on); return () => window.removeEventListener('yuami:setup', on);
  }, []);
  // Warna bilah status mengikuti tema / mode media.
  const mediaDark = tab === 'Music' && musicMode === 'music';
  useEffect(() => {
    const color = mediaDark || theme === 'dark' ? '#0b0d14' : theme === 'glass' ? '#e3ebf8' : '#f5f7fa';
    let meta = document.querySelector('meta[name="theme-color"]') as HTMLMetaElement | null;
    if (!meta) { meta = document.createElement('meta'); meta.name = 'theme-color'; document.head.appendChild(meta); }
    meta.content = color;
  }, [theme, mediaDark]);

  /* ---------- helpers ---------- */
  function toast(s: string) { setNotice(s); window.setTimeout(() => setNotice(''), 2300); }
  async function copyText(text: string) {
    try { await navigator.clipboard.writeText(text); toast('Disalin'); }
    catch { toast('Browser ini tidak mendukung salin'); }
  }
  function newChat() { setActiveId(''); setTab('Chat'); setInput(''); setDrawerOpen(false); setSearch(''); }
  function openChat(id: string) { setActiveId(id); setTab('Chat'); setDrawerOpen(false); setSearch(''); }
  function deleteChat(c: Chat) {
    setDialog({ title: 'Hapus percakapan?', text: `“${c.title}” akan dihapus dari perangkat.`, yes: 'Hapus', run: () => { setChats(prev => prev.filter(x => x.id !== c.id)); if (activeId === c.id) setActiveId(''); setDialog(null); } });
  }
  async function sendMessage(text = input) {
    const value = text.trim(); if (!value || busy) return;
    if (limitReached) { toast('Batas chat mingguan habis'); switchTab('Profile'); return; }
    setTab('Chat');
    let id = activeId;
    if (!id || !chats.some(c => c.id === id)) {
      const c: Chat = { id: makeId(), title: 'Percakapan baru', updated: Date.now(), messages: [] };
      setChats(prev => [c, ...prev]); id = c.id; setActiveId(id);
    }
    const userMsg: Message = { role: 'user', content: value, id: makeId() };
    const assistantMsg: Message = { role: 'assistant', content: '', id: makeId() };
    const existing = chats.find(c => c.id === id)?.messages || [];
    const next = [...existing, userMsg, assistantMsg];
    setChats(prev => {
      const found = prev.some(c => c.id === id);
      const updated = { id, title: getTitle(next), updated: Date.now(), messages: next };
      return found ? prev.map(c => c.id === id ? updated : c) : [updated, ...prev];
    });
    const sentAttach = attach;
    setInput(''); setAttach(null); setBusy(true);
    setUsage(prev => ({ week: weekKey(), count: (prev.week === weekKey() ? prev.count : 0) + 1 }));
    try {
      const response = await fetch('/api/chat', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider, image: sentAttach?.image, system: customPrompt.on ? customPrompt.text : '',
          messages: [...existing, userMsg].map(m => ({ role: m.role, content: m.id === userMsg.id && sentAttach?.text ? `${m.content}\n\nIsi file ${sentAttach.name}:\n${sentAttach.text}` : m.content })),
        }),
      });
      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.error || `Permintaan gagal (${response.status})`);
      }
      if (!response.body) throw new Error('Respons ini tidak mendukung streaming.');
      const reader = response.body.getReader(); const decoder = new TextDecoder(); let buffer = '';
      while (true) {
        const { value: chunk, done } = await reader.read(); if (done) break;
        buffer += decoder.decode(chunk, { stream: true });
        const lines = buffer.split('\n'); buffer = lines.pop() || '';
        for (const line of lines) {
          if (!line.startsWith('data:')) continue;
          const payload = line.slice(5).trim(); if (!payload || payload === '[DONE]') continue;
          try {
            const json = JSON.parse(payload); const delta = json.choices?.[0]?.delta?.content;
            if (typeof delta === 'string') setChats(prev => prev.map(c => c.id === id ? { ...c, messages: c.messages.map(m => m.id === assistantMsg.id ? { ...m, content: m.content + delta } : m), updated: Date.now() } : c));
          } catch { /* ignore non-JSON SSE lines */ }
        }
      }
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Terjadi kesalahan.';
      setChats(prev => prev.map(c => c.id === id ? { ...c, messages: c.messages.map(m => m.id === assistantMsg.id ? { ...m, content: m.content || `Maaf, permintaan itu belum berhasil.\n\n${message}` } : m) } : c));
    } finally { setBusy(false); }
  }
  async function searchGoogle() {
    const q = googleQuery.trim(); if (!q || googleBusy) return;
    setGoogleBusy(true); setGoogleError(''); setGoogleSearched(true);
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Pencarian gagal.');
      setGoogleResults(data.results || []); setGoogleProvider(data.provider || '');
    } catch (err) { setGoogleResults([]); setGoogleError(err instanceof Error ? err.message : 'Belum bisa mencari sekarang.'); }
    finally { setGoogleBusy(false); }
  }
  function clearGoogle() { setGoogleResults([]); setGoogleError(''); setGoogleSearched(false); setGoogleQuery(''); }

  /* ---------- player ---------- */
  function playTrack(track: Track, list: Track[], mode: 'audio' | 'video') {
    setQueue(list.length ? list : [track]); setPlayMode(mode); setCurrentTrack(track); setMiniVisible(true); setPlayerOpen(true);
  }
  function sendPlayerCommand(func: string, args: unknown[] = []) {
    musicFrame.current?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args }), '*');
  }
  function setPlay(on: boolean) { if (!currentTrack) return; sendPlayerCommand(on ? 'playVideo' : 'pauseVideo'); setPlaying(on); }
  function togglePlayback() { setPlay(!playing); }
  function seekFromBar(e: MouseEvent<HTMLDivElement>) {
    if (!currentTrack || !currentTrack.duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const sec = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)) * currentTrack.duration;
    sendPlayerCommand('seekTo', [sec, true]); setElapsed(Math.floor(sec));
  }
  function handleEnded() {
    if (!currentTrack || endedRef.current === currentTrack.id) return;
    endedRef.current = currentTrack.id;
    if (repeat) { endedRef.current = ''; setElapsed(0); sendPlayerCommand('seekTo', [0, true]); sendPlayerCommand('playVideo'); setPlaying(true); }
    else if (queue.length > 1) stepTrack(1);
    else setPlaying(false);
  }
  function stepTrack(direction: number) {
    if (!currentTrack || !queue.length) return;
    const index = queue.findIndex(t => t.id === currentTrack.id);
    let next = queue[(index + direction + queue.length) % queue.length];
    if (shuffle && queue.length > 1) { do { next = queue[Math.floor(Math.random() * queue.length)]; } while (next.id === currentTrack.id); }
    setCurrentTrack(next); setMiniVisible(true);
  }
  function toggleLike() { if (!currentTrack) return; setLiked(prev => prev.includes(currentTrack.id) ? prev.filter(x => x !== currentTrack.id) : [...prev, currentTrack.id]); }
  latest.current = { end: handleEnded, setPlay, step: stepTrack };
  const nextTrack = (() => { if (!currentTrack || queue.length < 2) return undefined; const i = queue.findIndex(t => t.id === currentTrack.id); return queue[(i + 1) % queue.length]; })();

  /* ---------- auth ---------- */
  function refreshCaptcha() { setCap(newCaptcha()); setCapAns(''); }
  function flashBot(kind: 'error' | 'success') { setBotFlash(kind); window.setTimeout(() => setBotFlash(''), kind === 'error' ? 1100 : 1500); }
  function loginFail(msg: string) { setLoginError(msg); flashBot('error'); }
  function startApp() { flashBot('success'); setStage('entering'); window.setTimeout(() => setStage('app'), 1250); }
  async function submitAuth(e: FormEvent) {
    e.preventDefault(); if (authBusy) return;
    const username = loginUser.trim();
    if (!/^[A-Za-z0-9_]{3,20}$/.test(username)) { loginFail('Username 3–20 karakter: huruf, angka, dan underscore.'); return; }
    if (loginPass.length < 6) { loginFail('Password minimal 6 karakter.'); return; }
    if (Number(capAns.trim()) !== cap.a + cap.b || !capAns.trim()) { loginFail('Jawaban salah. Coba soal yang baru.'); refreshCaptcha(); return; }
    if (!window.crypto?.subtle) { loginFail('Browser ini butuh koneksi HTTPS untuk login.'); return; }
    setLoginError(''); setAuthBusy(authMode === 'in' ? 'Masuk…' : 'Membuat akun…');
    try {
      const key = username.toLowerCase(); const accounts = readAccounts();
      if (authMode === 'up') {
        if (accounts[key]) { loginFail('Username sudah dipakai di perangkat ini.'); setAuthBusy(''); refreshCaptcha(); return; }
        const salt = toHex(crypto.getRandomValues(new Uint8Array(16)));
        accounts[key] = { name: username, salt, hash: await hashPassword(loginPass, salt) } as Account;
        localStorage.setItem('feri_accounts', JSON.stringify(accounts));
      } else {
        const acc = accounts[key];
        if (!acc || (await hashPassword(loginPass, acc.salt)) !== acc.hash) { loginFail('Username atau password salah.'); setAuthBusy(''); refreshCaptcha(); return; }
      }
      try { localStorage.setItem('feri_session', key); } catch { /* ignore */ }
      setLoginPass(''); setShowPass(false); setAuthBusy(''); refreshCaptcha();
      setAuth({ sub: key, name: accounts[key].name }); loadAccountData(key);
      let saved: Profile | null = null;
      try { saved = JSON.parse(localStorage.getItem(`feri_profile_${key}`) || 'null') as Profile | null; } catch { /* ignore */ }
      if (saved) { setProfile(saved); startApp(); } else { setPName(accounts[key].name); flashBot('success'); window.setTimeout(() => setStage('profile'), 700); }
    } catch { loginFail('Gagal memproses login. Coba lagi.'); setAuthBusy(''); refreshCaptcha(); }
  }
  function saveProfile(e: FormEvent) {
    e.preventDefault(); const name = pName.trim(); const age = Number(pAge);
    if (!auth) { setProfileError('Silakan login dulu.'); return; }
    if (!name) { setProfileError('Isi namamu dulu.'); return; }
    if (!Number.isFinite(age) || age < 5 || age > 120) { setProfileError('Isi umur yang valid.'); return; }
    const next: Profile = { name: name.slice(0, 40), age: Math.round(age), role: pRole || 'Lainnya', interests: pUses };
    setProfile(next); setProfileError('');
    try {
      localStorage.setItem(`feri_profile_${auth.sub}`, JSON.stringify(next));
      if (pAvatar) { localStorage.setItem(`feri_avatar_${auth.sub}`, pAvatar); setAvatar(pAvatar); }
    } catch { /* ignore */ }
    startApp();
  }
  function saveProfileEdit(e: FormEvent) {
    e.preventDefault(); if (!auth) return;
    const name = eName.trim().slice(0, 40); const age = Number(eAge);
    if (!name) { toast('Nama tidak boleh kosong'); return; }
    if (!Number.isFinite(age) || age < 5 || age > 120) { toast('Umur tidak valid'); return; }
    const next: Profile = { name, age: Math.round(age), role: eRole || 'Lainnya', interests: eUses };
    try {
      localStorage.setItem(`feri_profile_${auth.sub}`, JSON.stringify(next));
      const accounts = readAccounts();
      if (accounts[auth.sub]) { accounts[auth.sub].name = name; localStorage.setItem('feri_accounts', JSON.stringify(accounts)); }
    } catch { /* ignore */ }
    setProfile(next); setAuth({ sub: auth.sub, name }); setProfOpen(''); toast('Profil disimpan');
  }
  async function changePassword(e: FormEvent) {
    e.preventDefault(); if (!auth || passBusy) return;
    if (newPass.length < 6) { toast('Password baru minimal 6 karakter'); return; }
    if (newPass !== newPass2) { toast('Konfirmasi password tidak sama'); return; }
    if (!window.crypto?.subtle) { toast('Butuh koneksi HTTPS'); return; }
    setPassBusy(true);
    try {
      const accounts = readAccounts(); const acc = accounts[auth.sub];
      if (!acc || (await hashPassword(oldPass, acc.salt)) !== acc.hash) { toast('Password lama salah'); return; }
      const salt = toHex(crypto.getRandomValues(new Uint8Array(16)));
      accounts[auth.sub] = { ...acc, salt, hash: await hashPassword(newPass, salt) };
      localStorage.setItem('feri_accounts', JSON.stringify(accounts));
      setOldPass(''); setNewPass(''); setNewPass2(''); setProfOpen(''); toast('Password diganti');
    } catch { toast('Gagal mengganti password'); }
    finally { setPassBusy(false); }
  }
  function logout() {
    try { localStorage.removeItem('feri_session'); } catch { /* ignore */ }
    setDialog(null); setAuth(null); setProfile(null); setAvatar(null); setTab('Chat'); setPlayerOpen(false);
    setPName(''); setPAge(''); setPRole(''); setPUses([]); setPAvatar(null); setLoginError(''); setLoginUser(''); setLoginPass(''); setCapAns(''); setProfileError('');
    setCustomPrompt({ text: '', on: false }); setPromptDraft('');
    setStage('login');
  }
  function clearCache() {
    setDialog({ title: 'Hapus cache?', text: 'Chat, foto, dan batas pemakaianmu tetap aman.', yes: 'Hapus', run: async () => {
      setDialog(null);
      try { if ('caches' in window) { const keys = await caches.keys(); await Promise.all(keys.map(k => caches.delete(k))); } sessionStorage.clear(); } catch { /* ignore cache errors */ }
      toast('Cache dihapus');
    } });
  }

  /* ---------- photo & prompt ---------- */
  function pickPhoto(target: 'setup' | 'profile') { cropTarget.current = target; fileRef.current?.click(); }
  function onPhotoPicked(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]; e.target.value = ''; if (!f) return;
    if (!f.type.startsWith('image/')) { toast('Pilih file gambar'); return; }
    if (f.size > 15 * 1024 * 1024) { toast('Foto terlalu besar (maks. 15 MB)'); return; }
    setCropFile(f);
  }
  function onPhotoSaved(dataUrl: string) {
    setCropFile(null);
    if (cropTarget.current === 'setup') { setPAvatar(dataUrl); return; }
    if (!auth) return;
    try { localStorage.setItem(`feri_avatar_${auth.sub}`, dataUrl); setAvatar(dataUrl); toast('Foto profil diperbarui'); }
    catch { toast('Penyimpanan penuh, foto tidak tersimpan'); }
  }
  function removePhoto() { if (!auth) return; try { localStorage.removeItem(`feri_avatar_${auth.sub}`); } catch { /* ignore */ } setAvatar(null); toast('Foto dihapus'); }
  function savePrompt(next: CustomPrompt) {
    if (!auth) return; setCustomPrompt(next);
    try { localStorage.setItem(`feri_prompt_${auth.sub}`, JSON.stringify(next)); } catch { /* ignore */ }
  }

  /* ---------- nav bubble ---------- */
  function navIndexAt(clientX: number) {
    const rect = navRef.current?.getBoundingClientRect(); if (!rect) return 0;
    return Math.max(0, Math.min(3, Math.floor(((clientX - rect.left - 6) / (rect.width - 12)) * 4)));
  }
  function navDragTo(clientX: number) {
    const rect = navRef.current?.getBoundingClientRect(); if (!rect) return;
    const w = (rect.width - 12) / 4; setNavDragX(Math.max(0, Math.min(rect.width - 12 - w, clientX - rect.left - 6 - w / 2)));
  }
  function navPointerDown(e: PointerEvent<HTMLElement>) {
    const startX = e.clientX; const id = e.pointerId; const el = e.currentTarget;
    const timer = window.setTimeout(() => { if (!navPress.current) return; navPress.current.dragging = true; try { el.setPointerCapture(id); } catch { /* ignore */ } navDragTo(startX); }, 220);
    navPress.current = { x: startX, id, timer, dragging: false };
  }
  function navPointerMove(e: PointerEvent<HTMLElement>) {
    const press = navPress.current; if (!press) return;
    if (!press.dragging && Math.abs(e.clientX - press.x) > 8) { window.clearTimeout(press.timer); press.dragging = true; try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* ignore */ } }
    if (press.dragging) navDragTo(e.clientX);
  }
  function navPointerEnd(e: PointerEvent<HTMLElement>, cancelled = false) {
    const press = navPress.current; if (!press) return;
    window.clearTimeout(press.timer); navPress.current = null;
    if (press.dragging) {
      navSuppress.current = true; window.setTimeout(() => { navSuppress.current = false; }, 80);
      if (!cancelled) switchTab(TABS[navIndexAt(e.clientX)]);
    }
    setNavDragX(null);
  }
  function switchTab(next: Tab) { setTab(next); setSearchOpen(false); setModelPickerOpen(false); setPlayerOpen(false); window.scrollTo({ top: 0 }); }

  const navIndex = TABS.indexOf(tab);
  const navRect = navDragX !== null ? navRef.current?.getBoundingClientRect() : undefined;
  const navTarget = navDragX !== null && navRect ? navIndexAt(navRect.left + 6 + navDragX + (navRect.width - 12) / 8) : -1;
  const userName = profile?.name.trim().split(' ')[0] || 'teman';
  const displayName = profile?.name || auth?.name || 'Yuami';
  const miniOn = !!currentTrack && miniVisible && !playerOpen;
  const modeClass = tab === 'Music' ? (musicMode === 'music' ? 'mode-music' : 'mode-video') : '';
  const botMode: LoginBotMode = botFlash || (focusField === 'pass' ? (showPass ? 'peek' : 'pass') : focusField === 'user' ? 'user' : 'idle');
  const lookX = Math.max(-1, Math.min(1, (loginUser.length / 10) - 1));
  const unlockedTabs = stage === 'app';

  return <main className={`app theme-${theme} ${modeClass} ${miniOn ? 'has-mini' : ''} ${tab === 'Music' && musicMode === 'music' && currentTrack ? 'tinted' : ''}`} style={{ '--mc': trackColor } as CSSProperties} onContextMenu={e => e.preventDefault()}>
    <input ref={fileRef} type="file" accept="image/*" hidden onChange={onPhotoPicked}/>

    {/* ===== Masuk / Daftar / Profil awal ===== */}
    {stage !== 'app' && <div className={stage === 'entering' ? 'auth leaving' : 'auth'}>
      <div className="auth-orbits" aria-hidden="true"><i/><i/><i/><b/><b/><b/></div>
      {stage === 'login' && <form className="auth-card" onSubmit={submitAuth}>
        <div className="auth-bot rise" style={{ ['--d' as string]: '.05s' }}><LoginBot mode={botMode} look={focusField === 'user' ? lookX : 0}/></div>
        <h1 className="rise" style={{ ['--d' as string]: '.18s' }}>{authMode === 'in' ? 'Selamat datang kembali' : 'Buat akunmu'}</h1>
        <p className="rise" style={{ ['--d' as string]: '.24s' }}>{authMode === 'in' ? 'Masuk dengan username dan password.' : 'Pilih username dan password untuk mulai.'}</p>
        <div className="auth-switch rise" style={{ ['--d' as string]: '.3s' }} role="tablist">
          <i style={{ transform: authMode === 'up' ? 'translateX(100%)' : 'none' }}/>
          <button type="button" role="tab" aria-selected={authMode === 'in'} onClick={() => { setAuthMode('in'); setLoginError(''); refreshCaptcha(); }}>Masuk</button>
          <button type="button" role="tab" aria-selected={authMode === 'up'} onClick={() => { setAuthMode('up'); setLoginError(''); refreshCaptcha(); }}>Daftar</button>
        </div>
        {authBusy ? <div className="auth-busy"><RefreshCw size={22} className="spin"/><span>{authBusy}</span></div> : <>
          <label className="auth-field rise" style={{ ['--d' as string]: '.36s' }}><UserRound size={18}/><input value={loginUser} onChange={e => setLoginUser(e.target.value)} onFocus={() => setFocusField('user')} onBlur={() => setFocusField('')} placeholder="Username" maxLength={20} autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false}/></label>
          <label className="auth-field rise" style={{ ['--d' as string]: '.42s' }}><Lock size={18}/><input type={showPass ? 'text' : 'password'} value={loginPass} onChange={e => setLoginPass(e.target.value)} onFocus={() => setFocusField('pass')} onBlur={() => setFocusField('')} placeholder="Password" maxLength={72} autoComplete={authMode === 'in' ? 'current-password' : 'new-password'}/><button type="button" className="auth-eye" aria-label={showPass ? 'Sembunyikan password' : 'Tampilkan password'} onMouseDown={e => e.preventDefault()} onClick={() => setShowPass(v => !v)}>{showPass ? <EyeOff size={19}/> : <Eye size={19}/>}</button></label>
          <div className="auth-captcha rise" style={{ ['--d' as string]: '.48s' }}>
            <span className="auth-captcha-q">{cap.a} + {cap.b} =</span>
            <label className="auth-field"><input type="number" inputMode="numeric" value={capAns} onChange={e => setCapAns(e.target.value)} onFocus={() => setFocusField('cap')} onBlur={() => setFocusField('')} placeholder="Jawaban" autoComplete="off" aria-label={`Berapa ${cap.a} tambah ${cap.b}?`}/></label>
            <button type="button" className="auth-eye round" aria-label="Soal baru" onClick={refreshCaptcha}><RefreshCw size={18}/></button>
          </div>
          {loginError && <div className="auth-error" role="alert" key={loginError + botFlash}>{loginError}</div>}
          <button className="btn primary big rise" style={{ ['--d' as string]: '.54s' }} type="submit">{authMode === 'in' ? 'Masuk' : 'Daftar'}<ChevronRight size={20}/></button>
        </>}
        <small className="rise" style={{ ['--d' as string]: '.6s' }}>{authMode === 'in' ? 'Belum punya akun? Pilih Daftar.' : 'Password minimal 6 karakter. Akun disimpan di perangkat ini.'}</small>
      </form>}
      {stage === 'profile' && <form className="auth-card" onSubmit={saveProfile}>
        <button type="button" className="photo-pick rise" style={{ ['--d' as string]: '.05s' }} onClick={() => pickPhoto('setup')} aria-label="Pilih foto profil">
          <Avatar src={pAvatar} name={pName || auth?.name || '?'} size={96}/><span className="photo-badge"><Camera size={16}/></span>
        </button>
        <h1 className="rise" style={{ ['--d' as string]: '.12s' }}>Tentang kamu</h1>
        <p className="rise" style={{ ['--d' as string]: '.16s' }}>Ceritakan sedikit supaya Yuami lebih kenal. Foto boleh dilewati.</p>
        <label className="auth-field rise" style={{ ['--d' as string]: '.22s' }}><UserRound size={18}/><input value={pName} onChange={e => setPName(e.target.value)} placeholder="Nama lengkap" maxLength={40}/></label>
        <label className="auth-field rise" style={{ ['--d' as string]: '.27s' }}><CalendarDays size={18}/><input type="number" inputMode="numeric" value={pAge} onChange={e => setPAge(e.target.value)} placeholder="Umur" min={5} max={120}/></label>
        <div className="auth-label rise" style={{ ['--d' as string]: '.32s' }}>Saya adalah…</div>
        <div className="chip-row rise" style={{ ['--d' as string]: '.34s' }}>{ROLES.map(r => <button type="button" key={r} className={pRole === r ? 'chip on' : 'chip'} onClick={() => setPRole(r)}>{r}</button>)}</div>
        <div className="auth-label rise" style={{ ['--d' as string]: '.38s' }}>Saya ingin memakai Yuami untuk</div>
        <div className="chip-row rise" style={{ ['--d' as string]: '.4s' }}>{USES.map(u => <button type="button" key={u} className={pUses.includes(u) ? 'chip on' : 'chip'} onClick={() => setPUses(prev => prev.includes(u) ? prev.filter(x => x !== u) : [...prev, u])}>{u}</button>)}</div>
        {profileError && <div className="auth-error" role="alert">{profileError}</div>}
        <button className="btn primary big rise" style={{ ['--d' as string]: '.46s' }} type="submit">Lanjut<ChevronRight size={20}/></button>
      </form>}
      {stage === 'entering' && <div className="auth-hello"><div className="auth-bot"><LoginBot mode="success"/></div><h1>Halo, {userName}!</h1></div>}
    </div>}

    {/* ===== Chat: bilah atas ===== */}
    {tab === 'Chat' && unlockedTabs && <header className={`chat-bar ${chatControlsVisible ? 'show' : 'hide'}`}>
      <button className="icon-btn" aria-label="Buka riwayat chat" onClick={() => setDrawerOpen(true)}><Menu size={22}/></button>
      <button className="chat-model" aria-label="Pilih model AI" onClick={() => setModelPickerOpen(true)}><strong>Yuami</strong><span>{providerName}<ChevronDown size={14}/></span></button>
      <button className="icon-btn" aria-label="Chat baru" onClick={newChat}><SquarePen size={20}/></button>
    </header>}
    {drawerOpen && <div className="drawer-backdrop" onClick={() => setDrawerOpen(false)}><aside className="drawer" role="dialog" aria-label="Riwayat chat" onClick={e => e.stopPropagation()}>
      <div className="drawer-top"><label className="drawer-search"><Search size={18}/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari chat" aria-label="Cari chat"/>{search && <button type="button" aria-label="Hapus" onClick={() => setSearch('')}><X size={16}/></button>}</label><button className="icon-btn" aria-label="Tutup" onClick={() => setDrawerOpen(false)}><X size={20}/></button></div>
      <button className="drawer-new" onClick={newChat}><SquarePen size={20}/>Chat baru</button>
      <div className="drawer-list">
        {groupChats(filteredChats.filter(c => c.messages.length)).map(g => <div key={g.label}><h3>{g.label}</h3>{g.items.map(c => <div key={c.id} className={c.id === activeId ? 'drawer-item on' : 'drawer-item'}><button className="drawer-open" onClick={() => openChat(c.id)}><span>{c.title}</span></button><button className="drawer-del" aria-label={`Hapus ${c.title}`} onClick={() => deleteChat(c)}><Trash2 size={17}/></button></div>)}</div>)}
        {chats.filter(c => c.messages.length).length === 0 && <p className="drawer-empty">Belum ada chat tersimpan. Percakapanmu akan muncul di sini.</p>}
        {chats.length > 0 && filteredChats.length === 0 && <p className="drawer-empty">Tidak ada chat yang cocok.</p>}
      </div>
      <button className="drawer-me" onClick={() => { setDrawerOpen(false); switchTab('Profile'); }}><Avatar src={avatar} name={displayName} size={36}/><span><strong>{displayName}</strong><small>Profil dan pengaturan</small></span></button>
    </aside></div>}

    <div className={`page ${tab === 'Chat' ? 'page-chat' : ''}`}>
      {/* ===== Chat ===== */}
      {tab === 'Chat' && <section className="chat-page">
        {messages.length === 0 ? <div className="welcome">
          <Avatar src={avatar} name={displayName} size={64}/>
          <h1>Ada yang bisa kubantu, {userName}?</h1>
          <div className="starter-list">{starters.map(s => <button className="starter" key={s.title} onClick={() => sendMessage(s.title)}><span className="starter-icon"><s.icon size={20}/></span><span className="starter-text"><strong>{s.title}</strong><small>{s.desc}</small></span></button>)}</div>
        </div> : <div className="conversation">
          {messages.map(m => m.role === 'user'
            ? <div className="msg user" key={m.id}><div className="bubble">{m.content}</div></div>
            : <div className="msg ai" key={m.id}><span className="ai-dot" aria-hidden="true"><Bot size={16}/></span><div className="ai-body">
                {m.content ? <Markdown text={m.content} onCopy={copyText}/> : <div className="typing" aria-label="Yuami sedang berpikir"><i/><i/><i/></div>}
                {m.content && !(busy && m.id === messages[messages.length - 1].id) && <div className="msg-actions"><button aria-label="Salin jawaban" onClick={() => copyText(m.content)}><Copy size={15}/>Salin</button></div>}
              </div></div>)}
          <div ref={endRef}/>
        </div>}
      </section>}

      {/* ===== Hari ini ===== */}
      {tab === 'Today' && <section className="today">
        <header className="today-head"><div><h1>{greeting}, {userName}</h1><p>{now.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p></div><button className="today-me" aria-label="Buka profil" onClick={() => switchTab('Profile')}><Avatar src={avatar} name={displayName} size={48}/></button></header>
        <div className="card clock-card">
          <div><span className="muted-line"><CalendarDays size={16}/>{now.toLocaleDateString('id-ID', { weekday: 'long' })}</span><Clock/><small>{now.toLocaleDateString('id-ID', { day: 'numeric', month: 'long' })}</small></div>
          <div className="date-badge"><small>{now.toLocaleDateString('id-ID', { month: 'short' })}</small><strong>{now.getDate()}</strong></div>
        </div>
        <form className="search-box" onSubmit={e => { e.preventDefault(); searchGoogle(); }}><Search size={20}/><input value={googleQuery} onChange={e => setGoogleQuery(e.target.value)} placeholder="Cari apa saja di web" enterKeyHint="search" aria-label="Cari di web"/>{googleQuery && <button type="button" className="clear" aria-label="Hapus" onClick={clearGoogle}><X size={17}/></button>}<button type="submit" className="go" aria-label="Cari" disabled={!googleQuery.trim() || googleBusy}>{googleBusy ? <RefreshCw size={18} className="spin"/> : <ChevronRight size={20}/>}</button></form>
        {googleSearched && <div className="card results">
          <div className="results-head"><span>Hasil untuk “{googleQuery.trim()}”</span><button aria-label="Tutup hasil" onClick={clearGoogle}><X size={16}/></button></div>
          {googleBusy && <div className="results-note">Mencari…</div>}
          {!googleBusy && googleError && <div className="results-note">{googleError}</div>}
          {!googleBusy && !googleError && googleResults.length === 0 && <div className="results-note">Tidak ada hasil. Coba kata lain.</div>}
          {googleResults.map(r => <button className="result-item" key={r.link} onClick={() => setFrameUrl(r.link)}><strong>{r.title}</strong><small>{r.snippet}</small><em><ExternalLink size={12}/>{r.link.replace(/^https?:\/\//, '').split('/')[0]}</em></button>)}
          {googleProvider && !googleBusy && <div className="results-note foot">Hasil dari {googleProvider === 'google' ? 'Google' : 'Wikipedia'}</div>}
        </div>}
        <h2 className="grp">Pintasan</h2>
        <div className="quick-grid">
          <button className="quick" onClick={() => { newChat(); }}><span><MessageCircle size={22}/></span><strong>Chat baru</strong><small>Tanya apa saja</small></button>
          <button className="quick" onClick={() => { setMusicMode('music'); switchTab('Music'); }}><span><Music2 size={22}/></span><strong>Musik</strong><small>Lagu sedang tren</small></button>
          <button className="quick" onClick={() => { setMusicMode('video'); switchTab('Music'); }}><span><Youtube size={22}/></span><strong>Video</strong><small>Tonton dan jelajahi</small></button>
          <button className="quick" onClick={() => switchTab('Profile')}><span><Gauge size={22}/></span><strong>Pemakaian</strong><small>{remaining} pesan tersisa</small></button>
        </div>
        <div className="card usage-mini">
          <div className="usage-mini-top"><strong>Pemakaian minggu ini</strong><span>{usage.count}/{WEEKLY_LIMIT}</span></div>
          <div className="meter"><i style={{ width: `${Math.min(100, (usage.count / WEEKLY_LIMIT) * 100)}%` }}/></div>
          <small>Direset otomatis tiap minggu.</small>
        </div>
      </section>}

      {/* ===== Media: Musik (gaya Spotify) & YouTube ===== */}
      {tab === 'Music' && <section className="media">
        <div className="seg" role="tablist" aria-label="Pilih media">
          <i style={{ transform: musicMode === 'video' ? 'translateX(100%)' : 'none' }}/>
          <button role="tab" aria-selected={musicMode === 'music'} onClick={() => setMusicMode('music')}><Music2 size={22}/>Musik</button>
          <button role="tab" aria-selected={musicMode === 'video'} onClick={() => setMusicMode('video')}><Youtube size={22}/>YouTube</button>
        </div>
        {musicMode === 'music'
          ? <MusicView tracks={musicTracks} busy={musicFeed.busy} error={musicFeed.error} title={musicFeed.title} currentId={currentTrack?.id} playing={playing} name={displayName} avatar={avatar}
              onSearch={q => musicFeed.load(q)} onPlay={(t, list) => playTrack(t, list, 'audio')} onProfile={() => switchTab('Profile')}/>
          : <YouTubeView tracks={videoTracks} shorts={shortsList} busy={videoFeed.busy} error={videoFeed.error} currentId={currentTrack?.id} playing={playing}
              searching={videoFeed.title === 'search'} onBack={() => setMusicMode('music')} onSearch={q => videoFeed.load(q)} onPlay={(t, list) => playTrack(t, list, 'video')} onShorts={i => { setPlay(false); setShorts({ open: true, start: i }); }}/>}
      </section>}

      {/* ===== Profil ===== */}
      {tab === 'Profile' && <section className="prof">
        <header className="prof-head">
          <button className="prof-photo" onClick={() => pickPhoto('profile')} aria-label="Ganti foto profil"><Avatar src={avatar} name={displayName} size={104}/><span className="photo-badge"><Camera size={18}/></span></button>
          <h1>{displayName}</h1>
          <p>@{auth?.name} · {profile?.role || 'Lainnya'}</p>
          <div className="prof-photo-actions"><button className="btn small" onClick={() => pickPhoto('profile')}><Camera size={16}/>{avatar ? 'Ganti foto' : 'Tambah foto'}</button>{avatar && <button className="btn small ghost" onClick={removePhoto}><Trash2 size={16}/>Hapus</button>}</div>
        </header>
        <div className="stats"><div><strong>{usage.count}</strong><small>Pesan</small></div><div><strong>{chats.filter(c => c.messages.length).length}</strong><small>Percakapan</small></div><div><strong>{remaining}</strong><small>Sisa minggu ini</small></div></div>

        <h2 className="grp">Prompt Yuami</h2>
        <div className="card prompt-card">
          <div className="row"><span className="row-icon"><Sparkles size={20}/></span><div className="row-copy"><strong>Prompt kustom</strong><small>Yuami mengikuti instruksi ini di setiap obrolan.</small></div>
            <button className={customPrompt.on ? 'toggle on' : 'toggle'} role="switch" aria-checked={customPrompt.on} aria-label="Aktifkan prompt kustom" onClick={() => { if (!customPrompt.on && !customPrompt.text.trim() && !promptDraft.trim()) { toast('Tulis prompt dulu, lalu simpan'); return; } savePrompt({ text: customPrompt.text || promptDraft.trim(), on: !customPrompt.on }); toast(customPrompt.on ? 'Prompt dimatikan' : 'Prompt aktif'); }}><i/></button></div>
          <textarea className="prompt-text" value={promptDraft} maxLength={PROMPT_MAX} rows={4} onChange={e => setPromptDraft(e.target.value)} placeholder="Contoh: Panggil aku Kak Feri. Jawab singkat, santai, dan beri contoh."/>
          <div className="chip-scroll flush">{PROMPT_PRESETS.map(([n, t]) => <button key={n} className="fchip" onClick={() => setPromptDraft(t)}>{n}</button>)}</div>
          <div className="prompt-foot"><small>{promptDraft.length}/{PROMPT_MAX}</small><div>
            {promptDraft && <button className="btn small ghost" onClick={() => { setPromptDraft(''); savePrompt({ text: '', on: false }); }}>Kosongkan</button>}
            <button className="btn small primary" disabled={promptDraft.trim() === customPrompt.text.trim()} onClick={() => { const t = promptDraft.trim(); savePrompt({ text: t, on: t ? true : false }); toast(t ? 'Prompt disimpan dan aktif' : 'Prompt dihapus'); }}><Check size={16}/>Simpan</button></div></div>
        </div>

        <h2 className="grp">Tampilan</h2>
        <div className="theme-tiles">{THEMES.map(t => <button key={t.id} className={theme === t.id ? `theme-tile on tt-${t.id}` : `theme-tile tt-${t.id}`} aria-pressed={theme === t.id} onClick={() => setTheme(t.id)}>
          <span className="tt-preview"><i/><i/><i/></span><strong><t.icon size={16}/>{t.name}</strong><small>{t.sub}</small></button>)}</div>

        <h2 className="grp">Model AI</h2>
        <div className="card list">{providers.map(p => <button key={p.id} className={provider === p.id ? 'row pick on' : 'row pick'} onClick={() => { setProvider(p.id); toast(`${p.name} dipilih`); }}>
          <span className="row-icon"><Cpu size={20}/></span><div className="row-copy"><strong>{p.name}</strong></div><span className="radio">{provider === p.id && <Check size={16}/>}</span></button>)}</div>

        <h2 className="grp">Akun</h2>
        <div className="card list">
          <button className="row pick" aria-expanded={profOpen === 'profile'} onClick={() => setProfOpen(profOpen === 'profile' ? '' : 'profile')}><span className="row-icon"><Pencil size={20}/></span><div className="row-copy"><strong>Edit profil</strong><small>Nama, umur, peran, dan minat</small></div><ChevronDown size={18} className={profOpen === 'profile' ? 'chev open' : 'chev'}/></button>
          {profOpen === 'profile' && <form className="row-form" onSubmit={saveProfileEdit}>
            <label className="field"><UserRound size={18}/><input value={eName} onChange={e => setEName(e.target.value)} placeholder="Nama" maxLength={40}/></label>
            <label className="field"><CalendarDays size={18}/><input type="number" inputMode="numeric" value={eAge} onChange={e => setEAge(e.target.value)} placeholder="Umur" min={5} max={120}/></label>
            <div className="field-label">Saya adalah…</div><div className="chip-row">{ROLES.map(r => <button type="button" key={r} className={eRole === r ? 'chip on' : 'chip'} onClick={() => setERole(r)}>{r}</button>)}</div>
            <div className="field-label">Saya memakai Yuami untuk</div><div className="chip-row">{USES.map(u => <button type="button" key={u} className={eUses.includes(u) ? 'chip on' : 'chip'} onClick={() => setEUses(prev => prev.includes(u) ? prev.filter(x => x !== u) : [...prev, u])}>{u}</button>)}</div>
            <button className="btn primary" type="submit"><Check size={18}/>Simpan profil</button>
          </form>}
          <button className="row pick" aria-expanded={profOpen === 'password'} onClick={() => setProfOpen(profOpen === 'password' ? '' : 'password')}><span className="row-icon"><KeyRound size={20}/></span><div className="row-copy"><strong>Ganti password</strong><small>Disimpan terenkripsi di perangkat ini</small></div><ChevronDown size={18} className={profOpen === 'password' ? 'chev open' : 'chev'}/></button>
          {profOpen === 'password' && <form className="row-form" onSubmit={changePassword}>
            <label className="field"><Lock size={18}/><input type={showNew ? 'text' : 'password'} value={oldPass} onChange={e => setOldPass(e.target.value)} placeholder="Password lama" maxLength={72} autoComplete="current-password"/></label>
            <label className="field"><Lock size={18}/><input type={showNew ? 'text' : 'password'} value={newPass} onChange={e => setNewPass(e.target.value)} placeholder="Password baru (min. 6 karakter)" maxLength={72} autoComplete="new-password"/><button type="button" className="eye" aria-label={showNew ? 'Sembunyikan password' : 'Tampilkan password'} onClick={() => setShowNew(v => !v)}>{showNew ? <EyeOff size={18}/> : <Eye size={18}/>}</button></label>
            <label className="field"><Lock size={18}/><input type={showNew ? 'text' : 'password'} value={newPass2} onChange={e => setNewPass2(e.target.value)} placeholder="Ulangi password baru" maxLength={72} autoComplete="new-password"/></label>
            <button className="btn primary" type="submit" disabled={passBusy || !oldPass || !newPass}>{passBusy ? <RefreshCw size={18} className="spin"/> : <Check size={18}/>}Ganti password</button>
          </form>}
        </div>

        <h2 className="grp">Pemakaian</h2>
        <div className="card usage-card">
          <div className="usage-top"><span>Sisa pemakaian</span><span className="tag">Reset tiap minggu</span></div>
          <div className="usage-number">{Math.round((remaining / WEEKLY_LIMIT) * 100)}<small>%</small></div>
          <div className="meter"><i style={{ width: `${(remaining / WEEKLY_LIMIT) * 100}%` }}/></div>
          <div className="usage-bottom"><span>{usage.count} dari {WEEKLY_LIMIT} pesan terpakai</span><strong>{remaining} tersisa</strong></div>
        </div>

        <h2 className="grp">Aplikasi</h2>
        <div className="card list">
          <div className="row"><span className="row-icon"><Info size={20}/></span><div className="row-copy"><strong>Versi</strong><small>Yuami</small></div><span className="value">v{APP_VERSION}</span></div>
          <button className="row pick" onClick={clearCache}><span className="row-icon"><Trash2 size={20}/></span><div className="row-copy"><strong>Hapus cache</strong><small>Bersihkan file sementara. Chat tetap aman.</small></div><ChevronRight size={18} className="chev"/></button>
          <button className="row pick danger" onClick={() => setDialog({ title: 'Yakin ingin keluar?', text: 'Kamu harus masuk lagi untuk memakai Yuami.', yes: 'Keluar', run: logout })}><span className="row-icon"><LogOut size={20}/></span><div className="row-copy"><strong>Keluar</strong><small>Chat dan batas pemakaian tetap di perangkat ini</small></div><ChevronRight size={18} className="chev"/></button>
        </div>
        <p className="prof-end">Yuami · v{APP_VERSION}</p>
      </section>}
    </div>

    {/* ===== Composer ===== */}
    {tab === 'Chat' && unlockedTabs && <div className="composer-wrap"><div className="composer">{limitReached
      ? <div className="limit-inline"><Gauge size={18}/><span>Batas mingguan habis</span><button className="btn small" onClick={() => switchTab('Profile')}>Lihat pemakaian</button></div>
      : <><Attach value={attach} onChange={setAttach} onModel={() => setModelPickerOpen(true)}/><Voice onText={t => setInput(v => (v ? v + ' ' : '') + t)}/>
          <textarea rows={1} value={input} onChange={e => { setInput(e.target.value); e.currentTarget.style.height = 'auto'; e.currentTarget.style.height = `${Math.min(120, e.currentTarget.scrollHeight)}px`; }} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); } }} placeholder="Tanya Yuami…" aria-label="Pesan"/>
          <button className="send-btn" onClick={() => sendMessage()} disabled={!input.trim() || busy} aria-label="Kirim"><Send size={19}/></button></>}</div></div>}

    {/* ===== Mini player (menempel di atas navigasi) ===== */}
    {miniOn && currentTrack && <MiniPlayer track={currentTrack} playing={playing} elapsed={elapsed} video={playMode === 'video'} onOpen={() => setPlayerOpen(true)} onToggle={togglePlayback} onNext={() => stepTrack(1)} onClose={() => { setPlay(false); setMiniVisible(false); }}/>}

    {/* ===== Pemutar penuh: musik ===== */}
    {currentTrack && playerOpen && playMode === 'audio' && <FullPlayer track={currentTrack} playing={playing} elapsed={elapsed} next={nextTrack} liked={liked.includes(currentTrack.id)} shuffle={shuffle} repeat={repeat}
      onClose={() => setPlayerOpen(false)} onToggle={togglePlayback} onPrev={() => stepTrack(-1)} onNext={() => stepTrack(1)} onShuffle={() => setShuffle(v => !v)} onRepeat={() => setRepeat(v => !v)} onLike={toggleLike} onSeek={seekFromBar}/>}

    {/* ===== Halaman tonton: YouTube ===== */}
    {currentTrack && playerOpen && playMode === 'video' && <section className="watch" role="dialog" aria-label="Sedang menonton">
      <div className="watch-spacer"/>
      <div className="watch-body">
        <VideoControls frame={musicFrame} playing={playing} elapsed={elapsed} duration={currentTrack.duration} onToggle={togglePlayback} onSeek={s => { sendPlayerCommand('seekTo', [s, true]); setElapsed(Math.floor(s)); }}/>
        <VideoExtras video={currentTrack} fallback={queue.length ? queue : DEMO} playing={playing} name={displayName} avatar={avatar} onPlay={(v, list) => playTrack(v, list, 'video')}
          onAsk={() => { setPlayerOpen(false); sendMessage(`Ceritakan tentang video "${currentTrack.title}" dari ${currentTrack.artist}.`); }}/>
      </div>
      <button className="watch-close" aria-label="Kembali" onClick={() => setPlayerOpen(false)}><ArrowLeft size={24}/></button>
    </section>}
    <iframe ref={musicFrame} title="YouTube player" className={currentTrack && playerOpen && playMode === 'video' ? 'yt-frame video-visible' : 'yt-frame'} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen onLoad={() => { const w = musicFrame.current?.contentWindow; if (!w) return; w.postMessage(JSON.stringify({ event: 'listening', id: 1, channel: 'widget' }), '*'); w.postMessage(JSON.stringify({ event: 'command', func: 'addEventListener', args: ['onStateChange'] }), '*'); }} />
    {currentTrack && playerOpen && playMode === 'video' && <VideoCover key={currentTrack.id} src={currentTrack.thumbnail} />}

    {tab === 'Chat' && unlockedTabs && <Mascot talking={busy} listening={input.trim().length > 0} />}
    {shorts.open && <Shorts initial={shortsList} start={shorts.start} onClose={() => setShorts({ open: false, start: 0 })} />}
    {frameUrl && <div className="gframe"><div><a href={frameUrl} target="_blank" rel="noreferrer">Kosong? Buka di tab baru</a><button onClick={() => setFrameUrl('')}>Tutup</button></div><iframe title="Hasil pencarian" sandbox="allow-scripts allow-same-origin allow-forms" src={frameUrl}/></div>}

    {/* ===== Navigasi bawah ===== */}
    {unlockedTabs && <nav ref={navRef} className={navDragX !== null ? 'bottom-nav dragging' : 'bottom-nav'} aria-label="Navigasi utama" onPointerDown={navPointerDown} onPointerMove={navPointerMove} onPointerUp={e => navPointerEnd(e)} onPointerCancel={e => navPointerEnd(e, true)}>
      <i className={navDragX !== null ? 'nav-bubble dragging' : 'nav-bubble'} style={navDragX !== null ? { left: 6 + navDragX } : { left: `calc(6px + (100% - 12px) / 4 * ${navIndex})` }}/>
      {([{ name: 'Chat' as Tab, icon: MessageCircle }, { name: 'Today' as Tab, icon: CalendarDays }, { name: 'Music' as Tab, icon: Music2 }, { name: 'Profile' as Tab, icon: UserRound }]).map(({ name, icon: Icon }, idx) =>
        <button key={name} className={`nav-item ${tab === name ? 'active' : ''} ${navTarget === idx ? 'target' : ''}`} aria-current={tab === name ? 'page' : undefined} onClick={() => { if (!navSuppress.current) switchTab(name); }}>
          {name === 'Profile' && avatar ? <Avatar src={avatar} name={displayName} size={26} className="nav-avatar"/> : <Icon size={24} strokeWidth={tab === name ? 2.2 : 1.8}/>}
          {name === 'Music' && currentTrack && playing && <span className="nav-eq"><b/><b/><b/></span>}
          <span>{TAB_LABEL[name]}</span></button>)}
    </nav>}

    {/* ===== Sheet pilih model ===== */}
    {modelPickerOpen && <div className="sheet-backdrop" onClick={() => setModelPickerOpen(false)}><section className="sheet" role="dialog" aria-label="Pilih model AI" onClick={e => e.stopPropagation()}>
      <div className="sheet-handle"/><div className="sheet-head"><h2>Pilih model AI</h2><button className="icon-btn" aria-label="Tutup" onClick={() => setModelPickerOpen(false)}><X size={18}/></button></div>
      <div className="list flush">{providers.map(p => <button key={p.id} className={provider === p.id ? 'row pick on' : 'row pick'} onClick={() => { setProvider(p.id); setTab('Chat'); setModelPickerOpen(false); toast(`${p.name} dipilih`); }}>
        <span className="row-icon">{p.id === 'groq' ? <Zap size={20}/> : <Bot size={20}/>}</span><div className="row-copy"><strong>{p.name}</strong></div><span className="radio">{provider === p.id && <Check size={16}/>}</span></button>)}</div>
      <p className="sheet-note">Pilihan berlaku untuk obrolan berikutnya.</p>
    </section></div>}

    {cropFile && <AvatarCropper file={cropFile} onCancel={() => setCropFile(null)} onSave={onPhotoSaved}/>}

    {dialog && <div className="confirm-backdrop" onClick={() => setDialog(null)}><section className="confirm-box" role="alertdialog" aria-labelledby="dlg-title" onClick={e => e.stopPropagation()}>
      <h3 id="dlg-title">{dialog.title}</h3><p>{dialog.text}</p>
      <div className="confirm-actions"><button className="btn ghost" onClick={() => setDialog(null)}>Batal</button><button className="btn danger" onClick={dialog.run}>{dialog.yes}</button></div>
    </section></div>}
    {notice && <div className="toast" role="status">{notice}</div>}
  </main>;
}
