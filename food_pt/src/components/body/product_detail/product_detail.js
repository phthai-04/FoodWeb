import { useEffect, useState } from 'react';
import { FiArrowLeft, FiCheck, FiMessageCircle, FiMinus, FiPlus, FiShoppingBag } from 'react-icons/fi';
import { LuCookingPot } from 'react-icons/lu';
import { useDispatch } from 'react-redux';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { getCommentsApi, getProductByIdApi, postCommentsApi } from '../../../axios/user_api';
import { formatCurrency, priceCaculator, productImageUrl } from '../../../func/func';
import { useAccessToken } from '../../../func/session';
import { addToCart } from '../../../redux/slice/cartSlice';
import './product_detail.css';

export default function ProductDetailPage() {
    const { id } = useParams();
    return <ProductDetails key={id} id={id} />;
}

function ProductDetails({ id }) {
    const [product, setProduct] = useState(null);
    const [productError, setProductError] = useState('');
    const [quantity, setQuantity] = useState(1);
    const [adding, setAdding] = useState(false);
    const [cartMessage, setCartMessage] = useState(null);
    const token = useAccessToken();
    const location = useLocation();
    const navigate = useNavigate();
    const dispatch = useDispatch();

    useEffect(() => {
        const controller = new AbortController();
        getProductByIdApi(id, controller.signal).then(({ data }) => {
            if (!controller.signal.aborted) setProduct(data);
        }).catch((error) => {
            if (!controller.signal.aborted) {
                setProductError(error.response?.status === 404 ? 'Không tìm thấy món này.' : 'Chưa tải được thông tin món.');
            }
        });
        return () => controller.abort();
    }, [id]);

    async function addProduct() {
        if (!token) {
            navigate('/login', { state: { from: location.pathname + location.search } });
            return;
        }
        setAdding(true);
        setCartMessage(null);
        try {
            await dispatch(addToCart({ product_id: product.id, quantity })).unwrap();
            setCartMessage({ text: `Đã thêm ${quantity} phần vào giỏ.` });
        } catch {
            setCartMessage({ error: true, text: 'Chưa thêm được món. Vui lòng thử lại.' });
        } finally {
            setAdding(false);
        }
    }

    const discount = Number(product?.discount_percent ?? 0);
    const price = product ? priceCaculator(product.price, discount) : 0;

    return (
        <main className="dish-page">
            <div className="dish-shell">
                <Link className="dish-back" to="/#thuc-don"><FiArrowLeft aria-hidden="true" /> Về thực đơn</Link>
                {!product && <p className="dish-panel" role={productError ? 'alert' : 'status'}>{productError || 'Đang tải món…'}</p>}
                {product && (
                    <>
                        <section className="dish-hero" aria-labelledby="dish-name">
                            <div className="dish-hero-media">
                                <img src={productImageUrl(product.image)}
                                    alt={product.image?.trim() ? product.name : 'Ảnh minh họa bánh mì'} fetchPriority="high" />
                                {discount > 0 && <span className="dish-discount">Giảm {discount}%</span>}
                            </div>
                            <div className="dish-intro">
                                {product.category?.name && <span className="dish-category">{product.category.name}</span>}
                                <h1 id="dish-name">{product.name}</h1>
                                {product.description && <p>{product.description}</p>}
                                <div className="dish-price">
                                    <strong>{formatCurrency(price)} ₫</strong>
                                    {discount > 0 && <del>{formatCurrency(Number(product.price))} ₫</del>}
                                </div>
                                <div className="dish-actions">
                                    <div className="dish-stepper" role="group" aria-label="Số phần">
                                        <button type="button" disabled={quantity <= 1 || adding} aria-label="Giảm số phần" onClick={() => setQuantity(quantity - 1)}>
                                            <FiMinus aria-hidden="true" />
                                        </button>
                                        <output aria-live="polite" aria-label="Số phần đã chọn">{quantity}</output>
                                        <button type="button" disabled={adding} aria-label="Tăng số phần" onClick={() => setQuantity(quantity + 1)}>
                                            <FiPlus aria-hidden="true" />
                                        </button>
                                    </div>
                                    <button type="button" className="dish-primary" disabled={adding || product.is_available === false} onClick={addProduct}>
                                        <FiShoppingBag aria-hidden="true" /> {product.is_available === false ? 'Hết hàng' : adding ? 'Đang thêm…' : 'Thêm vào giỏ'}
                                    </button>
                                </div>
                                {cartMessage && (
                                    <p className={cartMessage.error ? 'dish-error' : 'dish-success'} role={cartMessage.error ? 'alert' : 'status'}>
                                        {!cartMessage.error && <FiCheck aria-hidden="true" />} {cartMessage.text}
                                    </p>
                                )}
                            </div>
                            <Ingredients ingredients={product.ingredients ?? []} />
                        </section>
                        <ProductComments productId={product.id} token={token} loginFrom={location.pathname + location.search} />
                    </>
                )}
            </div>
        </main>
    );
}

