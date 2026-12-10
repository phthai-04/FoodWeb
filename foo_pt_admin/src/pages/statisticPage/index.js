import { FiBox, FiDownload } from 'react-icons/fi';
import { Link, useOutletContext } from 'react-router-dom';
import { adminSend } from '../../axios/admin_api';
import { Load, Message, money, PageTitle, useAction, useAdminData, useListParams } from '../../components/adminUi';

export default function StatisticPage() {
    const admin = useOutletContext();
    const canReadCatalog = admin.permissions.includes('catalog');
    const canReadReports = admin.permissions.includes('reports');
    const canReadSummary = admin.permissions.includes('orders') || canReadReports;
    const result = useAdminData(canReadCatalog ? 'api/admin/overview' : null);
    const data = result.data;

    return <>
        <PageTitle title="Tổng quan" description="Theo dõi đơn và thực đơn của Food PT." />
        {canReadSummary && <OrderSummary canReadReports={canReadReports} />}
        <Load result={result}>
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

const periods = [['day', 'Ngày'], ['month', 'Tháng'], ['quarter', 'Quý'], ['year', 'Năm'],
    ['all', 'Toàn thời gian'], ['custom', 'Khoảng ngày']];
const formatDate = (date) => date.split('-').reverse().join('/');
const orderCount = new Intl.NumberFormat('vi-VN');

function OrderSummary({ canReadReports }) {
    const [filters, update] = useListParams();
    const action = useAction();
    const period = filters.period ?? (filters.from && filters.to ? 'custom' : 'day');
    const date = filters.date || new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' });
    const fromDate = filters.from || date;
    const toDate = filters.to || date;
    const result = useAdminData('api/admin/overview/order-summary', {
        period,
        ...(period === 'custom' ? { from: fromDate, to: toDate } : { date: period === 'all' ? undefined : date }),
    });
    const { from, to, summary, top } = result.data ?? {};

    async function download() {
        await action.run(async () => {
            const params = new URLSearchParams(from ? { from, to } : { period: 'all' });
            const { data } = await adminSend('get', `api/admin/reports/export?${params}`, null, { responseType: 'blob' });
            const url = URL.createObjectURL(data);
            const anchor = document.createElement('a');
            anchor.href = url;
            anchor.download = from ? `food-pt-${from}-${to}.csv` : 'food-pt-toan-thoi-gian.csv';
            anchor.click();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
        });
    }

    return <>
        <section className="admin-panel">
            <div className="admin-section-title"><h2>Doanh thu và số lượng đơn</h2><span>Theo ngày đặt đơn</span></div>
            <form className="admin-toolbar" onSubmit={(event) => {
                event.preventDefault();
                if (period === 'custom') update(Object.fromEntries(new FormData(event.currentTarget)));
            }}>
                <label>Kỳ thống kê <select value={period} onChange={(event) => update({ period: event.target.value })}>
                    {periods.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select></label>
                {period === 'custom' ? <>
                    <label>Từ ngày <input key={fromDate} type="date" name="from" defaultValue={fromDate} required /></label>
                    <label>Đến ngày <input key={toDate} type="date" name="to" defaultValue={toDate} required /></label>
                    <button type="submit">Áp dụng</button>
                </> : period !== 'all' && <label>Ngày trong kỳ <input type="date" value={date}
                    onChange={(event) => update({ date: event.target.value })} /></label>}
                {canReadReports && <button type="button" className="admin-primary" disabled={!summary || action.busy}
                    onClick={download}><FiDownload aria-hidden="true" /> Xuất CSV</button>}
            </form>
            <Message error={action.error} />
            <Load result={result}>
                {summary && <>
                    <p className="admin-muted">{!from ? 'Toàn thời gian' : from === to ? formatDate(from) : `${formatDate(from)} – ${formatDate(to)}`}</p>
                    <div className="admin-metrics">
                        <div className="admin-metric"><span>Doanh thu đã thu</span><strong>{money(summary.collected)}</strong></div>
                        <div className="admin-metric"><span>Đơn đã đặt</span><strong>{orderCount.format(summary.placed)}</strong></div>
                        <div className="admin-metric"><span>Đơn hoàn thành</span><strong>{orderCount.format(summary.delivered)}</strong></div>
                        <div className="admin-metric"><span>Đơn đã hủy</span><strong>{orderCount.format(summary.cancelled)}</strong></div>
                    </div>
                </>}
            </Load>
        </section>
        {top && <section className="admin-panel">
            <div className="admin-section-title"><h2>Món bán chạy</h2><span>Tính theo các đơn đã giao</span></div>
            {top.length ? <ol className="admin-line-list">{top.map(({ product_name, portions }) =>
                <li key={product_name}><span>{product_name}</span><strong>{orderCount.format(portions)} phần</strong></li>)}</ol>
                : <p className="admin-empty">Chưa có món đã giao trong kỳ.</p>}
        </section>}
    </>;
}
