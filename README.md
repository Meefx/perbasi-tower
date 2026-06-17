# PERBASI Tower POC

POC virtual tour berbasis Three.js untuk konsep PERBASI Tower: web-based metaverse / virtual building experience dengan lobby, floor selector, WASD navigation, teleport pad, media placeholder, dan kios dokumen PDF.

## Run

```bash
npm install
npm run dev
```

Buka URL yang muncul di terminal. Default Vite biasanya:

```text
http://localhost:5173
```

Untuk cek build production:

```bash
npm run build
npm run preview
```

## Controls

- `WASD`: jalan
- `Mouse`: lihat sekitar setelah klik `Explore 3D`
- `Shift`: jalan lebih cepat
- `E`: interact dengan kios, booth, atau teleport pad terdekat
- `Esc`: keluar pointer lock atau tutup modal
- Mobile: analog kiri untuk jalan, swipe di scene untuk lihat sekitar, tombol `Interact` kanan bawah untuk aksi terdekat

## Struktur Konten

Konfigurasi lantai ada di:

```text
src/data/floors.ts
```

Sponsor floor dibuat dari template yang sama melalui data, bukan satu komponen per lantai. Untuk mengganti isi booth, modul PDF, video, gallery, atau department floor, edit array `floorDefinitions`.

Asset placeholder yang dipakai:

- `placeholder/1920x1080.mp4`
- `placeholder/dummy_600x400_ffffff_cccccc.png`
- `Proposal PERBASI TOWER Metaverse Digital Hub.pdf`
# perbasi-tower