function Ingredients({ ingredients }) {
    return (
        <section className="dish-ingredient-section" aria-labelledby="dish-ingredients-title">
            <h2 id="dish-ingredients-title">Nguyên liệu chính</h2>
            {ingredients.length > 0 ? (
                <ul className="dish-ingredients">
                    {ingredients.map((ingredient) => <IngredientTile key={ingredient.id} ingredient={ingredient} />)}
                </ul>
            ) : <p className="dish-muted">Món này chưa có dữ liệu nguyên liệu.</p>}
        </section>
    );
}

function IngredientTile({ ingredient }) {
    const [failed, setFailed] = useState(false);

    return (
        <li>
            <div className="dish-ingredient-image">
                {ingredient.image && !failed
                    ? <img src={productImageUrl(ingredient.image)} alt="" loading="lazy" decoding="async" onError={() => setFailed(true)} />
                    : <LuCookingPot aria-hidden="true" />}
            </div>
            <span>{ingredient.name}</span>
        </li>
    );
}

function ProductComments({ productId, token, loginFrom }) {
    const [comments, setComments] = useState(null);
    const [loadError, setLoadError] = useState(false);
    const [refresh, setRefresh] = useState(0);
    const [content, setContent] = useState('');
    const [posting, setPosting] = useState(false);
    const [postError, setPostError] = useState('');

    useEffect(() => {
        const controller = new AbortController();
        getCommentsApi(productId, controller.signal).then(({ data }) => {
            if (!controller.signal.aborted) {
                setComments(data);
                setLoadError(false);
            }
        }).catch(() => { if (!controller.signal.aborted) setLoadError(true); });
        return () => controller.abort();
    }, [productId, refresh]);

    async function postComment(event) {
        event.preventDefault();
        if (!content.trim() || posting) return;
        setPosting(true);
        setPostError('');
        try {
            await postCommentsApi(productId, content.trim());
            setContent('');
            setRefresh((count) => count + 1);
        } catch {
            setPostError('Chưa đăng được nhận xét. Vui lòng thử lại.');
        } finally {
            setPosting(false);
        }
    }

    return (
        <section className="dish-panel" aria-labelledby="dish-comments-title">
            <h2 id="dish-comments-title">Nhận xét của khách hàng</h2>
            {loadError && <p className="dish-error" role="alert">Chưa tải được nhận xét.</p>}
            {comments === null && !loadError && <p className="dish-muted" role="status">Đang tải nhận xét…</p>}
            {comments?.length === 0 && <p className="dish-muted">Chưa có nhận xét cho món này.</p>}
            {comments?.length > 0 && (
                <ul className="dish-comments">
                    {comments.map((comment) => (
                        <li key={comment.id}>
                            <span className="dish-avatar" aria-hidden="true"><FiMessageCircle /></span>
                            <div>
                                <strong>{comment.user?.name ?? 'Khách hàng'}</strong>
                                <p>{comment.content}</p>
                            </div>
                        </li>
                    ))}
                </ul>
            )}
            {token ? (
                <form className="dish-comment-form" onSubmit={postComment}>
                    <label htmlFor="dish-comment">Viết nhận xét</label>
                    <textarea id="dish-comment" rows="3" maxLength={1000} required value={content}
                        onChange={(event) => setContent(event.target.value)} />
                    {postError && <p className="dish-error" role="alert">{postError}</p>}
                    <button type="submit" className="dish-primary" disabled={posting || !content.trim()}>
                        {posting ? 'Đang gửi…' : 'Đăng nhận xét'}
                    </button>
                </form>
            ) : <Link className="dish-comment-login" to="/login" state={{ from: loginFrom }}>Đăng nhập để viết nhận xét</Link>}
        </section>
    );
}
