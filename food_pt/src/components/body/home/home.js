import React, { useEffect, useState } from 'react';
import MainSlider from "./slider/slider";
import "slick-carousel/slick/slick.css"; 
import "slick-carousel/slick/slick-theme.css";
import './home.css';
import Select from "../../select/select";
import ListProduct from "./listproduct/listproduct";
import { CategoriesApi,ProductsApi } from '../../../axios/user_api';
const HomePage=()=>{

    const [categories,setCategories]=useState([]);
    const [products,setProducts]=useState([]);
    
    useEffect(()=>{
        getAllCategories();
        getAllProducts();
    },[]);

    const getAllCategories = async ()=>{
        let res= await CategoriesApi();
        setCategories(res.data);
    }
    const getAllProducts = async ()=>{
        let res= await ProductsApi();
        setProducts(res.data);
    }
    // const products = [
    //     {id:1,categoryId:4,name:"Bánh mì thịt",price:20000,discountPercent:10,image:"https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRhbQXEWtKeg_JHXqUGZHHUa_kivnUpsYAOFQ&s"},
    //     {id:2,categoryId:2,name:"Phở bò tái",price:45000,discountPercent:15,image:"https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSllD2z8BPRrWTSaqHtsrJwkwDklQhztj1iDQ&s"},
    //     {id:3,categoryId:2,name:"Bún chả Hà Nội",price:40000,discountPercent:20,image:"https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRj_rd9exU3GIVoYzgXgZEkyFJJWDKNvKMcig&s"},
    //     {id:4,categoryId:2,name:"Cơm gà xối mỡ",price:35000,discountPercent:5,image:"https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQtXY-ByZ_U9L5Oz3J3pBPU50cVwzUHzKsqDENkonF6YPX2VKRzVEe08hGDZaco9EZmD9c&usqp=CAU"},
    //     {id:5,categoryId:5,name:"Trà sữa trân châu",price:30000,discountPercent:25,image:"https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQWDj8EEdx-VKT2qdHi2jSoKxT0XqrOre7CyP112es-Kx7pdT9DNS0uh0LUgiZs4OcaD9U&usqp=CAU"},
    //     {id:6,categoryId:4,name:"Bánh cuốn",price:25000,discountPercent:0,image:"https://i.vietgiaitri.com/2019/12/16/dong-ve-nho-banh-cuon-nong-7bd887.jpg"},
    //     {id:7,categoryId:2,name:"Phở gà",price:40000,discountPercent:10,image:"https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR8kL0MeRnFTrfrbdB62b8cNWT_pdFOX6q8_Q&s"},
    //     {id:8,categoryId:2,name:"Bún bò Huế",price:48000,discountPercent:12,image:"https://kinhdoamthuc.com/wp-content/uploads/2023/07/bun-bo-hue-1_1628650972.jpg"},
    //     {id:9,categoryId:2,name:"Cơm tấm sườn bì",price:50000,discountPercent:20,image:"https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSq9p0BCp5U2AT0K8qckTi3YVK_ekusRdcowQ&s"},
    //     {id:10,categoryId:5,name:"Sinh tố xoài",price:25000,discountPercent:0,image:"https://tiki.vn/blog/wp-content/uploads/2023/03/cach-lam-sinh-to-xoai.jpg"}
    // ];

    const prices=[
        {id:0,name:"0-99"},
        {id:1,name:"100-199"},
        {id:2,name:"200-299"},
        {id:3,name:"299-500"},
    ]



    return(
        <div className="home">
            <MainSlider/>
            <div className="filter_box">
                <div>Chúng tôi có rất nhiều món ngon</div>
                {
                    categories.length>0?<Select data={categories}/>:''
                }
                <Select data={prices}/>
            </div>
            {
                categories?.map((category,index)=>{
                    if(category.id===1) return null;
                    let list_product=products?.filter((product)=>product.category_id===category.id);
                    return <ListProduct key={index} category={category} products={list_product} />;
                })

            }
        </div>
    );
}
export default HomePage;