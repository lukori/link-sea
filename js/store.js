// The only file that knows where cards are kept. For now: the local server (serve.py -> data/). Separate from the forest.
const dataURL = f => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(new Error('לא הצלחתי לקרוא את הקובץ')); r.readAsDataURL(f); });
async function send(method, path, body) { const r = await fetch('api/items' + path, { method, headers: { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) }), d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(d.error || 'לא הצלחתי לשמור'); return d; }
const packed = async item => item.file ? { ...item, file: await dataURL(item.file) } : item;
export const store = {
  readOnly: false, canEdit: () => true, canMove: () => true,
  async list() { try { const r = await fetch('api/items'); if (!r.ok) throw 0; return await r.json(); } catch { this.readOnly = true; try { return await (await fetch('data/items.json')).json(); } catch { return []; } } },
  async add(item) { return send('POST', '', await packed(item)); },
  async update(it, item) { return send('PUT', '/' + it.id, await packed(item)); },
  async move(it) { return send('PUT', '/' + it.id, { x: it.x, y: it.y }); },
  async remove(id) { return send('DELETE', '/' + id); },
};
