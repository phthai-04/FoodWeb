import { useEffect, useRef, useState } from 'react';
import { FiArrowRight, FiLogOut, FiSearch, FiShoppingBag, FiUser, FiX } from 'react-icons/fi';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import logo from '../../assets/images/logo.png';
import { getUserCurrentApi, logoutApi } from '../../axios/user_api';
import { getAccessToken, setAccessToken, useAccessToken } from '../../func/session';
import { fetchCart, resetCart } from '../../redux/slice/cartSlice';
import './header.css';

export default function Header({ profileRevision }) {
    const location = useLocation();
    const navigate = useNavigate();
    const dispatch = useDispatch();
    const cartQuantity = useSelector((state) => state.cart.quantity);
    const token = useAccessToken();
    const [verifiedSession, setVerifiedSession] = useState(null);
    const username = token && verifiedSession?.token === token ? verifiedSession.name : null;
    const profileRequired = username && verifiedSession.revision === profileRevision && verifiedSession.profileRequired;
    const query = location.pathname === '/' ? new URLSearchParams(location.search).get('q') ?? '' : '';
    const [searchTerm, setSearchTerm] = useState(query);
    const [searchOpen, setSearchOpen] = useState(false);
    const searchInput = useRef(null);
    const searchToggle = useRef(null);

    useEffect(() => {
        dispatch(resetCart());
        if (!token) {
            setVerifiedSession(null);
            return;
        }
        const controller = new AbortController();
        getUserCurrentApi(controller.signal).then(({ data }) => {
            if (controller.signal.aborted || getAccessToken() !== token) return;
            setVerifiedSession({ token, name: data.name, profileRequired: data.profile_required, revision: profileRevision });
            if (!data.profile_required) dispatch(fetchCart());
        }).catch((error) => {
            if (controller.signal.aborted || getAccessToken() !== token) return;
            if (error.response?.status === 401) setAccessToken(null);
        });
        return () => controller.abort();
    }, [dispatch, token, profileRevision]);

    useEffect(() => {
        if (profileRequired && location.pathname !== '/complete-profile') {
            navigate('/complete-profile', {
                replace: true,
                state: { from: location.pathname + location.search + location.hash },
            });
        }
    }, [profileRequired, location, navigate]);

    useEffect(() => setSearchTerm(query), [query]);

    useEffect(() => {
        if (searchOpen) searchInput.current.focus();
    }, [searchOpen]);

    useEffect(() => {
        if (location.pathname !== '/' || location.hash !== '#thuc-don') return;
        const frame = requestAnimationFrame(() => document.getElementById('thuc-don')?.scrollIntoView());
        return () => cancelAnimationFrame(frame);
    }, [location]);

    function searchMenu(event) {
        event.preventDefault();
        const term = searchTerm.trim();
        const params = new URLSearchParams(term ? { q: term } : {});
        navigate({ pathname: '/', search: params.toString(), hash: '#thuc-don' });
        if (searchOpen) searchToggle.current.focus();
        setSearchOpen(false);
    }

    function signOut() {
        setAccessToken(null);
        setVerifiedSession(null);
        dispatch(resetCart());
        navigate('/');
        logoutApi(token).catch(() => {
            // End the local session even if the server is temporarily unavailable.
        });
    }

    return (
        <header className="site-header" onKeyDown={(event) => {
            if (event.key === 'Escape' && searchOpen) {
                setSearchOpen(false);
                searchToggle.current.focus();
            }
        }}>
            <div className="site-header-inner">
                <Link to="/" className="site-brand" aria-label="Food PT, trang chủ" onClick={() => setSearchOpen(false)}>
                    <img src={logo} width="42" height="42" alt="" />
                    <span>Food PT</span>
                </Link>

                <nav className="site-nav" aria-label="Điều hướng chính">
                    <NavLink to="/" end onClick={() => setSearchOpen(false)}>Trang chủ</NavLink>
                    <NavLink to="/about" onClick={() => setSearchOpen(false)}>Thông tin</NavLink>
                </nav>

                <form id="site-search" role="search" aria-label="Tìm trong thực đơn"
                    className={`site-search ${searchOpen ? 'site-search-open' : ''}`} onSubmit={searchMenu}>
                    <FiSearch aria-hidden="true" />
                    <input ref={searchInput} type="search" aria-label="Tìm món ăn"
                        placeholder="Tìm món bạn thích…" maxLength={100}
                        value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} />
                    <button type="submit" aria-label="Tìm kiếm"><FiArrowRight aria-hidden="true" /></button>
                </form>

                <div className="site-actions">
                    <button type="button" ref={searchToggle} className="site-action site-search-toggle"
                        aria-controls="site-search" aria-expanded={searchOpen} aria-label={searchOpen ? 'Đóng tìm kiếm' : 'Mở tìm kiếm'}
                        onClick={() => setSearchOpen(!searchOpen)}>
                        {searchOpen ? <FiX aria-hidden="true" /> : <FiSearch aria-hidden="true" />}
                    </button>
                    {username ? (
                        <details className="site-account-menu" onBlur={(event) => {
                            if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
                        }} onKeyDown={(event) => {
                            if (event.key === 'Escape') {
                                event.currentTarget.open = false;
                                event.currentTarget.querySelector('summary').focus();
                            }
                        }}>
                            <summary className="site-action site-account" aria-label={`Tài khoản ${username}`}>
                                <FiUser aria-hidden="true" />
                                <span>{username}</span>
                            </summary>
                            <button type="button" onClick={signOut}><FiLogOut aria-hidden="true" /> Đăng xuất</button>
                        </details>
                    ) : (
                        <NavLink to="/login" className="site-action site-account" aria-label="Đăng nhập"
                            onClick={() => setSearchOpen(false)}>
                            <FiUser aria-hidden="true" />
                            <span>Đăng nhập</span>
                        </NavLink>
                    )}
                    <NavLink to="/cart" className="site-action site-cart"
                        aria-label={username && cartQuantity > 0 ? `Giỏ hàng, ${cartQuantity} mục` : 'Giỏ hàng'}
                        onClick={() => setSearchOpen(false)}>
                        <FiShoppingBag aria-hidden="true" />
                        <span className="site-cart-label">Giỏ hàng</span>
                        {username && cartQuantity > 0 && <span className="site-cart-count" aria-hidden="true">{cartQuantity}</span>}
                    </NavLink>
                </div>
            </div>
        </header>
    );
}
