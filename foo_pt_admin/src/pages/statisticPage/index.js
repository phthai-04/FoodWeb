import { FiArrowRight, FiBox, FiCheckCircle, FiClock, FiPackage, FiTruck } from 'react-icons/fi';
import { Link, useOutletContext } from 'react-router-dom';
import { Badge, dateTime, Load, money, OrderLink, PageTitle, useAdminData } from '../../components/adminUi';

const queue = [
    ['pending', 'Đơn mới', FiClock],
    ['confirmed', 'Đã xác nhận', FiCheckCircle],
    ['preparing', 'Đang chuẩn bị', FiPackage],
    ['delivering', 'Đang giao', FiTruck],
];

export default function StatisticPage() {
    const admin = useOutletContext();
    const result = useAdminData('api/admin/overview');
    const canReadOrders = admin.permissions.includes('orders');
    const data = result.data;

    return <>
        <PageTitle title="Tổng quan" description="Theo dõi đơn và thực đơn của Food PT." />
        <Load result={result}>
            {data?.queue && <section className="admin-panel">
                <div className="admin-section-title"><h2>Tiến độ đơn hàng</h2><span>Các đơn đang xử lý</span></div>
                <div className="admin-metrics">
                    {queue.map(([key, label, Icon]) => {
                        const content = <><Icon aria-hidden="true" /><span>{label}</span><strong>{data.queue[key] ?? 0}</strong></>;
                        return canReadOrders
                            ? <Link className="admin-metric" key={key} to={`/admin/orders?status=${key}`}>{content}</Link>
                            : <div className="admin-metric" key={key}>{content}</div>;
                    })}
                </div>
                <p className="admin-dashboard-total">Đã thu từ đơn đặt hôm nay <strong>{money(data.collected)}</strong></p>
            </section>}
            {data?.recent_orders && <section className="admin-panel">
                <div className="admin-section-title"><h2>Đơn gần đây</h2><Link className="admin-inline" to="/admin/orders">Xem tất cả <FiArrowRight /></Link></div>
                {data.recent_orders.length ? <div className="admin-table"><table>
                    <thead><tr><th>Mã đơn</th><th>Khách</th><th>Ngày đặt</th><th>Tiến độ</th><th>Tổng cộng</th></tr></thead>
                    <tbody>{data.recent_orders.map((order) => <tr key={order.id}>
                        <td><OrderLink id={order.id} /></td><td>{order.user?.name ?? 'Khách hàng'}</td>
                        <td>{dateTime(order.created_at)}</td><td><Badge status={order.fulfillment_status} /></td>
                        <td className="admin-money">{money(Number(order.product_amount) + Number(order.ship_fee))}</td>
                    </tr>)}</tbody>
                </table></div> : <p className="admin-empty">Chưa có đơn hàng.</p>}
            </section>}
            {data?.catalog && <section className="admin-panel">
                <div className="admin-section-title"><h2>Thực đơn</h2><Link className="admin-inline" to="/admin/products"><FiBox /> Quản lý món</Link></div>
                <div className="admin-metrics">
                    {[['products', 'Sản phẩm', 'products'], ['unavailable', 'Món hết hàng', 'products?is_available=0'],
                        ['categories', 'Danh mục', 'categories'], ['ingredients', 'Nguyên liệu', 'ingredients']].map(([key, label, path]) =>
                        <Link className="admin-metric" key={key} to={`/admin/${path}`}><span>{label}</span><strong>{data.catalog[key]}</strong></Link>)}
                </div>
            </section>}
        </Load>
    </>;
}
