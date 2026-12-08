import { useState } from 'react';
import { FiExternalLink, FiPlus } from 'react-icons/fi';
import { deleteFoodApi, getProductImageUrl, saveProduct } from '../../axios/admin_api';
import { Badge, CatalogTabs, ConfirmDelete, Layer, Load, Message, money, PageTitle, Pager, Search, useAction, useAdminData, useListParams } from '../../components/adminUi';
import ImageUploader from '../../components/imageLoader';

const empty = { name: '', description: '', category_id: '', price: '', discount_percent: 0, is_available: true, ingredient_ids: [] };
const storefront = (process.env.REACT_APP_STOREFRONT_URL || 'http://localhost:3000').replace(/\/+$/, '');

export default function ProductPage() {
    const [filters, update] = useListParams();
    const result = useAdminData('api/admin/products', filters);
    const categories = useAdminData('api/categories');
    const [editing, setEditing] = useState(null);
    const [deleting, setDeleting] = useState(null);
    const [notice, setNotice] = useState('');
    const action = useAction();
    const rows = result.data?.data ?? [];

    function refresh(message) {
        setNotice(message);
        if (rows.length === 1 && result.data?.current_page > 1) update({ page: result.data.current_page - 1 });
        result.reload();
    }

    return <>
        <PageTitle title="Thực đơn" description="Quản lý món, giá, ảnh và tình trạng bán.">
            <button type="button" className="admin-primary" onClick={() => setEditing(empty)}><FiPlus /> Thêm sản phẩm</button>
        </PageTitle>
        <CatalogTabs />
        <Message>{notice}</Message>
        <section className="admin-panel">
            <div className="admin-toolbar">
                <Search placeholder="Tìm tên món" value={filters.q} onSearch={(q) => update({ q })} />
                <label>Danh mục <select value={filters.category_id ?? ''} onChange={(event) => update({ category_id: event.target.value })}>
                    <option value="">Tất cả</option>{categories.data?.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
                </select></label>
                <label>Tình trạng <select value={filters.is_available ?? ''} onChange={(event) => update({ is_available: event.target.value })}>
                    <option value="">Tất cả</option><option value="1">Đang bán</option><option value="0">Hết hàng</option>
                </select></label>
                {filters.ingredient_id && <button type="button" onClick={() => update({ ingredient_id: '' })}>Bỏ lọc nguyên liệu</button>}
            </div>
            <Load result={result} empty={!rows.length && 'Không có sản phẩm phù hợp.'}>
                <div className="admin-table"><table><thead><tr><th>Sản phẩm</th><th>Danh mục</th><th>Giá</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
                    <tbody>{rows.map((item) => <tr key={item.id}>
                        <td><div className="admin-media">{item.image && <img src={getProductImageUrl(item.image)} alt="" loading="lazy" />}
                            <div><strong>{item.name}</strong>{item.ingredients?.length > 0 && <small>{item.ingredients.length} nguyên liệu</small>}</div></div></td>
                        <td>{item.category?.name ?? '—'}</td><td className="admin-money">{money(item.price)}
                            {item.discount_percent > 0 && <small>Giảm {item.discount_percent}%</small>}</td>
                        <td><Badge tone={item.is_available ? 'delivered' : 'pending'}>{item.is_available ? 'Đang bán' : 'Hết hàng'}</Badge></td>
                        <td><div className="admin-buttons">
                            <a className="admin-icon-button" href={`${storefront}/products/${item.id}`} target="_blank" rel="noreferrer" aria-label={`Xem món ${item.name} trên cửa hàng`}><FiExternalLink /></a>
                            <button type="button" onClick={() => setEditing({ ...item, ingredient_ids: item.ingredients.map(({ id }) => id) })}>Sửa</button>
                            <button type="button" className="admin-danger-quiet" onClick={() => { action.setError(''); setDeleting(item); }}>Xóa</button>
                        </div></td>
                    </tr>)}</tbody>
                </table></div>
                <Pager data={result.data} onPage={(page) => update({ page })} />
            </Load>
        </section>
        {editing && <ProductForm initial={editing} categories={categories} close={() => setEditing(null)} onSaved={() => {
            setEditing(null);
            if (!editing.id && (filters.page || filters.q || filters.category_id || filters.ingredient_id || filters.is_available)) {
                update({ page: '', q: '', category_id: '', ingredient_id: '', is_available: '' });
            }
            setNotice('Đã lưu sản phẩm.');
            result.reload();
        }} />}
        <ConfirmDelete record={deleting && { ...deleting, remove: async () => {
            if (await action.run(() => deleteFoodApi(deleting.id))) { setDeleting(null); refresh('Đã xóa sản phẩm.'); }
        } }} resource="sản phẩm" action={action} onClose={() => setDeleting(null)} />
    </>;
}

function ProductForm({ initial, categories, close, onSaved }) {
    const [form, setForm] = useState(initial);
    const [file, setFile] = useState(null);
    const [ingredientQuery, setIngredientQuery] = useState('');
    const options = useAdminData('api/admin/ingredients/options');
    const action = useAction();

    function change({ target }) {
        setForm((current) => ({ ...current, [target.name]: target.type === 'checkbox' ? target.checked : target.value }));
    }

    async function save(event) {
        event.preventDefault();
        if (await action.run(() => saveProduct(form, file))) onSaved();
    }

    return <Layer title={initial.id ? 'Sửa sản phẩm' : 'Thêm sản phẩm'} close={close} drawer>
        <form className="admin-form" onSubmit={save}>
            <label>Tên món <input name="name" required maxLength={255} value={form.name} onChange={change} /></label>
            <label>Danh mục <select required name="category_id" value={form.category_id} onChange={change}>
                <option value="">Chọn danh mục</option>
                {categories.data?.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
            </select></label>
            {categories.error && <Message error={categories.error} />}
            <div className="admin-form-columns">
                <label>Giá (VNĐ) <input type="number" name="price" min="0" max="1000000000" step="1" required value={form.price} onChange={change} /></label>
                <label>Giảm giá (%) <input type="number" name="discount_percent" min="0" max="100" required value={form.discount_percent} onChange={change} /></label>
            </div>
            <label>Mô tả <textarea name="description" required rows="3" maxLength={10000} value={form.description} onChange={change} /></label>
            <label className="admin-check"><input type="checkbox" name="is_available" checked={form.is_available} onChange={change} /> Đang bán</label>
            <ImageUploader image={getProductImageUrl(form.image)} file={file} onChange={setFile} disabled={action.busy} />
            <fieldset className="admin-ingredients-select">
                <legend>Nguyên liệu ({form.ingredient_ids.length})</legend>
                <input type="search" placeholder="Tìm nguyên liệu" aria-label="Tìm nguyên liệu" value={ingredientQuery}
                    onChange={(event) => setIngredientQuery(event.target.value)} />
                <Load result={options}>
                    <div className="admin-ingredient-options">
                        {options.data?.filter(({ name }) => name.toLowerCase().includes(ingredientQuery.trim().toLowerCase())).map(({ id, name }) =>
                            <label className="admin-check" key={id}><input type="checkbox" checked={form.ingredient_ids.includes(id)} onChange={(event) => {
                                const checked = event.target.checked;
                                setForm((current) => ({ ...current, ingredient_ids: checked
                                    ? [...current.ingredient_ids, id] : current.ingredient_ids.filter((value) => value !== id) }));
                            }} /> {name}</label>)}
                    </div>
                </Load>
            </fieldset>
            <Message error={action.error} />
            <div className="admin-buttons"><button className="admin-primary" disabled={action.busy || !categories.data}>Lưu sản phẩm</button>
                <button type="button" onClick={close}>Hủy</button></div>
        </form>
    </Layer>;
}
