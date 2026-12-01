import { useEffect, useState } from 'react';
import { apiFetch } from '../api';

const EMPTY_FORM = {
  name: '',
  description: '',
  price: '',
  stock: '0',
  image_url: '',
};

export default function AdminProducts() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  async function loadProducts() {
    setLoading(true);
    setError('');
    try {
      const data = await apiFetch('/products');
      setProducts(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProducts();
  }, []);

  function startEdit(product) {
    setEditingId(product.id);
    setForm({
      name: product.name,
      description: product.description || '',
      price: String(product.price),
      stock: String(product.stock),
      image_url: product.image_url || '',
    });
    setFeedback('');
    setError('');
  }

  function resetForm() {
    setEditingId(null);
    setForm(EMPTY_FORM);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setFeedback('');
    setSaving(true);

    const payload = {
      name: form.name,
      description: form.description,
      price: Number(form.price),
      stock: Number(form.stock),
      image_url: form.image_url,
    };

    try {
      if (editingId) {
        await apiFetch(`/products/${editingId}`, { method: 'PUT', body: payload });
        setFeedback('อัปเดตสินค้าเรียบร้อยแล้ว');
      } else {
        await apiFetch('/products', { method: 'POST', body: payload });
        setFeedback('เพิ่มสินค้าเรียบร้อยแล้ว');
      }
      resetForm();
      await loadProducts();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    setError('');
    setFeedback('');
    try {
      await apiFetch(`/products/${id}`, { method: 'DELETE' });
      setFeedback('ลบสินค้าเรียบร้อยแล้ว');
      if (editingId === id) resetForm();
      await loadProducts();
    } catch (err) {
      if (err.status === 409) {
        setError('สินค้านี้เคยถูกสั่งซื้อแล้ว ลบไม่ได้ ลองตั้งสต็อกเป็น 0 แทน');
      } else {
        setError(err.message);
      }
    }
  }

  return (
    <div>
      <h1>จัดการสินค้า (Admin)</h1>
      {error && <div className="alert alert-error">{error}</div>}
      {feedback && <div className="alert alert-success">{feedback}</div>}

      <div className="panel" style={{ marginBottom: 24 }}>
        <h2>{editingId ? `แก้ไขสินค้า #${editingId}` : 'เพิ่มสินค้าใหม่'}</h2>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="prod-name">ชื่อสินค้า</label>
            <input
              id="prod-name"
              className="input"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="prod-desc">รายละเอียด</label>
            <textarea
              id="prod-desc"
              className="textarea"
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="form-group">
              <label htmlFor="prod-price">ราคา (บาท)</label>
              <input
                id="prod-price"
                type="number"
                step="0.01"
                min="0"
                className="input"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="prod-stock">จำนวนสต็อก</label>
              <input
                id="prod-stock"
                type="number"
                min="0"
                className="input"
                value={form.stock}
                onChange={(e) => setForm({ ...form, stock: e.target.value })}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="prod-img">URL รูปภาพ</label>
            <input
              id="prod-img"
              className="input"
              value={form.image_url}
              onChange={(e) => setForm({ ...form, image_url: e.target.value })}
              placeholder="https://..."
            />
          </div>

          <div className="row-actions">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'กำลังบันทึก...' : editingId ? 'บันทึกการแก้ไข' : 'เพิ่มสินค้า'}
            </button>
            {editingId && (
              <button type="button" className="btn btn-outline" onClick={resetForm}>
                ยกเลิก
              </button>
            )}
          </div>
        </form>
      </div>

      {loading ? (
        <p className="status-msg">กำลังโหลดรายการสินค้า...</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>ชื่อสินค้า</th>
                <th>ราคา</th>
                <th>สต็อก</th>
                <th>จัดการ</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id}>
                  <td>{p.id}</td>
                  <td>{p.name}</td>
                  <td>฿{Number(p.price).toLocaleString()}</td>
                  <td>{p.stock}</td>
                  <td>
                    <div className="row-actions">
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => startEdit(p)}
                      >
                        แก้ไข
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => handleDelete(p.id)}
                      >
                        ลบ
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
