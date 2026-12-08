import { useState } from 'react';
import { FiCheck, FiPlus } from 'react-icons/fi';
import { LuCookingPot } from 'react-icons/lu';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { addToCart } from '../../../../../redux/slice/cartSlice';
import { formatCurrency, priceCaculator, productImageUrl } from '../../../../../func/func';
import { useAccessToken } from '../../../../../func/session';

export default function ProductCard({ product, categoryName }) {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const location = useLocation();
    const token = useAccessToken();
    const inCart = useSelector((state) => state.cart.items.some((item) => item.product_id === product.id));
    const [status, setStatus] = useState('idle');
    const [notice, setNotice] = useState(null);
    const [imageError, setImageError] = useState(false);
    const image = productImageUrl(product.image);
    const hasDiscount = Number(product.discount_percent) > 0;
    const price = priceCaculator(product.price, product.discount_percent);
    const unavailable = product.is_available === false;

    async function addProduct() {
        if (!token) {
            navigate('/login', { state: { from: location.pathname + location.search } });
            return;
        }
        setStatus('loading');
        try {
            await dispatch(addToCart({ product_id: product.id })).unwrap();
            setStatus('idle');
            setNotice((current) => (current ?? 0) + 1);
        } catch {
            setStatus('error');
        }
    }

    return (
        <article className="menu-card">
            <Link to={`/products/${product.id}`} className="menu-card-media" aria-label={`Chi tiết ${product.name}`}>
                {!imageError ? (
                    <img src={image} alt="" loading="lazy" decoding="async" onError={() => setImageError(true)} />
                ) : <LuCookingPot aria-hidden="true" />}
                {hasDiscount && <span className="menu-discount">−{product.discount_percent}%</span>}
            </Link>
            <div className="menu-card-body">
                {categoryName && <span className="menu-card-category">{categoryName}</span>}
                <h3><Link to={`/products/${product.id}`}>{product.name}</Link></h3>
                {product.description && <p>{product.description}</p>}
                <div className="menu-card-footer">
                    <div className="menu-card-price">
                        <strong>{formatCurrency(price)} ₫</strong>
                        {hasDiscount && <del>{formatCurrency(Number(product.price))} ₫</del>}
                    </div>
                    <div className="menu-cart-control">
                        <button type="button" className={token && inCart ? 'menu-cart-included' : undefined}
                            disabled={status === 'loading' || unavailable} onClick={addProduct}
                            aria-label={unavailable ? 'Món đã hết hàng' : token && inCart ? `${product.name} đã có trong giỏ. Thêm một phần` : `Thêm ${product.name} vào giỏ`}>
                            {token && inCart ? <FiCheck aria-hidden="true" /> : <FiPlus aria-hidden="true" />}
                        </button>
                        <div className="menu-cart-feedback" role="status" aria-atomic="true">
                            {token && notice !== null && (
                                <span key={notice} className="menu-cart-bubble"
                                    onAnimationEnd={() => setNotice((current) => current === notice ? null : current)}>
                                    Đã thêm vào giỏ
                                </span>
                            )}
                        </div>
                    </div>
                </div>
                {unavailable && <small>Hết hàng</small>}
                {status === 'error' && <small role="alert">Chưa thêm được món. Hãy thử lại.</small>}
            </div>
        </article>
    );
}
