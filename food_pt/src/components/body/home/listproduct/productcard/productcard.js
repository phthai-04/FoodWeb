import './productcard.css';
import { RiShoppingCartLine } from "react-icons/ri";
import { FaRegHeart } from "react-icons/fa6";
import { CgMoreO } from "react-icons/cg";
import { useDispatch } from 'react-redux';
import { addToCart } from '../../../../../redux/slice/cartSlice';
import { formatCurrency,priceCaculator } from '../../../../../func/func';
import { Link } from 'react-router-dom';


const ProductCard=({product})=>{

    const dispatch =useDispatch();
    
    const handleAddToCart=(product)=>{
        dispatch(addToCart({product_id:product.id}));
    }
    return(
        <>
        <div className="product_card">
            <img className="prod_img" src={`http://127.0.0.1:8000/${product.image}`} alt="prod_img"/>
            <div className="product_card_btn">
                <button className="btn_heart"><FaRegHeart/></button>
                <Link to={`/products/${product.id}`} className="btn_detail"><CgMoreO/></Link>
                <button className="btn_cart" onClick={()=>handleAddToCart(product)}><RiShoppingCartLine/></button>
            </div>
            <span className="prod_name">{product.name}</span>
            <p> <span className="prod_price">{formatCurrency(product.price)} VNĐ</span><span className="disc_percent">-{product.discount_percent}%</span></p>
            <span className="disc_price">{formatCurrency(priceCaculator(product.price,product.discount_percent))} VNĐ</span>
        </div>
        </>
    );
}
export default ProductCard;