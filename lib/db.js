// Koneksi ke Neon (PostgreSQL serverless lewat HTTP).
// DATABASE_URL diisi di Vercel → Settings → Environment Variables.
import { neon } from "@neondatabase/serverless";

let _sql = null;

// Dipakai sebagai tagged template: await sql`select * from users where id = ${id}`
// Nilai ${...} selalu dikirim sebagai parameter (aman dari SQL injection).
export function sql(strings, ...values) {
  if (!_sql) {
    if (globalThis.__TEST_SQL__) _sql = globalThis.__TEST_SQL__;   // hanya untuk pengujian lokal
    else {
      if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL belum diatur");
      _sql = neon(process.env.DATABASE_URL);
    }
  }
  return _sql(strings, ...values);
}
