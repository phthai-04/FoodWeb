import { useEffect, useState } from 'react';
import { FiArrowRight, FiShoppingBag } from 'react-icons/fi';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { getOrdersApi, getStoreSettingsApi, getUserCurrentApi } from '../../../axios/user_api';
import { priceCaculator } from '../../../func/func';
import { useAccessToken } from '../../../func/session';
import { fetchCart } from '../../../redux/slice/cartSlice';
import CartTotals from './cart_totals';
import CartItem from './cartitem/cartitem';
import OrderedItem from './ordered_item/ordered_item';
import OrderPrepare from './order_prepare/order_prepare';
import './cart.css';

export default function CartPage() {
    const token = useAccessToken();
    return <CartContent key={token ?? 'guest'} token={token} />;
}

function CartContent({ token }) {
    const { items: cartItems, loading: cartLoading, error: cartError } = useSelector((state) => state.cart);
    const dispatch = useDispatch();
    const [orders, setOrders] = useState([]);
    const [historyStatus, setHistoryStatus] = useState('loading');
    const [historyAttempt, setHistoryAttempt] = useState(0);
    const [selectedIds, setSelectedIds] = useState([]);
    const [prepareOrder, setPrepareOrder] = useState(null);
    const [deliveryFee, setDeliveryFee] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [createdOrder, setCreatedOrder] = useState(null);
    const selectedItems = cartItems.filter((item) => selectedIds.includes(item.id));
    const allSelected = cartItems.length > 0 && selectedItems.length === cartItems.length;
    const productAmount = selectedItems.reduce((total, item) =>
        total + priceCaculator(item.product.price, item.product.discount_percent) * item.quantity, 0);
    const portions = cartItems.reduce((total, item) => total + Number(item.quantity), 0);

    useEffect(() => {
        const controller = new AbortController();
        getStoreSettingsApi(controller.signal).then(({ data }) => {
            if (!controller.signal.aborted) setDeliveryFee(Number(data.delivery_fee));
        }).catch(() => {});
        return () => controller.abort();
    }, []);

    useEffect(() => {
        if (!token) return;
        let active = true;
        getOrdersApi().then(({ data }) => {
            if (active) {
                setOrders((current) => [...current.filter((order) => !data.some((item) => item.id === order.id)), ...data]);
                setHistoryStatus('ready');
            }
        }).catch(() => {
            if (active) setHistoryStatus('error');
        });
        return () => { active = false; };
    }, [token, historyAttempt]);

    async function prepareCheckout() {
        if (!selectedItems.length) return;
        setLoading(true);
        setError('');
        setCreatedOrder(null);
        try {
            const [{ data: user }, { data: settings }] = await Promise.all([getUserCurrentApi(), getStoreSettingsApi()]);
            setDeliveryFee(Number(settings.delivery_fee));
            if (!settings.cod_enabled && !settings.vnpay_enabled) {
                setError('Cửa hàng đang tạm ngưng nhận đơn. Vui lòng thử lại sau.');
                return;
            }
            setPrepareOrder({
                order_items: selectedItems,
                product_amount: productAmount,
                ship_fee: Number(settings.delivery_fee),
                vnpay_enabled: settings.vnpay_enabled,
                cod_enabled: settings.cod_enabled,
                ship_address: user.address ?? '',
                user_name: user.name,
                ship_phone: user.number ?? '',
            });
        } catch {
            setError('Không tải được thông tin giao hàng. Vui lòng thử lại.');
        } finally {
            setLoading(false);
        }
    }

    function handleOrderCreated(order) {
        setOrders((current) => [order, ...current.filter((item) => item.id !== order.id)]);
        setCreatedOrder(order.id);
        setSelectedIds([]);
        setPrepareOrder(null);
    }

    function toggleItem(id, checked) {
        setSelectedIds((ids) => checked ? [...ids, id] : ids.filter((selected) => selected !== id));
    }

    function cancelCheckout() {
        setPrepareOrder(null);
        dispatch(fetchCart());
    }

    return (
        <main className="cart-page">
            <div className="cart-shell">
                <div className="cart-heading">
                    <h1>Giỏ hàng</h1>
                    <Link className="cart-text-link" to="/#thuc-don">Xem thực đơn <FiArrowRight aria-hidden="true" /></Link>
                </div>
                {createdOrder !== null && (
                    <p className="cart-notice" role="status">Đã đặt đơn #{createdOrder}. Các món vẫn ở trong giỏ để bạn có thể đặt lại.</p>
                )}
                {prepareOrder ? (
                    <OrderPrepare prepareOrder={prepareOrder} setPrepareOrder={setPrepareOrder}
                        onOrderCreated={handleOrderCreated} onCancel={cancelCheckout} />
                ) : !token || !cartItems.length ? (
                    <section className="cart-panel cart-empty" aria-labelledby="cart-empty-title">
                        <FiShoppingBag className="cart-empty-icon" aria-hidden="true" />
                        <h2 id="cart-empty-title">{!token ? 'Đăng nhập để xem giỏ hàng' : cartLoading ? 'Đang tải giỏ hàng…' : cartError ? 'Chưa tải được giỏ hàng' : 'Giỏ hàng đang trống'}</h2>
                        {!token && <Link className="cart-primary" to="/login" state={{ from: '/cart' }}>Đăng nhập</Link>}
                        {token && !cartLoading && (cartError
                            ? <button type="button" className="cart-primary" onClick={() => dispatch(fetchCart())}>Thử lại</button>
                            : <Link className="cart-primary" to="/#thuc-don">Chọn món</Link>)}
                    </section>
                ) : (
                    <div className="cart-layout">
                        <section className="cart-panel" aria-labelledby="cart-items-title">
                            <div className="cart-section-heading">
                                <h2 id="cart-items-title">Món trong giỏ</h2>
                                <span>{cartItems.length} món · {portions} phần</span>
                            </div>
                            <label className="cart-select-all">
                                <input type="checkbox" checked={allSelected} disabled={loading}
                                    ref={(input) => {
                                        if (input) input.indeterminate = selectedItems.length > 0 && !allSelected;
                                    }}
                                    onChange={(event) => setSelectedIds(event.target.checked ? cartItems.map((item) => item.id) : [])} />
                                Chọn tất cả
                            </label>
                            <ul className="cart-lines">
                                {cartItems.map((item) => (
                                    <CartItem key={item.id} cartItem={item} checked={selectedIds.includes(item.id)}
                                        selectionDisabled={loading} onSelect={(checked) => toggleItem(item.id, checked)} />
                                ))}
                            </ul>
                        </section>
                        <aside className="cart-panel cart-summary" aria-labelledby="cart-summary-title">
                            <h2 id="cart-summary-title">Tóm tắt đơn hàng</h2>
                            <p className="cart-muted">
                                {selectedItems.length ? `Đã chọn ${selectedItems.length} món` : 'Chọn món trong giỏ để tiếp tục đặt đơn.'}
                            </p>
                            {deliveryFee !== null
                                ? <CartTotals productAmount={productAmount} deliveryFee={selectedItems.length ? deliveryFee : 0} />
                                : <p className="cart-muted">Phí giao hàng sẽ hiển thị ở bước xác nhận.</p>}
                            {error && <p className="cart-error" role="alert">{error}</p>}
                            <button type="button" className="cart-primary" disabled={loading || cartLoading || !selectedItems.length} onClick={prepareCheckout}>
                                {loading ? 'Đang chuẩn bị đơn…' : 'Tiếp tục đặt đơn'} <FiArrowRight aria-hidden="true" />
                            </button>
                        </aside>
                    </div>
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
                    {token && orders.map((order) => <OrderedItem key={order.id} order={order} />)}
                </section>
            </div>
        </main>
    );
}
