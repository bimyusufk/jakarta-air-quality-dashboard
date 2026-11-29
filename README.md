# Jakarta Air Quality Intelligence 2010–2025

Dashboard interaktif untuk menjelajahi data **Indeks Standar Pencemar Udara (ISPU) DKI Jakarta** dari tahun 2010 hingga Februari 2025. Dashboard ini menampilkan tren, distribusi kategori kualitas udara, polutan kritis, perbandingan antar stasiun pemantau, serta pola musiman dalam satu halaman.

> 🤖 **Dibuat dengan AI Agent dari IBM Bob.**
> Seluruh project ini — mulai dari skrip konversi data, struktur halaman, styling, hingga logika visualisasi — dikembangkan dengan bantuan **IBM Bob**, AI agent pendamping pengembangan perangkat lunak dari IBM.

## Fitur

**Filter global**
- Rentang tahun (mulai & akhir)
- Kategori udara (Baik, Sedang, Tidak Sehat, Sangat Tidak Sehat, Berbahaya)
- Stasiun pemantau (berlaku untuk grafik per stasiun)
- Opsi menyertakan/mengecualikan data tahun 2012
- Tombol *Reset Filter*

**Ringkasan (KPI) & insight otomatis**
- Rata-rata ISPU, ISPU tertinggi, persentase hari Tidak Sehat+, dan jumlah hari data valid
- Banner insight yang dihasilkan otomatis dari data terfilter

**Visualisasi**

| # | Visualisasi | Level |
|---|-------------|-------|
| a | Tren ISPU per bulan (dengan pita warna kategori) | Jakarta |
| b | Rata-rata ISPU per tahun | Jakarta |
| c | Distribusi kategori udara (doughnut) | Jakarta |
| d | Polutan kritis per tahun (stacked bar) | Jakarta |
| e | Jumlah hari sebagai penyumbang ISPU tertinggi per stasiun | Jakarta |
| f | Rata-rata ISPU per stasiun | Stasiun |
| g | Persentase hari ISPU > 100 per stasiun | Stasiun |
| h | Rata-rata PM2.5 vs PM10 per tahun | Jakarta |
| i | Heatmap pola musiman (bulan × tahun) | Jakarta |
| j | Tabel 10 hari dengan ISPU tertinggi | Jakarta |

## Sumber Data

Data berasal dari **Satu Data Jakarta** yang dipublikasikan melalui Kaggle (dataset oleh `senadu34`), mencakup lima Stasiun Pemantau Kualitas Udara (SPKU):

| Kode | Lokasi |
|------|--------|
| DKI1 | Bunderan HI |
| DKI2 | Kelapa Gading |
| DKI3 | Jagakarsa |
| DKI4 | Lubang Buaya |
| DKI5 | Kebon Jeruk |

Parameter yang tersedia: PM2.5, PM10, SO₂, CO, O₃, NO₂, nilai ISPU maksimum, polutan kritis, dan kategori udara.

**Catatan keterbatasan data**
- PM2.5 baru tersedia mulai 2021.
- Data per stasiun untuk tahun 2022 tidak tersedia; data Jakarta tingkat agregat tetap mencakup 2022.
- Data 2025 bersifat parsial (Januari–Februari).
- Baris berkategori `TIDAK ADA DATA` dikeluarkan dari analisis.

## Teknologi

- HTML, CSS, dan JavaScript (tanpa *build step*)
- [Tailwind CSS](https://tailwindcss.com/) (CDN)
- [Chart.js 4](https://www.chartjs.org/) + `chartjs-adapter-date-fns`
- Python 3 (hanya pustaka standar) untuk pra-pemrosesan data

## Struktur Project

```
.
├── index.html          # Halaman utama dashboard
├── script.js           # Logika data, filter, KPI, dan grafik
├── style.css           # Styling tambahan
├── convert_data.py     # Konversi CSV ISPU -> JSON
├── verify.py           # Cek ID elemen HTML terhadap script.js
├── ispu_dki1..5.csv    # Data mentah per stasiun
├── ispu_dki_all.csv    # Data mentah agregat Jakarta
├── data_jakarta.json   # Hasil konversi (agregat Jakarta)
└── data_stasiun.json   # Hasil konversi (gabungan per stasiun)
```

## Cara Menjalankan

Dashboard memuat file JSON lewat `fetch`, sehingga perlu dijalankan melalui server lokal (bukan dengan membuka `index.html` langsung).

```bash
# 1. (Opsional) Regenerasi JSON dari CSV
python convert_data.py

# 2. Jalankan server lokal
python -m http.server 8000

# 3. Buka di browser
# http://localhost:8000
```

Koneksi internet diperlukan untuk memuat Tailwind CSS dan Chart.js dari CDN.

Untuk memverifikasi bahwa semua elemen pada HTML terhubung ke `script.js`:

```bash
python verify.py
```

## Kategori ISPU

| Kategori | Rentang ISPU |
|----------|--------------|
| Baik | 0–50 |
| Sedang | 51–100 |
| Tidak Sehat | 101–200 |
| Sangat Tidak Sehat | 201–300 |
| Berbahaya | > 300 |

## Kredit

- **Pengembangan:** dibuat dengan AI Agent **IBM Bob**
- **Data:** Satu Data Jakarta via Kaggle (`senadu34`)
