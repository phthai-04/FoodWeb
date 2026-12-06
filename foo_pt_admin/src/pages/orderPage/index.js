import { useEffect, useState } from 'react';
import './index.css';
import { getOrderApi, putOrderApi } from '../../axios/admin_api';
import { GrFormNext } from "react-icons/gr";
import { GrFormPrevious } from "react-icons/gr";
import { DateTimeConvert, FormatMoney } from '../../func';
const OrderPage=()=>{

    const [orders,setOrders]=useState([]);
    const [page,setPage]=useState(1);
    const [totalPages,setTotalPages]=useState(1);
    const pageSize=12;

    useEffect(()=>{
        loadOrder(page);
    },[page])
   
    const loadOrder= async(pageNumber)=>{
        try{
            let res = await getOrderApi(pageNumber,pageSize);
            if(res && res.data){
                setOrders(res.data.data);
                setTotalPages(res.data.totalPages);
            }
        }catch (error) {
            if (error.response) {
                console.log(error.response.data);
            } else if (error.request) {
                console.log("Không nhận được phản hồi từ server:");
            } else {
                console.log("Lỗi không xác định:");
            }
        }
    }

    const confirmed= async(order_id)=>{
        try{
            let res =await putOrderApi(order_id,1);
            if(res){
                loadOrder();
            }
        }catch (error) {
            if (error.response) {
                console.log(error.response.data);
            } else if (error.request) {
                console.log("Không nhận được phản hồi từ server:");
            } else {
                console.log("Lỗi không xác định:");
            }
        }
        
    }

    return(
        <div className='category_page order_page'>
            <h3 className='o_title'>Danh sách đơn hàng</h3>
            <div className='order_list'>
                <div className='oi oi_head'>
                    <div className='oi_number w_3'>STT</div>
                    <div className='oi_category_name w_12'>Tên khách hàng</div>
                    <div className='oi_button w_15'>Địa chỉ</div>
                    <div className='oi_button w_10'>Số điện thoại</div>
                    <div className='oi_button w_10'>Ngày đặt</div>
                    <div className='oi_producs_parent_head w_15'>Danh sách sản phẩm</div>
                    <div className='oi_button w_10'>Tổng tiền VNĐ</div>
                    <div className='oi_button w_12'>Thanh toán</div>
                    <div className='oi_button w_8'>Trạng thái</div>
                </div>
                {orders && orders.map((order,index)=>{
                    return <div key={'order'+index} className='oi'>
                                <div className='oi_number w_3'>{index+1}</div>
                                <div className='oi_category_name w_12'>{order.user.fullName}</div>
                                <div className='oi_button w_15'>{order.shippingAddress}</div>
                                <div className='oi_button w_10'>{order.phoneNumber}</div>
                                <div className='oi_button w_10'>{DateTimeConvert(order.createdAt)}</div>
                                <div className='oi_producs_parent w_15'>Đưa chuột vào để xem
                                    <div className='oi_products'>
                                        <div className='oi oi_head'>
                                            <div className='w_35'>Tên sản phẩm</div>
                                            <div className='w_22'>Giá VNĐ</div>
                                            <div className='w_20'>Số lượng</div>
                                            <div className='w_22'>Tổng giá VNĐ</div>
                                        </div>
                                        {order.orderItems.map((ot,otindex)=>{
                                            return <div key={'ot'+otindex} className='oi'>
                                                        <div className='w_35'>{ot.foodItem.name}</div>
                                                        <div className='w_22'>{FormatMoney(ot.priceAtOrderTime)}</div>
                                                        <div className='w_20'>{ot.quantity}</div>
                                                        <div className='w_22'>{FormatMoney(ot.priceAtOrderTime*ot.quantity)}</div>
                                                    </div>
                                        })}
                                    </div>
                                </div>
                                <div className='oi_button w_10'>{FormatMoney(order.totalAmount)}</div>
                                <div className='oi_button w_12'>{order.paymentStatus}</div>
                                <div className='oi_button w_8'>
                                    {order.confirm===0 ?
                                        <span className='no_confirmed' onClick={()=>confirmed(order.id)}>Xác nhận</span>:
                                        <span className='confirmed'>Đã xác nhận</span>
                                    }
                                </div>

                            </div>
                })}
                {orders && orders.map((order,index)=>{
                    return <div key={'order'+index} className='oi'>
                                <div className='oi_number w_3'>{index+1}</div>
                                <div className='oi_category_name w_12'>{order.user.fullName}</div>
                                <div className='oi_button w_15'>{order.shippingAddress}</div>
                                <div className='oi_button w_10'>{order.phoneNumber}</div>
                                <div className='oi_button w_10'>{DateTimeConvert(order.createdAt)}</div>
                                <div className='oi_producs_parent w_15'>Đưa chuột vào để xem
                                    <div className='oi_products'>
                                        <div className='oi oi_head'>
                                            <div className='w_35'>Tên sản phẩm</div>
                                            <div className='w_22'>Giá VNĐ</div>
                                            <div className='w_20'>Số lượng</div>
                                            <div className='w_22'>Tổng giá VNĐ</div>
                                        </div>
                                        {order.orderItems.map((ot,otindex)=>{
                                            return <div key={'ot'+otindex} className='oi'>
                                                        <div className='w_35'>{ot.foodItem.name}</div>
                                                        <div className='w_22'>{FormatMoney(ot.priceAtOrderTime)}</div>
                                                        <div className='w_20'>{ot.quantity}</div>
                                                        <div className='w_22'>{FormatMoney(ot.priceAtOrderTime*ot.quantity)}</div>
                                                    </div>
                                        })}
                                    </div>
                                </div>
                                <div className='oi_button w_10'>{FormatMoney(order.totalAmount)}</div>
                                <div className='oi_button w_12'>{order.paymentStatus}</div>
                                <div className='oi_button w_8'>
                                    {order.confirm===0 ?
                                        <span className='no_confirmed' onClick={()=>confirmed(order.id)}>Xác nhận</span>:
                                        <span className='confirmed'>Đã xác nhận</span>
                                    }
                                </div>

                            </div>
                })}
                {orders && orders.map((order,index)=>{
                    return <div key={'order'+index} className='oi'>
                                <div className='oi_number w_3'>{index+1}</div>
                                <div className='oi_category_name w_12'>{order.user.fullName}</div>
                                <div className='oi_button w_15'>{order.shippingAddress}</div>
                                <div className='oi_button w_10'>{order.phoneNumber}</div>
                                <div className='oi_button w_10'>{DateTimeConvert(order.createdAt)}</div>
                                <div className='oi_producs_parent w_15'>Đưa chuột vào để xem
                                    <div className='oi_products'>
                                        <div className='oi oi_head'>
                                            <div className='w_35'>Tên sản phẩm</div>
                                            <div className='w_22'>Giá VNĐ</div>
                                            <div className='w_20'>Số lượng</div>
                                            <div className='w_22'>Tổng giá VNĐ</div>
                                        </div>
                                        {order.orderItems.map((ot,otindex)=>{
                                            return <div key={'ot'+otindex} className='oi'>
                                                        <div className='w_35'>{ot.foodItem.name}</div>
                                                        <div className='w_22'>{FormatMoney(ot.priceAtOrderTime)}</div>
                                                        <div className='w_20'>{ot.quantity}</div>
                                                        <div className='w_22'>{FormatMoney(ot.priceAtOrderTime*ot.quantity)}</div>
                                                    </div>
                                        })}
                                    </div>
                                </div>
                                <div className='oi_button w_10'>{FormatMoney(order.totalAmount)}</div>
                                <div className='oi_button w_12'>{order.paymentStatus}</div>
                                <div className='oi_button w_8'>
                                    {order.confirm===0 ?
                                        <span className='no_confirmed' onClick={()=>confirmed(order.id)}>Xác nhận</span>:
                                        <span className='confirmed'>Đã xác nhận</span>
                                    }
                                </div>

                            </div>
                })}
                {orders && orders.map((order,index)=>{
                    return <div key={'order'+index} className='oi'>
                                <div className='oi_number w_3'>{index+1}</div>
                                <div className='oi_category_name w_12'>{order.user.fullName}</div>
                                <div className='oi_button w_15'>{order.shippingAddress}</div>
                                <div className='oi_button w_10'>{order.phoneNumber}</div>
                                <div className='oi_button w_10'>{DateTimeConvert(order.createdAt)}</div>
                                <div className='oi_producs_parent w_15'>Đưa chuột vào để xem
                                    <div className='oi_products'>
                                        <div className='oi oi_head'>
                                            <div className='w_35'>Tên sản phẩm</div>
                                            <div className='w_22'>Giá VNĐ</div>
                                            <div className='w_20'>Số lượng</div>
                                            <div className='w_22'>Tổng giá VNĐ</div>
                                        </div>
                                        {order.orderItems.map((ot,otindex)=>{
                                            return <div key={'ot'+otindex} className='oi'>
                                                        <div className='w_35'>{ot.foodItem.name}</div>
                                                        <div className='w_22'>{FormatMoney(ot.priceAtOrderTime)}</div>
                                                        <div className='w_20'>{ot.quantity}</div>
                                                        <div className='w_22'>{FormatMoney(ot.priceAtOrderTime*ot.quantity)}</div>
                                                    </div>
                                        })}
                                    </div>
                                </div>
                                <div className='oi_button w_10'>{FormatMoney(order.totalAmount)}</div>
                                <div className='oi_button w_12'>{order.paymentStatus}</div>
                                <div className='oi_button w_8'>
                                    {order.confirm===0 ?
                                        <span className='no_confirmed' onClick={()=>confirmed(order.id)}>Xác nhận</span>:
                                        <span className='confirmed'>Đã xác nhận</span>
                                    }
                                </div>

                            </div>
                })}
                {orders && orders.map((order,index)=>{
                    return <div key={'order'+index} className='oi'>
                                <div className='oi_number w_3'>{index+1}</div>
                                <div className='oi_category_name w_12'>{order.user.fullName}</div>
                                <div className='oi_button w_15'>{order.shippingAddress}</div>
                                <div className='oi_button w_10'>{order.phoneNumber}</div>
                                <div className='oi_button w_10'>{DateTimeConvert(order.createdAt)}</div>
                                <div className='oi_producs_parent w_15'>Đưa chuột vào để xem
                                    <div className='oi_products'>
                                        <div className='oi oi_head'>
                                            <div className='w_35'>Tên sản phẩm</div>
                                            <div className='w_22'>Giá VNĐ</div>
                                            <div className='w_20'>Số lượng</div>
                                            <div className='w_22'>Tổng giá VNĐ</div>
                                        </div>
                                        {order.orderItems.map((ot,otindex)=>{
                                            return <div key={'ot'+otindex} className='oi'>
                                                        <div className='w_35'>{ot.foodItem.name}</div>
                                                        <div className='w_22'>{FormatMoney(ot.priceAtOrderTime)}</div>
                                                        <div className='w_20'>{ot.quantity}</div>
                                                        <div className='w_22'>{FormatMoney(ot.priceAtOrderTime*ot.quantity)}</div>
                                                    </div>
                                        })}
                                    </div>
                                </div>
                                <div className='oi_button w_10'>{FormatMoney(order.totalAmount)}</div>
                                <div className='oi_button w_12'>{order.paymentStatus}</div>
                                <div className='oi_button w_8'>
                                    {order.confirm===0 ?
                                        <span className='no_confirmed' onClick={()=>confirmed(order.id)}>Xác nhận</span>:
                                        <span className='confirmed'>Đã xác nhận</span>
                                    }
                                </div>

                            </div>
                })}
                
            </div>
            <div className='pageNavi_box pageNavi_box_order'>
                <div className='pb pb_order'>
                    <span className='pb_btn' onClick={()=>{if(page > 1) setPage(page - 1);}}><GrFormPrevious/></span>
                    { totalPages && Array.from({ length: totalPages }, (_, index) => (
                        <span key={'span'+index} className={`pb_number ${page===index+1?'nav_active':''}`} onClick={()=>setPage(index+1)}>{index + 1}</span>
                    ))}
                    <span className='pb_btn'onClick={()=>{if(page<totalPages) setPage(page+1);}}><GrFormNext/></span>
                </div>
            </div>
        </div>
    );
}
export default OrderPage;