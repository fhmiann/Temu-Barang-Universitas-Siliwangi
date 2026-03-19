Projek By:
Fahmi Adib Nabhan (247007111042) Kelas B

# 📦 TemuBarang Unsil

Platform web untuk melaporkan, melacak, dan mengelola barang hilang & ditemukan di lingkungan Universitas Siliwangi.

---

## 📁 Struktur File

```
temubarang/
│
├── index.html              ← Entry point utama (HTML + layout)
│
├── css/
│   ├── variables.css       ← CSS custom properties & animasi global
│   ├── layout.css          ← Sidebar, navbar, layout responsif, komponen umum
│   ├── posts.css           ← Kartu postingan, action buttons, feed
│   ├── modals.css          ← Semua modal, countdown, komentar
│   └── auth-profile.css    ← Auth screen, profil pengguna, widget sidebar
│
├── js/
│   ├── database.js         ← Database menggunakan Supabase
│   ├── utils.js            ← Toast, modal helpers, string utilities
│   ├── auth.js             ← Login, logout, validasi email kampus
│   ├── navigation.js       ← Routing antar view, tab, filter
│   ├── posts.js            ← Render postingan, explore, my posts, notifikasi
│   ├── actions.js          ← Klaim, seen, tutup laporan, lapor
│   ├── create-post.js      ← Modal buat laporan baru
│   ├── detail.js           ← Modal detail + komentar
│   ├── profile.js          ← Halaman profil pengguna
│   ├── supabase.config.js  ← Menghubungkan dengan API Database
│   └── admin.js            ← Panel admin, sengketa, manajemen postingan
│
└── README.md
```

---

## 🚀 Cara Menjalankan

### Lokal (tanpa server)
Buka `index.html` langsung di browser. Semua file direferensikan secara relatif.

> ⚠️ Beberapa browser memblokir `file://` untuk load JS eksternal.  
> Gunakan Live Server (VS Code extension)

## 🔑 Demo Login

| Email | Role |
|-------|------|
| `247007111040@student.unsil.ac.id` | Mahasiswa |
| `247007111041@student.unsil.ac.id` | Mahasiswa |
| `247007111042@student.unsil.ac.id` | Mahasiswa |
| `admin@unsil.ac.id` | Admin |

Password: anjaymabar

---

## ✨ Fitur Utama

### Autentikasi
- Hanya email `@student.unsil.ac.id` atau `@unsil.ac.id` yang bisa login.

### Feed & Filter
- Tab: Semua / Dicari / Ditemukan / Selesai
- Filter: Kampus 1/2, per-Fakultas, detail lokasi

### Barang Ditemukan
- Lokasi tersembunyi otomatis dari publik
- Tombol **"Barang Saya"** → countdown 5 detik konfirmasi
- Setelah klaim → lokasi terbuka untuk pengklaim
- Nama pengklaim tercatat di history

### Barang Hilang
- Tombol **"Pernah Lihat"** → nama tercatat + update lokasi di komentar
- Banyak pengguna bisa menekan = riwayat tracking real-time
- Hanya pembuat yang bisa tutup

### Sistem Sengketa
- Tombol Lapor Admin → status `dispute`
- Panel Admin: batalkan klaim / selesaikan
- Jejak digital klaim palsu tersimpan permanen di komentar

---

