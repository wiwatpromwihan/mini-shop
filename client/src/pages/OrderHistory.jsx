import { useCallback, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { apiFetch } from '../api';

export default function OrderHistory() {
  const location = useLocation();
  const paidOrderId = location.state?.paidOrderId;

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);

  const loadOrders = useCallback(async () => {
    setError('');
    try {
      const data = await apiFetch('/orders');
      setOrders(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  async function handleOrderAction(orderId, action) {
    setError('');
    setBusyId(orderId);
    try {
      await apiFetch(`/orders/${orderId}/${action}`, { method: 'POST' });
      await loadOrders();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  if (loading) return <p className="status-msg">กำลังโหลดประวัติคำสั่งซื้อ...</p>;

  return (
    <div>
      <h1>ประวัติคำสั่งซื้อ</h1>
      {error && <div className="alert alert-error">{error}</div>}

      {paidOrderId && (
        <div className="alert alert-success">
          ชำระเงินจำลองสำเร็จ! หมายเลขคำสั่งซื้อ #{paidOrderId}
        </div>
      )}

      {orders.length === 0 ? (
        <div className="panel">
          <p className="status-msg" style={{ padding: 0 }}>
            คุณยังไม่มีประวัติคำสั่งซื้อ
          </p>
        </div>
      ) : (
        orders.map((order) => {
          const isBusy = busyId === order.id;
          return (
            <div key={order.id} className="order-card">
              <div className="order-header">
                <div>
                  <strong>คำสั่งซื้อ #{order.id}</strong>{' '}
                  <span className="stock-text">
                    ({new Date(order.created_at).toLocaleString('th-TH')})
                  </span>
                </div>
                <div className="row-actions">
                  <span className={`badge badge-${order.status}`}>{order.status}</span>
                  <strong className="price">฿{Number(order.total).toLocaleString()}</strong>
                </div>
              </div>

              {order.items.map((item) => (
                <div
                  key={item.productId}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    padding: '4px 0',
                    fontSize: '0.95rem',
                  }}
                >
                  <span>
                    {item.productName} × {item.quantity}
                  </span>
                  <span>฿{(Number(item.price) * item.quantity).toLocaleString()}</span>
                </div>
              ))}

              {order.status === 'pending' && (
                <div className="row-actions" style={{ marginTop: 12 }}>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={isBusy}
                    onClick={() => handleOrderAction(order.id, 'pay')}
                  >
                    จำลองการจ่ายเงิน
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    disabled={isBusy}
                    onClick={() => handleOrderAction(order.id, 'cancel')}
                  >
                    ยกเลิกออเดอร์
                  </button>
                </div>
              )}
            </div>
          );
        })
      )}
    </div>
  );
}
