import { formatCurrency } from '../../../func/func';

export default function CartTotals({ productAmount, deliveryFee }) {
    return (
        <dl className="cart-totals">
            <div><dt>Tiền món</dt><dd>{formatCurrency(productAmount)} ₫</dd></div>
            <div><dt>Phí giao hàng</dt><dd>{formatCurrency(deliveryFee)} ₫</dd></div>
            <div className="cart-total"><dt>Tổng cộng</dt><dd>{formatCurrency(productAmount + deliveryFee)} ₫</dd></div>
        </dl>
    );
}
