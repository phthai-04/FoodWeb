import { useState } from 'react';
import { FiDownload } from 'react-icons/fi';
import { adminSend } from '../axios/admin_api';
import { Badge, Load, Message, money, PageTitle, useAction, useAdminData, useListParams } from '../components/adminUi';

export function ReportPage() {
    const [filters, update] = useListParams();
    const result = useAdminData('api/admin/reports', filters);
    const action = useAction();
    const report = result.data;
    async function download() {
        await action.run(async () => {
            const params = new URLSearchParams({ from: report.from, to: report.to });
            const { data } = await adminSend('get', `api/admin/reports/export?${params}`, null, { responseType: 'blob' });
            const url = URL.createObjectURL(data);
            const anchor = document.createElement('a');
            anchor.href = url;
            anchor.download = `food-pt-${report.from}-${report.to}.csv`;
            anchor.click();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
        });
    }

    return <>
        <PageTitle title="Báo cáo" description="Đối soát các đơn theo ngày đặt tại Việt Nam." />
        <section className="admin-panel">
            <form className="admin-toolbar" key={`${filters.from ?? report?.from}:${filters.to ?? report?.to}`} onSubmit={(event) => {
                event.preventDefault();
                update(Object.fromEntries(new FormData(event.currentTarget)));
            }}>
                <label>Từ ngày <input type="date" name="from" defaultValue={filters.from ?? report?.from} required /></label>
                <label>Đến ngày <input type="date" name="to" defaultValue={filters.to ?? report?.to} required /></label>
                <button type="submit">Áp dụng</button>
                <button type="button" className="admin-primary" disabled={!report || action.busy} onClick={download}><FiDownload /> Xuất CSV</button>
            </form>
            <Message error={action.error} />
        </section>
        <Load result={result}>
            {report && <>
                <section className="admin-panel">
                    <div className="admin-metrics">
                        {[['placed', 'Đơn đã đặt'], ['delivered', 'Đã giao'], ['cancelled', 'Đã hủy'], ['collected', 'Tiền đã thu từ các đơn trong kỳ']].map(([key, label]) =>
                            <div className="admin-metric" key={key}><span>{label}</span><strong>{key === 'collected' ? money(report.summary[key]) : report.summary[key]}</strong></div>)}
                    </div>
                </section>
                <section className="admin-panel">
                    <div className="admin-section-title"><h2>Món bán chạy</h2><span>Tính theo các đơn đã giao</span></div>
                    {report.top.length ? <ol className="admin-line-list">{report.top.map(({ product_name, portions }) =>
                        <li key={product_name}><span>{product_name}</span><strong>{portions} phần</strong></li>)}</ol> : <p className="admin-empty">Chưa có món đã giao trong kỳ.</p>}
                </section>
            </>}
        </Load>
    </>;
}

export function SettingsPage() {
    const result = useAdminData('api/admin/settings');
    const action = useAction();
    const [notice, setNotice] = useState('');
    const settings = result.data;

    async function save(event) {
        event.preventDefault();
        const data = Object.fromEntries(new FormData(event.currentTarget));
        data.cod_enabled = data.cod_enabled === 'on';
        setNotice('');
        if (await action.run(() => adminSend('put', 'api/admin/settings', data))) {
            setNotice('Đã lưu cài đặt cửa hàng.');
            result.reload();
        }
    }

    return <>
        <PageTitle title="Cài đặt cửa hàng" description="Cấu hình phí và thông tin hiển thị cho khách." />
        <Message>{notice}</Message>
        <Load result={result}>
            {settings && <form className="admin-settings admin-form" onSubmit={save}>
                <section className="admin-panel admin-form">
                    <h2>Thông tin liên hệ</h2>
                    <div className="admin-form-columns">
                        <label>Số điện thoại <input name="contact_phone" type="tel" maxLength={30} required defaultValue={settings.contact_phone} /></label>
                        <label>Email <input name="contact_email" type="email" maxLength={254} required defaultValue={settings.contact_email} /></label>
                    </div>
                    <label>Địa chỉ <input name="contact_address" maxLength={255} required defaultValue={settings.contact_address} /></label>
                    <label>Giờ mở cửa <input name="opening_hours" maxLength={255} defaultValue={settings.opening_hours ?? ''} /></label>
                </section>
                <section className="admin-panel admin-form">
                    <h2>Giao hàng và thanh toán</h2>
                    <label>Phí giao mặc định (VNĐ) <input name="delivery_fee" type="number" min={0} max={1000000} step={1} required defaultValue={settings.delivery_fee} /></label>
                    <div className="admin-line-list"><div><label className="admin-check"><input name="cod_enabled" type="checkbox"
                        defaultChecked={settings.cod_enabled} /> Nhận đơn thanh toán khi nhận hàng</label></div>
                        <div><span>VNPay</span><Badge tone="pending">Tạm ngưng</Badge></div></div>
                </section>
                <Message error={action.error} />
                <div className="admin-buttons"><button className="admin-primary" disabled={action.busy}>Lưu cài đặt</button></div>
            </form>}
        </Load>
    </>;
}
