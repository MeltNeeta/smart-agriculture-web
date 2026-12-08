# Smart Agriculture — Hydroponic NFT & Zoned Garden Sprinkler

Frontend dashboard monitoring & kontrol untuk sistem IoT Smart Agriculture.

> **Status tahap ini: FRONTEND MVP (DEMO)**
> Backend, database, MQTT, dan integrasi ESP32-S3 **belum** dikerjakan.
> Seluruh data dan kontrol pada dashboard adalah **simulasi frontend** — bukan
> pengukuran atau perintah perangkat sungguhan.

---

## Teknologi

| Komponen | Teknologi |
| --- | --- |
| Framework | React 18 + Vite |
| Bahasa | JavaScript (JSX) — tanpa TypeScript |
| Styling | Tailwind CSS v4 |
| Routing | React Router DOM |
| Grafik | Recharts |
| Ikon | Lucide React |
| Ekspor Excel | SheetJS (`xlsx`) |
| Autentikasi | Mock frontend (localStorage) — siap ganti backend |

## Menjalankan

```bash
npm install
npm run dev      # buka http://localhost:5173
```

Perintah lain:

```bash
npm run build    # build produksi ke dist/
npm run preview  # pratinjau hasil build
npm run lint     # eslint
```

## Halaman MVP

| Rute | Halaman | Isi |
| --- | --- | --- |
| `/login` | Login | Gerbang masuk (mock auth): `admin/admin123` (kontrol penuh) & `viewer/viewer123` (lihat saja) |
| `/` | Dashboard | Status sistem (DEMO), kartu sensor, level reservoir & toren, status pompa, **Ringkasan Taman** (4 kelembapan + 2 valve + pompa + toren + hujan + mode + jadwal), peringatan, aktivitas |
| `/hidroponik` | Monitoring Hidroponik | pH, TDS, suhu air, pompa sirkulasi, level reservoir, **diagram aliran** Reservoir → Pompa → Manifold → Hydro A/B → Return → Reservoir |
| `/taman` | Irigasi Taman | **diagram irigasi 2 pipa × 3 nozel** dengan **tombol siram per pipa** (Siram/Hentikan di tiap kolom), 6 kartu zona **monitoring saja** (sensor M1-M4 di A1/A2/B1/B2, A3 & B3 tanpa sensor), mode AUTO/MANUAL, siklus **berurutan satu pipa dalam satu waktu** |
| `/sensor` | Monitoring Sensor | Grafik Recharts (pH, TDS, suhu, udara, kelembapan 4 sensor tanah), filter waktu **7 Hari s/d 6 Bulan**, **statistik periode** (avg/min/max), tabel validitas sensor |

## Fitur Akses, Ekspor & Notifikasi

- **Login & hak akses (mock):** sesi tersimpan di localStorage; role `ADMIN`
  (kontrol penuh) vs `VIEWER` (tombol kontrol nonaktif - hanya lihat).
- **Export Excel:** tombol di Header mengunduh **satu file `.xlsx` multi-sheet**
  (Ringkasan, Status Sensor, Riwayat Sensor, Zona & Pipa, Alerts, Aktivitas).
- **Pusat notifikasi:** ikon lonceng di Header + badge belum dibaca, panel daftar
  alert, "Tandai semua", status dibaca persist di localStorage.
- **Statistik periode:** rekap rata-rata / minimum / maksimum per kanal untuk
  7 Hari, 1 Bulan, 3 Bulan, dan 6 Bulan (riwayat mock mencakup 6 bulan).

## Struktur Proyek

