import axios from './custom_axios';
import { getAccessToken as getToken } from '../func/session';

const CategoriesApi=(signal)=>{
    return axios.get('api/categories', { signal });
}

const ProductsApi=(params, signal)=>{
    return axios.get('api/products', { params, signal });
}
export const getStoreSettingsApi = (signal) => axios.get('api/store-settings', { signal });
const getProductByIdApi=(product_id, signal)=>{
  return axios.get(`api/products/${encodeURIComponent(product_id)}`, { signal });
}

const getCommentsApi=(product_id, signal)=>{
    return axios.get('api/comments',{
      params:{product_id},
      signal,
    });
}
const postCommentsApi=(product_id,content)=>{
  return axios.post('api/comments',{product_id,content},{
    headers:{
      Authorization:`Bearer ${getToken()}`
    }
  })
}

const LoginApi=(name,password)=>{
    return axios.post('api/login',{name,password});
}

const getUserCurrentApi=(signal)=>{
  return axios.get('api/users/current',{
    signal,
    headers:{
      Authorization: `Bearer ${getToken()}`
    }
  });
}

export const logoutApi = (token) => axios.post('api/logout', null, {
  headers: { Authorization: `Bearer ${token}` },
});

export const googleRedirectUrl = (challenge) => axios.getUri({
  url: 'auth/google/redirect',
  params: { challenge },
});
export const exchangeGoogleGrantApi = (grant, verifier) =>
  axios.post('api/auth/google/exchange', { grant, verifier });
export const registerApi = (form) => axios.post('api/register', form);
export const resendRegistrationApi = (email) => axios.post('api/register/resend', { email });
export const verifyRegistrationApi = (signedQuery, password) =>
  axios.post(`api/register/verify${signedQuery}`, { password });
export const completeProfileApi = (profile) => axios.put('api/users/current/profile', profile, {
  headers: { Authorization: `Bearer ${getToken()}` },
});


const getCartsApi=()=>{
    return axios.get('api/carts',{
    headers: {
      Authorization: `Bearer ${getToken()}`
    }});
}
const postCartsApi=(product_id,quantity=1)=>{
    return axios.post('api/carts',{product_id,quantity},{
    headers: {
      Authorization: `Bearer ${getToken()}`
    }});
}
const putCartsApi=(cart_id,quantity)=>{
    return axios.put(`api/carts/${cart_id}`,{quantity},{
    headers: {
      Authorization: `Bearer ${getToken()}`
    }});
}
const deleteCartsApi=(cart_id)=>{
    return axios.delete(`api/carts/${cart_id}`,{
    headers: {
      Authorization: `Bearer ${getToken()}`
    }});
}

const getOrdersApi = () => axios.get('api/orders', {
  headers: { Authorization: `Bearer ${getToken()}` },
});

export const checkVnpayPaymentApi = (orderId) => axios.post(`api/vnpay/orders/${orderId}/check`, null, {
  headers: { Authorization: `Bearer ${getToken()}` },
});

const postOrderApi = (order) => {
    return axios.post('api/orders', order, {
      headers: {
        Authorization: `Bearer ${getToken()}`
    }});
}

export {CategoriesApi , ProductsApi, LoginApi, getCartsApi,postCartsApi,
  putCartsApi,deleteCartsApi,getProductByIdApi,getCommentsApi,postCommentsApi,postOrderApi,getUserCurrentApi,getOrdersApi};
