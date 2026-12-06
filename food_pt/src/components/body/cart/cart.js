import './cart.css';
import { useSelector } from 'react-redux';
import CartItem from './cartitem/cartitem';
import OrderedItem from './ordered_item/ordered_item';
import { getUserCurrentApi } from '../../../axios/user_api';
import { useState } from 'react';
import { getCoordinates, getDistance } from '../../../axios/distance_api';
import OrderPrepare from './order_prepare/order_prepare';
const CartPage=()=>{
    const cartItems=useSelector((state)=>state.cart.items);

    const [showLoading,setShowLoading]=useState(false);
    const [trueCreateFalseDelete,setTrueCreateFalseDelete]=useState(true);

    const [prepareOrder,setPrepareOrder]=useState(null);


    const CreateOrderButtonOnclick=async()=>{
        setShowLoading(true);
        let order={};
        order.order_items=cartItems;
        order.product_amount=order.order_items.reduce((sum,order_item)=>{
            return sum + order_item.product.price*order_item.quantity;
        },0);
        let resUser= await getUserCurrentApi();
        if(resUser && resUser.data){
            order.user_name=resUser.data.name;
            order.ship_address=resUser.data.address;
            order.user_number=resUser.data.number;
        }
        // let resDistanceCode=await getCoordinates(order.ship_address);
        // if(resDistanceCode && resDistanceCode.data[0].lat && resDistanceCode.data[0].lon){
        //     let user_address_code = `${resDistanceCode.data[0].lat},${resDistanceCode.data[0].lon}`;
        //     let resDistance=await getDistance(user_address_code);
        //     let distance =parseFloat((resDistance.data.paths[0].distance/1000).toFixed(1));
        //     order.distance=distance;
        // }        
        order.ship_fee=10*2000;
        setShowLoading(false);
        setTrueCreateFalseDelete(!trueCreateFalseDelete);
        setPrepareOrder(order);
        
    }

    const removePrepareOrder=()=>{
        setTrueCreateFalseDelete(!trueCreateFalseDelete)
        setPrepareOrder(null);

    }
    

    return(
        <div className='cart_box'>
        
            <div className='cart_item_list'>
                {cartItems && cartItems.map((item,index)=>{
                return <CartItem key={'cartitem'+index} cartItem={item}/>
                })}
            </div>
            <div className={`btn_create_order_box ${trueCreateFalseDelete?'':'none'}`}>
                <span className="btn_create_order" onClick={()=>CreateOrderButtonOnclick()}>Đặt đơn</span>
                {/* <div className='underline'></div> */}
            </div>


             <div className={`loading ${showLoading?'':'none'}`}>
                <span className="loader"></span>
             </div>

            {prepareOrder &&
                <OrderPrepare prepareOrder={prepareOrder} setPrepareOrder={setPrepareOrder} setTrueCreateFalseDelete={setTrueCreateFalseDelete}/>
            }
            <div className={`btn_create_order_box ${trueCreateFalseDelete?'none':''}`}>
                <span className="btn_create_order" onClick={()=>removePrepareOrder()}>Hủy đơn</span>
                {/* <div className='underline'></div> */}
            </div>
            {/* <div className='underline'></div> */}

            <div className='ordered_section'>
                <span>Các đơn hàng của bạn</span>
                <div className='ordered_list'>
                    <div className='ordered_item_head ordered_item'>
                        <div className='STT'>STT</div>
                        <div className='ordered_item_total'>Tổng giá trị</div>
                        <div className='ordered_item_create_at'>Ngày đặt</div>
                        <div className='ordered_item_pay_method'>Hình thức thanh toán</div>
                        <div className='ordered_item_state'>Trang thái</div>
                    </div>
                    
                    <OrderedItem/>
                    <OrderedItem/>
                    <OrderedItem/>
                    <OrderedItem/>

                </div>
            </div>

        </div>
    );
}

export default CartPage;