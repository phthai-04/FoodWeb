import { useState } from 'react';
import { FiMinus, FiPlus, FiTrash2 } from 'react-icons/fi';
import { useDispatch } from 'react-redux';
import { Link } from 'react-router-dom';
import { formatCurrency, priceCaculator, productImageUrl } from '../../../../func/func';
import { removeCartItem, updateCartItem } from '../../../../redux/slice/cartSlice';
import './cartitem.css';

export default function CartItem({ cartItem, checked, selectionDisabled, onSelect }) {
    const { id, product, quantity } = cartItem;
    const [draft, setDraft] = useState(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const dispatch = useDispatch();
    const unitPrice = priceCaculator(product.price, product.discount_percent);
    const editedQuantity = Number(draft ?? quantity);
    const validQuantity = Number.isInteger(editedQuantity) && editedQuantity > 0;
    const hasChanges = draft !== null && editedQuantity !== Number(quantity);

    async function changeQuantity(nextQuantity) {
        if (!Number.isInteger(nextQuantity) || nextQuantity < 1 || busy) return;
        setBusy(true);
        setError('');
        try {
            await dispatch(updateCartItem({ cart_id: id, quantity: nextQuantity })).unwrap();
            setDraft(null);
        } catch {
            setError('Chưa cập nhật được số lượng. Vui lòng thử lại.');
        } finally {
            setBusy(false);
        }
    }

    async function remove() {
        if (!window.confirm(`Bạn có muốn xóa “${product.name}” khỏi giỏ hàng không?`)) return;

        setBusy(true);
        setError('');
        try {
            await dispatch(removeCartItem(id)).unwrap();
        } catch {
            setError('Chưa xóa được món. Vui lòng thử lại.');
        } finally {
            setBusy(false);
        }
    }

    return (
        <li className={`cart-line ${checked ? 'cart-line-selected' : ''}`}>
            <label className="cart-line-select">
                <input type="checkbox" checked={checked} disabled={selectionDisabled}
                    aria-label={`Chọn ${product.name}`} onChange={(event) => onSelect(event.target.checked)} />
            </label>
            <Link className="cart-line-image" to={`/products/${product.id}`} aria-label={`Chi tiết ${product.name}`}>
                <img src={productImageUrl(product.image)} alt="" loading="lazy" />
            </Link>
            <div className="cart-line-info">
                <Link className="cart-line-name" to={`/products/${product.id}`}>{product.name}</Link>
                <div className="cart-line-prices">
                    <span>{formatCurrency(unitPrice)} ₫ / phần</span>
                    {Number(product.discount_percent) > 0 && <del>{formatCurrency(Number(product.price))} ₫</del>}
                </div>
            </div>
            <form className="cart-quantity-form" onSubmit={(event) => {
                event.preventDefault();
                if (hasChanges) changeQuantity(editedQuantity);
            }}>
                <div className="cart-stepper">
                    <button type="button" disabled={busy || !validQuantity || editedQuantity <= 1}
                        aria-label={`Giảm số lượng ${product.name}`} onClick={() => changeQuantity(editedQuantity - 1)}>
                        <FiMinus aria-hidden="true" />
                    </button>
                    <input type="number" min="1" step="1" inputMode="numeric" required value={draft ?? quantity}
                        disabled={busy} aria-label={`Số lượng ${product.name}`} onChange={(event) => setDraft(event.target.value)} />
                    <button type="button" disabled={busy || !validQuantity}
                        aria-label={`Tăng số lượng ${product.name}`} onClick={() => changeQuantity(editedQuantity + 1)}>
                        <FiPlus aria-hidden="true" />
                    </button>
                </div>
                {hasChanges && <button type="submit" className="cart-save-quantity" disabled={busy || !validQuantity}>Lưu</button>}
            </form>
            <strong className="cart-line-total">{formatCurrency(unitPrice * quantity)} ₫</strong>
            <button type="button" className="cart-icon-button" aria-label={`Xóa ${product.name} khỏi giỏ`} disabled={busy} onClick={remove}>
                <FiTrash2 aria-hidden="true" />
            </button>
            {error && <p className="cart-error cart-line-error" role="alert">{error}</p>}
        </li>
    );
}
