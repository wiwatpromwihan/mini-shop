# Mini Shop: แผนงานและการแบ่งงาน

เอกสารนี้ใช้ติดตามความคืบหน้าของโปรเจกต์ Mini E-commerce ว่าอะไรเขียนแล้ว อะไรทดสอบแล้ว และใครรับผิดชอบ
อัปเดตเอกสารนี้ทุกครั้งที่ merge งานเข้า `main`

**สัญลักษณ์:** `[x]` เสร็จ/ทดสอบผ่านจริงแล้ว | `[~]` เขียนโค้ดแล้ว (รอทดสอบ/รันจริง) | `[ ]` ยังไม่ทำ

---

## 1. ภาพรวมโปรเจกต์

เว็บขายของออนไลน์ขนาดเล็ก ผู้ซื้อสมัคร/login ดูสินค้า ใส่ตะกร้า สั่งซื้อ จ่ายเงินจำลอง ยกเลิก และดูประวัติได้ แอดมินจัดการสินค้าและสถานะคำสั่งซื้อ

### Tech Stack

| ส่วน | เทคโนโลยี | พอร์ตตอนพัฒนา |
|---|---|---|
| Frontend (FE) | React + Vite | 5173 |
| Backend (BE) | Node.js + Express 5 | 3000 |
| Database | PostgreSQL (ใช้ไลบรารี `pg` เขียน SQL ตรง) | 5432 |
| Auth | bcrypt (hash รหัสผ่าน) + JWT | - |
| Version control | Git + GitHub | - |

### โครงสร้างโปรเจกต์

```text
mini-shop/
├── client/                  # FE (React)
│   ├── .env.example
│   └── src/
│       ├── api.js
│       ├── components/
│       ├── context/
│       └── pages/
├── server/                  # BE (Express)
│   ├── .env                 # ค่าลับ ห้ามขึ้น Git
│   ├── .env.example         # แม่แบบ ขึ้น Git ได้
│   ├── src/
│   │   ├── app.js
│   │   ├── index.js
│   │   ├── db/              # pool.js, schema.sql, seed.sql, seed.dev-admin.sql, create-admin.js, migrations/
│   │   ├── routes/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   └── utils/
│   └── tests/               # Integration tests (ใช้ฐานข้อมูล *_test แยก)
├── docs/
│   ├── api.md               # API contract (สัญญาระหว่าง FE กับ BE)
│   └── DECISIONS.md         # บันทึกการตัดสินใจทางเทคนิค
├── AGENTS.md                # กติกาสำหรับ AI Agent
├── QUESTIONS.md             # คำถามและสมมติฐานระหว่างทำงาน
├── README.md                # คู่มือติดตั้งและรัน
├── .gitignore
└── PLAN.md
```

---

## 2. การแบ่งความรับผิดชอบ

| ฝ่าย | ผู้รับผิดชอบ | โฟลเดอร์ที่ดูแล | หน้าที่หลัก |
|---|---|---|---|
| BE | (ใส่ชื่อ) | `server/` | API, auth, logic, ตรวจสิทธิ์ |
| FE | (ใส่ชื่อ) | `client/` | หน้าจอ, เรียก API, จัดการ state |
| DB | (ใส่ชื่อ หรือรวมกับ BE) | `server/src/db/` | schema, migration, seed |
| DevOps | (ใส่ชื่อ หรือรวมกับ BE) | ราก repo | GitHub, deploy, env |

> ถ้าทำคนเดียว ให้สลับหมวกทำทีละฝ่าย และยังคงแตก branch แยกตามฝั่งเหมือนมีหลายคน

**กติกาหลัก**
1. แต่ละฝ่ายแก้เฉพาะโฟลเดอร์ของตัวเอง เพื่อลด merge conflict
2. จะเปลี่ยน API contract ต้องแก้ `docs/api.md` และแจ้งอีกฝั่งก่อน
3. ห้าม push ตรงเข้า `main` ต้องผ่าน Pull Request
4. ราคารวมและการตรวจสิทธิ์ต้องทำที่ BE เสมอ ห้ามเชื่อค่าจาก FE

