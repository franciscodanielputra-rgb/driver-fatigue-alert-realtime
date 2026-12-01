// GET /api/me → data akun yang sedang masuk (dipakai untuk login otomatis)
import { wajibMasuk, publik } from "../lib/auth.js";
import { api } from "../lib/http.js";

export default api({
  async GET(req, res) {
    const u = await wajibMasuk(req, res);
    if (!u) return;
    res.status(200).json({ user: publik(u) });
  }
});
