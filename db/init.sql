CREATE EXTENSION IF NOT EXISTS postgis;

CREATE TABLE IF NOT EXISTS assets (
    id SERIAL PRIMARY KEY,
    nama VARCHAR(150) NOT NULL,
    kategori VARCHAR(50) NOT NULL DEFAULT 'bangunan',
    status_aset VARCHAR(50) NOT NULL DEFAULT 'Aktif',
    kondisi VARCHAR(50) NOT NULL DEFAULT 'Baik',
    tarif_per_m2 NUMERIC(14, 2) NOT NULL DEFAULT 0,
    sumber_tarif VARCHAR(150) DEFAULT 'Simulasi / Belum diisi',
    deskripsi TEXT DEFAULT '',
    geom geometry(Geometry, 4326) NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_assets_geom ON assets USING GIST (geom);
--
-- PostgreSQL database dump
--

-- Dumped from database version 16.4 (Debian 16.4-1.pgdg110+2)
-- Dumped by pg_dump version 16.4 (Debian 16.4-1.pgdg110+2)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Data for Name: assets; Type: TABLE DATA; Schema: public; Owner: polindra
--

INSERT INTO public.assets (id, nama, kategori, status_aset, kondisi, tarif_per_m2, sumber_tarif, deskripsi, geom, updated_at) VALUES (6, 'Gedung Jurusan Teknik Informatika', 'bangunan', 'Aktif', 'Baik', 6000.00, 'Simulasi / Input Admin', '', '0103000020E610000001000000050000001AF8510DFB115B401F0E12A27CA119C09697FC4FFE115B40A8A9656B7DA119C01F4DF564FE115B40BE33DAAA24A219C0B5183C4CFB115B40B2B96A9E23A219C01AF8510DFB115B401F0E12A27CA119C0', '2026-12-17 17:56:15.826949');
INSERT INTO public.assets (id, nama, kategori, status_aset, kondisi, tarif_per_m2, sumber_tarif, deskripsi, geom, updated_at) VALUES (7, 'Gedung Tengah-Selatan (Rektorat)', 'bangunan', 'Aktif', 'Baik', 1000.00, 'Simulasi / Input Admin', '', '0103000020E6100000010000000500000023A298BC01125B4090D78349F1A119C0562DE92807125B4090D78349F1A119C0971C774A07125B40F6CFD38041A219C0BDC282FB01125B404069A85148A219C023A298BC01125B4090D78349F1A119C0', '2026-12-17 17:57:13.507894');
INSERT INTO public.assets (id, nama, kategori, status_aset, kondisi, tarif_per_m2, sumber_tarif, deskripsi, geom, updated_at) VALUES (8, 'Pleno (parkiran)', 'bangunan', 'Potensi Pengembangan', 'Cukup', 0.00, 'Simulasi / Input Admin', '', '0103000020E61000000100000005000000957D5704FF115B4063416150A6A119C041BB438A01125B4058C7F143A5A119C0B22E6EA301125B409642209738A219C0CBD8D0CDFE115B407F4E417E36A219C0957D5704FF115B4063416150A6A119C0', '2026-12-17 17:58:48.55858');
INSERT INTO public.assets (id, nama, kategori, status_aset, kondisi, tarif_per_m2, sumber_tarif, deskripsi, geom, updated_at) VALUES (10, 'Area Hijau Timur (Potensi Pengembangan)', 'lahan_potensial', 'Perlu Pemeliharaan', 'Lahan Kosong', 17000.00, 'Simulasi / Input Admin', '', '0103000020E6100000010000000900000037C64E7809125B40750470B378A119C013F06B2409125B40C5AC174339A119C010ECF82F10125B40CB4C69FD2DA119C0861C5BCF10125B404704E3E0D2A119C06494675E0E125B40CF9F36AAD3A119C022A5D93C0E125B405227A089B0A119C03B35971B0C125B4047AD307DAFA119C0410C74ED0B125B40863B17467AA119C037C64E7809125B40750470B378A119C0', '2026-12-17 18:04:30.594973');
INSERT INTO public.assets (id, nama, kategori, status_aset, kondisi, tarif_per_m2, sumber_tarif, deskripsi, geom, updated_at) VALUES (9, 'Lapangan Beton Voly', 'fasilitas', 'Perlu Pemeliharaan', 'Rusak Ringan', 0.00, 'Simulasi / Input Admin', '', '0103000020E61000000100000009000000F01989D008125B40AE669DF17DA119C0A7EB89AE0B125B40AE669DF17DA119C0185FB4C70B125B40691B7FA2B2A119C08884EFFD0D125B406FD8B628B3A119C06A6B44300E125B408066101FD8A119C0187959130B125B4025B37A87DBA119C0BF47FDF50A125B409CFA40F2CEA119C001857AFA08125B40A2B77878CFA119C0F01989D008125B40AE669DF17DA119C0', '2026-12-17 18:04:52.834074');
INSERT INTO public.assets (id, nama, kategori, status_aset, kondisi, tarif_per_m2, sumber_tarif, deskripsi, geom, updated_at) VALUES (12, 'AOI-01: Batas Rencana Pemetaan', 'batas_aoi', 'Referensi AOI', 'Baik', 0.00, 'Simulasi / Input Admin', '', '0103000020E61000000100000008000000BB09BE69FA115B4025AE635C71A119C003B68311FB115B4085285FD042A219C0EC2FBB270F125B4051A04FE449A219C003249A4011125B401442075DC2A119C03999B85510125B403737A6272CA119C020B8CA1308125B40A33EC91D36A119C01424B6BB07125B4020F12BD670A119C0BB09BE69FA115B4025AE635C71A119C0', '2026-12-17 18:11:03.663063');


--
-- Name: assets_id_seq; Type: SEQUENCE SET; Schema: public; Owner: polindra
--

SELECT pg_catalog.setval('public.assets_id_seq', 12, true);


--
-- PostgreSQL database dump complete
--

SELECT setval('assets_id_seq', COALESCE((SELECT MAX(id) FROM assets), 1));
