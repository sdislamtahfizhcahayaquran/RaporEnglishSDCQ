// Database rapor (Supabase project sendiri) dan sumber peserta (EkskulSDCQ).
const DB_URL = 'https://hxzhxqkngrlrnziodpcd.supabase.co';
const DB_KEY = 'sb_publishable_EuxuL1eOk-NvZG1U8EmvEQ_rKgQyb9Z';

const EKSKUL_URL = 'https://lmglkxzemtvxcgktiord.supabase.co/functions/v1/extracurricular-public';
const EKSKUL_KEY = 'sb_publishable_3HyNVUYXakILMKo2SK-DJw_ka7-Yx93';

async function request(url, { method = 'GET', body, headers = {}, key = DB_KEY } = {}) {
  const r = await fetch(url, {
    method,
    headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await r.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  if (!r.ok) {
    const msg = (data && (data.message || data.error || data.hint)) || `HTTP ${r.status}`;
    throw new Error(msg);
  }
  return data;
}

const db = {
  select: (table, query = '') => request(`${DB_URL}/rest/v1/${table}?${query}`),
  insert: (table, rows, { upsert = false, onConflict } = {}) => request(
    `${DB_URL}/rest/v1/${table}${onConflict ? `?on_conflict=${onConflict}` : ''}`,
    { method: 'POST', body: rows, headers: { Prefer: `return=minimal${upsert ? ',resolution=merge-duplicates' : ''}` } },
  ),
  update: (table, match, patch) => request(
    `${DB_URL}/rest/v1/${table}?${Object.entries(match).map(([k, v]) => `${k}=eq.${encodeURIComponent(v)}`).join('&')}`,
    { method: 'PATCH', body: patch, headers: { Prefer: 'return=representation' } },
  ),
  rpc: (fn, args) => request(`${DB_URL}/rest/v1/rpc/${fn}`, { method: 'POST', body: args }),
};

async function ekskul(action, payload = {}) {
  const data = await request(EKSKUL_URL, { method: 'POST', body: { action, ...payload }, key: EKSKUL_KEY });
  if (data && data.success === false) throw new Error(data.error || 'Roster unavailable');
  return data;
}

// Perkecil gambar tanda tangan jadi PNG (maks. 600 px) supaya ringan disimpan.
function imageToDataUrl(file, max = 600) {
  return new Promise((resolve, reject) => {
    if (!file || !/^image\//.test(file.type)) { reject(new Error('Choose an image file')); return; }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * scale);
      c.height = Math.round(img.height * scale);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL('image/png'));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Image could not be read')); };
    img.src = url;
  });
}
