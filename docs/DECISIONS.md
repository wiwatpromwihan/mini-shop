# Architectural & Design Decisions (Mini Shop)

เอกสารนี้บันทึกข้อตกลงทางเทคนิคและเหตุผลเพื่อใช้ร่วมกันทั้งทีม BE, FE และ DB

## 1. Cart: บวกทบจำนวนเมื่อเพิ่มสินค้าเดิม และเช็ก stock เป็นการกันเบื้องต้น
- **ข้อตกลง**: `POST /cart/items` บวกทบ `quantity` เข้ากับจำนวนเดิมใน `cart_items` และตรวจไม่ให้เกิน `products.stock` ณ เวลานั้น (เกินตอบ `409 { error: "Not enough stock", available }`) ส่วน `PATCH /cart/items/:productId` ใช้ตั้งจำนวนตรง ๆ (>= 1) และ `DELETE` ใช้ลบออก (ไม่ใช้ `quantity = 0` ในการลบ)
- **เหตุผล**: การกด "เพิ่มลงตะกร้า" ซ้ำจากหน้าร้านควรเพิ่มจำนวนสินค้า ไม่ใช่เขียนทับของเดิม การตรวจ stock ในตะกร้าเป็นเพียงการแจ้งเตือนเบื้องต้นให้ผู้ใช้เพราะยังไม่ได้ตัด stock จริงจนกว่าจะ checkout

## 2. Checkout (`POST /orders`): อ่านจาก DB และล็อกแถวสินค้าเรียงตาม `products.id`
- **ข้อตกลง**: `POST /orders` ไม่รับรายการสินค้าหรือราคาจาก FE แต่ดึงจาก `cart_items` ของ `req.user.id` ใน transaction เดียว ล็อกสินค้าด้วย `SELECT ... FOR UPDATE OF p ORDER BY p.id ASC` ตรวจ stock, คำนวณราคารวมที่ BE, บันทึกราคาลง `order_items.price`, ตัด stock และล้างตะกร้า
- **เหตุผล**: ป้องกันการปลอมราคาจากฝั่ง client, ป้องกัน race condition เมื่อซื้อสินค้าชิ้นสุดท้ายพร้อมกัน และเรียงลำดับ lock ตาม `p.id ASC` เพื่อป้องกัน deadlock เมื่อมีคำสั่งซื้อหลายรายการที่มีสินค้าซ้อนกัน

## 3. ตารางสถานะคำสั่งซื้อและการคืน stock ตอนยกเลิก
- **ข้อตกลง**: อนุญาตเฉพาะการเปลี่ยนสถานะตามตาราง `pending -> paid | cancelled`, `paid -> shipped | cancelled`, `shipped -> completed` โดย `completed` และ `cancelled` เป็นสถานะสุดท้าย (นอกเหนือจากนี้ตอบ `409 Invalid status transition`) และบังคับด้วย DB constraint `orders_status_check` ใน `migrations/003_order_status_check.sql`
- **เหตุผล**: ป้องกันการข้ามขั้นตอน, การย้อนสถานะหลังส่งแล้ว และการยกเลิกซ้ำที่จะทำให้คืน stock เบิ้ล

## 4. `POST /orders/:id/pay` และ `POST /orders/:id/cancel` ตอบ `404` สำหรับออเดอร์ของคนอื่น
- **ข้อตกลง**: เจ้าของออเดอร์เท่านั้นที่จ่ายเงินหรือยกเลิก (`pending` เท่านั้น) ได้ หากไม่ใช่เจ้าของตอบ `404 Order not found` เช่นเดียวกับ `GET /orders/:id`
- **เหตุผล**: ไม่เปิดเผยการมีอยู่ของ order ID ของผู้อื่น (IDOR defense-in-depth)

## 5. `DELETE /products/:id`: Hard delete + ดัก `23503` ตอบ `409` และใช้ `stock = 0` แทนการซ่อนสินค้า
- **ข้อตกลง**: ยิง `DELETE FROM products WHERE id = $1` โดยตรงโดยไม่ `SELECT` เช็กก่อน และดัก PostgreSQL FK violation `23503` เพื่อตอบ `409 { error: "Product has order history and cannot be deleted" }` สำเร็จตอบ `204` ฝั่ง FE แสดงคำแนะนำให้ตั้ง `stock = 0` แทน
- **เหตุผล**: ลด query ซ้ำซ้อนและป้องกัน race condition ระหว่างช่วงเช็กกับลบ อีกทั้งรักษาประวัติ `order_items` ไว้อ้างอิงได้โดยไม่ต้องเพิ่มคอลัมน์ soft delete

## 6. ความปลอดภัยและการตั้งค่า Environment
- **ข้อตกลง**: บังคับ `JWT_SECRET` ต้องมีค่าก่อนเริ่ม server, ตั้งอายุ token ผ่าน `JWT_EXPIRES_IN`, อ่าน `CORS_ORIGIN` จาก env โดยไม่ hardcode `localhost` ในโค้ดหรือ `.env.example`, เพิ่ม rate limit บน `POST /auth/login`, แยก seed แอดมินสำหรับ dev ออกเป็น `seed.dev-admin.sql` (พร้อมคำเตือนห้ามรันบน production) และแยกฐานข้อมูลทดสอบเป็น `*_test`
- **เหตุผล**: ป้องกันความลับหลุด, ป้องกันการใช้รหัสผ่าน dev บน production, ป้องกัน brute-force login และป้องกันเทสต์ทำลายข้อมูลพัฒนา
