# Product Requirements Document (PRD) — SlateGrid (Block Puzzle 8x8)

---
## ZONA ATAS: SPESIFIKASI KEBUTUHAN PRODUK (BLUEPRINT AWAL)

### 1. Nama Projek & Problem Statement
- **Nama Aplikasi:** SlateGrid
- **Tagline:** Block Puzzle Strategi 8×8 yang Elegan, Ringan, dan Siap Deploy ke Vercel.
- **Problem Statement:** Pemain membutuhkan game asah otak berbasis web yang cepat diakses dari HP maupun PC tanpa iklan, tanpa proses login yang merepotkan, memiliki desain bersih berstandar studio game profesional (Anti-AI Clean & Modern), serta struktur repositori yang langsung siap di-upload ke Git dan di-deploy ke Vercel.

### 2. Peran Pengguna
- **Pemain Tunggal (Guest / Local Player):**
  - Dapat langsung bermain Mode Klasik maupun Mode Tantangan Harian tanpa membuat akun.
  - Dapat menggunakan fitur taktis (1× Undo dan 1× Putar Balok per ronde), mengatur suara efek, memantau statistik pribadi, dan meninjau riwayat skornya.

### 3. Arsitektur & Lingkungan Kerja
- **Platform Hosting & Version Control:**
  - **Git:** Repositori siap push dengan `.gitignore` dan `README.md` (panduan langkah demi langkah push ke GitHub/GitLab dan deploy ke Vercel).
  - **Vercel:** Static Web Hosting (`vercel.json`) dengan konfigurasi zero-build dan header keamanan standar.
- **Saran Arsitektur (Modular Static Web App):**
  - Karena lingkungan kerja saat ini menggunakan Git tanpa Node.js/npm terpasang, arsitektur **Modular Vanilla Web (HTML5 + CSS3 + ES6 Modules / Script Terpisah)** adalah pilihan paling tangguh, bebas risiko error build, super cepat (60fps), dan langsung diterima oleh Vercel secara instan.
  - Struktur berkas yang direncanakan:
    - `index.html` — Kerangka antarmuka utama (Navbar + Overflow Menu, Kartu Metrik 3-Kolom, Papan 8×8, Tray Balok, Tab Riwayat, Modal).
    - `css/style.css` — Desain sistem Slate/Navy Anti-AI, layout responsif HP & PC, micro-interactions, dan tabel adaptif.
    - `js/storage.js` — Layer penyimpanan `localStorage`, pemetaan indeks kolom `COL`, generator ID sekuensial `SG-YYYYMMDD-XXX`, serta fungsi Search, Filter, & Pagination (Limit/Offset).
    - `js/audio.js` — Generator efek suara sintetis berbasis Web Audio API (tanpa dependensi file audio eksternal) + kontrol Mute/Unmute.
    - `js/game.js` — Mesin logika Block Puzzle 8×8 (generator balok, validasi penempatan, drag & drop + tap-to-place, hancur baris/kolom, hitung combo, 1× Undo, 1× Rotate, seed Tantangan Harian).
    - `js/ui.js` — Pengelola DOM aman (tanpa nested template literals), client-side in-memory caching antar menu, dan kontrol modal/menu Lainnya.
    - `vercel.json`, `.gitignore`, dan `README.md`.

### 4. Alur Kerja Aplikasi (User Flow)
1. **Buka Game:** Pengguna membuka halaman web → langsung masuk ke Arena **SlateGrid** (progres permainan yang belum selesai otomatis dilanjutkan jika ada).
2. **Pilih Mode (Navbar Atas):**
   - **Klasik:** Bermain santai tanpa batas waktu untuk mencetak skor tertinggi sepanjang masa.
   - **Tantangan Harian:** Papan awal dan urutan balok dibuat deterministik berdasarkan tanggal hari ini (`YYYY-MM-DD`) dengan target skor harian (misal: 1.000 poin) dan lencana penyelesaian harian.
   - **Riwayat:** Menampilkan tabel catatan sesi permainan dengan pencarian, filter mode, dan pagination.
   - **Lainnya (Menu Kanan):** Dropdown/drawer rapi berisi tombol *Cara Bermain*, *Suara (Aktif/Mati)*, *Tema (Slate Terang / Dark Mode Elegan)*, dan *Reset Riwayat*.
3. **Interaksi Bermain (HP & PC):**
   - **Drag & Drop:** Tarik balok dari 3 slot tray bawah ke papan 8×8 (mendukung sentuhan jari HP dan mouse PC via Pointer Events) lengkap dengan bayangan pratinjau penempatan dan sorotan baris/kolom yang siap hancur.
   - **Tap-to-Place (Alternatif Nyaman):** Ketuk/klik balok di tray untuk memilih, lalu ketuk/klik sel target di papan 8×8.
