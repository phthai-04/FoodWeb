import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FiArrowDown, FiCheck, FiChevronDown, FiGrid, FiList, FiTag } from 'react-icons/fi';
import foods from '../../../assets/images/foods.png';
import { CategoriesApi, ProductsApi } from '../../../axios/user_api';
import ListProduct from './listproduct/listproduct';
import './home.css';

const initialFilters = { category: '', price: '', sort: 'with-photo', offers: false };
const priceOptions = [
    ['', 'Mọi mức giá'],
    ['under-30', 'Dưới 30.000 ₫'],
    ['30-60', '30.000 – 60.000 ₫'],
    ['over-60', 'Trên 60.000 ₫'],
];
const sortOptions = [
    ['with-photo', 'Có ảnh trước'],
    ['newest', 'Mới nhất'],
    ['price-asc', 'Giá thấp đến cao'],
    ['price-desc', 'Giá cao đến thấp'],
    ['discount', 'Giảm giá nhiều nhất'],
];

function FilterPicker({ label, icon: Icon, options, value, onChange }) {
    const details = useRef(null);
    const trigger = useRef(null);

    function close(restoreFocus) {
        details.current.open = false;
        if (restoreFocus) trigger.current.focus();
    }

    useEffect(() => {
        function dismiss(event) {
            if (!details.current.contains(event.target)) close(false);
        }
        document.addEventListener('pointerdown', dismiss);
        return () => document.removeEventListener('pointerdown', dismiss);
    }, []);

    return (
        <details className="menu-picker" name="menu-filters" ref={details}
            onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget)) close(false);
            }}
            onKeyDown={(event) => {
                if (event.key === 'Escape' && details.current.open) {
                    event.preventDefault();
                    close(true);
                }
            }}>
            <summary ref={trigger}>
                <Icon aria-hidden="true" />
                <span><small>{label}</small><strong>{options.find(([key]) => key === value)?.[1] ?? options[0][1]}</strong></span>
                <FiChevronDown className="menu-picker-chevron" aria-hidden="true" />
            </summary>
            <div className="menu-picker-options" role="group" aria-label={label}>
                {options.map(([key, optionLabel]) => (
                    <button type="button" key={key} aria-pressed={value === key}
                        onClick={() => { onChange(key); close(true); }}>
                        {optionLabel}
                        {value === key && <FiCheck aria-hidden="true" />}
                    </button>
                ))}
            </div>
        </details>
    );
}

function MenuResults({ query, filters, categories }) {
    const [page, setPage] = useState(1);
    const [result, setResult] = useState({ items: [], page: 0, lastPage: 1, total: 0 });
    const [error, setError] = useState(false);
    const [retry, setRetry] = useState(0);
    const moreButton = useRef(null);
    const loading = result.page !== page && !error;
    const hasMore = result.page > 0 && result.page < result.lastPage;

    useEffect(() => {
        const controller = new AbortController();
        ProductsApi({
            page,
            q: query || undefined,
            category: filters.category || undefined,
            price: filters.price || undefined,
            sort: filters.sort,
            offers: filters.offers ? 1 : undefined,
        }, controller.signal).then(({ data }) => {
            if (controller.signal.aborted) return;
            setResult((previous) => ({
                items: page === 1 ? data.data : [...previous.items, ...data.data],
                page: data.current_page,
                lastPage: data.last_page,
                total: data.total,
            }));
        }).catch(() => {
            if (!controller.signal.aborted) setError(true);
        });
        return () => controller.abort();
    }, [query, filters, page, retry]);

    useEffect(() => {
        const button = moreButton.current;
        if (!button || loading || error || typeof IntersectionObserver === 'undefined') return;
        const observer = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting) {
                observer.disconnect();
                setPage(page + 1);
            }
        }, { rootMargin: '180px' });
        observer.observe(button);
        return () => observer.disconnect();
    }, [page, loading, error, hasMore]);

    return (
        <div className="menu-results" aria-busy={loading}>
            <p className="menu-count" aria-live="polite">
                {result.page > 0 ? `${result.total} món` : loading ? 'Đang tải thực đơn…' : ''}
            </p>
            <ListProduct products={result.items} categories={categories} />
            {loading && page === 1 && (
                <div className="menu-grid" aria-hidden="true">
                    {Array.from({ length: 4 }, (_, index) => <div className="menu-skeleton" key={index} />)}
                </div>
            )}
            {!loading && !error && result.total === 0 && (
                <p className="menu-message">Không tìm thấy món phù hợp. Hãy thử từ khóa hoặc bộ lọc khác.</p>
            )}
            {error && (
                <div className="menu-message">
                    <p role="alert">Chưa tải được thực đơn.</p>
                    <button type="button" onClick={() => { setError(false); setRetry(retry + 1); }}>Thử lại</button>
                </div>
            )}
            {hasMore && !error && (
                <div className="menu-more">
                    <button type="button" ref={moreButton} disabled={loading} onClick={() => setPage(page + 1)}>
                        {loading ? 'Đang tải thêm…' : 'Xem thêm món'}
                    </button>
                </div>
            )}
        </div>
    );
}

