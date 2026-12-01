import { useEffect, useState } from 'react';
import { API_URL } from '../api';
import ProductCard from '../components/ProductCard';

export default function ProductList() {
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        fetch(`${API_URL}/products`)
            .then((res) => {
                if (!res.ok) throw new Error('โหลดสินค้าไม่สำเร็จ');
                return res.json();
            })
            .then(setProducts)
            .catch((err) => setError(err.message))
            .finally(() => setLoading(false));
    }, []);

    if (loading) return <p>กำลังโหลด...</p>;
    if (error) return <p>เกิดข้อผิดพลาด: {error}</p>;
    if (products.length === 0) return <p>ยังไม่มีสินค้า</p>;

    return (
        <div className="grid">
            {products.map((p) => (
                <ProductCard key={p.id} product={p} />
            ))}
        </div>
    );
}