4. **Kekuatan Taktis (Maksimal 1× per Ronde):**
   - **Undo (1×/ronde):** Mengembalikan posisi papan, skor, dan balok tray ke 1 langkah tepat sebelumnya.
   - **Putar Balok (1×/ronde):** Pilih salah satu balok di tray lalu klik tombol Putar untuk memutarnya 90° searah jarum jam.
5. **Pembersihan & Combo:**
   - Baris atau kolom yang terisi penuh (8 sel) otomatis hancur.
   - Menghancurkan ≥2 garis sekaligus (Multi-Clear) atau berturut-turut antar langkah (Streak) memberikan bonus poin Combo.
6. **Akhir Ronde (Game Over):**
   - Jika tidak ada balok tersisa di tray yang bisa ditempatkan di papan, sesi berakhir.
   - Sistem mencatat sesi ke riwayat dengan kode unik otomatis `SG-YYYYMMDD-XXX`, memperbarui Rekor Terbaik jika terpecahkan, dan menampilkan Modal Ringkasan Sesi.

### 5. Desain Basis Data (Penyimpanan Terstruktur di `localStorage`)
> Catatan: Penamaan koleksi tanpa karakter underscore (`_`) dan pembacaan data berbasis konstanta indeks kolom (`COL`) agar stabil dan anti-bug.

1. **Koleksi `SlateGridSessions` (Array of Arrays — Riwayat Sesi Permainan):**
   - Indeks Kolom Baku (`COL`):
     - `COL.ID = 0` (`String`, contoh: `"SG-20261215-001"`)
     - `COL.TANGGAL = 1` (`String`, format `"YYYY-MM-DD HH:mm"`)
     - `COL.MODE = 2` (`String`, `"Klasik"` atau `"Harian"`)
     - `COL.SKOR = 3` (`Number`, contoh: `1480`)
     - `COL.GARIS = 4` (`Number`, total garis dihancurkan, contoh: `16`)
     - `COL.COMBO = 5` (`Number`, combo tertinggi, contoh: `3`)
     - `COL.STATUS = 6` (`String`, `"Selesai"` atau `"Target Tercapai"`)
2. **Koleksi `SlateGridState` (Object — Status & Preferensi):**
   - Menyimpan rekor terbaik (`bestClassic`, `bestDaily`), tanggal tantangan harian terakhir selesai, preferensi suara & tema, serta snapshot papan aktif agar progres tidak hilang saat halaman di-refresh.

### 6. Aturan Validasi & Logika Khusus
- **Formula Skor & Combo:**
  - Penempatan balok: `+10 × jumlah sel balok`.
  - Pembersihan garis: `+100 × jumlah garis yang hancur` (jika ≥2 garis sekaligus dikali faktor Multi-Clear; jika beruntun antar giliran ditambah bonus Streak `+50 × streak`).
- **Penomoran Kode Unik Otomatis (`SG-YYYYMMDD-XXX`):**
  - Dihitung dengan memindai angka urut tertinggi (`MAX + 1`) pada tanggal berjalan di `SlateGridSessions`, bukan dari panjang array, sehingga tetap aman jika ada riwayat yang dihapus.
- **Query Data (Search, Filter, Pagination) & In-Memory Cache:**
  - Halaman Riwayat mengambil data melalui fungsi query (`querySessions({ search, mode, limit, offset })`) dan di-cache di memori saat berpindah antar tab agar perpindahan terasa 0 detik.
- **Anti-Dummy & Sanitasi Data:**
  - Tidak ada data riwayat palsu bawaan; tabel riwayat menampilkan data permainan nyata pemain (dan menampilkan status kosong yang rapi jika belum ada riwayat).
  - Seluruh input dan data `localStorage` divalidasi sebelum dirender untuk mencegah error atau injeksi skrip.
- **Aturan Teknis Kode:**
  - Dilarang menggunakan *nested template literals* (backtick bersarang).
  - Seluruh ikon UI menggunakan SVG inline tajam (tanpa emoji berlebihan).

### 7. Rencana Antarmuka (UI/UX Anti-AI Clean & Modern)
- **Estetika Visual:** Palet Slate/Navy berkelas (`#0F172A`, `#1E293B`, `#334155`, latar terang `#F8FAFC` dengan opsi Dark Mode Slate `#0B1120`), bayangan lembut, sudut kartu halus (`12px–16px`), dan micro-interactions (`:hover`, `:focus-visible`, transisi `0.2s ease`).
- **Tata Letak Responsif (HP & PC):**
  - **Navbar Atas:** Logo SVG **SlateGrid** di kiri, tab utama (*Klasik*, *Harian*, *Riwayat*) di tengah/kiri, dan tombol **"Lainnya"** di sebelah kanan.
  - **Kartu Metrik 3-Kolom Kompak:** Grid sejajar 3 kolom (*Skor*, *Terbaik*, *Combo/Target*) agar tetap ringkas tanpa perlu scroll berlebih di HP.
  - **Arena Bermain:** Papan 8×8 proporsional di tengah, diikuti tombol aksi taktis (*Undo 1×*, *Putar 1×*) dan 3 slot Tray Balok yang mudah dijangkau jempol di HP maupun mouse di PC.
  - **Tabel Riwayat Adaptif:** Font mengecil proporsional di layar HP, baris lega agar ID Sesi `SG-YYYYMMDD-XXX`, tanggal, dan skor tidak terpotong ellipsis.

