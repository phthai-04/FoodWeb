import { useEffect, useId, useRef, useState } from 'react';
import { FiX } from 'react-icons/fi';
import { Link, NavLink, useSearchParams } from 'react-router-dom';
import { adminGet } from '../axios/admin_api';

export const orderLabels = {
    pending: 'Đơn mới', confirmed: 'Đã xác nhận', preparing: 'Đang chuẩn bị',
    delivering: 'Đang giao', delivered: 'Đã giao', cancelled: 'Đã hủy', cash_received: 'Đã thu tiền COD',
};
export const roleLabels = { owner: 'Quản trị chính', orders: 'Vận hành đơn', catalog: 'Quản lý thực đơn', reports: 'Xem báo cáo', disabled: 'Đã khóa' };
export const money = (value) => `${new Intl.NumberFormat('vi-VN').format(Number(value) || 0)} ₫`;
export const dateTime = (value) => value ? new Date(value).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' }) : '—';

export function apiError(error, fallback = 'Chưa thực hiện được. Vui lòng thử lại.') {
    const data = error.response?.data;
    return Object.values(data?.errors ?? {})[0]?.[0] ?? data?.message ?? fallback;
}

export function useAdminData(path, params = {}) {
    const [revision, setRevision] = useState(0);
    const url = path && `${path}?${new URLSearchParams(Object.entries(params).filter(([, value]) => value !== '' && value != null))}`;
    const [result, setResult] = useState({ url: null, revision: -1, data: null, error: '' });
    useEffect(() => {
        if (!url) return;
        const controller = new AbortController();
        adminGet(url, controller.signal).then(({ data }) => {
            if (!controller.signal.aborted) setResult({ url, revision, data, error: '' });
        }).catch((error) => {
            if (!controller.signal.aborted) setResult({ url, revision, data: null, error: apiError(error) });
        });
        return () => controller.abort();
    }, [url, revision]);
    const ready = result.url === url && result.revision === revision;
    return { data: ready ? result.data : null, error: ready ? result.error : '', loading: Boolean(url) && !ready,
        reload: () => setRevision((value) => value + 1) };
}

export function useListParams() {
    const [params, setParams] = useSearchParams();
    const filters = Object.fromEntries(params);
    function update(values) {
        const next = new URLSearchParams(params);
        if (!Object.hasOwn(values, 'page')) next.delete('page');
        for (const [key, value] of Object.entries(values)) {
            if (value === '' || value == null) next.delete(key);
            else next.set(key, value);
        }
        setParams(next);
    }
    return [filters, update];
}

export function useAction() {
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    async function run(action) {
        setBusy(true);
        setError('');
        try {
            await action();
            return true;
        } catch (error) {
            setError(apiError(error));
            return false;
        } finally { setBusy(false); }
    }
    return { busy, error, setError, run };
}

export function PageTitle({ title, children, description }) {
    return <header className="admin-page-title"><div><h1>{title}</h1>{description && <p>{description}</p>}</div>{children}</header>;
}

export function Message({ error, children }) {
    if (error) return <p className="admin-alert" role="alert">{error}</p>;
    return children ? <p className="admin-notice" role="status">{children}</p> : null;
}

export function Load({ result, empty, children }) {
    if (result.loading) return <p className="admin-empty" role="status">Đang tải…</p>;
    if (result.error) return <div className="admin-empty"><Message error={result.error} /><button onClick={result.reload}>Thử lại</button></div>;
    if (empty) return <p className="admin-empty">{empty}</p>;
    return children;
}

export function Pager({ data, onPage }) {
    if (!data || data.last_page <= 1) return null;
    return <nav className="admin-pagination" aria-label="Phân trang">
        <button type="button" disabled={data.current_page <= 1} onClick={() => onPage(data.current_page - 1)}>Trang trước</button>
        <span aria-live="polite">{data.current_page} / {data.last_page}</span>
        <button type="button" disabled={data.current_page >= data.last_page} onClick={() => onPage(data.current_page + 1)}>Trang sau</button>
    </nav>;
}

export function Search({ value = '', onSearch, placeholder }) {
    return <form className="admin-search" key={value} role="search" onSubmit={(event) => {
        event.preventDefault();
        onSearch(new FormData(event.currentTarget).get('q').trim());
    }}>
        <input name="q" type="search" aria-label={placeholder} placeholder={placeholder} defaultValue={value} maxLength={100} />
        <button type="submit">Tìm</button>
    </form>;
}

export function Badge({ status, children, tone }) {
    return <span className={`admin-badge admin-badge-${tone ?? status ?? 'neutral'}`}>{children ?? orderLabels[status] ?? '—'}</span>;
}

export function Layer({ title, close, drawer = false, children }) {
    const ref = useRef(null);
    const heading = useId();
    useEffect(() => {
        const dialog = ref.current;
        dialog.showModal();
        return () => dialog.close();
    }, []);
    return <dialog ref={ref} aria-labelledby={heading} className={drawer ? 'admin-dialog admin-drawer' : 'admin-dialog'}
        onCancel={(event) => { event.preventDefault(); close(); }}>
        <div className="admin-dialog-heading"><h2 id={heading}>{title}</h2>
            <button type="button" className="admin-icon-button" aria-label="Đóng" onClick={close}><FiX /></button>
        </div>
        {children}
    </dialog>;
}

export function ConfirmDelete({ record, resource, action, onClose }) {
    if (!record) return null;
    return <Layer title={`Xóa ${resource}`} close={onClose}>
        <p>Bạn có muốn xóa “{record.name}”?</p>
        <Message error={action.error} />
        <div className="admin-buttons"><button type="button" onClick={onClose}>Hủy</button>
            <button type="button" className="admin-danger" disabled={action.busy} onClick={record.remove}>Xóa</button></div>
    </Layer>;
}

export function CatalogTabs() {
    return <nav className="admin-tabs" aria-label="Quản lý thực đơn">
        <NavLink to="/admin/products">Sản phẩm</NavLink>
        <NavLink to="/admin/categories">Danh mục</NavLink>
        <NavLink to="/admin/ingredients">Nguyên liệu</NavLink>
    </nav>;
}

export function OrderLink({ id }) {
    return <Link className="admin-link" to={`/admin/orders?order=${id}`}>#{id}</Link>;
}
