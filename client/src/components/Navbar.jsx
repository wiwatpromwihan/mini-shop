import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { itemCount } = useCart();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/');
  }

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="brand">
          Mini Shop
        </Link>

        <nav className="nav-links">
          <NavLink to="/" end>
            สินค้า
          </NavLink>

          {user && (
            <>
              <NavLink to="/cart">
                ตะกร้า{itemCount > 0 ? ` (${itemCount})` : ''}
              </NavLink>
              <NavLink to="/orders">คำสั่งซื้อ</NavLink>
            </>
          )}

          {user?.role === 'admin' && (
            <>
              <NavLink to="/admin/products">จัดการสินค้า</NavLink>
              <NavLink to="/admin/orders">จัดการออเดอร์</NavLink>
            </>
          )}
        </nav>

        <div className="nav-auth">
          {user ? (
            <>
              <span className="user-badge">
                {user.email}
                {user.role === 'admin' ? ' (Admin)' : ''}
              </span>
              <button type="button" className="btn btn-outline btn-sm" onClick={handleLogout}>
                ออกจากระบบ
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-outline btn-sm">
                เข้าสู่ระบบ
              </Link>
              <Link to="/register" className="btn btn-primary btn-sm">
                สมัครสมาชิก
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

