# AGENTS.md — กติกาการทำงานสำหรับโปรเจกต์ Mini Shop

อ่าน `PLAN.md`, `docs/api.md`, `docs/DECISIONS.md` และ `README.md` ก่อนเริ่มแก้ไขโค้ดเสมอ

## กติกาที่ห้ามละเมิด
1. **Git safety**: ห้าม `git push`, ห้าม `merge` เข้า `main`, ห้ามแก้ git history (`rebase`, `push --force`, `reset --hard`)
2. **Branch & Commit**: ทำงานบน branch ใหม่แยกตามงาน (`be/...`, `fe/...`, `db/...`, `docs/...`) และ commit เป็นก้อนเล็ก ๆ รูปแบบ `"feat: ..."`, `"fix: ..."`, `"docs: ..."`
3. **ห้ามหลุดความลับ**: ห้าม commit ไฟล์ `.env` หรือความลับใด ๆ และห้ามเขียนรหัสผ่านจริงลงในโค้ดหรือเอกสาร
4. **ห้ามเปลี่ยนโครงสร้างโฟลเดอร์**: ห้ามย้ายหรือเปลี่ยนชื่อโฟลเดอร์โปรเจกต์ (หากพบโฟลเดอร์ `mini-shop` ซ้อนกัน ให้รายงานเท่านั้น)
5. **ความปลอดภัยฐานข้อมูล**: ห้ามลบข้อมูลในฐานข้อมูลพัฒนาหรือ `DROP DATABASE` โดยไม่ได้รับอนุญาต หากแก้ schema ให้สร้างไฟล์ migration ใหม่ใน `server/src/db/migrations/` เท่านั้น
6. **ความปลอดภัย Backend**: ใช้ parameterized query (`$1`, `$2`) เสมอ คำนวณราคา/ยอดรวมและตรวจสิทธิ์ที่ BE เท่านั้น และดึง `userId` จาก JWT (`req.user.id`) เสมอ
7. **เมื่อไม่แน่ใจ**: ห้ามหยุดรอหากยังไปต่อได้ ให้เลือกสมมติฐานที่ปลอดภัยที่สุด ทำต่อ แล้วบันทึกคำถาม สมมติฐาน และไฟล์ที่ได้รับผลกระทบลง `QUESTIONS.md` (หยุดถามเฉพาะกรณีที่ไปต่อไม่ได้จริง ๆ)

## วิธีรันและทดสอบ
- **Backend tests** (ใช้ฐานข้อมูล `*_test` แยกจาก dev เสมอ):
  ```bash
  cd server && npm test
  ```
- **Frontend lint & build**:
  ```bash
  cd client && npm run lint && npm run build
  ```
- **Dev servers**:
  - Backend: `cd server && npm run dev` (ต้องตั้ง `JWT_SECRET` และ `CORS_ORIGIN` ใน `server/.env`)
  - Frontend: `cd client && npm run dev` (ตั้ง `VITE_API_URL` ใน `client/.env`)
