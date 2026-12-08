import axios from './axios_custom';

function adminHeaders() {
    let token;
    try { token = JSON.parse(localStorage.getItem('logined'))?.token; }
    catch { token = null; }
    return { Authorization: `Bearer ${token ?? ''}` };
}

export const adminGet = (path, signal) => axios.get(path, { headers: adminHeaders(), signal });
export const adminSend = (method, path, data, options = {}) => axios.request({
    url: path, method, data, headers: adminHeaders(), ...options,
});
export const loginApi = (email, password) => axios.post('api/admin/login', { email, password });
export const currentAdminApi = (signal) => adminGet('api/admin/current', signal);
export const logoutAdminApi = () => adminSend('post', 'api/admin/logout');

export const getCategoriesApi = () => axios.get('api/categories');
export const postCategoryApi = (value) => adminSend('post', 'api/admin/categories', typeof value === 'string' ? { name: value } : value);
export const putCategoryApi = ({ id, ...fields }) => adminSend('put', `api/admin/categories/${id}`, fields);
export const deleteCategoryApi = (id) => adminSend('delete', `api/admin/categories/${id}`);

function catalogForm(path, fields, file, keys) {
    const data = new FormData();
    for (const key of keys) data.set(key, fields[key]);
    if (Object.hasOwn(fields, 'is_available')) data.set('is_available', fields.is_available ? '1' : '0');
    if (fields.ingredient_ids) {
        data.set('sync_ingredients', '1');
        fields.ingredient_ids.forEach((id) => data.append('ingredient_ids[]', id));
    }
    if (file) data.set('image', file);
    if (fields.id) data.set('_method', 'PATCH');
    return adminSend('post', fields.id ? `${path}/${fields.id}` : path, data);
}

const productFields = ['name', 'description', 'price', 'discount_percent', 'category_id'];
export const saveProduct = (fields, file) => catalogForm('api/admin/products', fields, file, productFields);
export const deleteFoodApi = (id) => adminSend('delete', `api/admin/products/${id}`);
export const saveIngredient = (fields, file) => catalogForm('api/admin/ingredients', fields, file, ['name']);

export function getProductImageUrl(image) {
    return image && (/^https?:\/\//i.test(image) ? image : axios.getUri({ url: image }));
}
