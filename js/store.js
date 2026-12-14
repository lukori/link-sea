// The only file that knows where cards are kept: the shared Supabase database of the forest (link-forest) when config.js is filled,
// otherwise the local server (serve.py -> data/). The sea and the forest show the same cards; each keeps its own positions
// (sea: sea_x/sea_y, forest: x/z). Anyone may add, edit, move and delete; the database keeps deleted and edited cards so they can be restored.
import { SUPABASE_URL as BASE, SUPABASE_KEY as KEY } from './config.js';
import { firstPage } from './cover.js';
const dataURL = f => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(new Error('לא הצלחתי לקרוא את הקובץ')); r.readAsDataURL(f); });
async function send(method, path, body) { const r = await fetch('api/items' + path, { method, headers: { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) }), d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(d.error || 'לא הצלחתי לשמור'); return d; }
const packed = async item => item.file ? { ...item, file: await dataURL(item.file) } : item;
const local = {
  readOnly: false, canEdit: () => true, canMove: () => true,
  async list() { try { const r = await fetch('api/items'); if (!r.ok) throw 0; return await r.json(); } catch { this.readOnly = true; try { return await (await fetch('data/items.json')).json(); } catch { return []; } } },
  async add(item) { return send('POST', '', await packed(item)); },
  async update(it, item) { return send('PUT', '/' + it.id, await packed(item)); },
  async move(it) { return send('PUT', '/' + it.id, { x: it.x, y: it.y }); },
  async remove(id) { return send('DELETE', '/' + id); },
};

const K = 22;   // one forest unit = 22 sea units, so a card that has never been on the sea lands where the forest has it
const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'image/avif': 'avif', 'application/pdf': 'pdf', 'audio/mpeg': 'mp3' };
const head = { apikey: KEY, ...(KEY.startsWith('ey') ? { Authorization: 'Bearer ' + KEY } : {}) }, json = { ...head, 'Content-Type': 'application/json' };
const pub = n => n && !/^https?:/.test(n) ? `${BASE}/storage/v1/object/public/files/${n}` : n;
const fix = c => ({ ...c, file: pub(c.file), img: pub(c.img), x: c.sea_x, y: c.sea_y, fx: c.x, fz: c.z, placed: c.sea_x != null });
const clamp = v => Math.max(-150, Math.min(150, v));
async function call(path, body) { const r = await fetch(BASE + path, { method: 'POST', headers: json, body: JSON.stringify(body) }), d = await r.json().catch(() => null); if (!r.ok) throw new Error(/too many/.test(d?.message) ? 'יותר מדי שינויים ברגע אחד. אפשר לנסות שוב עוד כמה דקות.' : 'לא הצלחתי לשמור'); return d; }
function cleanURL(u) { let url = (u || '').trim(); if (url && !/^[a-z][a-z0-9+.-]*:/i.test(url)) url = 'https://' + url; if (url) { try { if (!/^https?:$/.test(new URL(url).protocol)) throw 0; } catch { throw new Error('הקישור לא תקין'); } } return url; }
async function upload(f) { const ext = EXT[f.type]; if (!ext) throw new Error(/^video/.test(f.type) ? 'סרטונים רק כקישור' : 'סוג הקובץ לא נתמך'); const file = `${crypto.randomUUID()}.${ext}`, r = await fetch(`${BASE}/storage/v1/object/files/${file}`, { method: 'POST', headers: { ...head, 'Content-Type': f.type }, body: f }); if (!r.ok) throw new Error('הקובץ לא עלה'); return file; }
// the card's cover: the picture chosen for it, or else the first page of a PDF (a card is fine without one)
async function coverFor(item) { if (item.cover) return upload(item.cover); if (item.file && item.file.type === 'application/pdf') { try { return await upload(await firstPage(item.file)); } catch { } } return ''; }
const preview = async url => { try { return await call('/functions/v1/preview', { url }); } catch { return {}; } };
const cloud = {
  readOnly: false, canEdit: () => true, canMove: () => true,
  async list() { const r = await fetch(`${BASE}/rest/v1/cards?select=*&order=date.desc&limit=1000`, { headers: head }); if (!r.ok) throw new Error('המאגר לא עונה'); return (await r.json()).map(c => { c = fix(c); if (!c.placed) { c.x = c.fx * K; c.y = c.fz * K; } return c; }); },
  async add(item) {
    const url = cleanURL(item.url); let file = '', img = '', title = '';
    if (item.file) { file = await upload(item.file); if (item.file.type.startsWith('image/')) img = file; title = (item.fileName || '').replace(/\.[^.]+$/, ''); }
    img = await coverFor(item) || img;
    if (url) { const p = await preview(url); title = title || p.title; img = img || p.img || ''; title = title || new URL(url).hostname; }
    const key = crypto.randomUUID() + crypto.randomUUID();
    return fix(await call('/rest/v1/rpc/add_card', { p: { name: item.name, topic: item.topic || '', note: item.note || '', thoughts: item.thoughts || '', title: (title || 'ללא שם').slice(0, 120), url, file, img, x: clamp(item.x / K), z: clamp(item.y / K), rot: 0, sea_x: item.x, sea_y: item.y }, p_key: key }));
  },
  async update(it, item) {
    const p = { name: item.name, title: item.title, topic: item.topic, note: item.note, thoughts: item.thoughts, url: cleanURL(item.url) };
    if (item.file) { p.file = await upload(item.file); p.img = item.file.type.startsWith('image/') ? p.file : ''; }
    { const c = await coverFor(item); if (c) p.img = c; }
    if (p.url && p.url !== it.url) { const q = await preview(p.url); if (item.title === it.title && q.title) p.title = q.title; if (!p.img && !it.file && !item.file) p.img = q.img || ''; }
    return fix(await call('/rest/v1/rpc/update_card', { p_id: it.id, p }));
  },
  async move(it) { await call('/rest/v1/rpc/move_card_sea', { p_id: it.id, p_x: Math.round(it.x), p_y: Math.round(it.y) }); },
  async remove(id) { if (await call('/rest/v1/rpc/remove_card', { p_id: id }) !== true) throw new Error('לא הצלחתי למחוק'); },
};
export const store = BASE && KEY ? cloud : local;