---

## 3. สถานะปัจจุบัน (แยก "เขียนแล้ว" กับ "ทดสอบแล้ว")

### 3.1 งานกลาง / DevOps

| งาน | เขียน/ทำแล้ว | ทดสอบ/ยืนยันแล้ว |
|---|---|---|
| สร้างโครงโปรเจกต์ `client/` และ `server/` | [x] | [x] |
| `git init` และ commit แรกบน branch `main` | [x] | [x] |
| สร้าง `.gitignore` (กัน `node_modules`, `.env`, `dist`, `.DS_Store`) | [x] | [x] |
| สร้าง `server/.env` และ `client/.env` ในเครื่อง | [x] | [x] |
| สร้าง `server/.env.example` และ `client/.env.example` | [x] | [x] |
| รวม `feature/products-ui` เข้า `main` (อยู่ในประวัติ `main` แล้ว) | [x] | [x] |
| จัดโครงสร้างไม่ให้มีโฟลเดอร์ `mini-shop/mini-shop` ซ้อนกันบนเครื่อง | [ ] | [ ] |
| สร้าง repo บน GitHub (`origin` เชื่อมต่อแล้ว) — เหลือ `git push` branch งานขึ้นไป | [~] | [ ] |
| เชิญเพื่อนร่วมทีม (Settings → Collaborators) | [ ] | [ ] |
| ตั้ง branch protection ให้ `main` ต้องผ่าน Pull Request | [ ] | [ ] |
| เขียน `README.md`, `docs/api.md`, `docs/DECISIONS.md`, `AGENTS.md`, `QUESTIONS.md` | [x] | [x] |

### 3.2 DB (ฐานข้อมูล)

| งาน | เขียนแล้ว | ทดสอบแล้ว |
|---|---|---|
| ติดตั้ง PostgreSQL และสร้างฐานข้อมูล `mini_shop` และ `mini_shop_test` | [x] | [x] |
| `server/src/db/schema.sql` (5 ตาราง: `users`, `products`, `cart_items`, `orders`, `order_items`) | [x] | [x] |
| `migrations/002_add_indexes.sql` (`orders(user_id)`, `cart_items(user_id)`, `order_items(order_id)`) | [x] | [x] |
| `migrations/003_order_status_check.sql` (`orders_status_check`) — ทดสอบบน `mini_shop_test` แล้ว รอรันบน `mini_shop` | [x] | [~] |
| `seed.sql` (สินค้าตัวอย่างเท่านั้น ไม่มีรหัสผ่าน) | [x] | [~] |
| `seed.dev-admin.sql` (dev-only) และ `create-admin.js` (สร้างแอดมินผ่าน env) | [x] | [ ] |

### 3.3 BE (Backend)

| งาน | เขียนแล้ว | ทดสอบแล้ว (`npm test` บน `mini_shop_test`) |
|---|---|---|
| ติดตั้งแพ็กเกจ (express, pg, dotenv, cors, bcrypt, jsonwebtoken, express-rate-limit, nodemon) | [x] | [x] |
| บังคับ `JWT_SECRET` ก่อน start, `JWT_EXPIRES_IN` และ `CORS_ORIGIN` จาก env | [x] | [x] |
| `GET /health` และ `GET /products`, `GET /products/:id` | [x] | [x] |
| Auth: `POST /auth/register`, `POST /auth/login` (พร้อม rate limit), `GET /auth/me` | [x] | [x] |
| Middleware `requireAuth`, `requireAdmin`, `errorHandler` | [x] | [x] |
| Cart: `GET /cart`, `POST /cart/items` (บวกทบ, `409` เมื่อเกิน stock), `PATCH`, `DELETE` | [x] | [x] |
| Orders: `POST /orders` (`FOR UPDATE ORDER BY p.id ASC`, ตัด stock, ล้างตะกร้า), `GET /orders`, `GET /orders/:id` | [x] | [x] |
| Orders Owner Actions: `POST /orders/:id/pay`, `POST /orders/:id/cancel` (คืน stock, `404` สำหรับคนอื่น) | [x] | [x] |
| Admin Products: `POST /products`, `PUT /products/:id`, `DELETE /products/:id` (`204` / `409` on `23503`) | [x] | [x] |
| Admin Orders: `GET /admin/orders`, `PATCH /admin/orders/:id/status` (ตารางสถานะเข้มงวด + คืน stock ครั้งเดียว) | [x] | [x] |

