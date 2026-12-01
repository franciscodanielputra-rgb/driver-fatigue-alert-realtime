// SOS darurat
// POST  /api/sos  { lat, lng, akurasi, lokasi }  (pengemudi) → { sos }
// GET   /api/sos?id=123                         (pengemudi: status SOS miliknya)
// PATCH /api/sos  { id, status }                (pengemudi: dibatalkan · admin: ditangani / selesai)
import { sql } from "../lib/db.js";
import { wajibMasuk } from "../lib/auth.js";
import { api, body, teks } from "../lib/http.js";

const koordinat = (v, batas) => (Number.isFinite(+v) && Math.abs(+v) <= batas ? +v : null);
const bentuk = s => s && ({
  id: String(s.id), status: s.status, lat: s.lat, lng: s.lng, akurasi: s.akurasi, lokasi: s.lokasi,
  ditanganiOleh: s.ditangani_oleh, dibuat: new Date(s.created_at).getTime(), diubah: new Date(s.updated_at).getTime()
});

export default api({
  async POST(req, res) {
    const u = await wajibMasuk(req, res, "driver");
    if (!u) return;
    const b = body(req);
    const lat = koordinat(b.lat, 90), lng = koordinat(b.lng, 180);
    const akurasi = Number.isFinite(+b.akurasi) ? Math.min(+b.akurasi, 100000) : null;
    const lokasi = teks(b.lokasi, 200) || (lat !== null ? `${lat.toFixed(5)}, ${lng.toFixed(5)}` : "Lokasi tidak tersedia");
    const [s] = await sql`
      INSERT INTO sos (user_id, lat, lng, akurasi, lokasi) VALUES (${u.id}, ${lat}, ${lng}, ${akurasi}, ${lokasi})
      RETURNING *`;
    res.status(201).json({ sos: bentuk(s) });
  },

  async GET(req, res) {
    const u = await wajibMasuk(req, res, "driver");
    if (!u) return;
    const id = String(req.query.id || "");
    if (!/^\d{1,18}$/.test(id)) return res.status(400).json({ error: "ID tidak valid." });
    const [s] = await sql`SELECT * FROM sos WHERE id = ${id} AND user_id = ${u.id}`;
    if (!s) return res.status(404).json({ error: "SOS tidak ditemukan." });
    res.status(200).json({ sos: bentuk(s) });
  },

  async PATCH(req, res) {
    const u = await wajibMasuk(req, res);
    if (!u) return;
    const b = body(req);
    const id = String(b.id || "");
    if (!/^\d{1,18}$/.test(id)) return res.status(400).json({ error: "ID tidak valid." });
    const [s] = await sql`SELECT * FROM sos WHERE id = ${id}`;
    if (!s) return res.status(404).json({ error: "SOS tidak ditemukan." });

    let boleh = false, catatan = "";
    if (u.role === "driver") {
      boleh = s.user_id === u.id && b.status === "dibatalkan" && ["baru", "ditangani"].includes(s.status);
    } else {
      if (b.status === "ditangani" && s.status === "baru") { boleh = true; catatan = `${u.nama} menangani SOS: petugas dikirim ke lokasi`; }
      if (b.status === "selesai" && ["baru", "ditangani"].includes(s.status)) { boleh = true; catatan = `${u.nama} menyelesaikan SOS`; }
    }
    if (!boleh) return res.status(409).json({ error: "Status SOS tidak bisa diubah ke tahap itu.", sos: bentuk(s) });

    const [baru] = await sql`
      UPDATE sos SET status = ${b.status}, updated_at = NOW(),
        ditangani_oleh = CASE WHEN ${u.role} = 'admin' THEN ${u.nama} ELSE ditangani_oleh END
      WHERE id = ${id} RETURNING *`;
    if (catatan) await sql`INSERT INTO events (user_id, teks, jenis) VALUES (${s.user_id}, ${catatan}, 'ok')`;
    res.status(200).json({ sos: bentuk(baru) });
  }
});
