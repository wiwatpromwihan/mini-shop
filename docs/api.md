# Mini Shop API Contract

สำหรับ endpoint ที่ต้องยืนยันตัวตน ให้ส่ง Header:
```text
Authorization: Bearer <token>
```

Error format มาตรฐาน:
```json
{ "error": "คำอธิบายข้อผิดพลาด" }
```

---

## 1. Health

### `GET /health` (Public)
- **Response `200`**: `{ "status": "ok" }`

---

## 2. Auth

### `POST /auth/register` (Public)
- **Body**: `{ "email": "user@example.com", "password": "<min-6-chars>" }`
- **Response `201`**:
  ```json
  {
    "token": "<jwt>",
    "user": { "id": 1, "email": "user@example.com", "role": "customer", "created_at": "..." }
  }
  ```
- **Errors**: `400` (อีเมลหรือรหัสผ่านไม่ถูกต้อง), `409` (`Email already registered`)

### `POST /auth/login` (Public, Rate Limited)
จำกัดจำนวนครั้งต่อ IP (ค่าเริ่มต้น 20 ครั้ง / 15 นาที ปรับผ่าน `LOGIN_RATE_LIMIT_MAX`)
- **Body**: `{ "email": "user@example.com", "password": "<password>" }`
- **Response `200`**:
  ```json
  {
    "token": "<jwt>",
    "user": { "id": 1, "email": "user@example.com", "role": "customer", "created_at": "..." }
  }
  ```
- **Errors**: `400`, `401` (`Invalid credentials`), `429` (`Too many login attempts, please try again later`)

### `GET /auth/me` (Auth required)
- **Response `200`**: `{ "user": { "id": 1, "email": "...", "role": "customer", "created_at": "..." } }`
- **Errors**: `401`

---

## 3. Products

### `GET /products` (Public)
- **Response `200`**: `[{ "id": 1, "name": "...", "description": "...", "price": "250.00", "stock": 20, "image_url": "..." }]`

### `GET /products/:id` (Public)
- **Response `200`**: `{ "id": 1, "name": "...", "description": "...", "price": "250.00", "stock": 20, "image_url": "..." }`
- **Errors**: `400` (`productId must be a positive integer`), `404` (`Product not found`)

### `POST /products` (Admin)
- **Body**: `{ "name": "ชื่อสินค้า", "description": "...", "price": 250, "stock": 10, "image_url": "https://..." }`
- **Response `201`**: product object
- **Errors**: `400`, `401`, `403`

### `PUT /products/:id` (Admin)
- **Body**: ส่งเฉพาะฟิลด์ที่ต้องการแก้ หรือส่งทั้งหมด (`name`, `description`, `price`, `stock`, `image_url`)
- **Response `200`**: updated product object
- **Errors**: `400`, `401`, `403`, `404`

### `DELETE /products/:id` (Admin)
ลบจริง (hard delete) โดยดัก PostgreSQL FK error `23503` หากสินค้าถูกอ้างอิงใน `order_items`
- **Response `204`**: No Content
- **Errors**: `400` (id ไม่ใช่จำนวนเต็มบวก), `401`, `403`, `404` (`Product not found`), `409` (`Product has order history and cannot be deleted`)

---

## 4. Cart (Auth required)

### `GET /cart`
คำนวณราคาจากตาราง `products` ปัจจุบัน ค่าตัวเลข (`price`, `subtotal`, `total`) ส่งเป็น `number`
- **Response `200`**:
  ```json
  {
    "items": [
      {
        "productId": 1,
        "name": "เสื้อยืดสีขาว",
        "price": 250,
        "imageUrl": "https://...",
        "quantity": 2,
        "stock": 20,
        "subtotal": 500
      }
    ],
    "total": 500
  }
  ```
- **ตะกร้าว่าง `200`**: `{ "items": [], "total": 0 }`

### `POST /cart/items`
บวกทบจำนวนกับของเดิมในตะกร้าและเช็กเบื้องต้นไม่ให้เกิน `stock`
- **Body**: `{ "productId": 1, "quantity": 1 }` (`quantity` ต้องเป็นจำนวนเต็ม >= 1)
- **Response `200`**: รูปแบบเดียวกับ `GET /cart` (`{ "items": [...], "total": ... }`)
- **Errors**: `400` (ข้อมูลผิด), `401`, `404` (`Product not found`), `409` (`{ "error": "Not enough stock", "available": 3 }`)

