import axios from './axios_custom';

const getToken = () => {
    const loginedInfo = localStorage.getItem('logined');
    return JSON.parse(loginedInfo)?.token || '';
}

const loginApi=(username,password)=>{
    return axios.post('api/account/login',{
        Username: username,
        Password:password
    })
}

const getCategoriesApi=()=>{
    return axios.get('api/category');
}
const postCategoryApi=(category_name)=>{
    return axios.post('api/category',{
        Name : category_name
    },{
        headers:{
            Authorization: `Bearer ${getToken()}`
        }
    })
}
const putCategoryApi=(category)=>{
    return axios.put(`api/category/${category.id}`,{
        Name : category.name
    },{
        headers:{
            Authorization: `Bearer ${getToken()}`
        }
    })
}
const deleteCategoryApi=(category_id)=>{
    return axios.delete(`api/category/${category_id}`,{
        headers:{
            Authorization: `Bearer ${getToken()}`
        }
    })
}
// http://localhost:5001/api/fooditem/paged?pageNumber=1&pageSize=2
const getFoodApi=(pageNumber,pageSize)=>{
    return axios.get(`api/fooditem/paged?pageNumber=${pageNumber}&pageSize=${pageSize}`);
}
const postFoodApi=(food,imageFile)=>{
    const formData = new FormData();
    formData.append('Name', food.name.trim());
    formData.append('Description', food.description.trim());
    formData.append('Price', Number(food.price));
    formData.append('IsAvailable', food.isAvailable);
    formData.append('CategoryId', food.category.id);
    formData.append('Image', imageFile);

    return axios.post('api/fooditem',formData,{
        headers:{
            'Content-Type': 'multipart/form-data',
             Authorization: `Bearer ${getToken()}`
        }
    })
}
const putFoodApi=(food,imageFile)=>{
    const formData = new FormData();
    formData.append('Name', food.name.trim());
    formData.append('Description', food.description.trim());
    formData.append('Price', Number(food.price));
    formData.append('IsAvailable', food.isAvailable);
    formData.append('CategoryId', food.category.id);
    formData.append('Image', imageFile);

    return axios.put(`api/fooditem/${food.foodItemId}`,formData,{
        headers:{
            'Content-Type': 'multipart/form-data',
             Authorization: `Bearer ${getToken()}`
        }
    })
}
const deleteFoodApi=(food_id)=>{
    return axios.delete(`api/fooditem/${food_id}`,{
        headers:{
             Authorization: `Bearer ${getToken()}`
        }
    })
}

const getOrderApi=(pageNumber,pageSize)=>{
    return axios.get(`api/order?pageNumber=${pageNumber}&pageSize=${pageSize}`,{
        headers:{
            Authorization:`Bearer ${getToken()}`
        }
    });
}
const putOrderApi=(id,valueConfirm)=>{
    return axios.put(`api/order/${id}`,
        valueConfirm
    ,{
        headers:{
            Authorization: `Bearer ${getToken()}`,
            'Content-Type': 'application/json',
        }
    })
}

const getDoashBoardApi=()=>{
    return axios.get('api/db',{
        headers:{
            Authorization:`Bearer ${getToken()}`
        }
    })
}
export {loginApi,
    getCategoriesApi,postCategoryApi,putCategoryApi,deleteCategoryApi,
    getFoodApi,postFoodApi,putFoodApi,deleteFoodApi,getOrderApi,putOrderApi,
    getDoashBoardApi
};