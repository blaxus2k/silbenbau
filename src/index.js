// Cloudflare Worker: liefert die App aus public/ aus und speichert Spielstände unter /api/state.
// Kein Login fürs Kind: Geräte teilen einen Familien-Code (Header X-Familie), der ist das Geheimnis.
// GET /api/state → { data, updated_at } des neuesten Stands (404 wenn keiner)
// PUT /api/state → Body = Spielstand-JSON, speichert neue Version (die letzten KEEP je Code bleiben)
//   Header X-Basis = updated_at des Stands, auf dem das Gerät aufbaut (leer: noch keiner). Gibt es einen neueren: 409, das Gerät führt erst zusammen.

const KEEP = 30;
const MAX_BYTES = 500_000;
const CODE = /^[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/;

const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

const ensureTable = db => db.batch([
  db.prepare('CREATE TABLE IF NOT EXISTS silbenbau_state (id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT NOT NULL, updated_at TEXT NOT NULL, data TEXT NOT NULL)'),
  db.prepare('CREATE INDEX IF NOT EXISTS silbenbau_state_code ON silbenbau_state (code, id)'),
]);

async function state(request, env) {
  if (!env.DB) return json({ error: 'Datenbank nicht eingerichtet.' }, 503);
  const code = (request.headers.get('X-Familie') || '').toUpperCase();
  if (!CODE.test(code)) return json({ error: 'Familien-Code fehlt oder ist ungültig.' }, 400);
  await ensureTable(env.DB);

  if (request.method === 'GET') {
    const row = await env.DB.prepare('SELECT updated_at, data FROM silbenbau_state WHERE code = ? ORDER BY id DESC LIMIT 1').bind(code).first();
    if (!row) return json({ error: 'Noch kein Spielstand.' }, 404);
    return json({ updated_at: row.updated_at, data: JSON.parse(row.data) });
  }

  if (request.method === 'PUT') {
    const text = await request.text();
    if (new TextEncoder().encode(text).byteLength > MAX_BYTES) return json({ error: 'Spielstand zu groß.' }, 413);
    let obj;
    try { obj = JSON.parse(text); } catch { return json({ error: 'Kein gültiges JSON.' }, 400); }
    if (!obj || typeof obj !== 'object' || !obj.set || !Array.isArray(obj.grid)) return json({ error: 'Kein Silbenbau-Spielstand.' }, 400);
    const updatedAt = new Date().toISOString();
    const basis = request.headers.get('X-Basis'); // alte App-Versionen schicken keinen
    const insert = basis === null
      ? env.DB.prepare('INSERT INTO silbenbau_state (code, updated_at, data) VALUES (?, ?, ?)').bind(code, updatedAt, text)
      : env.DB.prepare('INSERT INTO silbenbau_state (code, updated_at, data) SELECT ?, ?, ? WHERE (SELECT updated_at FROM silbenbau_state WHERE code = ? ORDER BY id DESC LIMIT 1) IS ?').bind(code, updatedAt, text, code, basis || null);
    const [added] = await env.DB.batch([
      insert,
      env.DB.prepare('DELETE FROM silbenbau_state WHERE code = ? AND id NOT IN (SELECT id FROM silbenbau_state WHERE code = ? ORDER BY id DESC LIMIT ?)').bind(code, code, KEEP),
    ]);
    if (!added.meta.changes) return json({ error: 'Es gibt einen neueren Stand.' }, 409);
    return json({ ok: true, updated_at: updatedAt });
  }

  return json({ error: 'Methode nicht erlaubt.' }, 405);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/state') return state(request, env);
    return env.ASSETS.fetch(request);
  },
};
