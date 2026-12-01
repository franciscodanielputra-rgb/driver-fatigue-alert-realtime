// POST /api/password  { lama, baru } → ganti kata sandi akun sendiri
import { sql } from "../lib/db.js";
import { wajibMasuk, cekPassword, hashPassword } from "../lib/auth.js";
import { api, body } from "../lib/http.js";

export default api({
  async POST(req, res) {
    const u = await wajibMasuk(req, res);
    if (!u) return;
    const b = body(req);
    const lama = typeof b.lama === "string" ? b.lama : "";
    const baru = typeof b.baru === "string" ? b.baru : "";
    if (baru.length < 6 || baru.length > 100) return res.status(400).json({ error: "Kata sandi baru minimal 6 karakter." });

    const [row] = await sql`SELECT password_hash FROM users WHERE id = ${u.id}`;
    if (!cekPassword(lama, row.password_hash)) return res.status(400).json({ error: "Kata sandi lama salah." });

    await sql`UPDATE users SET password_hash = ${hashPassword(baru)} WHERE id = ${u.id}`;
    res.status(200).json({ ok: true });
  }
});