### 8. Kriteria Pengujian
- [ ] Papan 8×8, tray 3 balok, dan kartu metrik 3 kolom tampil proporsional di layar HP maupun PC tanpa overflow horizontal.
- [ ] Drag & drop (mouse & sentuh) serta tap-to-place berfungsi mulus lengkap dengan pratinjau penempatan.
- [ ] Baris atau kolom penuh hancur dengan benar, skor & bonus combo bertambah sesuai formula.
- [ ] Fitur 1× Undo dan 1× Putar Balok hanya dapat dipakai 1 kali per ronde dan berfungsi akurat.
- [ ] Mode Tantangan Harian menghasilkan papan/balok yang konsisten pada hari yang sama dan menandai target selesai.
- [ ] Game Over memunculkan modal ringkasan dan menyimpan riwayat ke tabel dengan ID unik `SG-YYYYMMDD-XXX`.
- [ ] Search, Filter Mode, dan Pagination pada tab Riwayat berjalan lancar tanpa data dummy.
- [ ] Tombol Suara (Mute/Unmute) dan menu "Lainnya" berfungsi dengan baik.
- [ ] Struktur file (`index.html`, `vercel.json`, `.gitignore`, `README.md`) lengkap dan siap langsung di-push ke Git & deploy ke Vercel.

---
## ZONA BAWAH: MASTER CONTEXT & LOGIKA SISTEM TERKINI (LIVING CONTEXT)

### Status Arsitektur & Lingkungan Aktif
- **Nama Aplikasi:** SlateGrid (Block Puzzle 8×8)
- **Arsitektur:** Modular Static Web App (`index.html`, `css/style.css`, `js/storage.js`, `js/audio.js`, `js/game.js`, `js/ui.js`) — siap **Git** (`.gitignore`, `README.md`) dan **Vercel** (`vercel.json`, zero-build static deployment).
- **Optimasi Performa Arena Aktif:** Drag & Drop berbasis `requestAnimationFrame` + GPU `translate3d` dengan *cached board geometry*, *zero-allocation* `analyzePlacement`, diffing DOM papan 8×8, pratinjau instan tanpa delay transisi CSS, *async-deferred* `localStorage` state save, serta `AudioContext` *pre-unlock* di `pointerdown`.
- **Status Implementasi:** Seluruh modul inti & optimasi responsivitas telah diterapkan.

### Skema Kolom Database Terkini yang Sedang Berjalan
- `SlateGridSessions` (`localStorage` key):
  - `COL = { ID: 0, TANGGAL: 1, MODE: 2, SKOR: 3, GARIS: 4, COMBO: 5, STATUS: 6 }`
- `SlateGridState` (`localStorage` key):
  - Menyimpan `bestClassic`, `bestDaily`, `dailyCompletedDate`, `soundEnabled`, `theme`, `classicRun`, dan `dailyRun`.

### Logika Bisnis & Formula Hitung yang Berlaku Saat Ini
- **Skor Penempatan:** `jumlahSelBalok × 10`
- **Skor Hancur Garis:** `jumlahGaris × 100` + bonus Multi-Clear `(jumlahGaris - 1) × 80` (jika ≥ 2 garis sekaligus) + bonus Streak `(streak - 1) × 50` (jika beruntun).
- **Batas Bantuan Taktis:** Maksimal `1× Undo` dan `1× Putar Balok (90° CW)` per ronde permainan (cek rotasi simetris agar kuota tidak terbuang sia-sia).
- **Target Tantangan Harian:** `1.000 poin` dengan papan awal & urutan balok deterministik berdasarkan tanggal lokal (`YYYY-MM-DD`).
- **Format ID Sesi:** `SG-YYYYMMDD-XXX` berbasis `MAX + 1` pada tanggal berjalan.

### Log Pembaruan Resmi
- *2026-12-15:* Penyusunan blueprint awal `prd.md` berdasarkan hasil wawancara PRD ZettBOT.
- *2026-12-15:* Implementasi penuh game **SlateGrid** beserta konfigurasi siap Git & Vercel (`index.html`, `css/style.css`, `js/storage.js`, `js/audio.js`, `js/game.js`, `js/ui.js`, `vercel.json`, `.gitignore`, `README.md`).
- *2026-12-15:* Optimasi performa & responsivitas arena (hapus *layout thrashing* saat drag, `translate3d` + `requestAnimationFrame`, diffing papan 8×8, pratinjau instan tanpa jeda CSS, *deferred state write*, dan `AudioContext` *unlock* pada `pointerdown`).