### 3.4 FE (Frontend)

| งาน | เขียนแล้ว | ทดสอบ build/lint | ทดสอบ browser E2E |
|---|---|---|---|
| ตั้งค่า Vite, `VITE_API_URL`, React Router, สไตล์ responsive | [x] | [x] | [ ] |
| `AuthContext`, `CartContext`, `Navbar`, `ProtectedRoute`, `AdminRoute` | [x] | [x] | [ ] |
| หน้า `ProductList`, `ProductCard` (เพิ่มลงตะกร้า), `ProductDetail` | [x] | [x] | [ ] |
| หน้า `Login`, `Register` | [x] | [x] | [ ] |
| หน้า `Cart` (แก้จำนวน, ลบ, ยอดรวม) | [x] | [x] | [ ] |
| หน้า `Checkout` (ปุ่ม "จำลองการจ่ายเงิน" เรียก `POST /orders` -> `POST /orders/:id/pay`) | [x] | [x] | [ ] |
| หน้า `OrderHistory` (จ่ายเงิน / ยกเลิกออเดอร์ `pending`) | [x] | [x] | [ ] |
| หน้า `AdminProducts` (เพิ่ม/แก้/ลบ + ข้อความแนะนำตั้งสต็อก 0 เมื่อได้ `409`) | [x] | [x] | [ ] |
| หน้า `AdminOrders` (เปลี่ยนสถานะตามตารางที่อนุญาต) | [x] | [x] | [ ] |

### 3.5 Deploy (ยังไม่ทำ)

- [ ] สร้างฐานข้อมูลบนคลาวด์ (เช่น Neon, Supabase) แล้วรัน `schema.sql` และ `migrations/*`
- [ ] สร้างบัญชีแอดมินบน production ด้วย `create-admin.js` (ห้ามรัน `seed.dev-admin.sql`)
- [ ] Deploy BE พร้อมตั้ง `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CORS_ORIGIN`
- [ ] Deploy FE พร้อมตั้ง `VITE_API_URL`
- [ ] ยืนยัน CORS กับโดเมนจริงหลัง deploy

### 3.6 ขัดเกลาและทดสอบร่วมกัน (ยังไม่ทำ)

- [ ] ทดสอบทั้งระบบผ่าน browser จริงตั้งแต่ สมัคร → ซื้อ → จ่ายเงินจำลอง → แอดมินจัดการสถานะ → ยกเลิก
- [ ] ปรับ UI/UX และตรวจสอบ responsive บนหน้าจอมือถือจริง
- [ ] เพิ่มฟีเจอร์เสริมถ้ามีเวลา (ค้นหา, รีวิว, คูปอง, ชำระเงินจริง)

---

## 4. แผนงานเป็นเฟส

### เฟส 0: วางโครงโปรเจกต์ (เสร็จแล้ว)
ผลลัพธ์: รัน FE และ BE ได้ มี Git และฐานข้อมูลพร้อม

### เฟส 1: Products (เขียนและทดสอบ API + build แล้ว — รอ PR merge)
ผลลัพธ์: หน้ารายการสินค้าและรายละเอียดสินค้าดึงข้อมูลจริงจากฐานข้อมูล พร้อมเลย์เอาต์กริด responsive

