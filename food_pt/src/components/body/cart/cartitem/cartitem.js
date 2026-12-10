import { memo, useState } from 'react';
import { FiMinus, FiPlus, FiTrash2 } from 'react-icons/fi';
import { useDispatch } from 'react-redux';
import { Link } from 'react-router-dom';
import { formatCurrency, priceCaculator, productImageUrl } from '../../../../func/func';
import { removeCartItem, updateCartItem } from '../../../../redux/slice/cartSlice';
import './cartitem.css';

export default memo(function CartItem({ cartItem, checked, selectionDisabled, onSelect, savingQuantity, quantityError }) {
    const { id, product, quantity } = cartItem;
    const [draft, setDraft] = useState(null);
    const [deleting, setDeleting] = useState(false);
    const [error, setError] = useState('');
    const dispatch = useDispatch();
    const unitPrice = priceCaculator(product.price, product.discount_percent);
    const editedQuantity = Number(draft ?? quantity);
    const validQuantity = Number.isSafeInteger(editedQuantity) && editedQuantity > 0;
    const hasChanges = draft !== null && editedQuantity !== Number(quantity);
    const controlsDisabled = deleting || selectionDisabled;

    function changeQuantity(change) {
        setError('');
        setDraft(null);
        dispatch(updateCartItem({ cart_id: id, ...change }));
    }

    function stepQuantity(delta) {
        changeQuantity(draft === null ? { delta } : { quantity: editedQuantity + delta });
    }

    async function remove() {
        if (!window.confirm(`Bạn có muốn xóa “${product.name}” khỏi giỏ hàng không?`)) return;

        setDeleting(true);
        setError('');
        try {
            await dispatch(removeCartItem(id)).unwrap();
        } catch {
            setError('Chưa xóa được món. Vui lòng thử lại.');
        } finally {
            setDeleting(false);
        }
    }

    return (
        <li className={`cart-line ${checked ? 'cart-line-selected' : ''}`}>
            <label className="cart-line-select">
                <input type="checkbox" checked={checked} disabled={selectionDisabled}
                    aria-label={`Chọn ${product.name}`} onChange={(event) => onSelect(id, event.target.checked)} />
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
                if (hasChanges && validQuantity) changeQuantity({ quantity: editedQuantity });
            }}>
                <div className="cart-stepper">
                    <button type="button" disabled={controlsDisabled || !validQuantity || editedQuantity <= 1}
                        aria-label={`Giảm số lượng ${product.name}`} onClick={() => stepQuantity(-1)}>
                        <FiMinus aria-hidden="true" />
                    </button>
                    <input type="number" min="1" step="1" inputMode="numeric" required value={draft ?? quantity}
                        disabled={controlsDisabled} aria-label={`Số lượng ${product.name}`} onChange={(event) => setDraft(event.target.value)} />
                    <button type="button" disabled={controlsDisabled || !validQuantity}
                        aria-label={`Tăng số lượng ${product.name}`} onClick={() => stepQuantity(1)}>
                        <FiPlus aria-hidden="true" />
                    </button>
                </div>
                {hasChanges && <button type="submit" className="cart-save-quantity" disabled={controlsDisabled || !validQuantity}>Lưu</button>}
            </form>
            <strong className="cart-line-total">{formatCurrency(unitPrice * quantity)} ₫</strong>
            <button type="button" className="cart-icon-button" aria-label={`Xóa ${product.name} khỏi giỏ`}
                disabled={controlsDisabled || savingQuantity} onClick={remove}>
                <FiTrash2 aria-hidden="true" />
            </button>
            {(error || quantityError) && <p className="cart-error cart-line-error" role="alert">{error || quantityError}</p>}
        </li>
    );
});
