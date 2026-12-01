// POST /api/login  { username, password } → { token, user }
import { sql } from "../lib/db.js";
import { cekPassword, buatToken, publik } from "../lib/auth.js";
import { api, body, teks } from "../lib/http.js";

export default api({
  async POST(req, res) {
    const b = body(req);
    const username = teks(b.username, 40).toLowerCase();
    const password = typeof b.password === "string" ? b.password : "";
    if (!username || !password) return res.status(400).json({ error: "Isi nama pengguna dan kata sandi." });

    const [u] = await sql`SELECT * FROM users WHERE username = ${username}`;
    if (!u || !cekPassword(password, u.password_hash)) {
      await new Promise(r => setTimeout(r, 400)); // perlambat tebakan kata sandi
      return res.status(401).json({ error: "Nama pengguna atau kata sandi salah." });
    }
    if (!u.aktif) return res.status(403).json({ error: "Akun ini dinonaktifkan oleh admin." });

    res.status(200).json({ token: buatToken(u), user: publik(u) });
  }
});