### เฟส 2: เตรียมทำงานร่วมกัน (เอกสารพร้อมแล้ว — รอ push และตั้ง GitHub)
ผลลัพธ์: มี `README.md`, `docs/api.md`, `docs/DECISIONS.md`, `AGENTS.md`, `QUESTIONS.md`, `.env.example`, `seed.sql` และไฟล์ migration ครบ เหลือ push branch, เชิญเพื่อน และตั้ง branch protection

### เฟส 3: Auth (BE ทดสอบแล้ว, FE build ผ่าน — รอทดสอบ E2E และ PR merge)
ผลลัพธ์: ผู้ใช้สมัครและ login ได้ มี rate limit ที่ login, บังคับ `JWT_SECRET` และตั้งอายุ token ผ่าน env

### เฟส 4: Cart (BE ทดสอบแล้ว, FE build ผ่าน — รอทดสอบ E2E และ PR merge)
ผลลัพธ์: ตะกร้าเก็บใน DB, `POST /cart/items` บวกทบจำนวนและกัน stock เบื้องต้น (`409`), คืนราคารวมเป็นตัวเลข

### เฟส 5: Orders (BE ทดสอบแล้ว, FE build ผ่าน — รอทดสอบ E2E และ PR merge)
ผลลัพธ์: `POST /orders` ล็อกแถวสินค้าเรียงตาม `id` กัน race condition, รองรับ `POST /orders/:id/pay`, `POST /orders/:id/cancel` และตารางสถานะเข้มงวด

### เฟส 6: Admin (BE ทดสอบแล้ว, FE build ผ่าน — รอทดสอบ E2E และ PR merge)
ผลลัพธ์: แอดมินจัดการสินค้า (`DELETE` คืน `204` หรือ `409` เมื่อมีประวัติ) และอัปเดตสถานะคำสั่งซื้อตามตารางได้

### เฟส 7: Deploy (ยังไม่ทำ)
ผลลัพธ์: เว็บใช้งานได้บนอินเทอร์เน็ต

### เฟส 8: ขัดเกลา (ยังไม่ทำ)
ผลลัพธ์: ผ่านการทดสอบ E2E บน browser ครบทุก flow

---

## 5. API Contract (สรุป)

รายละเอียดเต็ม (ตัวอย่าง request/response และรหัส error) ดูใน [docs/api.md](docs/api.md)

| Method | Endpoint | สิทธิ์ | BE เขียน | BE ทดสอบ | FE เขียน | FE ทดสอบ E2E |
|---|---|---|---|---|---|---|
| GET | `/health` | สาธารณะ | [x] | [x] | - | - |
| GET | `/products` | สาธารณะ | [x] | [x] | [x] | [ ] |
| GET | `/products/:id` | สาธารณะ | [x] | [x] | [x] | [ ] |
| POST | `/auth/register` | สาธารณะ | [x] | [x] | [x] | [ ] |
| POST | `/auth/login` | สาธารณะ (rate limit) | [x] | [x] | [x] | [ ] |
| GET | `/auth/me` | ต้อง login | [x] | [x] | [x] | [ ] |
| GET | `/cart` | ต้อง login | [x] | [x] | [x] | [ ] |
| POST | `/cart/items` | ต้อง login | [x] | [x] | [x] | [ ] |
| PATCH | `/cart/items/:productId` | ต้อง login | [x] | [x] | [x] | [ ] |
| DELETE | `/cart/items/:productId` | ต้อง login | [x] | [x] | [x] | [ ] |
| POST | `/orders` | ต้อง login | [x] | [x] | [x] | [ ] |
| GET | `/orders` | ต้อง login | [x] | [x] | [x] | [ ] |
| GET | `/orders/:id` | เจ้าของ / แอดมิน | [x] | [x] | [ ] | [ ] |
| POST | `/orders/:id/pay` | เจ้าของออเดอร์ | [x] | [x] | [x] | [ ] |
| POST | `/orders/:id/cancel` | เจ้าของออเดอร์ | [x] | [x] | [x] | [ ] |
| POST | `/products` | แอดมิน | [x] | [x] | [x] | [ ] |
| PUT | `/products/:id` | แอดมิน | [x] | [x] | [x] | [ ] |
| DELETE | `/products/:id` | แอดมิน | [x] | [x] | [x] | [ ] |
| GET | `/admin/orders` | แอดมิน | [x] | [x] | [x] | [ ] |
| PATCH | `/admin/orders/:id/status` | แอดมิน | [x] | [x] | [x] | [ ] |