```
smart-agriculture-web/
├── public/
├── src/
│   ├── assets/
│   ├── components/
│   │   ├── layout/       # Sidebar, Header (notifikasi + export + user), DashboardLayout
│   │   ├── dashboard/    # StatusBanner, GardenSummary, AlertsPanel, ActivityFeed, dll.
│   │   ├── hydroponic/   # FlowDiagram, BranchCard
│   │   ├── garden/       # ZoneCard, GardenControls, CycleProgress, PipeLayout
│   │   ├── sensors/      # SensorChart, TimeFilter, PeriodStats, SensorStatusTable
│   │   └── common/       # Card, StatusPill, MetricCard, LevelBar, ConfirmDialog, Toast, ExportButton, dll.
│   ├── pages/            # Login, Dashboard, Hydroponic, Garden, Sensor, NotFound
│   ├── services/         # systemService (API publik) + simulationEngine (mock)
│   ├── data/             # mockData.js - ambang, zona, akun demo, definisi terpusat
│   ├── hooks/            # SystemProvider, AuthProvider, useSystem, useAuth, useToast, useClock
│   ├── utils/            # safetyRules, sensorHistory, stats, exportExcel, format
│   ├── App.jsx
│   ├── main.jsx
│   └── index.css         # design system (Tailwind v4 @theme)
├── package.json
├── vite.config.js
└── eslint.config.js
```

## Arsitektur Data (siap ganti MQTT/backend)

```
mockData.js ──► simulationEngine ──► systemService (services/)
                                          │
                              SystemProvider (context + subscribe)
                                          │
                               halaman / komponen via useSystem()
```

- Semua komponen hanya mengambil data lewat `useSystem()` dan perintah lewat
  `dispatch(command)`.
- Untuk integrasi MQTT nanti: ganti isi `services/systemService.js` dengan
  implementasi yang membaca topik MQTT — **komponen tidak perlu diubah**.
- Ambang sensor dikonfigurasi di satu tempat: `src/data/mockData.js` →
  `THRESHOLDS`. Nilai tersebut **bukan standar agronomi final**.

## Aturan Keselamatan yang Dipatuhi (mirror firmware `iot/safety.py`)

1. Air bersih (toren) dan larutan nutrisi (reservoir) tetap **terpisah**.
2. Hydro A dan Hydro B memakai **satu reservoir bersama** (60 L).
3. Irigasi taman memakai **2 pipa** (A & B), masing-masing **1 solenoid valve**
   yang mengalirkan air ke **3 nozel** sekaligus — siklus menyiram **berurutan
   satu pipa dalam satu waktu** (Pipa A → jeda → Pipa B).
4. Sensor kelembapan tanah hanya **4 unit (M1-M4)** di A1, A2, B1, B2; zona
   A3 & B3 **tanpa sensor** — tidak pernah dievaluasi untuk keputusan siklus.
5. Solenoid valve **normally-closed** — default tertutup.
6. Pompa sirkulasi **diblokir** bila reservoir di bawah minimum.
7. Pompa refill **berhenti** saat level maksimum reservoir tercapai.
8. Pompa taman **diblokir** bila toren air bersih tidak aman / hujan terdeteksi.
9. Sensor tidak valid tampil sebagai **error / tidak tersedia**, bukan nilai normal.
10. Kontrol manual di web **tidak melewati** aturan keselamatan (dicek ulang lewat
    `src/utils/safetyRules.js` sebelum state berubah) dan **hanya untuk role ADMIN**.

> **Catatan firmware:** topologi web (2 pipa × 3 nozel, 1 valve per pipa) mengikuti
> instalasi fisik terbaru. Firmware di repo `iot/` (`garden.py` / `config.py`) masih
> berasumsi 6 zona dengan 1 valve per zona — firmware **tidak diubah** di proyek ini,
> jadi ada selisih model yang perlu disesuaikan saat integrasi nanti.

## Peta Pengembangan Berikutnya

- [ ] Backend API / MQTT broker (Mosquitto) + topik telemetry & command
- [ ] Integrasi ESP32-S3 N16R8 (MicroPython) — lihat repo `smart-farming/iot`
- [ ] Penyimpanan riwayat data (database) menggantikan `sensorHistory`
- [x] Autentikasi mock + role Admin/Viewer (localStorage) — **pengganti:** autentikasi backend asli
- [ ] Dosis nutrisi otomatis (menunggu alokasi strategi 6 pompa peristaltik)
