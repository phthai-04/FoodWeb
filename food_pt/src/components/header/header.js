import React, { useEffect, useState } from "react";
import './header.css';
import Logo from '../../assets/images/logo.png';
import { FiSearch } from "react-icons/fi";
import { FaRegUser } from "react-icons/fa";
import { FaRegHeart } from "react-icons/fa";
import { RiShoppingCartLine } from "react-icons/ri";
import {Link, useLocation} from 'react-router-dom';
import { useSelector,useDispatch } from "react-redux";
import { fetchCart } from "../../redux/slice/cartSlice";
const  Header=()=>{
    const [showSearchBar,setShowSearchBar]=useState(false);
    const currentLocation=useLocation();
    const currentPath=currentLocation.pathname;
    const cartQuantity=useSelector((state)=>state.cart.quantity);
    let username='Chưa đăng nhập';
    const dispatch=useDispatch();
    useEffect(()=>{
        dispatch(fetchCart());
    },[dispatch]);
    if(localStorage.getItem('username')){
        username=localStorage.getItem('username');
    }
    return(
        <>
        <div className="header row">
            {/* logo */}
            <div className="header_logo col-1 col-xl-1 col-lg-1 col-md-1 col-sm-1">
                <img src={Logo} alt="logo"/>
            </div>
            {/* navbar */}
            <div className="nav_bar col-5 col-xl-3 col-lg-3 col-md-4 col-sm-4">
                   <Link to={"/"} className={`home ${currentPath==='/'?'link_active':''}`}>Trang chủ</Link>
                    <Link  to={"/about"} className={`about ${currentPath==='/about'?'link_active':''}`}>Thông tin</Link>
            </div>
            {/* navbar */}
            <div className="header_center col-1 col-xl-4 col-lg-4 col-md-4 col-sm-3">
                <div className={`search_bar ${showSearchBar?'search_active':''}`}>
                    <input type="text" id="search_input" placeholder="Tìm món ăn bạn thích ..."/>
                    <button className="search_button"><FiSearch /></button>
                </div>
            </div>
            
            {/* login/logout/cart */}
            <div className="user_bar col-4 col-xl-4 col-lg-4 col-md-3 col-sm-3">
                <div className="register div_user_bar_btn div_icon_search">
                    <button className="user_bar_button icon_search" onClick={()=>setShowSearchBar(!showSearchBar)}><FiSearch/></button>
                </div>
                <div className="register div_user_bar_btn">
                    <Link to={'/login'} className="user_bar_button"><FaRegUser/></Link>
                    <span className="user_bar_text">{username}</span>
                </div>
                <div className="user_love div_user_bar_btn">
                    <button className="user_bar_button number_btn"><FaRegHeart/><span className="span_quantity">5</span></button>
                    <span className="user_bar_text">Yêu thích</span>
                </div>
                <div className="user_cart div_user_bar_btn">
                    <Link to={'/cart'} className="user_bar_button number_btn"><RiShoppingCartLine/><span className="span_quantity">{cartQuantity}</span></Link>
                    <span className="user_bar_text">Giỏ hàng</span>
                </div>
            </div>
        </div>
        </>
    );
}
export default Header;