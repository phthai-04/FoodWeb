import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { deleteCategoryApi, getCategoriesApi, postCategoryApi, putCategoryApi } from '../axios/admin_api';
import { adminError } from '../func';

export const fetchCategories = createAsyncThunk('category/fetchAll', async () => (await getCategoriesApi()).data);
export const createNewCategory = createAsyncThunk('category/create', async (name, { rejectWithValue }) => {
    try { return (await postCategoryApi(name)).data; }
    catch (error) { return rejectWithValue(adminError(error, 'Chưa tạo được danh mục.')); }
});
export const updateCategory = createAsyncThunk('category/update', async (category, { rejectWithValue }) => {
    try { return (await putCategoryApi(category)).data; }
    catch (error) { return rejectWithValue(adminError(error, 'Chưa lưu được danh mục.')); }
});
export const deleteCategory = createAsyncThunk('category/delete', async (id, { rejectWithValue }) => {
    try { await deleteCategoryApi(id); return id; }
    catch (error) { return rejectWithValue(adminError(error, 'Chưa xóa được danh mục.')); }
});

const categorySlice = createSlice({
    name: 'category',
    initialState: { items: [], loading: false, error: null },
    reducers: {},
    extraReducers: (builder) => {
        builder
            .addCase(fetchCategories.pending, (state) => { state.loading = true; state.error = null; })
            .addCase(fetchCategories.fulfilled, (state, action) => { state.items = action.payload; state.loading = false; })
            .addCase(fetchCategories.rejected, (state, action) => { state.error = action.error.message; state.loading = false; })
            .addCase(createNewCategory.fulfilled, (state, action) => { state.items.push(action.payload); })
            .addCase(updateCategory.fulfilled, (state, action) => {
                const index = state.items.findIndex((item) => item.id === action.payload.id);
                if (index >= 0) state.items[index] = action.payload;
            })
            .addCase(deleteCategory.fulfilled, (state, action) => { state.items = state.items.filter((item) => item.id !== action.payload); });
    },
});

export default categorySlice.reducer;
