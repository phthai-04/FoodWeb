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

const saveCartQuantity = createAsyncThunk(
  'cart/saveQuantity',
  async (id, { dispatch, getState, requestId }) => {
    // Send one write at a time so that a slow response cannot overwrite a newer click.
    let change = getState().cart.quantityChanges[id];
    while (change?.requestId === requestId) {
      const requested = change.quantity;
      const { data } = await putCartsApi(id, requested);
      dispatch(quantitySaved({ id, requested, quantity: data.quantity, requestId }));
      change = getState().cart.quantityChanges[id];
    }
  },
  {
    condition: (id, { getState }) => !getState().cart.quantityChanges[id]?.requestId,
  }
);

export const updateCartItem = ({ cart_id: id, quantity, delta }) => (dispatch, getState) => {
  const { items, quantityChanges } = getState().cart;
  const item = items.find((entry) => entry.id === id);
  if (!item) return;

  const current = Number(quantityChanges[id]?.quantity ?? item.quantity);
  const next = quantity ?? current + delta;
  if (!Number.isSafeInteger(next) || next < 1 || next === current) return;

  dispatch(quantityRequested({ id, quantity: next }));
  return dispatch(saveCartQuantity(id));
};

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
  quantitiesChangedDuringFetch: {},
  quantityChanges: {},
};

const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: {
    resetCart: () => initialState,
    quantityRequested(state, { payload: { id, quantity } }) {
      state.quantityChanges[id] = { requestId: state.quantityChanges[id]?.requestId, quantity };
    },
    quantitySaved(state, { payload: { id, quantity, requested, requestId } }) {
      const change = state.quantityChanges[id];
      if (change?.requestId !== requestId) return;

      const item = state.items.find((entry) => entry.id === id);
      if (item) item.quantity = quantity;
      if (state.requestId) state.quantitiesChangedDuringFetch[id] = quantity;
      if (!item || change.quantity === requested || change.quantity === quantity) {
        delete state.quantityChanges[id];
      }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCart.pending, (state, action) => {
        state.requestId = action.meta.requestId;
        state.quantitiesChangedDuringFetch = {};
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchCart.fulfilled, (state, action) => {
        if (state.requestId !== action.meta.requestId) return;
        state.requestId = null;
        state.loading = false;
        state.items = action.payload.map((item) => ({
          ...item,
          quantity: state.quantitiesChangedDuringFetch[item.id] ?? item.quantity,
        }));
        state.quantitiesChangedDuringFetch = {};
        state.quantity = action.payload.length;
      })
      .addCase(fetchCart.rejected, (state, action) => {
        if (state.requestId !== action.meta.requestId) return;
        state.requestId = null;
        state.quantitiesChangedDuringFetch = {};
        state.loading = false;
        state.error = action.error.message;
      })
      .addCase(saveCartQuantity.pending, (state, { meta: { arg: id, requestId } }) => {
        state.quantityChanges[id].requestId = requestId;
      })
      .addCase(saveCartQuantity.rejected, (state, { meta: { arg: id, requestId } }) => {
        if (state.quantityChanges[id]?.requestId !== requestId) return;
        state.quantityChanges[id] = { error: 'Chưa lưu được số lượng. Vui lòng thử lại.' };
      });
  }
});

const { quantityRequested, quantitySaved } = cartSlice.actions;
export const { resetCart } = cartSlice.actions;
export default cartSlice.reducer;
