import { useState } from 'react';
import { FiPlus } from 'react-icons/fi';
import { Link } from 'react-router-dom';
import { adminSend, getProductImageUrl, saveIngredient } from '../axios/admin_api';
import { CatalogTabs, ConfirmDelete, Layer, Load, Message, PageTitle, Pager, Search, useAction, useAdminData, useListParams } from '../components/adminUi';
import ImageUploader from '../components/imageLoader';

export default function IngredientPage() {
    const [filters, update] = useListParams();
    const result = useAdminData('api/admin/ingredients', filters);
    const [record, setRecord] = useState(null);
    const [file, setFile] = useState(null);
    const [deleting, setDeleting] = useState(null);
    const action = useAction();
    const rows = result.data?.data ?? [];

    function open(value) {
        action.setError('');
        setFile(null);
        setRecord(value);
    }

    async function save(event) {
        event.preventDefault();
        const name = new FormData(event.currentTarget).get('name');
        if (await action.run(() => saveIngredient({ ...record, name }, file))) {
            setRecord(null); result.reload();
        }
    }

    return <>
        <PageTitle title="Nguyên liệu" description="Quản lý nguyên liệu và xem món nào đang sử dụng.">
            <button className="admin-primary" onClick={() => open({ name: '' })}><FiPlus /> Thêm nguyên liệu</button>
        </PageTitle>
        <CatalogTabs />
        <section className="admin-panel">
            <div className="admin-toolbar"><Search placeholder="Tìm nguyên liệu" value={filters.q} onSearch={(q) => update({ q })} /></div>
            <Load result={result} empty={!rows.length && 'Không có nguyên liệu phù hợp.'}>
                <div className="admin-table"><table><thead><tr><th>Nguyên liệu</th><th>Món sử dụng</th><th>Thao tác</th></tr></thead>
                    <tbody>{rows.map((item) => <tr key={item.id}><td><div className="admin-media">
                        {item.image && <img src={getProductImageUrl(item.image)} alt="" loading="lazy" />}<strong>{item.name}</strong></div></td>
                        <td>{item.products_count > 0 ? <Link to={`/admin/products?ingredient_id=${item.id}`}>{item.products_count} món</Link> : '0 món'}</td>
                        <td><div className="admin-buttons"><button onClick={() => open(item)}>Sửa</button>
                            <button className="admin-danger-quiet" onClick={() => { action.setError(''); setDeleting(item); }}>Xóa</button></div></td>
                    </tr>)}</tbody>
                </table></div>
                <Pager data={result.data} onPage={(page) => update({ page })} />
            </Load>
        </section>
        {record && <Layer title={record.id ? 'Sửa nguyên liệu' : 'Thêm nguyên liệu'} close={() => setRecord(null)}>
            <form className="admin-form" onSubmit={save}>
                <label>Tên nguyên liệu <input name="name" required maxLength={120} defaultValue={record.name} /></label>
                <ImageUploader image={getProductImageUrl(record.image)} file={file} onChange={setFile} disabled={action.busy} />
                <Message error={action.error} />
                <button className="admin-primary" disabled={action.busy}>Lưu nguyên liệu</button>
            </form>
        </Layer>}
        <ConfirmDelete record={deleting && { ...deleting, remove: async () => {
            if (await action.run(() => adminSend('delete', `api/admin/ingredients/${deleting.id}`))) {
                setDeleting(null);
                if (rows.length === 1 && result.data.current_page > 1) update({ page: result.data.current_page - 1 });
                result.reload();
            }
        } }} resource="nguyên liệu" action={action} onClose={() => setDeleting(null)} />
    </>;
}
