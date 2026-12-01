// Kelola akun pengemudi (khusus admin)
// POST  /api/drivers  { nama, username, password, plat, telp } → buat akun
// PATCH /api/drivers  { id, aktif?, password? }               → aktif/nonaktif atau reset kata sandi
import { sql } from "../lib/db.js";
import { wajibMasuk, hashPassword } from "../lib/auth.js";
import { api, body, teks } from "../lib/http.js";

export default api({
  async POST(req, res) {
    const admin = await wajibMasuk(req, res, "admin");
    if (!admin) return;
    const b = body(req);
    const nama = teks(b.nama, 40), username = teks(b.username, 20).toLowerCase();
    const password = typeof b.password === "string" ? b.password : "";
    const plat = teks(b.plat, 12).toUpperCase(), telp = teks(b.telp, 16);

    if (nama.length < 3) return res.status(400).json({ error: "Nama minimal 3 karakter." });
    if (!/^[a-z0-9_.]{3,20}$/.test(username)) return res.status(400).json({ error: "Nama pengguna 3–20 karakter: huruf kecil, angka, titik atau garis bawah." });
    if (password.length < 6 || password.length > 100) return res.status(400).json({ error: "Kata sandi minimal 6 karakter." });

    const [ada] = await sql`SELECT id FROM users WHERE username = ${username}`;
    if (ada) return res.status(409).json({ error: "Nama pengguna sudah dipakai." });

    const [u] = await sql`
      INSERT INTO users (username, password_hash, nama, role, plat, telp)
      VALUES (${username}, ${hashPassword(password)}, ${nama}, 'driver', ${plat}, ${telp})
      RETURNING id`;
    await sql`INSERT INTO events (user_id, teks, jenis) VALUES (${u.id}, ${"Akun dibuat oleh " + admin.nama}, 'ok')`;
    res.status(201).json({ ok: true, id: u.id });
  },

  async PATCH(req, res) {
    const admin = await wajibMasuk(req, res, "admin");
    if (!admin) return;
    const b = body(req);
    const id = parseInt(b.id, 10);
    const [d] = await sql`SELECT id, nama FROM users WHERE id = ${id} AND role = 'driver'`;
    if (!d) return res.status(404).json({ error: "Pengemudi tidak ditemukan." });

    if (typeof b.aktif === "boolean") {
      await sql`UPDATE users SET aktif = ${b.aktif} WHERE id = ${id}`;
      await sql`INSERT INTO events (user_id, teks, jenis) VALUES (${id}, ${(b.aktif ? "Akun diaktifkan oleh " : "Akun dinonaktifkan oleh ") + admin.nama}, ${b.aktif ? "ok" : "al"})`;
    }
    if (typeof b.password === "string") {
      if (b.password.length < 6 || b.password.length > 100) return res.status(400).json({ error: "Kata sandi minimal 6 karakter." });
      await sql`UPDATE users SET password_hash = ${hashPassword(b.password)} WHERE id = ${id}`;
      await sql`INSERT INTO events (user_id, teks, jenis) VALUES (${id}, ${"Kata sandi direset oleh " + admin.nama}, '')`;
    }
    res.status(200).json({ ok: true });
  }
});
