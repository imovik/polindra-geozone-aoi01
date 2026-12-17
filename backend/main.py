import json
import os
from contextlib import contextmanager
from typing import Any, Dict, Optional

import psycopg2
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from psycopg2.extras import RealDictCursor
from pydantic import BaseModel, Field

DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "postgresql://polindra:polindra_secure_2026@db:5432/webgis_polindra",
)

app = FastAPI(
    title="Polindra GeoZone API",
    description="REST API Manajemen Aset Spasial AOI-01 (PostGIS)",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@contextmanager
def get_conn():
    conn = psycopg2.connect(DATABASE_URL)
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


class AssetCreate(BaseModel):
    nama: str = Field(..., min_length=2, max_length=150)
    kategori: str = Field(default="bangunan", max_length=50)
    status_aset: str = Field(default="Aktif", max_length=50)
    kondisi: str = Field(default="Baik", max_length=50)
    tarif_per_m2: float = Field(default=0, ge=0)
    sumber_tarif: str = Field(default="Simulasi / Input Admin", max_length=150)
    deskripsi: str = Field(default="")
    geometry: Dict[str, Any]


class AssetUpdate(BaseModel):
    nama: Optional[str] = Field(default=None, min_length=2, max_length=150)
    kategori: Optional[str] = Field(default=None, max_length=50)
    status_aset: Optional[str] = Field(default=None, max_length=50)
    kondisi: Optional[str] = Field(default=None, max_length=50)
    tarif_per_m2: Optional[float] = Field(default=None, ge=0)
    sumber_tarif: Optional[str] = Field(default=None, max_length=150)
    deskripsi: Optional[str] = None
    geometry: Optional[Dict[str, Any]] = None


@app.get("/health")
def health_check():
    try:
        with get_conn() as conn:
            with conn.cursor() as cur:
                cur.execute("SELECT PostGIS_Version();")
                ver = cur.fetchone()[0]
        return {"status": "ok", "db": "connected", "postgis": ver}
    except Exception as exc:
        raise HTTPException(status_code=503, detail=str(exc))


@app.get("/api/assets")
def list_assets(
    kategori: Optional[str] = Query(default=None),
    q: Optional[str] = Query(default=None),
):
    conditions = []
    params = []

    if kategori and kategori != "all":
        conditions.append("kategori = %s")
        params.append(kategori)
    if q:
        conditions.append("(nama ILIKE %s OR COALESCE(deskripsi, '') ILIKE %s)")
        like = f"%{q}%"
        params.extend([like, like])

    where_sql = f"WHERE {' AND '.join(conditions)}" if conditions else ""

    sql = f"""
        SELECT
            id,
            nama,
            kategori,
            status_aset,
            kondisi,
            COALESCE(tarif_per_m2, 0)::float8 AS tarif_per_m2,
            COALESCE(sumber_tarif, '') AS sumber_tarif,
            COALESCE(deskripsi, '') AS deskripsi,
            ROUND(ST_Area(geom::geography)::numeric, 2)::float8 AS luas_m2,
            ROUND((ST_Area(geom::geography) * COALESCE(tarif_per_m2, 0))::numeric, 0)::float8 AS estimasi_nilai,
            ST_AsGeoJSON(geom) AS geojson
        FROM assets
        {where_sql}
        ORDER BY CASE WHEN kategori = 'batas_aoi' THEN 0 ELSE 1 END, id ASC;
    """

    with get_conn() as conn:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            cur.execute(sql, params)
            rows = cur.fetchall()

    features = []
    for row in rows:
        geom = json.loads(row.pop("geojson"))
        features.append({"type": "Feature", "geometry": geom, "properties": row})

    return {"type": "FeatureCollection", "features": features}


@app.get("/api/stats")
def get_stats():
    sql = """
        SELECT
            COUNT(*) FILTER (WHERE kategori <> 'batas_aoi') AS total_aset,
            COALESCE(SUM(ST_Area(geom::geography)) FILTER (WHERE kategori = 'batas_aoi'), 0)::float8 AS luas_aoi_m2,
            COALESCE(SUM(ST_Area(geom::geography)) FILTER (WHERE kategori IN ('bangunan', 'fasilitas')), 0)::float8 AS luas_terbangun_m2,
            COALESCE(SUM(ST_Area(geom::geography)) FILTER (WHERE kategori = 'lahan_potensial'), 0)::float8 AS luas_potensial_m2,
            COALESCE(SUM(ST_Area(geom::geography) * COALESCE(tarif_per_m2, 0)) FILTER (WHERE kategori <> 'batas_aoi'), 0)::float8 AS total_estimasi_nilai
        FROM assets;
    """
    with get_conn() as conn:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            cur.execute(sql)
            stats = cur.fetchone()
    return stats


@app.post("/api/assets", status_code=201)
def create_asset(payload: AssetCreate):
    sql = """
        INSERT INTO assets (
            nama, kategori, status_aset, kondisi,
            tarif_per_m2, sumber_tarif, deskripsi, geom
        )
        VALUES (
            %s, %s, %s, %s, %s, %s, %s,
            ST_Force2D(ST_MakeValid(ST_SetSRID(ST_GeomFromGeoJSON(%s), 4326)))
        )
        RETURNING id, ROUND(ST_Area(geom::geography)::numeric, 2)::float8 AS luas_m2;
    """
    try:
        with get_conn() as conn:
            with conn.cursor(cursor_factory=RealDictCursor) as cur:
                cur.execute(
                    sql,
                    (
                        payload.nama,
                        payload.kategori,
                        payload.status_aset,
                        payload.kondisi,
                        payload.tarif_per_m2,
                        payload.sumber_tarif,
                        payload.deskripsi,
                        json.dumps(payload.geometry),
                    ),
                )
                row = cur.fetchone()
        return {"message": "Aset berhasil ditambahkan", **row}
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Gagal menyimpan aset: {exc}")


@app.put("/api/assets/{asset_id}")
def update_asset(asset_id: int, payload: AssetUpdate):
    updates = []
    params = []

    data = payload.model_dump(exclude_unset=True)
    if not data:
        raise HTTPException(status_code=400, detail="Tidak ada perubahan yang dikirim.")

    for key in ("nama", "kategori", "status_aset", "kondisi", "tarif_per_m2", "sumber_tarif", "deskripsi"):
        if key in data:
            updates.append(f"{key} = %s")
            params.append(data[key])

    if "geometry" in data and data["geometry"] is not None:
        updates.append("geom = ST_Force2D(ST_MakeValid(ST_SetSRID(ST_GeomFromGeoJSON(%s), 4326)))")
        params.append(json.dumps(data["geometry"]))

    updates.append("updated_at = CURRENT_TIMESTAMP")
    params.append(asset_id)

    sql = f"UPDATE assets SET {', '.join(updates)} WHERE id = %s RETURNING id;"

    with get_conn() as conn:
        with conn.cursor() as cur:
            cur.execute(sql, params)
            updated = cur.fetchone()
    if not updated:
        raise HTTPException(status_code=404, detail="Aset tidak ditemukan.")
    return {"message": "Aset diperbarui", "id": asset_id}


@app.delete("/api/assets/{asset_id}")
def delete_asset(asset_id: int):
    with get_conn() as conn:
        with conn.cursor() as cur:
            cur.execute("DELETE FROM assets WHERE id = %s RETURNING id;", (asset_id,))
            deleted = cur.fetchone()
    if not deleted:
        raise HTTPException(status_code=404, detail="Aset tidak ditemukan.")
    return {"message": "Aset dihapus", "id": asset_id}
