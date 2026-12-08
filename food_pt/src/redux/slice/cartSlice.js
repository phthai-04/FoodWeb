import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import {deleteCartsApi, getCartsApi,postCartsApi, putCartsApi} from '../../axios/user_api';

// 1. Lấy giỏ hàng
export const fetchCart = createAsyncThunk('cart/fetch', async () => {
  const res = await getCartsApi();
  return res.data;
});

// 2. Thêm vào giỏ
export const addToCart = createAsyncThunk(
  'cart/add',
  async ({ product_id, quantity=1 }, thunkAPI) => {
    const res = await postCartsApi(product_id,quantity);
    await thunkAPI.dispatch(fetchCart()); // làm mới sau khi thêm
    return res.data;
  }
);

// 3. Cập nhật số lượng
export const updateCartItem = createAsyncThunk(
  'cart/update',
  async ({ cart_id, quantity }, thunkAPI) => {
    const res = await putCartsApi(cart_id,quantity);
    await thunkAPI.dispatch(fetchCart()); // cập nhật lại giỏ
    return res.data;
  }
);

// 4. Xoá khỏi giỏ
export const removeCartItem = createAsyncThunk(
  'cart/delete',
  async (cart_id, thunkAPI) => {
    await deleteCartsApi(cart_id);
    await thunkAPI.dispatch(fetchCart());
    return cart_id;
  }
);

const initialState = {
  items: [],
  quantity: 0,
  loading: false,
  error: null,
  requestId: null,
};

const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: {
    resetCart: () => initialState,
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCart.pending, (state, action) => {
        state.requestId = action.meta.requestId;
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchCart.fulfilled, (state, action) => {
        if (state.requestId !== action.meta.requestId) return;
        state.requestId = null;
        state.loading = false;
        state.items = action.payload;
        state.quantity = action.payload.length;
      })
      .addCase(fetchCart.rejected, (state, action) => {
        if (state.requestId !== action.meta.requestId) return;
        state.requestId = null;
        state.loading = false;
        state.error = action.error.message;
      });
  }
});

export const { resetCart } = cartSlice.actions;
export default cartSlice.reducer;
