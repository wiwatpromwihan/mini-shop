-- ============================================================================
-- ⚠️ คำเตือน: สำหรับใช้พัฒนาบนเครื่องเท่านั้น — ห้ามรันบน production เด็ดขาด!
-- WARNING: DEV-ONLY SEED — DO NOT RUN ON PRODUCTION!
--
-- ก่อนรันบน dev ให้แทนที่ <BCRYPT_HASH_FROM_ENV> ด้วย hash ที่สร้างจาก:
--   node -e "const b=require('bcrypt'); b.hash(process.env.ADMIN_PASSWORD,10).then(console.log)"
-- หรือใช้สคริปต์: ADMIN_EMAIL=... ADMIN_PASSWORD=... node server/src/db/create-admin.js
-- ============================================================================

INSERT INTO users (email, password_hash, role)
VALUES ('dev-admin@example.com', '<BCRYPT_HASH_FROM_ENV>', 'admin')
ON CONFLICT (email) DO NOTHING;
