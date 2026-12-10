import { useState } from 'react';
import { FiPlus } from 'react-icons/fi';
import { Link } from 'react-router-dom';
import { adminSend } from '../axios/admin_api';
import { Badge, dateTime, Layer, Load, Message, PageTitle, Pager, roleLabels, Search, useAction, useAdminData, useListParams } from '../components/adminUi';

export function CustomerPage() {
    const [filters, update] = useListParams();
    const result = useAdminData('api/admin/customers', filters);
    const rows = result.data?.data ?? [];
    return <>
        <PageTitle title="Khách hàng" description="Tra cứu thông tin liên hệ và lịch sử đặt món." />
        <section className="admin-panel">
            <div className="admin-toolbar"><Search value={filters.q} placeholder="Tên, email hoặc số điện thoại" onSearch={(q) => update({ q })} /></div>
            <Load result={result} empty={!rows.length && 'Không có khách hàng phù hợp.'}>
                <div className="admin-table"><table><thead><tr><th>Khách hàng</th><th>Số điện thoại</th><th>Ngày tạo</th><th>Đơn hàng</th></tr></thead>
                    <tbody>{rows.map((customer) => <tr key={customer.id}>
                        <td><strong>{customer.name}</strong><small>{customer.email}</small></td>
                        <td>{customer.number || '—'}</td><td>{dateTime(customer.created_at)}</td>
                        <td><Link to={`/admin/orders?customer_id=${customer.id}`}>{customer.order_count} đơn</Link></td>
                    </tr>)}</tbody>
                </table></div>
                <Pager data={result.data} onPage={(page) => update({ page })} />
            </Load>
        </section>
    </>;
}

export function ReviewPage() {
    const [filters, update] = useListParams();
    const result = useAdminData('api/admin/reviews', filters);
    const [record, setRecord] = useState(null);
    const action = useAction();
    const rows = result.data?.data ?? [];

    async function moderate(comment, hidden, reason = null) {
        if (await action.run(() => adminSend('patch', `api/admin/reviews/${comment.id}`, { hidden, reason }))) {
            setRecord(null);
            if (filters.visibility && rows.length === 1 && result.data.current_page > 1) update({ page: result.data.current_page - 1 });
            result.reload();
        }
    }

    return <>
        <PageTitle title="Nhận xét" description="Duyệt nội dung khách hàng đăng ở trang chi tiết món." />
        <section className="admin-panel">
            <div className="admin-toolbar"><label>Hiển thị <select value={filters.visibility ?? ''} onChange={(event) => update({ visibility: event.target.value })}>
                <option value="">Tất cả</option><option value="visible">Đang hiển thị</option><option value="hidden">Đã ẩn</option>
            </select></label></div>
            {!record && <Message error={action.error} />}
            <Load result={result} empty={!rows.length && 'Không có nhận xét phù hợp.'}>
                <div className="admin-table"><table><thead><tr><th>Món</th><th>Nhận xét</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
                    <tbody>{rows.map((review) => <tr key={review.id}>
                        <td>{review.product?.name ?? '—'}</td>
                        <td><strong>{review.user?.name ?? 'Khách hàng'}</strong><small>{dateTime(review.created_at)}</small><p className="admin-review-text">{review.content}</p></td>
                        <td><Badge tone={review.hidden_at ? 'cancelled' : 'delivered'}>{review.hidden_at ? 'Đã ẩn' : 'Hiển thị'}</Badge>
                            {review.moderation_reason && <small>{review.moderation_reason}</small>}</td>
                        <td>{review.hidden_at
                            ? <button disabled={action.busy} onClick={() => moderate(review, false)}>Hiện lại</button>
                            : <button onClick={() => { action.setError(''); setRecord(review); }}>Ẩn</button>}</td>
                    </tr>)}</tbody>
                </table></div>
                <Pager data={result.data} onPage={(page) => update({ page })} />
            </Load>
        </section>
        {record && <Layer title="Ẩn nhận xét" close={() => setRecord(null)}>
            <form className="admin-form" onSubmit={(event) => {
                event.preventDefault();
                moderate(record, true, new FormData(event.currentTarget).get('reason'));
            }}>
                <label>Lý do <textarea name="reason" rows="3" required maxLength={255} /></label>
                <Message error={action.error} />
                <button className="admin-danger" disabled={action.busy}>Ẩn nhận xét</button>
            </form>
        </Layer>}
    </>;
}

const roles = ['orders', 'catalog', 'reports', 'kitchen', 'delivery'];

export function StaffPage() {
    const result = useAdminData('api/admin/staff');
    const [record, setRecord] = useState(null);
    const action = useAction();
    const rows = result.data ?? [];

    async function save(event) {
        event.preventDefault();
        const fields = Object.fromEntries(new FormData(event.currentTarget));
        if (await action.run(() => record.id
            ? adminSend('patch', `api/admin/staff/${record.id}`, fields)
            : adminSend('post', 'api/admin/staff', fields))) {
            setRecord(null);
            result.reload();
        }
    }

    return <>
        <PageTitle title="Nhân viên" description="Cấp quyền và theo dõi số đơn đã giao của từng nhân viên.">
            <button className="admin-primary" onClick={() => { action.setError(''); setRecord({ role: 'orders' }); }}><FiPlus /> Thêm nhân viên</button>
        </PageTitle>
        <section className="admin-panel">
            <Load result={result} empty={!rows.length && 'Chưa có nhân viên.'}>
                <div className="admin-table"><table><thead><tr><th>Tài khoản</th><th>Quyền</th><th>Đơn đã giao</th><th>Thao tác</th></tr></thead>
                    <tbody>{rows.map((staff) => <tr key={staff.id}><td><strong>{staff.name}</strong><small>{staff.email}</small></td>
                        <td><Badge tone={staff.role === 'disabled' ? 'cancelled' : 'neutral'}>{roleLabels[staff.role]}</Badge></td>
                        <td>{staff.delivered_orders_count > 0
                            ? <Link to={`/admin/orders?courier_id=${staff.id}&status=delivered`}>{staff.delivered_orders_count} đơn</Link>
                            : staff.role === 'delivery' ? '0 đơn' : '—'}</td>
                        <td>{staff.role === 'owner' ? '—' : <button onClick={() => { action.setError(''); setRecord(staff); }}>Đổi quyền</button>}</td>
                    </tr>)}</tbody>
                </table></div>
            </Load>
        </section>
        {record && <Layer title={record.id ? 'Quyền nhân viên' : 'Thêm nhân viên'} close={() => setRecord(null)}>
            <form className="admin-form" onSubmit={save}>
                {record.id ? <p>{record.name} · {record.email}</p> : <>
                    <label>Họ tên <input name="name" maxLength={100} required /></label>
                    <label>Email <input type="email" name="email" maxLength={254} required /></label>
                    <label>Mật khẩu ban đầu <input type="password" name="password" autoComplete="new-password" minLength={12} maxLength={72} required /></label>
                </>}
                <label>Quyền <select name="role" defaultValue={record.role} required>
                    {(record.id ? [...roles, 'disabled'] : roles).map((role) => <option key={role} value={role}>{roleLabels[role]}</option>)}
                </select></label>
                <Message error={action.error} />
                <button className="admin-primary" disabled={action.busy}>Lưu tài khoản</button>
            </form>
        </Layer>}
    </>;
}