export default function HomePage() {
    const [params] = useSearchParams();
    const query = (params.get('q') ?? '').trim();
    const [filters, setFilters] = useState(initialFilters);
    const [categories, setCategories] = useState([]);
    const [categoryError, setCategoryError] = useState(false);
    const [filterPinned, setFilterPinned] = useState(false);
    const filterPanel = useRef(null);

    useEffect(() => {
        const panel = filterPanel.current;
        let frame = null;

        function update() {
            frame = null;
            const stickyTop = parseFloat(getComputedStyle(panel).top);
            setFilterPinned(panel.getBoundingClientRect().top <= stickyTop + 0.5);
        }

        function scheduleUpdate() {
            if (frame === null) frame = requestAnimationFrame(update);
        }

        update();
        window.addEventListener('scroll', scheduleUpdate, { passive: true });
        window.addEventListener('resize', scheduleUpdate);
        return () => {
            window.removeEventListener('scroll', scheduleUpdate);
            window.removeEventListener('resize', scheduleUpdate);
            if (frame !== null) cancelAnimationFrame(frame);
        };
    }, []);

    useEffect(() => {
        const controller = new AbortController();
        CategoriesApi(controller.signal)
            .then(({ data }) => { if (!controller.signal.aborted) setCategories(data); })
            .catch(() => { if (!controller.signal.aborted) setCategoryError(true); });
        return () => controller.abort();
    }, []);

    function changeFilter(name, value) {
        setFilters((previous) => ({ ...previous, [name]: value }));
    }

    return (
        <main className="menu-home">
            <div className="menu-shell">
                <section className="menu-hero" aria-labelledby="menu-title">
                    <div className="menu-hero-copy">
                        <h1 id="menu-title">Hôm nay<br />ăn gì?</h1>
                        <a href="#thuc-don">Khám phá thực đơn <FiArrowDown aria-hidden="true" /></a>
                    </div>
                    <img src={foods} alt="Các món ăn bày trên bàn" fetchPriority="high" />
                </section>

                <section id="thuc-don" className="menu-catalog" aria-labelledby="catalog-title">
                    <h2 id="catalog-title">Thực đơn</h2>
                    <div ref={filterPanel} className={`menu-filter-panel${filterPinned ? ' menu-filter-pinned' : ''}`}>
                        <div className="menu-controls">
                            <FilterPicker label="Danh mục" icon={FiGrid}
                                options={[[ '', 'Tất cả món' ], ...categories.map(({ id, name }) => [String(id), name])]}
                                value={filters.category} onChange={(value) => changeFilter('category', value)} />
                            <FilterPicker label="Khoảng giá" icon={FiTag} options={priceOptions}
                                value={filters.price} onChange={(value) => changeFilter('price', value)} />
                            <FilterPicker label="Sắp xếp" icon={FiList} options={sortOptions}
                                value={filters.sort} onChange={(value) => changeFilter('sort', value)} />
                            <label className="menu-offers">
                                <input type="checkbox" checked={filters.offers}
                                    onChange={(event) => changeFilter('offers', event.target.checked)} />
                                Đang giảm giá
                            </label>
                        </div>
                    </div>
                    {categoryError && <p role="status">Chưa tải được danh mục món ăn.</p>}
                    <MenuResults key={JSON.stringify([query, filters])} query={query} filters={filters} categories={categories} />
                </section>
            </div>
        </main>
    );
}
