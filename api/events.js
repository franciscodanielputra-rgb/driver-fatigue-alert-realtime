// POST /api/events  { items: [{ teks, jenis }] } → catat kejadian pengemudi ke log
import { sql } from "../lib/db.js";
import { wajibMasuk } from "../lib/auth.js";
import { api, body, teks } from "../lib/http.js";

const JENIS = ["", "al", "ok"];

export default api({
  async POST(req, res) {
    const u = await wajibMasuk(req, res, "driver");
    if (!u) return;
    const b = body(req);
    const items = (Array.isArray(b.items) ? b.items : [b]).slice(0, 30);
    let n = 0;
    for (const it of items) {
      const t = teks(it && it.teks, 300);
      if (!t) continue;
      const j = JENIS.includes(it.jenis) ? it.jenis : "";
      await sql`INSERT INTO events (user_id, teks, jenis) VALUES (${u.id}, ${t}, ${j})`;
      n++;
    }
    res.status(200).json({ ok: true, disimpan: n });
  }
});