---

## 6. Git Workflow

### วงจรการทำงานของทุกคน

```bash
git switch main
git pull                          # อัปเดตล่าสุดก่อนเริ่มงานเสมอ
git switch -c be/auth-api         # แตก branch จาก main
# ... เขียนโค้ด และ commit เป็นระยะ ...
git push -u origin be/auth-api
# เปิด Pull Request บน GitHub ให้เพื่อนรีวิว แล้วค่อย merge
```

### ตั้งชื่อ branch

| รูปแบบ | ตัวอย่าง |
|---|---|
| `be/<งาน>` | `be/auth-api`, `be/orders-api` |
| `fe/<งาน>` | `fe/login-page`, `fe/cart-page` |
| `db/<งาน>` | `db/add-indexes` |
| `docs/<งาน>` | `docs/api-contract` |

### ข้อความ commit

ใช้รูปแบบ `ประเภท: อธิบายสั้น ๆ` เช่น `feat: เพิ่ม POST /auth/login`, `fix: แก้ราคารวมในตะกร้า`, `docs: อัปเดต api.md`

### กติกา Pull Request

- 1 PR แก้ฝั่งเดียว (`server/` หรือ `client/`) ถ้าเป็นไปได้
- อย่างน้อย 1 คนรีวิวก่อน merge
- อธิบายใน PR ว่าทำอะไร และทดสอบยังไง

---

## 7. วิธีเริ่มทำงานสำหรับสมาชิกใหม่

```bash
# 1. ดึงโปรเจกต์
git clone https://github.com/<username>/mini-shop.git
cd mini-shop

# 2. ติดตั้งแพ็กเกจ
cd server && npm install
cd ../client && npm install

# 3. ตั้งค่า BE และ FE
cd ../server && cp .env.example .env
cd ../client && cp .env.example .env
# แก้ไขค่า DATABASE_URL, TEST_DATABASE_URL, JWT_SECRET และ CORS_ORIGIN ใน server/.env

# 4. สร้างฐานข้อมูลและตาราง
psql -U postgres -c "CREATE DATABASE mini_shop;"
psql -U postgres -c "CREATE DATABASE mini_shop_test;"
psql -U postgres -d mini_shop -f server/src/db/schema.sql
psql -U postgres -d mini_shop -f server/src/db/migrations/002_add_indexes.sql
psql -U postgres -d mini_shop -f server/src/db/migrations/003_order_status_check.sql
psql -U postgres -d mini_shop -f server/src/db/seed.sql

# 5. รัน (เปิด 2 terminal)
cd server && npm run dev      # http://localhost:3000
cd client && npm run dev      # http://localhost:5173
```

**ข้อควรระวัง**
- `.env` ห้าม commit และห้ามส่งทางแชต
- ถ้ารัน `schema.sql` ซ้ำจะ error `already exists` ให้ลบฐานข้อมูลแล้วสร้างใหม่
- ก่อนรันคำสั่ง npm ให้เช็กด้วย `pwd` ว่าอยู่โฟลเดอร์ `server` หรือ `client` ถูกต้อง

---

## 8. Definition of Done (เมื่อไหร่ถือว่าเสร็จ)

ฟีเจอร์หนึ่งชิ้นถือว่าเสร็จเมื่อ:

