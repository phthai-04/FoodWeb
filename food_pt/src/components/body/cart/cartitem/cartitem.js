import { useDispatch } from 'react-redux';
import { formatCurrency, priceCaculator } from '../../../../func/func';
import './cartitem.css';
import { removeCartItem, updateCartItem } from '../../../../redux/slice/cartSlice';
import { TiDelete } from "react-icons/ti";
import { useState } from 'react';

const CartItem=({cartItem})=>{
    let product= cartItem.product;
    const [cartItemQuantity,setCartItemQuantity]=useState(cartItem.quantity);
    const [showSpanBtn,setShowSpanBtn]=useState(true);
    const dispatch=useDispatch();

    const inputOnchange=(value)=>{
        setCartItemQuantity(value);
        setShowSpanBtn(false);
    }

    const handleDeleteItem=(cartItem_id)=>{
        dispatch(removeCartItem(cartItem_id));
    }

    const handleUpdateCartItemQuantity=(cartItem_id,quantity)=>{
        dispatch(updateCartItem({cart_id:cartItem_id,quantity:quantity}));
        setShowSpanBtn(true);
    }

    return(
        <div className='cart_item'>
            <div className='item_img'>
                <img src= {process.env.REACT_APP_API_URL+product.image} alt='product_img'/>
                <span className='item_name'>{product.name}</span>
            </div>
            {/* <div className='item_cate'>{product.category_id}</div> */}
            <div className='item_price'>{formatCurrency(product.price)}</div>
            <div className='item_disper'>-{product.discount_percent}%</div>
            <div className='item_real_price'>{formatCurrency(priceCaculator(product.price,product.discount_percent))}</div>
            <div className='item_quantity'>
                <input type='number' value={cartItemQuantity} onChange={(event)=>inputOnchange(event.target.value)} min={1}></input>
                <span className={`btn_update_cartItemQuantity ${showSpanBtn?'none':''}`} onClick={()=>handleUpdateCartItemQuantity(cartItem.id,cartItemQuantity)}>update</span>
            </div>
            <div className='btn_remove'>
                <button className='remove_item' onClick={()=>handleDeleteItem(cartItem.id)}><TiDelete /></button>
            </div>
        </div>
    );
}
export default CartItem;