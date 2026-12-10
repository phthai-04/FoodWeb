import { useEffect, useRef, useState } from 'react';
import { FiMapPin } from 'react-icons/fi';
import { getStoreSettingsApi, getUserCurrentApi, postOrderApi } from '../../../../axios/user_api';
import CartTotals from '../cart_totals';

export default function OrderPrepare({
    selectedItems, productAmount, cartLoading, savingSelectedQuantity, submitting,
    onSubmittingChange, onOrderCreated, onCartChanged,
}) {
    const [profile, setProfile] = useState(null);
    const [profileError, setProfileError] = useState(false);
    const [phone, setPhone] = useState(null);
    const [address, setAddress] = useState(null);
    const [kitchenNote, setKitchenNote] = useState('');
    const [settings, setSettings] = useState(null);
    const [settingsError, setSettingsError] = useState(false);
    const [settingsAttempt, setSettingsAttempt] = useState(0);
    const [paymentChoice, setPaymentChoice] = useState(null);
    const [error, setError] = useState('');
    const request = useRef(null);
    const shipPhone = phone ?? profile?.number ?? '';
    const shipAddress = address ?? profile?.address ?? '';
    const paymentOptions = [
        { value: 0, label: 'Khi nhận hàng', enabled: settings?.cod_enabled },
        { value: 1, label: 'VNPay (demo)', enabled: settings?.vnpay_enabled },
    ].filter(({ enabled }) => enabled);
    const payment = paymentOptions.some(({ value }) => value === paymentChoice) ? paymentChoice : paymentOptions[0]?.value;
    const cannotSubmit = submitting || cartLoading || savingSelectedQuantity || !selectedItems.length
        || payment == null || !shipPhone.trim() || !shipAddress.trim();

    useEffect(() => {
        const controller = new AbortController();
        getUserCurrentApi(controller.signal).then(({ data }) => {
            if (!controller.signal.aborted) setProfile(data);
        }).catch(() => {
            if (!controller.signal.aborted) setProfileError(true);
        });
        return () => controller.abort();
    }, []);

    useEffect(() => {
        const controller = new AbortController();
        getStoreSettingsApi(controller.signal).then(({ data }) => {
            if (!controller.signal.aborted) setSettings(data);
        }).catch(() => {
            if (!controller.signal.aborted) setSettingsError(true);
        });
        return () => controller.abort();
    }, [settingsAttempt]);

    function refreshSettings() {
        setSettings(null);
        setSettingsError(false);
        setSettingsAttempt((attempt) => attempt + 1);
    }

    async function submitOrder(event) {
        event.preventDefault();
        if (cannotSubmit) return;
        onSubmittingChange(true);
        setError('');

        try {
            const order = {
                pay_method: payment,
                expected_delivery_fee: Number(settings.delivery_fee),
                ship_address: shipAddress.trim(),
                ship_phone: shipPhone.replace(/[\s().-]+/g, ''),
                kitchen_note: kitchenNote.trim() || null,
                order_items: selectedItems.map(({ id, quantity }) => ({ id, quantity })),
            };
            const snapshot = JSON.stringify(order);
            if (request.current?.snapshot !== snapshot) {
                request.current = { snapshot, key: crypto.randomUUID() };
            }

            const { data } = await postOrderApi({ ...order, request_key: request.current.key });
            if (data.vnp_Url) {
                window.location.assign(data.vnp_Url);
            } else if (data.order) {
                request.current = null;
                setPhone(null);
                setAddress(null);
                setKitchenNote('');
                setPaymentChoice(null);
                onOrderCreated(data.order);
            } else {
                setError('Không nhận được xác nhận đơn hàng.');
            }
        } catch (requestError) {
            const validation = requestError.response?.data?.errors;
            if (validation?.expected_delivery_fee || validation?.pay_method) refreshSettings();
            if (validation?.order_items) onCartChanged();
            const message = validation?.expected_delivery_fee
                ? 'Phí giao hàng đã thay đổi. Hãy kiểm tra tổng tiền rồi đặt lại.'
                : Object.values(validation ?? {})[0]?.[0] ?? requestError.response?.data?.message;
            setError(message ?? 'Không thể đặt đơn. Vui lòng thử lại.');
        } finally {
            onSubmittingChange(false);
        }
    }

    return (
        <form className="cart-checkout" aria-label="Đặt đơn" onSubmit={submitOrder}>
            <section className="cart-panel" aria-labelledby="cart-delivery-title">
                <div className="cart-section-heading">
                    <h2 id="cart-delivery-title"><FiMapPin aria-hidden="true" /> Giao hàng</h2>
                </div>
                <div className="cart-delivery">
                    {profile?.name && <strong>{profile.name}</strong>}
                    <label>
                        Số điện thoại nhận hàng
                        <input type="tel" value={shipPhone} required maxLength={30} disabled={submitting}
                            autoComplete="tel" placeholder="Nhập số điện thoại nhận hàng"
                            onChange={(event) => setPhone(event.target.value)} />
                    </label>
                    <label>
                        Địa chỉ giao hàng
                        <textarea rows="2" value={shipAddress} required maxLength={255} disabled={submitting}
                            autoComplete="street-address" placeholder="Nhập địa chỉ nhận hàng"
                            onChange={(event) => setAddress(event.target.value)} />
                    </label>
                    <label>
                        Ghi chú chế biến (không bắt buộc)
                        <textarea rows="2" maxLength={255} disabled={submitting}
                            placeholder="Ví dụ: Không thêm ớt" value={kitchenNote}
                            onChange={(event) => setKitchenNote(event.target.value)} />
                    </label>
                    {profileError && <p className="cart-muted" role="status">Chưa tải được hồ sơ. Bạn có thể nhập thông tin nhận hàng ở đây.</p>}
                </div>
            </section>
            <section className="cart-panel cart-summary" aria-labelledby="cart-summary-title">
                <h2 id="cart-summary-title">Tóm tắt đơn hàng</h2>
                <p className="cart-muted">
                    {selectedItems.length ? 'Đã chọn ' + selectedItems.length + ' món' : 'Chọn món trong giỏ để đặt đơn.'}
                </p>
                {settings ? <CartTotals productAmount={productAmount} deliveryFee={selectedItems.length ? Number(settings.delivery_fee) : 0} /> : (
                    settingsError ? <button type="button" className="cart-secondary" onClick={refreshSettings}>Tải lại thông tin thanh toán</button>
                        : <p className="cart-muted" role="status">Đang tải phí giao hàng…</p>
                )}
                {paymentOptions.length > 0 && <fieldset className="cart-payment-options" disabled={submitting}>
                    <legend>Phương thức thanh toán</legend>
                    {paymentOptions.map(({ value, label }) => <label key={value}>
                        <input type="radio" name="payment" checked={payment === value} onChange={() => setPaymentChoice(value)} /> {label}
                    </label>)}
                </fieldset>}
                {settings && !paymentOptions.length && <p className="cart-muted">Cửa hàng đang tạm ngưng nhận đơn.</p>}
                {error && <p className="cart-error" role="alert">{error}</p>}
                <button type="submit" className="cart-primary" disabled={cannotSubmit}>
                    {submitting ? 'Đang gửi đơn…' : savingSelectedQuantity ? 'Đang lưu số lượng…'
                        : payment === 1 ? 'Tiếp tục với VNPay' : 'Đặt đơn'}
                </button>
            </section>
        </form>
    );
}
