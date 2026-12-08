import { useState } from 'react';
import { FiArrowRight } from 'react-icons/fi';
import { adminSend } from '../../axios/admin_api';
import { Badge, dateTime, Layer, Load, Message, money, orderLabels, PageTitle, Pager, Search, useAction, useAdminData, useListParams } from '../../components/adminUi';

const nextStatus = { pending: 'confirmed', confirmed: 'preparing', preparing: 'delivering', delivering: 'delivered' };
const nextLabel = { pending: 'Xác nhận đơn', confirmed: 'Bắt đầu chuẩn bị', preparing: 'Chuyển sang đang giao', delivering: 'Đánh dấu đã giao' };
const statusOptions = ['pending', 'confirmed', 'preparing', 'delivering', 'delivered', 'cancelled'];
const paymentStatus = (order) => Number(order.state) === 1 ? 'Đã thanh toán' : 'Chưa thanh toán';

export default function OrderPage() {
    const [filters, update] = useListParams();
    const result = useAdminData('api/admin/orders', {
        q: filters.q, status: filters.status, date: filters.date, page: filters.page, customer_id: filters.customer_id,
    });
    const rows = result.data?.data ?? [];

    return <>
        <PageTitle title="Đơn hàng" description="Theo dõi tiến độ, giao hàng và thanh toán." />
        <section className="admin-panel">
            <div className="admin-toolbar">
                <Search value={filters.q} placeholder="Mã đơn, khách hoặc số điện thoại" onSearch={(q) => update({ q })} />
                <label>Tiến độ <select value={filters.status ?? ''} onChange={(e) => update({ status: e.target.value })}>
                    <option value="">Tất cả đơn</option>
                    {statusOptions.map((value) => <option key={value} value={value}>{orderLabels[value]}</option>)}
                </select></label>
                <label>Ngày đặt <input type="date" value={filters.date ?? ''} onChange={(e) => update({ date: e.target.value })} /></label>
                {filters.customer_id && <button type="button" onClick={() => update({ customer_id: '' })}>Bỏ lọc khách hàng</button>}
            </div>
            <Load result={result} empty={!rows.length && 'Không có đơn hàng phù hợp.'}>
                <div className="admin-table"><table>
                    <thead><tr><th>Mã đơn</th><th>Khách hàng</th><th>Ngày đặt</th><th>Tiến độ</th><th>Thanh toán</th><th>Tổng cộng</th><th></th></tr></thead>
                    <tbody>{rows.map((order) => <tr key={order.id}>
                        <td><strong>#{order.id}</strong></td>
                        <td>{order.user?.name ?? 'Khách hàng'}</td>
                        <td>{dateTime(order.created_at)}</td>
                        <td><Badge status={order.fulfillment_status} /></td>
                        <td>{paymentStatus(order)}<small>{Number(order.pay_method) === 0 ? 'COD' : 'VNPay'}</small></td>
                        <td className="admin-money">{money(Number(order.product_amount) + Number(order.ship_fee))}</td>
                        <td><button className="admin-icon-button" type="button" aria-label={`Mở đơn #${order.id}`}
                            onClick={() => update({ order: order.id, page: filters.page ?? '' })}><FiArrowRight /></button></td>
                    </tr>)}</tbody>
                </table></div>
                <Pager data={result.data} onPage={(page) => update({ page })} />
            </Load>
        </section>
        {filters.order && /^\d+$/.test(filters.order) && (
            <OrderDrawer key={filters.order} id={filters.order} onChange={result.reload}
                close={() => update({ order: '', page: filters.page ?? '' })} />
        )}
    </>;
}

function OrderDrawer({ id, close, onChange }) {
    const result = useAdminData(`api/admin/orders/${id}`);
    const action = useAction();
    const [cancelling, setCancelling] = useState(false);
    const order = result.data;
    const status = order?.fulfillment_status;
    const next = nextStatus[status];

    async function update(method, endpoint, data) {
        if (await action.run(() => adminSend(method, `api/admin/orders/${id}/${endpoint}`, data))) {
            setCancelling(false);
            result.reload();
            onChange();
        }
    }

    return <Layer title={`Đơn hàng #${id}`} close={close} drawer>
        <Load result={result}>
            {order && <>
                <div className="admin-buttons"><Badge status={status} /><Badge tone={Number(order.state) === 1 ? 'delivered' : 'pending'}>{paymentStatus(order)}</Badge></div>
                <p className="admin-muted">{dateTime(order.created_at)} · {Number(order.pay_method) === 0 ? 'Thanh toán khi nhận hàng' : 'VNPay'}</p>
                <div className="admin-detail-group"><h3>Nhận hàng</h3>
                    <strong>{order.user?.name ?? 'Khách hàng'}</strong>
                    <div>{order.ship_address}</div>
                    {order.ship_phone && <a href={`tel:${order.ship_phone}`}>{order.ship_phone}</a>}
                </div>
                <div className="admin-detail-group"><h3>Món trong đơn</h3>
                    <ul className="admin-line-list">{order.order_item.map((item) => <li key={item.id}>
                        <span>{item.product_name} × {item.quantity}</span><strong>{money(item.price * item.quantity)}</strong></li>)}
                        <li><span>Phí giao</span><strong>{money(order.ship_fee)}</strong></li>
                        <li><strong>Tổng cộng</strong><strong>{money(Number(order.product_amount) + Number(order.ship_fee))}</strong></li>
                    </ul>
                </div>
                <Message error={action.error} />
                <div className="admin-buttons">
                    {next && <button className="admin-primary" disabled={action.busy} onClick={() => update('patch', 'status', { status: next })}>{nextLabel[status]}</button>}
                    {Number(order.pay_method) === 0 && Number(order.state) !== 1 && ['delivering', 'delivered'].includes(status) &&
                        <button disabled={action.busy} onClick={() => {
                            if (window.confirm('Xác nhận cửa hàng đã nhận đủ tiền mặt cho đơn này?')) update('post', 'cash');
                        }}>Ghi nhận đã thu COD</button>}
                    {next && !cancelling && <button type="button" className="admin-danger-quiet" disabled={action.busy} onClick={() => setCancelling(true)}>Hủy đơn</button>}
                </div>
                {cancelling && <form className="admin-form admin-detail-group" onSubmit={(event) => {
                    event.preventDefault();
                    update('patch', 'status', { status: 'cancelled', reason: new FormData(event.currentTarget).get('reason') });
                }}>
                    <label>Lý do hủy <textarea name="reason" required maxLength={255} rows="2" /></label>
                    {Number(order.state) === 1 && <p className="admin-muted">Đơn đã thu tiền. Việc hủy đơn cần được đối soát riêng.</p>}
                    <div className="admin-buttons"><button disabled={action.busy} className="admin-danger">Xác nhận hủy</button>
                        <button type="button" onClick={() => setCancelling(false)}>Quay lại</button></div>
                </form>}
                {order.cancellation_reason && <p className="admin-alert">Lý do hủy: {order.cancellation_reason}</p>}
                <div className="admin-detail-group"><h3>Lịch sử xử lý</h3>
                    {order.events.length ? <ol className="admin-timeline">{order.events.map((event) =>
                        <li key={event.id}><strong>{orderLabels[event.action]}</strong><small>{dateTime(event.created_at)} · {event.actor?.name ?? 'Quản trị'}</small>
                            {event.note && <div>{event.note}</div>}</li>)}</ol> : <p className="admin-muted">Chưa có cập nhật.</p>}
                </div>
            </>}
        </Load>
    </Layer>;
}
