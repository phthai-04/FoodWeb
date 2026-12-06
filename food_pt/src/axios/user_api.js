import axios from './custom_axios';
const access_token = localStorage.getItem('access_token');

const CategoriesApi=()=>{
    return axios.get('api/categories');
}

const ProductsApi=()=>{
    return axios.get('api/products');
}
const getProductByIdApi=(product_id)=>{
  return axios.get(`api/products/${product_id}`);
}

const getCommentsApi=(product_id)=>{
    return axios.get('api/comments',{
      params:{product_id}
    });
}
const postCommentsApi=(product_id,content)=>{
  return axios.post('api/comments',{product_id,content},{
    headers:{
      Authorization:`Bearer ${access_token}`
    }
  })
}

const LoginApi=(name,password)=>{
    return axios.post('api/login',{name,password});
}

const getUserCurrentApi=()=>{
  return axios.get('api/users/current',{
    headers:{
      Authorization: `Bearer ${access_token}`
    }
  });
}


const getCartsApi=()=>{
    return axios.get('api/carts',{
    headers: {
      Authorization: `Bearer ${access_token}`
    }});
}
const postCartsApi=(product_id,quantity=1)=>{
    return axios.post('api/carts',{product_id,quantity},{
    headers: {
      Authorization: `Bearer ${access_token}`
    }});
}
const putCartsApi=(cart_id,quantity)=>{
    return axios.put(`api/carts/${cart_id}`,{quantity},{
    headers: {
      Authorization: `Bearer ${access_token}`
    }});
}
const deleteCartsApi=(cart_id)=>{
    return axios.delete(`api/carts/${cart_id}`,{
    headers: {
      Authorization: `Bearer ${access_token}`
    }});
}

const postOrderApi=(product_amount,ship_fee,ship_address,pay_method,order_items)=>{
    return axios.post('api/orders',{
      product_amount,
      ship_fee,ship_address,
      pay_method,
      order_items,
    },{
      headers: {
        Authorization: `Bearer ${access_token}`
    }});
}

export {CategoriesApi , ProductsApi, LoginApi, getCartsApi,postCartsApi,
  putCartsApi,deleteCartsApi,getProductByIdApi,getCommentsApi,postCommentsApi,postOrderApi,getUserCurrentApi};