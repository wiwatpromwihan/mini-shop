import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { apiFetch } from '../api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

const FALLBACK_IMG = 'https://placehold.co/400x400?text=No+Image';

export default function ProductDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const { addToCart } = useCart();
  const navigate = useNavigate();

  const [product, setProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [adding, setAdding] = useState(false);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    apiFetch(`/products/${id}`)
      .then(setProduct)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  async function handleAddToCart(e) {
    e.preventDefault();
    if (!user) {
      navigate('/login', { state: { from: `/products/${id}` } });
      return;
    }
    setAdding(true);
    setFeedback(null);
    try {
      await addToCart(product.id, quantity);
      setFeedback({ type: 'success', text: 'เพิ่มสินค้าลงตะกร้าเรียบร้อยแล้ว' });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setAdding(false);
    }
  }

  if (loading) return <p className="status-msg">กำลังโหลดรายละเอียดสินค้า...</p>;
  if (error) return <div className="alert alert-error">{error}</div>;
  if (!product) return null;

  return (
    <div>
      <p style={{ marginBottom: 16 }}>
        <Link to="/" className="btn btn-outline btn-sm">
          ← กลับหน้าสินค้า
        </Link>
      </p>

      <div className="detail-layout">
        <img
          src={product.image_url || FALLBACK_IMG}
          alt={product.name}
          className="detail-img"
        />

        <div>
          <h1>{product.name}</h1>
          <p style={{ marginBottom: 16 }}>{product.description || 'ไม่มีคำอธิบายสินค้า'}</p>
          <p className="price" style={{ fontSize: '1.5rem', marginBottom: 8 }}>
            ฿{Number(product.price).toLocaleString()}
          </p>
          <p className={`stock-text ${product.stock === 0 ? 'stock-out' : ''}`}>
            {product.stock > 0 ? `คงเหลือในสต็อก ${product.stock} ชิ้น` : 'สินค้าหมด'}
          </p>

          {feedback && (
            <div
              className={`alert ${
                feedback.type === 'success' ? 'alert-success' : 'alert-error'
              }`}
              style={{ marginTop: 16 }}
            >
              {feedback.text}
            </div>
          )}

          <form onSubmit={handleAddToCart} className="detail-actions">
            <input
              type="number"
              min={1}
              max={Math.max(1, product.stock)}
              value={quantity}
              onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
              className="input qty-input"
              disabled={product.stock === 0}
            />
            <button
              type="submit"
              className="btn btn-primary"
              disabled={product.stock === 0 || adding}
            >
              {adding ? 'กำลังเพิ่ม...' : 'เพิ่มลงตะกร้า'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

