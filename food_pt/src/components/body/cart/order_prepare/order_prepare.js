import { useEffect, useRef, useState } from 'react';
import { FiArrowLeft, FiMapPin } from 'react-icons/fi';
import { postOrderApi } from '../../../../axios/user_api';
import { formatCurrency, priceCaculator } from '../../../../func/func';
import CartTotals from '../cart_totals';

export default function OrderPrepare({ prepareOrder, setPrepareOrder, onOrderCreated, onCancel }) {
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');
    const [payment, setPayment] = useState(prepareOrder.cod_enabled ? 0 : 1);
    const heading = useRef(null);
    const request = useRef(null);
    const { order_items, product_amount, ship_fee, ship_address, ship_phone, user_name, cod_enabled, vnpay_enabled } = prepareOrder;
    const cannotSubmit = submitting || !order_items.length || !ship_address.trim() || !ship_phone.trim();

    useEffect(() => { heading.current.focus(); }, []);

    async function submitOrder(event) {
        event.preventDefault();
        if (cannotSubmit) return;
        setSubmitting(true);
        setError('');
        try {
            const order = {
                pay_method: payment,
                expected_delivery_fee: ship_fee,
                ship_address: ship_address.trim(),
                ship_phone: ship_phone.replace(/[\s().-]+/g, ''),
                order_items: order_items.map(({ id, quantity }) => ({ id, quantity })),
            };
            const snapshot = JSON.stringify(order);
            if (request.current?.snapshot !== snapshot) {
                request.current = { snapshot, key: crypto.randomUUID() };
            }

            const { data } = await postOrderApi({ ...order, request_key: request.current.key });
            if (data.vnp_Url) {
                window.location.href = data.vnp_Url;
            } else if (data.order) {
                onOrderCreated(data.order);
            } else {
                setError('Không nhận được xác nhận đơn hàng.');
            }
        } catch (requestError) {
            const validation = requestError.response?.data?.errors;
            setError(validation?.order_items?.[0] ?? validation?.ship_phone?.[0] ?? validation?.ship_address?.[0]
                ?? validation?.expected_delivery_fee?.[0] ?? validation?.pay_method?.[0]
                ?? requestError.response?.data?.message ?? 'Không thể đặt đơn. Vui lòng thử lại.');
        } finally {
            setSubmitting(false);
        }
    }

    function removeItem(id) {
        const remaining = order_items.filter((item) => item.id !== id);
        setPrepareOrder({
            ...prepareOrder,
            order_items: remaining,
            product_amount: remaining.reduce((total, item) =>
                total + priceCaculator(item.product.price, item.product.discount_percent) * item.quantity, 0),
        });
    }

    return (
        <form className="cart-layout cart-checkout" onSubmit={submitOrder}>
            <div className="cart-checkout-main">
                <section className="cart-panel" aria-labelledby="cart-delivery-title">
                    <div className="cart-section-heading">
                        <h2 id="cart-delivery-title" ref={heading} tabIndex={-1}><FiMapPin aria-hidden="true" /> Giao hàng</h2>
                    </div>
                    <div className="cart-delivery">
                        <strong>{user_name}</strong>
                        <label>
                            Số điện thoại nhận hàng
                            <input type="tel" value={ship_phone} required maxLength={30} disabled={submitting}
                                autoComplete="tel" placeholder="Nhập số điện thoại nhận hàng"
                                onChange={(event) => setPrepareOrder({ ...prepareOrder, ship_phone: event.target.value })} />
                        </label>
                        <label>
                            Địa chỉ giao hàng
                            <textarea rows="2" value={ship_address} required maxLength={255} disabled={submitting}
                                autoComplete="street-address" placeholder="Nhập địa chỉ nhận hàng"
                                onChange={(event) => setPrepareOrder({ ...prepareOrder, ship_address: event.target.value })} />
                        </label>
                        <p className="cart-muted">Bạn có thể sửa thông tin nhận hàng cho đơn này.</p>
                    </div>
                </section>
                <section className="cart-panel" aria-labelledby="cart-checkout-items">
                    <div className="cart-section-heading">
                        <h2 id="cart-checkout-items">Món trong đơn</h2>
                        <span>{order_items.length} món</span>
                    </div>
                    {order_items.length ? (
                        <ul className="cart-checkout-lines">
                            {order_items.map(({ id, product, quantity }) => (
                                <li key={id}>
                                    <span>{product.name} <small>× {quantity}</small></span>
                                    <strong>{formatCurrency(priceCaculator(product.price, product.discount_percent) * quantity)} ₫</strong>
                                    <button type="button" className="cart-text-button" disabled={submitting}
                                        aria-label={`Bỏ ${product.name} khỏi đơn`} onClick={() => removeItem(id)}>Bỏ</button>
                                </li>
                            ))}
                        </ul>
                    ) : <p className="cart-muted">Đơn đang trống. Quay về giỏ để chọn món.</p>}
                    <button type="button" className="cart-text-button cart-back" disabled={submitting} onClick={onCancel}>
                        <FiArrowLeft aria-hidden="true" /> Quay về giỏ
                    </button>
                </section>
            </div>
            <aside className="cart-panel cart-summary" aria-labelledby="cart-confirm-title">
                <h2 id="cart-confirm-title">Xác nhận đơn</h2>
                <CartTotals productAmount={product_amount} deliveryFee={order_items.length ? ship_fee : 0} />
                <fieldset className="cart-payment-options" disabled={submitting}>
                    <legend>Phương thức thanh toán</legend>
                    {cod_enabled && <label><input type="radio" name="payment" checked={payment === 0} onChange={() => setPayment(0)} /> Khi nhận hàng</label>}
                    {vnpay_enabled && <label><input type="radio" name="payment" checked={payment === 1} onChange={() => setPayment(1)} /> VNPay (demo)</label>}
                </fieldset>
                {error && <p className="cart-error" role="alert">{error}</p>}
                <button type="submit" className="cart-primary" disabled={cannotSubmit}>
                    {submitting ? 'Đang gửi đơn…' : payment === 0 ? 'Đặt đơn' : 'Tiếp tục với VNPay'}
                </button>
            </aside>
        </form>
    );
}
