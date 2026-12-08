import { useState } from 'react';
import { FiPlus } from 'react-icons/fi';
import { deleteCategoryApi, postCategoryApi, putCategoryApi } from '../../axios/admin_api';
import { CatalogTabs, ConfirmDelete, Layer, Load, Message, PageTitle, useAction, useAdminData } from '../../components/adminUi';

export default function CategoryPage() {
    const result = useAdminData('api/categories');
    const [record, setRecord] = useState(null);
    const [deleting, setDeleting] = useState(null);
    const [notice, setNotice] = useState('');
    const action = useAction();

    function open(category) {
        action.setError('');
        setRecord(category);
    }

    async function save(event) {
        event.preventDefault();
        const fields = Object.fromEntries(new FormData(event.currentTarget));
        if (await action.run(() => record.id ? putCategoryApi({ id: record.id, ...fields }) : postCategoryApi(fields))) {
            setRecord(null); result.reload(); setNotice('Đã lưu danh mục.');
        }
    }

    return <>
        <PageTitle title="Danh mục" description="Sắp xếp các nhóm món hiển thị trong thực đơn.">
            <button className="admin-primary" onClick={() => open({ name: '', position: 0 })}><FiPlus /> Thêm danh mục</button>
        </PageTitle>
        <CatalogTabs />
        <Message>{notice}</Message>
        <section className="admin-panel">
            <Load result={result} empty={result.data?.length === 0 && 'Chưa có danh mục.'}>
                <div className="admin-table"><table><thead><tr><th>Danh mục</th><th>Thứ tự</th><th>Thao tác</th></tr></thead>
                    <tbody>{result.data?.map((category) => <tr key={category.id}><td><strong>{category.name}</strong></td>
                        <td>{category.position}</td><td><div className="admin-buttons">
                            <button onClick={() => open(category)}>Sửa</button>
                            <button className="admin-danger-quiet" onClick={() => { action.setError(''); setDeleting(category); }}>Xóa</button>
                        </div></td>
                    </tr>)}</tbody>
                </table></div>
            </Load>
        </section>
        {record && <Layer title={record.id ? 'Sửa danh mục' : 'Thêm danh mục'} close={() => setRecord(null)}>
            <form className="admin-form" onSubmit={save}>
                <label>Tên danh mục <input name="name" required maxLength={255} defaultValue={record.name} /></label>
                <label>Thứ tự hiển thị <input name="position" type="number" required min="0" max="99999" defaultValue={record.position} /></label>
                <small>Danh mục có số nhỏ hơn xuất hiện trước.</small>
                <Message error={action.error} />
                <button className="admin-primary" disabled={action.busy}>Lưu danh mục</button>
            </form>
        </Layer>}
        <ConfirmDelete record={deleting && { ...deleting, remove: async () => {
            if (await action.run(() => deleteCategoryApi(deleting.id))) { setDeleting(null); result.reload(); setNotice('Đã xóa danh mục.'); }
        } }} resource="danh mục" action={action} onClose={() => setDeleting(null)} />
    </>;
}
