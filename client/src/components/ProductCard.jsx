import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

const FALLBACK_IMG = 'https://placehold.co/400x400?text=No+Image';

export default function ProductCard({ product }) {
  const { user } = useAuth();
  const { addToCart } = useCart();
  const navigate = useNavigate();
  const [adding, setAdding] = useState(false);
  const [msg, setMsg] = useState('');

  async function handleAdd() {
    if (!user) {
      navigate('/login', { state: { from: '/' } });
      return;
    }
    setAdding(true);
    setMsg('');
    try {
      await addToCart(product.id, 1);
      setMsg('เพิ่มลงตะกร้าแล้ว');
      setTimeout(() => setMsg(''), 1800);
    } catch (err) {
      setMsg(err.message);
    } finally {
      setAdding(false);
    }
  }

  return (
    <div className="card">
      <Link to={`/products/${product.id}`}>
        <img src={product.image_url || FALLBACK_IMG} alt={product.name} />
      </Link>
      <h3>
        <Link to={`/products/${product.id}`}>{product.name}</Link>
      </h3>
      <p className="card-desc">{product.description}</p>
      <div className="card-footer">
        <strong className="price">฿{Number(product.price).toLocaleString()}</strong>
        <span className={`stock-text ${product.stock === 0 ? 'stock-out' : ''}`}>
          {product.stock > 0 ? `เหลือ ${product.stock} ชิ้น` : 'สินค้าหมด'}
        </span>
      </div>
      <button
        type="button"
        className="btn btn-primary btn-sm"
        disabled={product.stock === 0 || adding}
        onClick={handleAdd}
      >
        {adding ? 'กำลังเพิ่ม...' : 'เพิ่มลงตะกร้า'}
      </button>
      {msg && <small className="stock-text">{msg}</small>}
    </div>
  );
}
