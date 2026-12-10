import { useCallback, useEffect, useMemo, useState } from 'react';
import { FiArrowRight, FiCheckCircle, FiShoppingBag, FiX } from 'react-icons/fi';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { getOrdersApi } from '../../../axios/user_api';
import { priceCaculator } from '../../../func/func';
import { useAccessToken } from '../../../func/session';
import { fetchCart } from '../../../redux/slice/cartSlice';
import CartItem from './cartitem/cartitem';
import OrderedItem, { VnpayCheckButton } from './ordered_item/ordered_item';
import OrderPrepare from './order_prepare/order_prepare';
import './cart.css';

export default function CartPage() {
    const token = useAccessToken();
    return <CartContent key={token ?? 'guest'} token={token} />;
}

function CartContent({ token }) {
    const [params] = useSearchParams();
    const { pathname, search } = useLocation();
    const paymentResult = params.get('vnpay');
    const paymentOrderId = params.get('order');
    const { items, quantityChanges, loading: cartLoading, error: cartError } = useSelector((state) => state.cart);
    const cartItems = useMemo(() => items.map((item) => {
        const quantity = quantityChanges[item.id]?.quantity;
        return quantity == null ? item : { ...item, quantity };
    }), [items, quantityChanges]);
    const dispatch = useDispatch();
    const [orders, setOrders] = useState([]);
    const [historyStatus, setHistoryStatus] = useState('loading');
    const [historyAttempt, setHistoryAttempt] = useState(0);
    const [selectedIds, setSelectedIds] = useState([]);
    const [submitting, setSubmitting] = useState(false);
    const [createdOrder, setCreatedOrder] = useState(null);
    const paymentOrder = ['paid', 'pending', 'failed'].includes(paymentResult)
        ? orders.find((order) => String(order.id) === paymentOrderId && Number(order.pay_method) === 1)
        : null;
    const paid = Number(paymentOrder?.state) === 1;
    const selectedItems = cartItems.filter((item) => selectedIds.includes(item.id));
    const savingSelectedQuantity = selectedItems.some(({ id }) => Boolean(quantityChanges[id]?.requestId));
    const allSelected = cartItems.length > 0 && selectedItems.length === cartItems.length;
    const productAmount = selectedItems.reduce((total, item) =>
        total + priceCaculator(item.product.price, item.product.discount_percent) * item.quantity, 0);
    const portions = cartItems.reduce((total, item) => total + Number(item.quantity), 0);

    useEffect(() => {
        if (createdOrder === null) return;
        const timer = window.setTimeout(() => setCreatedOrder(null), 5000);
        return () => window.clearTimeout(timer);
    }, [createdOrder]);

    useEffect(() => {
        if (!token) return;
        let active = true;
        let timer;
        let checksRemaining = 5;
        async function loadOrders() {
            try {
                const { data } = await getOrdersApi();
                if (!active) return;
                setOrders((current) => [...current.filter((order) => !data.some((item) => item.id === order.id)), ...data]);
                setHistoryStatus('ready');
                if (['pending', 'paid'].includes(paymentResult) && checksRemaining > 0 && data.some((order) =>
                    String(order.id) === paymentOrderId && Number(order.pay_method) === 1 && Number(order.state) === 0)) {
                    checksRemaining--;
                    timer = window.setTimeout(loadOrders, 2000);
                }
            } catch {
                if (active) setHistoryStatus('error');
            }
        }
        loadOrders();
        return () => {
            active = false;
            window.clearTimeout(timer);
        };
    }, [token, historyAttempt, paymentResult, paymentOrderId]);

    function handleOrderCreated(order) {
        setOrders((current) => [order, ...current.filter((item) => item.id !== order.id)]);
        setCreatedOrder(order.id);
        setSelectedIds([]);
    }

    const handlePaymentConfirmed = useCallback((orderId) => {
        setOrders((current) => current.map((order) => order.id === orderId ? { ...order, state: 1 } : order));
        setHistoryAttempt((count) => count + 1);
    }, []);

    const toggleItem = useCallback((id, checked) => {
        setSelectedIds((ids) => checked ? [...ids, id] : ids.filter((selected) => selected !== id));
    }, []);

    return (
        <main className="cart-page">
            <div className="cart-shell">
                <div className="cart-heading">
                    <h1>Giỏ hàng</h1>
                    <Link className="cart-text-link" to="/#thuc-don">Xem thực đơn <FiArrowRight aria-hidden="true" /></Link>
                </div>
                {paymentOrder && (
                    <div className="cart-notice cart-payment-notice">
                        <span role="status">{paid ? `Đơn #${paymentOrder.id} đã thanh toán qua VNPay.`
                            : paymentResult === 'failed' ? `Thanh toán VNPay cho đơn #${paymentOrder.id} chưa thành công.`
                                : `Đang chờ VNPay xác nhận thanh toán cho đơn #${paymentOrder.id}.`}</span>
                        {!paid && paymentResult !== 'failed' &&
                            <VnpayCheckButton key={paymentOrder.id} orderId={paymentOrder.id} onPaymentConfirmed={handlePaymentConfirmed} />}
                    </div>
                )}
                <div className="cart-layout">
                    <div className="cart-list-column">
                        {!token || !cartItems.length ? (
                            <section className="cart-panel cart-empty" aria-labelledby="cart-empty-title">
                                <FiShoppingBag className="cart-empty-icon" aria-hidden="true" />
                                <h2 id="cart-empty-title">{!token ? 'Đăng nhập để xem giỏ hàng' : cartLoading ? 'Đang tải giỏ hàng…' : cartError ? 'Chưa tải được giỏ hàng' : 'Giỏ hàng đang trống'}</h2>
                                {!token && <Link className="cart-primary" to="/login" state={{ from: pathname + search }}>Đăng nhập</Link>}
                                {token && !cartLoading && (cartError
                                    ? <button type="button" className="cart-primary" onClick={() => dispatch(fetchCart())}>Thử lại</button>
                                    : <Link className="cart-primary" to="/#thuc-don">Chọn món</Link>)}
                            </section>
                        ) : (
                            <section className="cart-panel" aria-labelledby="cart-items-title">
                                <div className="cart-section-heading">
                                    <h2 id="cart-items-title">Món trong giỏ</h2>
                                    <span>{cartItems.length} món · {portions} phần</span>
                                </div>
                                <label className="cart-select-all">
                                    <input type="checkbox" checked={allSelected} disabled={submitting}
                                        ref={(input) => {
                                            if (input) input.indeterminate = selectedItems.length > 0 && !allSelected;
                                        }}
                                        onChange={(event) => setSelectedIds(event.target.checked ? cartItems.map((item) => item.id) : [])} />
                                    Chọn tất cả
                                </label>
                                <ul className="cart-lines">
                                    {cartItems.map((item) => (
                                        <CartItem key={item.id} cartItem={item} checked={selectedIds.includes(item.id)}
                                            selectionDisabled={submitting} onSelect={toggleItem}
                                            savingQuantity={Boolean(quantityChanges[item.id]?.requestId)}
                                            quantityError={quantityChanges[item.id]?.error} />
                                    ))}
                                </ul>
                            </section>
                        )}

                        <section className="cart-panel cart-history" aria-labelledby="cart-history-title">
                            <div className="cart-section-heading"><h2 id="cart-history-title">Đơn hàng đã đặt</h2></div>
                            {!token && <p className="cart-muted">Đăng nhập để xem lịch sử đơn hàng.</p>}
                            {token && historyStatus === 'loading' && <p className="cart-muted">Đang tải đơn hàng…</p>}
                            {token && historyStatus === 'error' && (
                                <div className="cart-history-error">
                                    <p className="cart-error" role="alert">Không tải được lịch sử đơn hàng.</p>
                                    <button className="cart-secondary" type="button" onClick={() => {
                                        setHistoryStatus('loading');
                                        setHistoryAttempt((count) => count + 1);
                                    }}>Thử lại</button>
                                </div>
                            )}
                            {token && historyStatus === 'ready' && orders.length === 0 && <p className="cart-muted">Bạn chưa có đơn hàng.</p>}
                            {token && orders.map((order) => <OrderedItem key={order.id} order={order} onPaymentConfirmed={handlePaymentConfirmed} />)}
                        </section>
                    </div>
                    {token && cartItems.length > 0 && <OrderPrepare selectedItems={selectedItems} productAmount={productAmount}
                        cartLoading={cartLoading} savingSelectedQuantity={savingSelectedQuantity} submitting={submitting}
                        onSubmittingChange={setSubmitting} onOrderCreated={handleOrderCreated}
                        onCartChanged={() => dispatch(fetchCart())} />}
                </div>
            </div>
            <div className="cart-toast-region">
                <div role="status">
                    {createdOrder !== null && <div className="cart-toast">
                        <FiCheckCircle aria-hidden="true" />
                        <div>
                            <strong>Đặt đơn #{createdOrder} thành công</strong>
                            <p>Các món vẫn ở trong giỏ để bạn có thể đặt lại.</p>
                        </div>
                        <button type="button" aria-label="Đóng thông báo" onClick={() => setCreatedOrder(null)}>
                            <FiX aria-hidden="true" />
                        </button>
                    </div>}
                </div>
            </div>
        </main>
    );
}
