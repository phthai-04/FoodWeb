import { useId, useState } from 'react';
import { FiChevronDown } from 'react-icons/fi';
import { formatCurrency } from '../../../../func/func';

const deliveryLabels = {
    pending: 'Chờ xác nhận',
    confirmed: 'Đã xác nhận',
    preparing: 'Đang chuẩn bị',
    delivering: 'Đang giao',
    delivered: 'Đã giao',
    cancelled: 'Đã hủy',
};

export default function OrderedItem({ order }) {
    const [expanded, setExpanded] = useState(false);
    const detailsId = useId();
    const total = Number(order.product_amount) + Number(order.ship_fee);
    const paid = Number(order.state) === 1;

    return (
        <div className="cart-past-order">
            <button className="cart-past-order-toggle" type="button" aria-expanded={expanded} aria-controls={detailsId}
                onClick={() => setExpanded((isOpen) => !isOpen)}>
                <span className="cart-past-order-number">
                    <strong>Đơn #{order.id}</strong>
                    <small>{new Date(order.created_at).toLocaleDateString('vi-VN')}</small>
                </span>
                <span className="cart-past-order-payment">
                    <span className={`cart-payment-tag ${paid ? 'cart-paid' : ''}`}>{paid ? 'Đã thanh toán' : 'Chưa thanh toán'}</span>
                    <small>{Number(order.pay_method) === 0 ? 'Khi nhận hàng' : 'VNPay'}</small>
                </span>
                <strong className="cart-past-order-total">{formatCurrency(total)} ₫</strong>
                <FiChevronDown aria-hidden="true" />
            </button>
            <div id={detailsId} className="cart-past-order-details" aria-hidden={!expanded} inert={!expanded}>
                <div>
                    <ul className="cart-order-breakdown">
                        {order.order_item.map((item) => (
                            <li key={item.id}>
                                <span>{item.product_name} × {item.quantity}</span>
                                <strong>{formatCurrency(item.price * item.quantity)} ₫</strong>
                            </li>
                        ))}
                        <li><span>Phí giao hàng</span><strong>{formatCurrency(Number(order.ship_fee))} ₫</strong></li>
                    </ul>
                    <dl className="cart-past-delivery">
                        {deliveryLabels[order.fulfillment_status] && <div><dt>Tiến độ</dt><dd>{deliveryLabels[order.fulfillment_status]}</dd></div>}
                        {order.ship_phone && <div><dt>Số điện thoại nhận hàng</dt><dd>{order.ship_phone}</dd></div>}
                        <div><dt>Địa chỉ giao hàng</dt><dd>{order.ship_address}</dd></div>
                    </dl>
                </div>
            </div>
        </div>
    );
}
