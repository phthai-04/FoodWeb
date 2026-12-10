import { useEffect, useState } from 'react';
import { FiBox, FiClipboard, FiGrid, FiLogOut, FiMenu, FiMessageSquare, FiSettings, FiShield, FiUsers } from 'react-icons/fi';
import { Link, NavLink, Outlet, useLocation, useNavigate, useOutletContext } from 'react-router-dom';
import logo from '../../assets/images/logo.png';
import { currentAdminApi, logoutAdminApi } from '../../axios/admin_api';
import { Message, roleLabels } from '../adminUi';

export const stationPaths = { kitchen: '/admin/kitchen', delivery: '/admin/delivery' };

const navigation = [
    ['Tổng quan', '/admin', FiGrid],
    ['Đơn hàng', '/admin/orders', FiClipboard, 'orders'],
    ['Thực đơn', '/admin/products', FiBox, 'catalog'],
    ['Khách hàng', '/admin/customers', FiUsers, 'customers'],
    ['Nhận xét', '/admin/reviews', FiMessageSquare, 'reviews'],
    ['Cài đặt', '/admin/settings', FiSettings, 'settings'],
    ['Nhân viên', '/admin/staff', FiShield, 'staff'],
];

export function RequirePermission({ permission, children }) {
    const admin = useOutletContext();
    if (!admin.permissions.includes(permission)) return <Message error="Tài khoản của bạn không có quyền mở trang này." />;
    return children;
}

export default function MainComponent() {
    const [admin, setAdmin] = useState(null);
    const [error, setError] = useState('');
    const [showNav, setShowNav] = useState(false);
    const navigate = useNavigate();
    const { pathname } = useLocation();

    useEffect(() => {
        const controller = new AbortController();
        currentAdminApi(controller.signal).then(({ data }) => {
            if (!controller.signal.aborted) setAdmin(data);
        }).catch((failure) => {
            if (controller.signal.aborted) return;
            if ([401, 403].includes(failure.response?.status)) {
                localStorage.removeItem('logined');
                navigate('/', { replace: true });
            } else setError('Chưa kết nối được với API quản trị.');
        });
        return () => controller.abort();
    }, [navigate]);

    function signOut() {
        logoutAdminApi().catch(() => {});
        localStorage.removeItem('logined');
        navigate('/', { replace: true });
    }

    if (!admin) return <main className="admin-session"><Message error={error}>{!error && 'Đang kiểm tra phiên quản trị…'}</Message></main>;
    const stationPath = stationPaths[admin.role];

    return (
        <div className={stationPath ? 'admin-shell admin-station-shell' : 'admin-shell'}>
            {!stationPath && <aside id="admin-sidebar" className={`admin-sidebar ${showNav ? 'is-open' : ''}`}>
                <Link className="admin-brand" to="/admin" onClick={() => setShowNav(false)}>
                    <img src={logo} alt="" /><span>Food PT <small>Quản trị</small></span>
                </Link>
                <nav aria-label="Điều hướng quản trị">
                    {navigation.filter(([, , , permission]) => !permission || admin.permissions.includes(permission)).map(([label, path, Icon, permission]) => (
                        <NavLink key={path} end={!permission} to={path} onClick={() => setShowNav(false)}
                            className={({ isActive }) => (isActive || (permission === 'catalog' && ['/admin/categories','/admin/ingredients'].includes(pathname))) ? 'active' : ''}>
                            <Icon aria-hidden="true" />{label}
                        </NavLink>
                    ))}
                </nav>
            </aside>}
            <header className="admin-topbar">
                {stationPath ? <Link className="admin-station-brand" to={stationPath}>
                    <img src={logo} alt="" /> Food PT
                </Link> : <button type="button" className="admin-icon-button admin-nav-toggle" aria-controls="admin-sidebar"
                    aria-expanded={showNav} aria-label="Menu quản trị" onClick={() => setShowNav(!showNav)}><FiMenu /></button>}
                <div className="admin-account"><strong>{admin.name}</strong><small>{roleLabels[admin.role]}</small></div>
                <button type="button" onClick={signOut}><FiLogOut aria-hidden="true" /> Đăng xuất</button>
            </header>
            <main className="admin-main"><Outlet context={admin} /></main>
        </div>
    );
}
