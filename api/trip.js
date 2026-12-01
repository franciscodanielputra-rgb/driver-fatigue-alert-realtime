// Status perjalanan pengemudi (heartbeat).
// GET /api/trip → { trip: {...state}, updatedAt }   (untuk melanjutkan perjalanan setelah buka ulang)
// PUT /api/trip  { state, status, durasi, total, level } → simpan status terbaru
import { sql } from "../lib/db.js";
import { wajibMasuk } from "../lib/auth.js";
import { api, body } from "../lib/http.js";

const STATUS = ["siap", "bergerak", "berhenti", "offline"];
const angka = (v, maks) => (Number.isFinite(+v) ? Math.max(0, Math.min(maks, +v)) : 0);

export default api({
  async GET(req, res) {
    const u = await wajibMasuk(req, res, "driver");
    if (!u) return;
    const [t] = await sql`SELECT state, updated_at FROM trips WHERE user_id = ${u.id}`;
    res.status(200).json({ trip: t ? t.state : null, updatedAt: t ? new Date(t.updated_at).getTime() : null, now: Date.now() });
  },

  async PUT(req, res) {
    const u = await wajibMasuk(req, res, "driver");
    if (!u) return;
    const b = body(req);
    const status = STATUS.includes(b.status) ? b.status : "siap";
    const state = b.state && typeof b.state === "object" ? b.state : {};
    const json = JSON.stringify(state);
    if (json.length > 4000) return res.status(400).json({ error: "Data terlalu besar." });

    await sql`
      INSERT INTO trips (user_id, state, status, durasi, total, level, updated_at)
      VALUES (${u.id}, ${json}::jsonb, ${status}, ${angka(b.durasi, 100000)}, ${angka(b.total, 100000)}, ${Math.round(angka(b.level, 3))}, NOW())
      ON CONFLICT (user_id) DO UPDATE SET
        state = EXCLUDED.state, status = EXCLUDED.status, durasi = EXCLUDED.durasi,
        total = EXCLUDED.total, level = EXCLUDED.level, updated_at = NOW()`;
    res.status(200).json({ ok: true });
  }
});