- [ ] BE: endpoint ทำงานตาม contract และตอบ error code ถูกต้อง
- [ ] BE: ตรวจสิทธิ์และ validate input แล้ว
- [ ] FE: หน้าจอเรียก API จริงได้ มี loading และ error state
- [ ] ทดสอบร่วมกันแล้วทั้งสองฝั่ง
- [ ] อัปเดต `docs/api.md` และ `PLAN.md`
- [ ] merge เข้า `main` ผ่าน Pull Request

---

## 9. จุดเสี่ยงที่ต้องระวัง

| ความเสี่ยง | วิธีป้องกัน |
|---|---|
| สองคนซื้อสินค้าชิ้นสุดท้ายพร้อมกัน / deadlock | checkout ใช้ transaction, ล็อกแถว `FOR UPDATE OF p ORDER BY p.id ASC` และเช็ก stock ใน transaction เดียวกัน |
| การเช็ก stock ในตะกร้าเป็นแค่เบื้องต้น | สินค้าในตะกร้ายังไม่ถูกจองจริง ต้องตรวจและตัด stock อีกครั้งใน `POST /orders` และคืน `409` เมื่อไม่พอ |
| ราคาถูกแก้จาก FE | BE คำนวณราคารวมเองจากฐานข้อมูลและไม่รับรายการสินค้าจาก FE |
| ผู้ใช้ทั่วไปเรียก API แอดมินหรือเข้าถึงออเดอร์คนอื่น | BE ตรวจ role ทุกครั้ง (`requireAdmin`) และตรวจเจ้าของออเดอร์ (ออเดอร์คนอื่นตอบ `404`) |
| ประวัติคำสั่งซื้อเพี้ยนเมื่อแก้ราคา/ลบสินค้า | `order_items.price` เก็บราคา ณ ตอนซื้อ และห้ามลบสินค้าที่มีประวัติสั่งซื้อ (`DELETE` ดัก `23503` ตอบ `409`) |
| Cascade ของ `cart_items` เมื่อลบผู้ใช้หรือสินค้า | `cart_items` ใช้ `ON DELETE CASCADE` ต่างจาก `order_items` ที่เก็บประวัติการซื้อไว้ |
| เผลอรัน admin seed บน production | แยก `seed.dev-admin.sql` ออกจาก `seed.sql` พร้อมคำเตือน และสร้างแอดมิน production ด้วยรหัสผ่านใหม่ผ่าน `create-admin.js` |
| JWT ไม่มีวันหมดอายุหรือขาด `JWT_SECRET` | บังคับ `JWT_SECRET` ก่อน start server และตั้งอายุ token ผ่าน `JWT_EXPIRES_IN` |
| Brute-force รหัสผ่านที่ endpoint login | ใช้ `express-rate-limit` จำกัดจำนวนครั้งที่ `POST /auth/login` |
| รหัสผ่านหรือ secret หลุดขึ้น GitHub | `.env` อยู่ใน `.gitignore`, ห้ามเขียนรหัสผ่านจริงลงโค้ดหรือเอกสาร ใช้ `.env.example` เป็นแม่แบบ |
| SQL injection | ใช้ parameterized query (`$1`, `$2`) เสมอ |
| โครงสร้างตารางของแต่ละเครื่องไม่ตรงกัน | ทุกการแก้ตารางเป็นไฟล์ SQL ใน `server/src/db/migrations/` |

---

## 10. บันทึกความคืบหน้า

| วันที่ | สิ่งที่ทำ | ผู้ทำ |
|---|---|---|
| 2026-12-01 | วางโครงโปรเจกต์, ตั้ง Git, ทำ Express + PostgreSQL, `GET /products`, หน้ารายการสินค้า | (ชื่อ) |
| 2026-12-01 | เพิ่ม DB migrations (`002`, `003`), แยก `seed.dev-admin.sql`, แก้ BE ครบตาม contract (Cart, Orders pay/cancel + status table, DELETE 204/409, CORS/JWT/rate-limit), อัปเดต FE, เพิ่มเทสต์บน `mini_shop_test` และจัดทำเอกสาร | (ชื่อ) |
