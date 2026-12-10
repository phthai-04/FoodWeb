import { useState } from 'react';
import { FiRefreshCw } from 'react-icons/fi';
import { adminSend } from '../axios/admin_api';
import { Badge, dateTime, Load, Message, money, PageTitle, Pager, useAction, useAdminData, useListParams } from '../components/adminUi';

const refreshMs = 2000;
const kitchenActions = {
    pending: ['confirmed', 'Xác nhận đơn'],
    confirmed: ['preparing', 'Bắt đầu làm'],
    preparing: ['ready', 'Đã chuẩn bị xong'],
};
const kitchenQueues = {
    active: ['Đơn cần làm', 'Chưa có đơn cần xác nhận hoặc chế biến.'],
    prepared: ['Đã chuẩn bị xong hôm nay', 'Hôm nay chưa có đơn chuẩn bị xong.'],
};
const deliveryQueues = {
    available: ['Đơn chờ nhận', 'Chưa có đơn sẵn sàng để nhận giao.'],
    mine: ['Đơn của tôi', 'Bạn chưa có đơn cần xử lý.'],
    history: ['Lịch sử', 'Chưa có đơn hoàn tất.'],
};

export function KitchenPage() {
    return <StationQueue station="kitchen" title="Quầy bếp" />;
}

export function DeliveryPage() {
    return <StationQueue station="delivery" title="Giao hàng" />;
}

function StationQueue({ station, title }) {
    const [filters, update] = useListParams();
    const isDelivery = station === 'delivery';
    const queues = isDelivery ? deliveryQueues : kitchenQueues;
    const queue = Object.hasOwn(queues, filters.queue) ? filters.queue : isDelivery ? 'available' : 'active';
    const result = useAdminData(`api/admin/${station}/orders`, { page: filters.page, queue }, refreshMs);
    const rows = result.data?.data ?? [];
    const preparedCount = result.data?.prepared_today_count;
    const afterUpdate = (leavesQueue) => {
        if (leavesQueue && rows.length === 1 && result.data.current_page > 1) {
            update({ page: result.data.current_page - 1 });
        }
        result.reload();
    };
    const emptyText = queues[queue][1];

    return <>
        <PageTitle title={title}>
            <button type="button" onClick={result.reload}><FiRefreshCw aria-hidden="true" /> Làm mới</button>
        </PageTitle>
        <nav className="admin-tabs" aria-label={isDelivery ? 'Danh sách giao hàng' : 'Danh sách quầy bếp'}>
            {Object.entries(queues).map(([key, [label]]) => <button key={key} type="button"
                className={queue === key ? 'admin-primary' : ''} aria-pressed={queue === key}
                onClick={() => update({ queue: key })}>
                {label}{key === 'prepared' && preparedCount != null && ` (${preparedCount})`}
            </button>)}
        </nav>
        {!result.data ? <Load result={result} /> : <>
            <Message error={result.error} />
            {rows.length ? <div className="station-tickets">
                {rows.map((order) => isDelivery
                    ? <DeliveryTicket key={order.id} order={order} queue={queue} onUpdate={afterUpdate}
                        onClaim={() => update({ queue: 'mine' })} />
                    : <KitchenTicket key={order.id} order={order} onUpdate={afterUpdate} />)}
            </div> : <div className="admin-panel admin-empty">
                <p>{emptyText}</p>
                {result.data.current_page > 1 && <button type="button"
                    onClick={() => update({ page: result.data.current_page - 1 })}>Trang trước</button>}
            </div>}
            <Pager data={result.data} onPage={(page) => update({ page })} />
        </>}
    </>;
}

function TicketHeader({ order, status = order.fulfillment_status }) {
    return <div className="station-ticket-header">
        <div><h2>Đơn #{order.id}</h2><small>{dateTime(order.created_at)}</small></div>
        <Badge status={status} />
    </div>;
}

