import { FaTimes } from "react-icons/fa";
import { postOrderApi } from "../../../../axios/user_api";
import { formatCurrency } from "../../../../func/func";


const OrderPrepare=({prepareOrder,setPrepareOrder,setTrueCreateFalseDelete})=>{

    const handlePayOnclick= async(prepareOrder,pay_method)=>{
        let res= await postOrderApi(prepareOrder.product_amount,prepareOrder.ship_fee,prepareOrder.ship_address,pay_method,prepareOrder.order_items);
        setPrepareOrder(null);
        setTrueCreateFalseDelete(true);
        if(res && res.data.vnp_Url){
           window.location.href=res.data.vnp_Url;
        }
    }

    const handleOrderItemDelete = (prepareOrder, oi_id) => {
        const filteredItems = prepareOrder.order_items.filter(
            (order_item) => order_item.id !== oi_id
        );

        const newPrepareOrder = {
            ...prepareOrder,
            order_items: filteredItems,
            product_amount: filteredItems.reduce((sum, item) => {
            return sum + item.product.price * item.quantity;
            }, 0),
        };

        setPrepareOrder(newPrepareOrder);
    };


    return(
        <>
        <h6>ĐƠN HÀNG</h6>
        <div className='order_section'>
            <div className='order_products'>
                    <div className='op_item_head op_item'>
                        <div className='op_item_name'>Tên món</div>
                        <div className='op_item_unit_price'>Đơn giá</div>
                        <div className='op_item_quantity'>Số lượng</div>
                        <div className='op_item_total_price'>Tống giá</div>
                        <div className='op_item_remove'><span></span></div>
                    </div>
                {prepareOrder && prepareOrder.order_items && prepareOrder.order_items.map((order_item,index)=>{
                    return <div key={'order_item'+index} className='op_item'>
                                <div className='op_item_name'>{order_item.product.name}</div>
                                <div className='op_item_unit_price'>{formatCurrency(order_item.product.price)}</div>
                                {console.log(order_item.quantity)}
                                <div className='op_item_quantity'>{order_item.quantity}</div>
                                <div className='op_item_total_price'>{formatCurrency(order_item.product.price*order_item.quantity)}</div>
                                <div className='op_item_remove'><span onClick={()=>handleOrderItemDelete(prepareOrder,order_item.id)}><FaTimes /></span></div>
                            </div>
                })}
                
            </div>
                <div className='op_line'></div>
                {prepareOrder &&
                    <div className='order_infor'>
                        <div className='oi_username'><span className='span_static'>Khách hàng: </span> <span className='span_dynamic'>{prepareOrder.user_name}</span></div>
                        <div className='oi_number'><span className='span_static'>Số điện thoại: </span> <span className='span_dynamic'>{prepareOrder.user_number}</span></div>
                        <div className='oi_address'><span className='span_static'>Địa chỉ: </span> <span className='span_dynamic'>{prepareOrder.ship_address}</span></div>
                        <div className='oi_total'><span className='span_static'>Khoảng cách:  </span> <span className='span_dynamic'>{prepareOrder.distance} km</span></div>
                        <div className='oi_total'><span className='span_static'>Phí ship: </span> <span className='span_dynamic'>{formatCurrency(prepareOrder.ship_fee)} VNĐ</span></div>
                        <div className='oi_total'><span className='span_static'>Tiền sản phẩm </span> <span className='span_dynamic'>{formatCurrency(prepareOrder.product_amount)} VNĐ</span></div>
                        <div className='oi_total'><span className='span_static'>Tổng tiền: </span> <span className='span_dynamic'>{formatCurrency(prepareOrder.product_amount+prepareOrder.ship_fee)} VNĐ</span></div>
                        <div className='oi_btn'>
                            <span className='btn_pay_later'onClick={()=>handlePayOnclick(prepareOrder,0)}>Thanh toán sau</span>
                            <span className='btn_pay_online' onClick={()=>handlePayOnclick(prepareOrder,1)}>Thanh toán ngay</span>
                        </div>
                    </div>
                }
        </div>
        </>

    );
}
export default OrderPrepare;