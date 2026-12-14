# SlateGrid — Block Puzzle Strategi 8×8

Game asah otak Block Puzzle 8×8 yang ringan, responsif untuk HP maupun PC, bergaya desain modern bersih, serta langsung siap di-push ke Git dan di-deploy ke Vercel tanpa perlu instalasi paket tambahan.

## Fitur Utama

- **Mode Klasik:** Susun balok di papan 8×8 tanpa batas waktu, cetak combo beruntun, dan pecahkan rekor terbaik.
- **Mode Tantangan Harian:** Papan awal dan urutan balok unik setiap hari berdasarkan tanggal kalender dengan target 1.000 poin.
- **Kontrol Responsif HP & PC:** Mendukung *Drag & Drop* (jari & mouse) dengan pratinjau bayangan serta *Tap-to-Place* (klik balok lalu klik papan).
- **Bantuan Taktis (1× per Ronde):** Tersedia 1× **Undo** (batalkan langkah terakhir) dan 1× **Putar Balok 90°** per ronde permainan.
- **Riwayat & Statistik Lokal:** Tersimpan otomatis di browser lengkap dengan ID sesi sekuensial (`SG-YYYYMMDD-XXX`), pencarian, filter mode, dan pagination.
- **Efek Suara Sintetis & Tema Slate:** Audio Web Audio API (bisa di-mute) dan pilihan tema Terang / Dark Mode Elegan.

## Struktur Berkas

```text
.
├── index.html        # Halaman utama game
├── vercel.json       # Konfigurasi deployment static Vercel
├── .gitignore        # Daftar file yang diabaikan Git
├── css/
│   └── style.css     # Gaya visual responsif & tema Slate/Navy
└── js/
    ├── storage.js    # Manajemen localStorage, ID generator, search/filter/pagination
    ├── audio.js      # Efek suara sintetis Web Audio API
    ├── game.js       # Logika inti papan 8×8, combo, undo, rotasi, dan mode harian
    └── ui.js         # Pengelola antarmuka, drag & drop, tap-to-place, dan cache tab
```

## Cara Upload ke Git (GitHub / GitLab)

1. Buka terminal di folder projek ini, lalu inisialisasi Git:
   ```bash
   git init
   git add .
   git commit -m "feat: initial release SlateGrid block puzzle 8x8"
   ```
2. Buat repository baru di GitHub (misalnya `slategrid-game`), lalu hubungkan dan push:
   ```bash
   git branch -M main
   git remote add origin https://github.com/USERNAME_ANDA/slategrid-game.git
   git push -u origin main
   ```

## Cara Deploy ke Vercel

1. Masuk ke [vercel.com](https://vercel.com) menggunakan akun GitHub Anda.
2. Klik **Add New... → Project**.
3. Pilih repository `slategrid-game` yang baru saja di-push.
4. Pada bagian **Framework Preset**, biarkan **Other** (Static Site) — tidak perlu perintah build karena aplikasi berjalan murni secara statis.
5. Klik **Deploy** dan game Anda langsung online dalam hitungan detik!
