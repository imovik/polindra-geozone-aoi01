const CENTER = [-6.40796, 108.28157];
const ORTHO_BOUNDS = [[-6.40854, 108.28078], [-6.40737, 108.28235]];

const COLORS = {
  batas_aoi: '#f59e0b',
  bangunan: '#3b82f6',
  fasilitas: '#8b5cf6',
  lahan_potensial: '#10b981',
  ruang_terbuka: '#14b8a6',
};

const map = L.map('map', { center: CENTER, zoom: 19, maxZoom: 23, minZoom: 15 });
L.control.scale({ metric: true, imperial: false }).addTo(map);

const basemaps = {
  sat: L.tileLayer(
    'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    { maxZoom: 23, maxNativeZoom: 17, attribution: 'Esri Satellite' }
  ),
  osm: L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 23,
    maxNativeZoom: 19,
    attribution: '&copy; OpenStreetMap',
  }),
};
let activeBasemap = 'sat';
basemaps.sat.addTo(map);

const orthoLayer = L.tileLayer('/tiles/polindra/{z}/{x}/{y}.png', {
  bounds: ORTHO_BOUNDS,
  minZoom: 16,
  maxNativeZoom: 22,
  maxZoom: 23,
  tms: false,
  opacity: 1,
  attribution: 'Orthomosaic Polindra AOI-01 (WebODM 2 cm/px)',
}).addTo(map);

const assetGroup = L.geoJSON(null, {
  style: (feature) => {
    const k = feature.properties.kategori;
    const color = COLORS[k] || '#38bdf8';
    return {
      color,
      weight: k === 'batas_aoi' ? 2.5 : 2,
      dashArray: k === 'batas_aoi' ? '6, 6' : null,
      fillColor: color,
      fillOpacity: k === 'batas_aoi' ? 0.04 : 0.25,
    };
  },
  onEachFeature: (feature, layer) => {
    const p = feature.properties;
    const ha = (p.luas_m2 / 10000).toFixed(4);
    layer.bindPopup(`
      <div>
        <strong style="font-size:13px;">${esc(p.nama)}</strong>
        <hr style="margin:5px 0;border:none;border-top:1px solid #cbd5e1;" />
        <div><b>Kategori:</b> ${esc(p.kategori)}</div>
        <div><b>Status:</b> ${esc(p.status_aset)} (${esc(p.kondisi)})</div>
        <div><b>Luas:</b> ${fmtNum(p.luas_m2)} m² (${ha} Ha)</div>
        <div><b>Tarif Simulasi:</b> ${fmtRp(p.tarif_per_m2)}/m²</div>
        <div><b>Estimasi Nilai:</b> ${fmtRp(p.estimasi_nilai)}</div>
        <div><b>Sumber:</b> ${esc(p.sumber_tarif || '-')}</div>
        ${p.deskripsi ? `<div style="margin-top:4px;">${esc(p.deskripsi)}</div>` : ''}
        <div class="popup-actions">
          <button class="btn" onclick="openEditModal(${p.id})">Edit</button>
          <button class="btn danger" onclick="deleteAsset(${p.id})">Hapus</button>
        </div>
      </div>
    `);
    layerById[p.id] = layer;
  },
}).addTo(map);

const drawnItems = new L.FeatureGroup().addTo(map);
const drawControl = new L.Control.Draw({
  edit: false,
  draw: {
    polygon: { allowIntersection: false, showArea: true, shapeOptions: { color: '#38bdf8' } },
    rectangle: { shapeOptions: { color: '#38bdf8' } },
    polyline: false,
    circle: false,
    circlemarker: false,
    marker: false,
  },
});
map.addControl(drawControl);

let pendingGeometry = null;
let cachedFeatures = [];
let layerById = {};

map.on(L.Draw.Event.CREATED, (event) => {
  drawnItems.clearLayers();
  drawnItems.addLayer(event.layer);
  pendingGeometry = event.layer.toGeoJSON().geometry;
  openCreateModal();
});

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function fmtNum(val) {
  return Number(val || 0).toLocaleString('id-ID', { maximumFractionDigits: 2 });
}

function fmtRp(val) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(val || 0));
}

function setBasemap(name) {
  if (activeBasemap === name) return;
  map.removeLayer(basemaps[activeBasemap]);
  basemaps[name].addTo(map);
  basemaps[name].bringToBack();
  activeBasemap = name;
  document.getElementById('btnSat').className = name === 'sat' ? 'btn active' : 'btn secondary';
  document.getElementById('btnOsm').className = name === 'osm' ? 'btn active' : 'btn secondary';
}

function resetView() {
  map.fitBounds(ORTHO_BOUNDS, { padding: [20, 20] });
}

document.getElementById('toggleOrtho').addEventListener('change', (e) => {
  if (e.target.checked) orthoLayer.addTo(map);
  else map.removeLayer(orthoLayer);
});

document.getElementById('opacitySlider').addEventListener('input', (e) => {
  const val = Number(e.target.value);
  orthoLayer.setOpacity(val / 100);
  document.getElementById('opacityLabel').textContent = `${val}%`;
});

