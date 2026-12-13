# HackTrack — Catatan Hackathon & Lomba

Web tracker ringan dengan tampilan **Liquid Glass + Agar-Agar Jelly UI** (Light Pearl & Dark Obsidian) untuk mencatat hackathon dan lomba dari HP maupun desktop secara real-time.

## Fitur Utama
- **Sinkronisasi Cloud (GitHub Private Gist)**: Tambah atau ubah status di HP, langsung muncul di desktop (dan sebaliknya) tanpa perlu setup database eksternal.
- **Super Ringan di HP & PWA-Ready**: Pure-CSS jelly squash-and-stretch (tanpa runtime animasi berat), blur yang dioptimalkan untuk layar mobile, dan bisa di-install ke Home Screen (*Add to Home Screen*).
- **1-Tap Ganti Status**: Langsung ubah status (`Belum Daftar`, `Cari Tim`, `Sudah Daftar`, `Selesai`) langsung dari kartu lomba.
- **Smart Link & Tempel Catatan**: Tempel teks mentah dari Notion, WhatsApp, atau IG — otomatis membersihkan redirect Google (`google.com/search?q=...`), mendeteksi jenis link (Pendaftaran, Instagram, WA Grup, Dashboard, Discord, Guidebook), dan menebak status pendaftaran.
- **Backup JSON**: Export & Import data kapan saja.

## Konfigurasi Environment Variable (Cloud Sync)
Buat file `.env.local` (untuk lokal) atau tambahkan di **Vercel → Settings → Environment Variables**:

```env
GITHUB_TOKEN=ghp_token_dengan_scope_gist
GIST_ID=id_private_gist_anda
```

Jika environment variable tidak diisi, aplikasi tetap berjalan lancar menggunakan penyimpanan lokal (`localStorage`).

## Menjalankan Secara Lokal

```bash
pnpm install
pnpm dev
```
