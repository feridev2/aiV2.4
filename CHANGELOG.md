# Yuami changelog

## v2.4.2
- Perbaikan: layar penuh tidak lagi mati permanen setelah upload foto/video/file atau memilih model; ketukan berikutnya memasangnya lagi.
- Label sumber di daftar model dihapus.

## v2.4.2
- Perbaikan: layar penuh tidak lagi mati setelah upload foto/video/file atau memilih model; dipulihkan di ketukan berikutnya.
- Model tambahan lewat env `EXTRA_MODELS`, tanpa mengubah kode.

## v2.4.2
- Model Inferway yang gratis dan uncensored: Qwen4 35B A3B Uncensored dan Qwen3.8 27B Uncensored. Kunci: `INFERWAY_API_KEY`. Kuota gratis habis (429/402) menampilkan pesan menunggu reset.
- Teks kecil di bawah nama model disembunyikan; hanya nama model yang tampil.

## v2.4.1
- 20 model baru. Nama yang sama dengan model lama diberi akhiran "v2".
- Chat tersimpan ala ChatGPT: tombol menu di kiri atas membuka riwayat (cari, dikelompokkan Hari ini/Kemarin/7 hari/Lebih lama, hapus per chat). Tombol kanan atas = chat baru. Aplikasi selalu dibuka di chat baru.
- Beranda chat baru: sapaan di tengah dan saran cepat, daftar "percakapan terakhir" dihapus.
- YouTube: tombol kembali di kolom cari (keluar dari hasil, atau kembali ke Musik) dan di halaman tonton.

## v2.4.0
- **Desain ulang total**: satu keluarga huruf (Plus Jakarta Sans), satu warna aksen, jarak 4px, tanpa gradien/glow. Tiga tema: Terang, Gelap, Kaca.
- **Foto profil bulat**: tambah/ganti foto di tab Profil (atau saat pengaturan awal). Ada pemotong dengan geser + zoom; hasil selalu persegi dan tampil bulat. Foto juga muncul di chat, Hari ini, dan navigasi.
- **Prompt kustom**: di Profil > Prompt Yuami. Tulis instruksi sendiri atau pilih preset, aktif/nonaktif dengan saklar. Dikirim ke `/api/chat` sebagai `system` (maks. 1000 karakter).
- **Musik gaya Spotify**: header warna dari cover, "Putar cepat", rak "Sedang tren", chip genre, pemutar penuh dengan favorit, acak, ulangi, dan antrean berikutnya.
- **YouTube gaya aplikasi asli**: chip kategori, thumbnail penuh lebar, avatar channel, rak Shorts, halaman tonton dengan garis merah, Subscribe, Suka/Bagikan/Simpan, komentar, dan video lainnya.
- **Tab Musik | YouTube besar** dan langsung terisi konten (tidak ada lagi halaman pemilih kosong).
- Mini player menempel di atas navigasi (tidak lagi melayang/digeser).
- **Animasi login baru**: robot yang mengikuti ketikan, menutup mata saat isi password, mengintip saat password ditampilkan, geleng saat salah, melompat saat berhasil; elemen muncul bertahap; transisi masuk berbentuk iris.
- **Bot lebih kecil** (58×70) dan **animasi terbang baru**: miring mengikuti arah, lepas landas, jetpack, jejak asap, bayangan, mendarat di sisi layar terdekat dengan pantulan; posisi diingat.
- Balasan AI mendukung markdown ringan (tebal, daftar, blok kode dengan tombol salin).
- Seluruh teks UI dalam bahasa Indonesia. Hari ini: pintasan dan ringkasan pemakaian.

## v2.3.0
- Removed the Yeta AI models (DeepSeek V4.1 Flash, DeepSeek V4.1 Uncensored, GLM 5.3 Flash) and `YETA_API_KEY`. Other models are unchanged.
- The About tab is now **Profil**: change name/profile, change password, change theme, change AI model, usage, clear cache, version and log out. The Settings sheet and its button in the chat header are gone (the header button is now **New chat**).
- Log out now asks for confirmation (Tidak / Ya).
- Model lists only show the model name; no provider or API key info is shown anywhere in the UI or in error messages.
- Welcome boxes on an empty chat now fit their text.

## v2.2.0
- Login is now fully in the browser: username + password (PBKDF2 hashed) with a show/hide eye button and a small addition question under the form. Answer it correctly to continue.
- Removed the server login, IP ban / one-account-per-IP rule, `AUTH_SECRET`, Upstash and `ALLOWED_IPS`. No extra API keys needed.

## v2.1.0
- Login is now username + password (scrypt hashed) with a show/hide eye button. Google login (never released) was removed.
- One IP = one account: trying to sign up a second account from the same IP bans that IP.
- Chat, search and music APIs require login. Chat also rejects banned IPs.
- Accounts and bans live in Upstash Redis (`UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`), or `.data/store.json` locally.
- New routes: `/api/auth/register`, `/api/auth/login`, `/api/auth/me`, `/api/auth/logout`. New env vars: `AUTH_SECRET`, `ALLOWED_IPS` (optional).
- Added Yeta AI models: deepseek-v4.1-flash, deepseek-v4.1-flash-uncensored, glm-5.3-flash (`YETA_API_KEY`).

## v1.4.0
- Login page at start (Google / Facebook simulated, feri.com email + dev password) and a profile setup step (name, age, role, uses). Log out in Settings.
- Loading screen with the cat removed.
- Liquid Glass is now the default theme (still switchable in Settings) and its UI was tidied.
- Bigger, more glass-like bubble when holding and dragging the navbar.
- Music tab: YouTube = watch videos, Music = listen to trending music or search songs; each box has a note about ads.
- Today tab: removed Today's tasks and Daily focus.
- New `apikey.ts` file in the project root for your API keys (server-side only).

## v1.3.2
- Fix Vercel build error: 'currentTrack' is possibly 'null' in the shared player body.

## v1.3.1
- App version shown in Settings (APP section) and at the bottom of Settings.

## v1.3.0
- YouTube source is now watch mode: 2-column thumbnail grid, large video player, draggable mini player.

## v1.2.0
- Splash + login with walking cat, Classic / Liquid Glass themes, liquid-glass nav bubble (hold and drag).
- Music source picker (YouTube / Trending), tab color follows cover art, in-app Today search results.

## v1.1.0
- Model picker moved to the chat logo, LLM7 removed, Clear cache in Settings, Google search box on Today.
- Spotify-style music player with draggable mini player, auto fullscreen, media session.

## v1.0.0
- Initial release.