### `PATCH /cart/items/:productId`
ตั้งจำนวนสินค้าในตะกร้าตรง ๆ (ห้ามใช้ `quantity = 0` เพื่อลบ ให้ใช้ `DELETE`)
- **Body**: `{ "quantity": 3 }` (จำนวนเต็ม >= 1)
- **Response `200`**: รูปแบบเดียวกับ `GET /cart`
- **Errors**: `400`, `401`, `404`, `409` (`{ "error": "Not enough stock", "available": 3 }`)

### `DELETE /cart/items/:productId`
- **Response `200`**: รูปแบบเดียวกับ `GET /cart`
- **Errors**: `400`, `401`, `404` (`Cart item not found`)

---

## 5. Orders (Auth required)

ตารางสถานะที่อนุญาต:
- `pending` -> `paid` | `cancelled`
- `paid` -> `shipped` | `cancelled`
- `shipped` -> `completed`
- `completed`, `cancelled` -> สถานะสุดท้าย

### `POST /orders`
อ่านสินค้าจาก `cart_items` ใน DB ของผู้ใช้ (ไม่รับรายการจาก body) ทำงานใน transaction เดียว:
1. ล็อกแถวสินค้าด้วย `SELECT ... FOR UPDATE OF p ORDER BY p.id ASC`
2. ตรวจ stock ใน transaction
3. สร้าง `orders` สถานะ `pending` และ `order_items` (บันทึกราคา ณ ตอนซื้อ)
4. ตัด stock และล้าง `cart_items`
- **Response `201`**:
  ```json
  {
    "id": 1,
    "user_id": 2,
    "status": "pending",
    "total": 500,
    "created_at": "...",
    "items": [
      { "productId": 1, "productName": "เสื้อยืดสีขาว", "imageUrl": "...", "quantity": 2, "price": 250 }
    ]
  }
  ```
- **Errors**: `400` (`Cart is empty`), `401`, `409` (`{ "error": "Not enough stock", "productId": 1, "available": 0 }`)

### `GET /orders`
ดึงประวัติคำสั่งซื้อของผู้ใช้ที่ login อยู่
- **Response `200`**: array of orders

### `GET /orders/:id`
ดึงรายละเอียดคำสั่งซื้อ (เจ้าของหรือ admin เท่านั้น ออเดอร์ของคนอื่นตอบ `404`)
- **Response `200`**: order object with `items`
- **Errors**: `400`, `401`, `404` (`Order not found`)

### `POST /orders/:id/pay` (Owner only)
จำลองการจ่ายเงิน เปลี่ยนสถานะ `pending` -> `paid`
- **Response `200`**: `{ "id": 1, "user_id": 2, "status": "paid", "total": 500, "created_at": "..." }`
- **Errors**: `400`, `401`, `404` (`Order not found` รวมถึงออเดอร์ของคนอื่น), `409` (`Invalid status transition`)

### `POST /orders/:id/cancel` (Owner only)
ยกเลิกคำสั่งซื้อของตนเอง (ได้เฉพาะ `pending` -> `cancelled`) และคืน `stock` ใน transaction เดียวกัน
- **Response `200`**: `{ "id": 1, "user_id": 2, "status": "cancelled", "total": 500, "created_at": "..." }`
- **Errors**: `400`, `401`, `404` (`Order not found` รวมถึงออเดอร์ของคนอื่น), `409` (`Invalid status transition`)

---

## 6. Admin Orders (Admin required)

### `GET /admin/orders`
ดึงคำสั่งซื้อทั้งหมดในระบบ พร้อม `user_email` และ `items`
- **Response `200`**: array of orders
- **Errors**: `401`, `403`

### `PATCH /admin/orders/:id/status`
เปลี่ยนสถานะตามตารางที่อนุญาตภายใน transaction (ล็อกแถวด้วย `FOR UPDATE`) และคืน `stock` ทันทีเมื่อเปลี่ยนเป็น `cancelled` (คืนได้ครั้งเดียว)
- **Body**: `{ "status": "shipped" }`
- **Response `200`**: updated order object
- **Errors**: `400` (`Invalid status`), `401`, `403`, `404` (`Order not found`), `409` (`Invalid status transition`)
