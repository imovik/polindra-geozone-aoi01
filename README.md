# Polindra GeoZone — Sector 01 (WebGIS Manajemen Aset Kampus)

Platform WebGIS hasil pemetaan udara drone (DJI Mavic Mini, misi Litchi AOI-01) yang diolah dengan WebODM 4.1.2 (2 cm/px, EPSG:32749), dipotong ke XYZ Tiles via GDAL (EPSG:3857), dan dijalankan dengan stack Docker Compose (`PostGIS` + `FastAPI` + `Nginx` + `Leaflet.js`).

## Struktur Folder
- `backend/` — REST API FastAPI + koneksi PostGIS
- `db/init.sql` — Skema tabel spasial `assets` & seed awal AOI-01
- `frontend/` — Antarmuka peta interaktif Leaflet.js + Leaflet.Draw
- `nginx/` — Konfigurasi web server & penyaji XYZ tiles lokal
- `raw_data/` & `tiles/` — Diabaikan oleh Git (file GeoTIFF & tiles disimpan di penyimpanan eksternal/Google Drive)

## Cara Menjalankan
1. Salin `.env.example` menjadi `.env` (sesuaikan password).
2. Letakkan `odm_orthophoto.tif` ke `raw_data/`, lalu jalankan `gdalwarp` + `gdal2tiles.py` ke `tiles/polindra/`.
3. Jalankan: `docker compose up -d --build`
4. Akses WebGIS: `http://localhost:8080` | API Docs: `http://localhost:8001/docs`

> Catatan: Nilai lahan (`tarif_per_m2`) bersifat simulasi/indikatif berdasarkan input admin (default 0) dan bukan penilaian resmi BMN, NJOP, maupun KJPP.
