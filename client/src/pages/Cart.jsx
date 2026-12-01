import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';

export default function Cart() {
  const { items, total, loading, updateQuantity, removeItem } = useCart();
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');

  async function handleQtyChange(productId, nextQty) {
    if (nextQty < 1) return;
    setError('');
    setBusyId(productId);
    try {
      await updateQuantity(productId, nextQty);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  async function handleRemove(productId) {
    setError('');
    setBusyId(productId);
    try {
      await removeItem(productId);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  if (loading && items.length === 0) {
    return <p className="status-msg">กำลังโหลดตะกร้าสินค้า...</p>;
  }

  return (
    <div>
      <h1>ตะกร้าสินค้า</h1>
      {error && <div className="alert alert-error">{error}</div>}

      {items.length === 0 ? (
        <div className="panel">
          <p className="status-msg" style={{ padding: 0, marginBottom: 14 }}>
            ยังไม่มีสินค้าในตะกร้า
          </p>
          <Link to="/" className="btn btn-primary btn-sm">
            เลือกซื้อสินค้า
          </Link>
        </div>
      ) : (
        <>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>สินค้า</th>
                  <th>ราคา/ชิ้น</th>
                  <th>จำนวน</th>
                  <th>รวมย่อย</th>
                  <th>จัดการ</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => {
                  const isBusy = busyId === item.productId;
                  return (
                    <tr key={item.productId}>
                      <td>
                        <Link
                          to={`/products/${item.productId}`}
                          style={{ fontWeight: 600, color: 'var(--text-strong)' }}
                        >
                          {item.name}
                        </Link>
                      </td>
                      <td>฿{Number(item.price).toLocaleString()}</td>
                      <td>
                        <div className="row-actions">
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            disabled={isBusy || item.quantity <= 1}
                            onClick={() => handleQtyChange(item.productId, item.quantity - 1)}
                          >
                            -
                          </button>
                          <span>{item.quantity}</span>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            disabled={isBusy || item.quantity >= item.stock}
                            onClick={() => handleQtyChange(item.productId, item.quantity + 1)}
                          >
                            +
                          </button>
                        </div>
                      </td>
                      <td>฿{Number(item.subtotal).toLocaleString()}</td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          disabled={isBusy}
                          onClick={() => handleRemove(item.productId)}
                        >
                          ลบ
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="summary-bar">
            <div>
              <span className="stock-text">ยอดรวมทั้งหมด</span>
              <div className="price" style={{ fontSize: '1.4rem' }}>
                ฿{Number(total).toLocaleString()}
              </div>
            </div>
            <Link to="/checkout" className="btn btn-primary">
              ดำเนินการสั่งซื้อ
            </Link>
          </div>
        </>
      )}
    </div>
  );
}
