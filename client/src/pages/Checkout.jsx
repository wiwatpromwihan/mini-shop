import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiFetch } from '../api';
import { useCart } from '../context/CartContext';

export default function Checkout() {
  const { items, total, refreshCart } = useCart();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function handleSimulatePayment() {
    setError('');
    setSubmitting(true);
    try {
      const order = await apiFetch('/orders', { method: 'POST' });
      await refreshCart();
      await apiFetch(`/orders/${order.id}/pay`, { method: 'POST' });
      navigate('/orders', { state: { paidOrderId: order.id } });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (items.length === 0) {
    return (
      <div className="panel">
        <h2>ชำระเงิน</h2>
        <p className="status-msg" style={{ padding: 0, marginBottom: 14 }}>
          ไม่มีสินค้าในตะกร้าสำหรับสั่งซื้อ
        </p>
        <Link to="/" className="btn btn-primary btn-sm">
          กลับไปเลือกสินค้า
        </Link>
      </div>
    );
  }

  return (
    <div>
      <h1>สรุปคำสั่งซื้อ</h1>
      {error && <div className="alert alert-error">{error}</div>}

      <div className="panel">
        <div className="table-wrap" style={{ marginBottom: 20 }}>
          <table>
            <thead>
              <tr>
                <th>สินค้า</th>
                <th>จำนวน</th>
                <th>ราคา/ชิ้น</th>
                <th>รวมย่อย</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.productId}>
                  <td>{item.name}</td>
                  <td>{item.quantity}</td>
                  <td>฿{Number(item.price).toLocaleString()}</td>
                  <td>฿{Number(item.subtotal).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="summary-bar" style={{ marginTop: 0 }}>
          <div>
            <span className="stock-text">ยอดสุทธิที่ต้องชำระ</span>
            <div className="price" style={{ fontSize: '1.5rem' }}>
              ฿{Number(total).toLocaleString()}
            </div>
          </div>
          <div className="row-actions">
            <Link to="/cart" className="btn btn-outline">
              กลับไปแก้ไขตะกร้า
            </Link>
            <button
              type="button"
              className="btn btn-primary"
              disabled={submitting}
              onClick={handleSimulatePayment}
            >
              {submitting ? 'กำลังดำเนินการ...' : 'จำลองการจ่ายเงิน'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
