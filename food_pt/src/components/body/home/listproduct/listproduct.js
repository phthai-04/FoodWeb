import React from 'react';
import './listproduct.css';
import ProductCard from './productcard/productcard';

const ListProduct=({category,products})=>{
    return(
        <div className="products_box">
            <span className="product_cat">{category.name}</span>
            <div className="list_products">
            {
                products.map((product,index)=>{
                 return <ProductCard key={index} product={product}/>;
                })
            }
            </div>
            <div className="products_box_btn">
                <button>Xem thêm sản phẩm</button>
            </div>
        </div>
    );
}
export default ListProduct;