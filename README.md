# Mini Shop

เว็บขายของออนไลน์ขนาดเล็ก (Mini E-commerce) พัฒนาด้วย React + Vite (Frontend), Node.js + Express 5 (Backend) และ PostgreSQL (`pg` SQL ตรง)

## โครงสร้างโปรเจกต์

```text
mini-shop/
├── client/                 # Frontend (React + Vite)
├── server/                 # Backend (Express + pg)
│   ├── src/
│   │   ├── app.js          # Express app
│   │   ├── index.js        # Entry point (ตรวจ JWT_SECRET ก่อน start)
│   │   ├── db/             # pool.js, schema.sql, seed.sql, seed.dev-admin.sql, create-admin.js, migrations/
│   │   ├── controllers/    # Business logic
│   │   ├── middleware/     # auth, errorHandler
│   │   ├── routes/         # API routes
│   │   └── utils/          # Validation & error helpers
│   └── tests/              # Integration tests (node --test บนฐานข้อมูล *_test)
├── docs/
│   ├── api.md              # API Contract
│   └── DECISIONS.md        # บันทึกการตัดสินใจทางสถาปัตยกรรม
├── AGENTS.md               # กติกาการทำงานสำหรับ AI Agent
├── QUESTIONS.md            # คำถามและสมมติฐานที่บันทึกไว้
└── PLAN.md                 # แผนงานและความคืบหน้า
```

## ความต้องการของระบบ

- Node.js 20+
- PostgreSQL 14+

## วิธีติดตั้งและรันบนเครื่อง

### 1. ตั้งค่าฐานข้อมูล PostgreSQL

```bash
psql -U postgres -c "CREATE DATABASE mini_shop;"
psql -U postgres -c "CREATE DATABASE mini_shop_test;"
psql -U postgres -d mini_shop -f server/src/db/schema.sql
psql -U postgres -d mini_shop -f server/src/db/migrations/002_add_indexes.sql
psql -U postgres -d mini_shop -f server/src/db/migrations/003_order_status_check.sql
psql -U postgres -d mini_shop -f server/src/db/seed.sql
```

### 2. การสร้างบัญชี Admin

- **บนเครื่องพัฒนา (Dev เท่านั้น)**: สามารถใช้ `server/src/db/create-admin.js` (หรือ `seed.dev-admin.sql` หลังแทนที่ `<BCRYPT_HASH_FROM_ENV>` แล้ว) เพื่อสร้างแอดมินทดสอบ **ห้ามรัน `seed.dev-admin.sql` บน production เด็ดขาด**
- **บน Production**: ต้องสร้างบัญชีแอดมินด้วยอีเมลและรหัสผ่านใหม่ที่แข็งแรงเอง เช่น
  ```bash
  cd server
  ADMIN_EMAIL=admin@yourdomain.com ADMIN_PASSWORD='<รหัสผ่านที่ปลอดภัย>' node src/db/create-admin.js
  ```

### 3. ตั้งค่าและรัน Backend (`server/`)

```bash
cd server
npm install
cp .env.example .env
# แก้ไข DATABASE_URL, TEST_DATABASE_URL, JWT_SECRET, JWT_EXPIRES_IN และ CORS_ORIGIN ใน .env
# สำหรับพัฒนาบนเครื่องตั้ง CORS_ORIGIN=http://localhost:5173
npm run dev
```

Backend จะทำงานที่พอร์ตตาม `PORT` (ค่าเริ่มต้น `3000`, ดูสัญญา API ที่ [docs/api.md](docs/api.md))

### 4. ตั้งค่าและรัน Frontend (`client/`)

เปิด terminal ใหม่:

```bash
cd client
npm install
cp .env.example .env
# ตั้ง VITE_API_URL ใน .env ให้ชี้ไปยัง Backend (เช่น http://localhost:3000)
npm run dev
```

## การทดสอบ (Tests & Build)

- **Backend integration tests** (รันบนฐานข้อมูลแยก `*_test` เท่านั้น):
  ```bash
  cd server && npm test
  ```
- **Frontend lint & production build**:
  ```bash
  cd client && npm run lint && npm run build
  ```
