import { useEffect, useState } from 'react';
import { apiFetch } from '../api';
import ProductCard from '../components/ProductCard';

export default function ProductList() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    apiFetch('/products')
      .then(setProducts)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p className="status-msg">กำลังโหลดสินค้า...</p>;
  if (error) return <div className="alert alert-error">เกิดข้อผิดพลาด: {error}</div>;
  if (products.length === 0) return <p className="status-msg">ยังไม่มีสินค้า</p>;

  return (
    <>
      <h1>สินค้าทั้งหมด</h1>
      <div className="grid">
        {products.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </>
  );
}
