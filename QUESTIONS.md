# QUESTIONS.md — คำถามและสมมติฐานระหว่างการทำงาน

บันทึกข้อสงสัย สมมติฐานที่ปลอดภัยที่สุดที่เลือกใช้ และไฟล์ที่ได้รับผลกระทบ

---

## 1. การเพิ่ม dependency `express-rate-limit` สำหรับ `POST /auth/login`
- **คำถาม**: ใช้ไลบรารีใดในการทำ rate limit และตั้งค่าจำนวนครั้ง/หน้าต่างเวลาเท่าไร
- **สมมติฐานที่ใช้**: เพิ่ม `express-rate-limit` และตั้งค่าเริ่มต้น 20 ครั้งต่อ 15 นาทีต่อ IP (ปรับได้ผ่าน `LOGIN_RATE_LIMIT_MAX` ใน env เพื่อความยืดหยุ่นทั้งบน production และใน test suite)
- **ไฟล์ที่ได้รับผลกระทบ**: `server/package.json`, `server/package-lock.json`, `server/src/routes/auth.js`, `server/.env.example`

## 2. ลำดับหมายเลข migration ของ `orders_status_check`
- **คำถาม**: ในคำสั่งอ้างอิงตัวอย่าง `migrations/002_order_status_check.sql` แต่ในโปรเจกต์มี `002_add_indexes.sql` อยู่แล้ว ควรใช้หมายเลขใด
- **สมมติฐานที่ใช้**: ใช้ชื่อ `server/src/db/migrations/003_order_status_check.sql` เพื่อไม่ให้เลข migration ซ้ำกับ `002_add_indexes.sql` ที่มีอยู่แล้ว
- **ไฟล์ที่ได้รับผลกระทบ**: `server/src/db/migrations/003_order_status_check.sql`, `README.md`, `docs/DECISIONS.md`

## 3. รูปแบบ response ของ `PATCH /cart/items/:productId`, `DELETE /cart/items/:productId` และ `GET /orders/:id` สำหรับคนอื่น
- **คำถาม**:
  1) `PATCH /cart/items/:productId` และ `DELETE /cart/items/:productId` ควรคืนข้อมูลรูปแบบใด
  2) `GET /orders/:id` เมื่อผู้ใช้คนอื่นเรียก ควรคืน `403` หรือ `404`
- **สมมติฐานที่ใช้**:
  1) ให้ `PATCH` และ `DELETE` บนตะกร้าคืน `{ items, total }` รูปแบบเดียวกับ `GET /cart` และ `POST /cart/items` เพื่อให้ FE อัปเดต state ตะกร้าได้ทันทีโดยไม่ต้องยิง request ซ้ำ
  2) ให้ `GET /orders/:id` คืน `404` เมื่อออเดอร์ไม่ใช่ของผู้ใช้ (ยกเว้น admin) สอดคล้องกับ `POST /orders/:id/pay` และ `POST /orders/:id/cancel` เพื่อไม่เปิดเผยการมีอยู่ของ order ID ผู้อื่น
- **ไฟล์ที่ได้รับผลกระทบ**: `server/src/controllers/cartController.js`, `server/src/controllers/ordersController.js`, `docs/api.md`

## 4. พฤติกรรม CORS เมื่อไม่ได้ตั้งค่า `CORS_ORIGIN`
- **คำถาม**: หากไม่ได้กำหนด `CORS_ORIGIN` ใน environment ควรเปิดกว้าง (`*`) หรือปิด cross-origin
- **สมมติฐานที่ใช้**: ปิด cross-origin browser requests (`origin: false`) เพื่อความปลอดภัยเป็นค่าเริ่มต้น (safe default) แล้วให้กำหนด `CORS_ORIGIN` ใน `server/.env` บนแต่ละเครื่อง/สภาพแวดล้อมเอง โดยไม่ hardcode `localhost` ในโค้ดหรือ `.env.example`
- **ไฟล์ที่ได้รับผลกระทบ**: `server/src/app.js`, `server/.env.example`, `server/.env` (ในเครื่องเท่านั้น ไม่ commit)

## 5. การแยก dev admin seed โดยไม่เขียนรหัสผ่านจริงลงไฟล์
- **คำถาม**: กติกาข้อ 3 ห้ามเขียนรหัสผ่านจริงลงโค้ดหรือเอกสาร แต่ต้องมี `seed.dev-admin.sql` สำหรับ dev
- **สมมติฐานที่ใช้**: ใส่ placeholder `<BCRYPT_HASH_FROM_ENV>` ใน `server/src/db/seed.dev-admin.sql` พร้อมคำเตือนห้ามรันบน production และเพิ่มสคริปต์ `server/src/db/create-admin.js` ที่รับ `ADMIN_EMAIL` และ `ADMIN_PASSWORD` จาก env สำหรับสร้างแอดมินทั้งบน dev และ production โดยไม่มีรหัสผ่านจริงในโค้ดหรือเอกสาร
- **ไฟล์ที่ได้รับผลกระทบ**: `server/src/db/seed.sql`, `server/src/db/seed.dev-admin.sql`, `server/src/db/create-admin.js`, `README.md`

## 6. ฐานข้อมูลแยกสำหรับรันเทสต์อัตโนมัติ
- **คำถาม**: ฐานข้อมูลทดสอบควรเชื่อมต่ออย่างไรเพื่อไม่ให้กระทบข้อมูลใน `mini_shop`
- **สมมติฐานที่ใช้**: ใช้ `TEST_DATABASE_URL` (ต้องลงท้ายด้วย `_test`) หรือแปลงชื่อฐานข้อมูลจาก `DATABASE_URL` เป็น `<db>_test` (`mini_shop_test`) และสร้างฐานข้อมูล `mini_shop_test` แยกไว้สำหรับ `npm test`
- **ไฟล์ที่ได้รับผลกระทบ**: `server/tests/api.test.js`, `server/.env.example`, `README.md`
