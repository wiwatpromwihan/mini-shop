-- Seed sample products for mini_shop (idempotent, safe for initial catalog)

INSERT INTO products (name, description, price, stock, image_url)
SELECT * FROM (
  VALUES
    ('เสื้อยืดสีขาว', 'เสื้อยืดผ้าคอตตอน 100% ใส่สบาย', 250.00, 20, 'https://placehold.co/400x400?text=T-Shirt'),
    ('หมวกแก๊ป', 'หมวกแก๊ปปรับสายได้ กันแดดดี', 180.00, 15, 'https://placehold.co/400x400?text=Cap'),
    ('กระเป๋าผ้า', 'กระเป๋าผ้าแคนวาส ทนทาน ใส่ของได้เยอะ', 120.00, 30, 'https://placehold.co/400x400?text=Tote+Bag')
) AS v(name, description, price, stock, image_url)
WHERE NOT EXISTS (SELECT 1 FROM products);
