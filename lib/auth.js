// Autentikasi: hash kata sandi (scrypt) dan token sesi bertanda tangan (HMAC-SHA256).
import crypto from "node:crypto";
import { sql } from "./db.js";

const UMUR_TOKEN = 30 * 24 * 3600 * 1000; // 30 hari

function rahasia() {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 16) throw new Error("AUTH_SECRET belum diatur (minimal 16 karakter)");
  return s;
}

export function hashPassword(pw) {
  const salt = crypto.randomBytes(16);
  const h = crypto.scryptSync(String(pw), salt, 64);
  return `scrypt$${salt.toString("hex")}$${h.toString("hex")}`;
}

export function cekPassword(pw, tersimpan) {
  const [alg, saltHex, hashHex] = String(tersimpan || "").split("$");
  if (alg !== "scrypt" || !saltHex || !hashHex) return false;
  const h = crypto.scryptSync(String(pw), Buffer.from(saltHex, "hex"), 64);
  const t = Buffer.from(hashHex, "hex");
  return t.length === h.length && crypto.timingSafeEqual(h, t);
}

export function buatToken(user) {
  const payload = Buffer.from(JSON.stringify({ uid: user.id, exp: Date.now() + UMUR_TOKEN })).toString("base64url");
  const sig = crypto.createHmac("sha256", rahasia()).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

function bacaToken(token) {
  const [payload, sig] = String(token || "").split(".");
  if (!payload || !sig) return null;
  const benar = crypto.createHmac("sha256", rahasia()).update(payload).digest();
  const diberi = Buffer.from(sig, "base64url");
  if (diberi.length !== benar.length || !crypto.timingSafeEqual(diberi, benar)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString());
    return data.exp > Date.now() ? data : null;
  } catch { return null; }
}

export const publik = u => ({ id: u.id, username: u.username, nama: u.nama, role: u.role, plat: u.plat || "", telp: u.telp || "" });

// Memeriksa token di header Authorization. Mengirim 401/403 dan mengembalikan null bila gagal.
export async function wajibMasuk(req, res, peran = null) {
  const h = req.headers.authorization || "";
  const data = bacaToken(h.startsWith("Bearer ") ? h.slice(7) : "");
  if (!data) { res.status(401).json({ error: "Sesi berakhir, silakan masuk lagi." }); return null; }
  const [u] = await sql`SELECT id, username, nama, role, plat, telp, aktif FROM users WHERE id = ${data.uid}`;
  if (!u || !u.aktif) { res.status(401).json({ error: "Akun tidak aktif. Hubungi admin." }); return null; }
  if (peran && u.role !== peran) { res.status(403).json({ error: "Tidak diizinkan." }); return null; }
  return u;
}