function KitchenTicket({ order, onUpdate }) {
    const action = useAction();
    const [status, label] = kitchenActions[order.fulfillment_status] ?? [];

    async function updateStatus() {
        if (await action.run(() => adminSend('patch', `api/admin/kitchen/orders/${order.id}/status`, { status }))) {
            onUpdate(status === 'ready');
        }
    }

    return <article className="admin-panel station-ticket">
        <TicketHeader order={order} />
        <ul className="admin-line-list kitchen-items">
            {order.order_item.map((item) => <li key={item.id}>
                <strong>{item.quantity} ×</strong><span>{item.product_name}</span>
            </li>)}
        </ul>
        {order.kitchen_note && <p className="station-note"><strong>Ghi chú bếp</strong><span>{order.kitchen_note}</span></p>}
        {order.prepared_at && <p className="station-amount">
            <span>Giờ làm xong</span><time dateTime={order.prepared_at}>{dateTime(order.prepared_at)}</time>
        </p>}
        <Message error={action.error} />
        {!order.prepared_at && label && <button className="admin-primary station-action" type="button" disabled={action.busy} onClick={updateStatus}>
            {label}
        </button>}
    </article>;
}

function DeliveryTicket({ order, queue, onUpdate, onClaim }) {
    const [reporting, setReporting] = useState(false);
    const action = useAction();
    const status = order.fulfillment_status;
    const cod = Number(order.pay_method) === 0;
    const paid = Number(order.state) === 1;
    const total = Number(order.product_amount) + Number(order.ship_fee);
    const path = `api/admin/delivery/orders/${order.id}`;
    const available = queue === 'available';

    async function changeStatus(next, reason) {
        if (await action.run(() => adminSend('patch', path + '/status', { status: next, reason }))) {
            setReporting(false);
            onUpdate(next === 'delivered' && (!cod || paid));
        }
    }

    async function recordCash() {
        if (!window.confirm('Bạn đã nhận đủ tiền mặt của đơn này?')) return;
        if (await action.run(() => adminSend('post', path + '/cash'))) onUpdate(status === 'delivered');
    }

    const showCash = queue === 'mine' && cod && !paid && ['delivering', 'delivered'].includes(status);

    return <article className="admin-panel station-ticket">
        <TicketHeader order={order} status={available ? 'ready' : status} />
        {(order.ship_address || order.ship_phone) && <div className="station-recipient">
            {order.user?.name && <strong>{order.user.name}</strong>}
            {order.ship_address && <span>{order.ship_address}</span>}
            {order.ship_phone && <a href={`tel:${order.ship_phone}`}>{order.ship_phone}</a>}
        </div>}
        <div className="station-amount"><span>{cod && !paid ? 'COD cần thu' : paid ? 'Đã thanh toán' : 'Tổng đơn'}</span><strong>{money(total)}</strong></div>
        {order.delivery_failure_reason && <p className="station-note"><strong>Lý do giao không thành công</strong><span>{order.delivery_failure_reason}</span></p>}
        <Message error={action.error} />
        {available && <button className="admin-primary station-action" type="button" disabled={action.busy}
            onClick={async () => { if (await action.run(() => adminSend('post', path + '/claim'))) onClaim(); }}>
            Nhận đơn giao
        </button>}
        {queue === 'mine' && <div className="admin-buttons">
            {status === 'delivering' && <>
                <button className="admin-primary station-action" type="button" disabled={action.busy} onClick={() => changeStatus('delivered')}>Đã giao</button>
                {!reporting && <button className="admin-danger-quiet station-action" type="button" disabled={action.busy}
                    onClick={() => setReporting(true)}>Giao không thành công</button>}
            </>}
            {showCash && <button type="button" className="station-action" disabled={action.busy} onClick={recordCash}>Đã thu COD</button>}
        </div>}
        {reporting && status === 'delivering' && <form className="admin-form station-failure-form" onSubmit={(event) => {
            event.preventDefault();
            changeStatus('delivery_failed', new FormData(event.currentTarget).get('reason'));
        }}>
            <label>Lý do giao không thành công <textarea name="reason" required maxLength={255} rows={2} /></label>
            <div className="admin-buttons">
                <button className="admin-danger station-action" disabled={action.busy}>Lưu lý do</button>
                <button type="button" disabled={action.busy} onClick={() => setReporting(false)}>Quay lại</button>
            </div>
        </form>}
    </article>;
}
