import { configureStore } from '@reduxjs/toolkit';
import { getCartsApi, putCartsApi } from '../../axios/user_api';
import reducer, { fetchCart, updateCartItem } from './cartSlice';

jest.mock('../../axios/user_api', () => ({
  getCartsApi: jest.fn(),
  putCartsApi: jest.fn(),
}));

async function loadCart() {
  const store = configureStore({ reducer: { cart: reducer } });
  getCartsApi.mockResolvedValueOnce({ data: [{ id: 1, quantity: 1 }, { id: 2, quantity: 5 }] });
  await store.dispatch(fetchCart());
  return store;
}

beforeEach(() => jest.resetAllMocks());

test('shows the latest quantity while saving and combines clicks during a write', async () => {
  const store = await loadCart();
  let finishFirst;
  putCartsApi.mockImplementationOnce(() => new Promise((resolve) => { finishFirst = resolve; }));
  putCartsApi.mockResolvedValueOnce({ data: { id: 1, quantity: 4 } });

  const saving = store.dispatch(updateCartItem({ cart_id: 1, delta: 1 }));
  store.dispatch(updateCartItem({ cart_id: 1, delta: 1 }));
  store.dispatch(updateCartItem({ cart_id: 1, delta: 1 }));

  expect(store.getState().cart.quantityChanges[1].quantity).toBe(4);
  expect(putCartsApi.mock.calls).toEqual([[1, 2]]);
  finishFirst({ data: { id: 1, quantity: 2 } });
  await saving;

  expect(putCartsApi.mock.calls).toEqual([[1, 2], [1, 4]]);
  expect(store.getState().cart.items).toEqual([{ id: 1, quantity: 4 }, { id: 2, quantity: 5 }]);
  expect(store.getState().cart.quantityChanges[1]).toBeUndefined();
  expect(getCartsApi).toHaveBeenCalledTimes(1);
});

test('rolls back to the last saved quantity if a queued change fails', async () => {
  const store = await loadCart();
  putCartsApi.mockResolvedValueOnce({ data: { id: 1, quantity: 2 } });
  putCartsApi.mockRejectedValueOnce(new Error('Request failed'));

  const saving = store.dispatch(updateCartItem({ cart_id: 1, delta: 1 }));
  store.dispatch(updateCartItem({ cart_id: 1, quantity: 7 }));
  await saving;

  expect(store.getState().cart.items[0].quantity).toBe(2);
  expect(store.getState().cart.quantityChanges[1]).toEqual({ error: expect.any(String) });
});

test('a cart fetch started before a write does not replace the saved quantity', async () => {
  const store = await loadCart();
  let finishFetch;
  getCartsApi.mockImplementationOnce(() => new Promise((resolve) => { finishFetch = resolve; }));
  putCartsApi.mockResolvedValueOnce({ data: { id: 1, quantity: 2 } });

  const fetching = store.dispatch(fetchCart());
  await store.dispatch(updateCartItem({ cart_id: 1, delta: 1 }));
  finishFetch({ data: [{ id: 1, quantity: 1 }, { id: 2, quantity: 5 }] });
  await fetching;

  expect(store.getState().cart.items[0].quantity).toBe(2);
});
