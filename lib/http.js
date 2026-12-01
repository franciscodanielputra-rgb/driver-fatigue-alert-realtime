// Pembungkus handler API: pilih fungsi per metode HTTP, tangani error, dan cegah cache.
export function api(metode) {
  return async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    const f = metode[req.method];
    if (!f) return res.status(405).json({ error: "Metode tidak didukung" });
    try {
      await f(req, res);
    } catch (e) {
      console.error(e);
      if (!res.headersSent) res.status(500).json({ error: "Terjadi kesalahan di server. Coba lagi." });
    }
  };
}

// Ambil body JSON dengan aman (Vercel sudah mem-parse JSON ke req.body)
export function body(req) {
  const b = req.body;
  if (b && typeof b === "object") return b;
  try { return JSON.parse(b || "{}"); } catch { return {}; }
}

export const teks = (v, maks) => (typeof v === "string" ? v.trim().slice(0, maks) : "");
