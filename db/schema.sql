-- =====================================================================
-- Driver Fatigue Alert Tech – skema database (Neon / PostgreSQL)
-- Jalankan sekali di Neon: Dashboard → SQL Editor → tempel → Run.
-- Aman dijalankan ulang (memakai IF NOT EXISTS / ON CONFLICT).
-- =====================================================================

-- Akun admin & pengemudi
CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  username      TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,                 -- scrypt$salt$hash (tidak pernah disimpan polos)
  nama          TEXT NOT NULL,
  role          TEXT NOT NULL CHECK (role IN ('admin', 'driver')),
  plat          TEXT,
  telp          TEXT,
  aktif         BOOLEAN NOT NULL DEFAULT TRUE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Status perjalanan terakhir tiap pengemudi (1 baris per pengemudi, diperbarui berkala)
CREATE TABLE IF NOT EXISTS trips (
  user_id    INT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  state      JSONB NOT NULL DEFAULT '{}'::jsonb,  -- durasi, total harian, status, tunda, dll.
  status     TEXT NOT NULL DEFAULT 'offline',     -- siap | bergerak | berhenti | offline
  durasi     REAL NOT NULL DEFAULT 0,             -- menit berturut-turut
  total      REAL NOT NULL DEFAULT 0,             -- menit hari ini
  level      INT  NOT NULL DEFAULT 0,             -- 0 normal, 1 pengingat istirahat
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Log kejadian per pengemudi
CREATE TABLE IF NOT EXISTS events (
  id         BIGSERIAL PRIMARY KEY,
  user_id    INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  teks       TEXT NOT NULL,
  jenis      TEXT NOT NULL DEFAULT '',           -- '' biasa | 'al' peringatan | 'ok' normal/selesai
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS events_user_waktu ON events (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS events_waktu ON events (created_at DESC);

-- SOS darurat
CREATE TABLE IF NOT EXISTS sos (
  id         BIGSERIAL PRIMARY KEY,
  user_id    INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  lat        DOUBLE PRECISION,
  lng        DOUBLE PRECISION,
  akurasi    REAL,
  lokasi     TEXT,
  status     TEXT NOT NULL DEFAULT 'baru'
             CHECK (status IN ('baru', 'ditangani', 'selesai', 'dibatalkan')),
  ditangani_oleh TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS sos_waktu ON sos (created_at DESC);

-- Akun admin awal: username "admin", kata sandi "admin123".
-- WAJIB diganti setelah login pertama (menu akun → Ganti kata sandi).
INSERT INTO users (username, password_hash, nama, role)
VALUES ('admin',
        'scrypt$afb30eebc5bf1f2d83e1682f2be04de6$253a1f75f4c52d95d822200c8af6e9630e51c91b16e8b35e6c65426a6ee1f79f37bd4dfb7233ec995396f159d3fa7c635859e6d38675d6e8d1a65d489fe2abc5',
        'Admin Pool Armada', 'admin')
ON CONFLICT (username) DO NOTHING;
