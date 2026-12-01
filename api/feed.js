// GET /api/feed?driver=<username|semua>&penting=0|1  (khusus admin, dipanggil tiap beberapa detik)
// → { drivers, sos, events, now }
import { sql } from "../lib/db.js";
import { wajibMasuk } from "../lib/auth.js";
import { api } from "../lib/http.js";

const ONLINE_DETIK = 45; // tanpa heartbeat selama ini → dianggap offline

export default api({
  async GET(req, res) {
    const admin = await wajibMasuk(req, res, "admin");
    if (!admin) return;
    const q = req.query || {};
    const driver = typeof q.driver === "string" && q.driver !== "semua" ? q.driver.slice(0, 20) : null;
    const penting = q.penting === "1";

    const drivers = await sql`
      SELECT u.id, u.username, u.nama, u.plat, u.telp, u.aktif,
             t.status, t.durasi, t.total, t.level, t.updated_at,
             (t.updated_at > NOW() - make_interval(secs => ${ONLINE_DETIK})) AS online
      FROM users u LEFT JOIN trips t ON t.user_id = u.id
      WHERE u.role = 'driver'
      ORDER BY u.nama`;

    const sos = await sql`
      SELECT s.*, u.nama, u.username, u.plat, u.telp
      FROM sos s JOIN users u ON u.id = s.user_id
      ORDER BY (s.status IN ('baru', 'ditangani')) DESC, s.created_at DESC
      LIMIT 50`;

    const events = await sql`
      SELECT e.id, e.teks, e.jenis, e.created_at, u.nama, u.username
      FROM events e JOIN users u ON u.id = e.user_id
      WHERE (${driver}::text IS NULL OR u.username = ${driver})
        AND (${penting}::boolean = FALSE OR e.jenis = 'al' OR e.teks ILIKE '%SOS%')
      ORDER BY e.created_at DESC, e.id DESC
      LIMIT 200`;

    const ms = v => (v ? new Date(v).getTime() : null);
    res.status(200).json({
      now: Date.now(),
      drivers: drivers.map(d => ({
        id: d.id, username: d.username, nama: d.nama, plat: d.plat || "", telp: d.telp || "", aktif: d.aktif,
        status: d.online ? d.status : (d.updated_at ? "offline" : null),
        durasi: d.durasi || 0, total: d.total || 0, level: d.level || 0, t: ms(d.updated_at)
      })),
      sos: sos.map(s => ({
        id: String(s.id), username: s.username, nama: s.nama, plat: s.plat || "", telp: s.telp || "",
        status: s.status, lat: s.lat, lng: s.lng, akurasi: s.akurasi, lokasi: s.lokasi,
        ditanganiOleh: s.ditangani_oleh, dibuat: ms(s.created_at), diubah: ms(s.updated_at)
      })),
      events: events.map(e => ({ id: String(e.id), teks: e.teks, jenis: e.jenis, t: ms(e.created_at), nama: e.nama, username: e.username }))
    });
  }
});
