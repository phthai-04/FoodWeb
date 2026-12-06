import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { deleteCategoryApi, getCategoriesApi, postCategoryApi, putCategoryApi } from "../axios/admin_api";


export const fetchCategories=createAsyncThunk('category/fetchAll',async()=>{
    let res =await getCategoriesApi();
    return res.data;
})
export const createNewCategory=createAsyncThunk('category/create',async(category_name)=>{
    let res =await postCategoryApi(category_name);
    return {id:res.data.id,name:res.data.name};
})
export const updateCategory=createAsyncThunk('category/update',async(categoryUpdate)=>{
    let res =await putCategoryApi(categoryUpdate);
    return categoryUpdate;
})
export const deleteCategory=createAsyncThunk('category/delete',async(category_id)=>{
    let res =await deleteCategoryApi(category_id);
    return category_id;
})

const categorySlice=createSlice({
    name:"category",
    initialState:{
        items:[],
        loading: false,
        error: null
    },
    reducers:{},
    extraReducers:(builder)=>{
        builder
        .addCase(fetchCategories.pending,(state)=>{
            state.loading=true;
        })
        .addCase(fetchCategories.fulfilled, (state, action) => {
        state.items = action.payload;
        state.loading = false;
        })
        .addCase(fetchCategories.rejected, (state, action) => {
            state.error = action.error.message;
            state.loading = false;
        })
        .addCase(createNewCategory.fulfilled, (state, action) => {
            state.items.push(action.payload);
        })
        .addCase(updateCategory.fulfilled, (state, action) => {
            const index = state.items.findIndex(cat => cat.id === action.payload.id);
            if (index !== -1) {
            state.items[index] = action.payload;
            }
        })
        .addCase(deleteCategory.fulfilled, (state, action) => {
            state.items = state.items.filter(cat => cat.id !== action.payload);
        });
    }
});

export default categorySlice.reducer;