document.getElementById('filterKategori').addEventListener('change', loadAssets);
let searchTimer = null;
document.getElementById('searchInput').addEventListener('input', () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(loadAssets, 250);
});

async function loadStats() {
  const res = await fetch('/api/stats');
  const s = await res.json();
  document.getElementById('kpiAoi').textContent = `${fmtNum(s.luas_aoi_m2)} m²`;
  document.getElementById('kpiAoiHa').textContent = `${(s.luas_aoi_m2 / 10000).toFixed(2)} Ha`;
  document.getElementById('kpiCount').textContent = s.total_aset;
  document.getElementById('kpiBuilt').textContent = `${fmtNum(s.luas_terbangun_m2)} m²`;
  document.getElementById('kpiPotensial').textContent = `${fmtNum(s.luas_potensial_m2)} m²`;
  document.getElementById('kpiNilai').textContent = fmtRp(s.total_estimasi_nilai);
}

async function loadAssets() {
  const kat = document.getElementById('filterKategori').value;
  const q = document.getElementById('searchInput').value.trim();
  const params = new URLSearchParams();
  if (kat && kat !== 'all') params.set('kategori', kat);
  if (q) params.set('q', q);

  const res = await fetch(`/api/assets?${params.toString()}`);
  const data = await res.json();
  cachedFeatures = data.features || [];
  layerById = {};
  assetGroup.clearLayers();
  assetGroup.addData(data);

  const list = document.getElementById('assetList');
  list.innerHTML = '';
  if (!cachedFeatures.length) {
    list.innerHTML = '<div style="font-size:12px;color:#64748b;">Belum ada aset sesuai filter.</div>';
    return;
  }

  for (const f of cachedFeatures) {
    const p = f.properties;
    const card = document.createElement('div');
    card.className = 'asset-card';
    card.style.borderLeftColor = COLORS[p.kategori] || '#38bdf8';
    card.innerHTML = `
      <div class="title">${esc(p.nama)}</div>
      <div class="meta">${esc(p.kategori)} &bull; ${fmtNum(p.luas_m2)} m² &bull; ${esc(p.status_aset)}</div>
    `;
    card.addEventListener('click', () => {
      const lyr = layerById[p.id];
      if (lyr) {
        map.fitBounds(lyr.getBounds(), { maxZoom: 21, padding: [30, 30] });
        lyr.openPopup();
      }
    });
    list.appendChild(card);
  }
}

function openCreateModal() {
  document.getElementById('modalTitle').textContent = 'Tambah Aset Baru (Poligon Terpilih)';
  document.getElementById('assetId').value = '';
  document.getElementById('fNama').value = '';
  document.getElementById('fKategori').value = 'bangunan';
  document.getElementById('fKondisi').value = 'Baik';
  document.getElementById('fStatus').value = 'Aktif';
  document.getElementById('fTarif').value = '0';
  document.getElementById('fSumber').value = 'Simulasi / Input Admin';
  document.getElementById('fDeskripsi').value = '';
  document.getElementById('assetModal').classList.add('open');
}

function openEditModal(id) {
  const f = cachedFeatures.find((x) => x.properties.id === id);
  if (!f) return;
  const p = f.properties;
  pendingGeometry = null;
  document.getElementById('modalTitle').textContent = `Edit Aset #${id}`;
  document.getElementById('assetId').value = id;
  document.getElementById('fNama').value = p.nama;
  document.getElementById('fKategori').value = p.kategori;
  document.getElementById('fKondisi').value = p.kondisi;
  document.getElementById('fStatus').value = p.status_aset;
  document.getElementById('fTarif').value = p.tarif_per_m2;
  document.getElementById('fSumber').value = p.sumber_tarif;
  document.getElementById('fDeskripsi').value = p.deskripsi;
  document.getElementById('assetModal').classList.add('open');
}

function closeModal() {
  document.getElementById('assetModal').classList.remove('open');
  drawnItems.clearLayers();
  pendingGeometry = null;
}

document.getElementById('assetForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = document.getElementById('assetId').value;
  const body = {
    nama: document.getElementById('fNama').value.trim(),
    kategori: document.getElementById('fKategori').value,
    kondisi: document.getElementById('fKondisi').value,
    status_aset: document.getElementById('fStatus').value,
    tarif_per_m2: parseFloat(document.getElementById('fTarif').value) || 0,
    sumber_tarif: document.getElementById('fSumber').value.trim(),
    deskripsi: document.getElementById('fDeskripsi').value.trim(),
  };

  let res;
  if (id) {
    res = await fetch(`/api/assets/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } else {
    body.geometry = pendingGeometry;
    res = await fetch('/api/assets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  }

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    alert(`Gagal menyimpan: ${err.detail || res.statusText}`);
    return;
  }

  closeModal();
  await Promise.all([loadAssets(), loadStats()]);
});

async function deleteAsset(id) {
  if (!confirm('Hapus aset ini dari database PostGIS?')) return;
  const res = await fetch(`/api/assets/${id}`, { method: 'DELETE' });
  if (!res.ok) {
    alert('Gagal menghapus aset.');
    return;
  }
  await Promise.all([loadAssets(), loadStats()]);
}

resetView();
loadStats();
loadAssets();
