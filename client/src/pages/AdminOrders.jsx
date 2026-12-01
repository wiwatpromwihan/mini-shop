import { useEffect, useState } from 'react';
import { apiFetch } from '../api';

const ALLOWED_TRANSITIONS = {
  pending: ['paid', 'cancelled'],
  paid: ['shipped', 'cancelled'],
  shipped: ['completed'],
  completed: [],
  cancelled: [],
};

export default function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState(null);

  async function loadOrders() {
    setLoading(true);
    setError('');
    try {
      const data = await apiFetch('/admin/orders');
      setOrders(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadOrders();
  }, []);

  async function handleStatusChange(orderId, status) {
    if (!status) return;
    setError('');
    setUpdatingId(orderId);
    try {
      await apiFetch(`/admin/orders/${orderId}/status`, {
        method: 'PATCH',
        body: { status },
      });
      await loadOrders();
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdatingId(null);
    }
  }

  if (loading) return <p className="status-msg">กำลังโหลดคำสั่งซื้อทั้งหมด...</p>;

  return (
    <div>
      <h1>จัดการคำสั่งซื้อ (Admin)</h1>
      {error && <div className="alert alert-error">{error}</div>}

      {orders.length === 0 ? (
        <div className="panel">
          <p className="status-msg" style={{ padding: 0 }}>
            ยังไม่มีคำสั่งซื้อในระบบ
          </p>
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Order ID</th>
                <th>ผู้สั่งซื้อ</th>
                <th>รายการสินค้า</th>
                <th>ยอดรวม</th>
                <th>สถานะ</th>
                <th>เปลี่ยนสถานะ</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => {
                const nextStatuses = ALLOWED_TRANSITIONS[order.status] || [];
                return (
                  <tr key={order.id}>
                    <td>#{order.id}</td>
                    <td>{order.user_email || `User #${order.user_id}`}</td>
                    <td>
                      {order.items.map((item) => (
                        <div key={item.productId} style={{ fontSize: '0.875rem' }}>
                          {item.productName} × {item.quantity}
                        </div>
                      ))}
                    </td>
                    <td>฿{Number(order.total).toLocaleString()}</td>
                    <td>
                      <span className={`badge badge-${order.status}`}>{order.status}</span>
                    </td>
                    <td>
                      <select
                        className="select"
                        value=""
                        disabled={updatingId === order.id || nextStatuses.length === 0}
                        onChange={(e) => handleStatusChange(order.id, e.target.value)}
                      >
                        <option value="">
                          {nextStatuses.length === 0 ? 'สถานะสุดท้าย' : 'เลือกสถานะถัดไป...'}
                        </option>
                        {nextStatuses.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
