import { useState } from "react";


const OrderedItem=()=>{

    const [showOrderedProducts,setShowOrderedProducts]=useState(false);

    return(
        <div className='ordered_item' onClick={()=>setShowOrderedProducts(!showOrderedProducts)}>
            <div className='STT'>1</div>
            <div className='ordered_item_total'>90.000</div>
            <div className='ordered_item_create_at'>16/7/2025</div>
            <div className='ordered_item_pay_method'>Đã trả trước</div>
            <div className='ordered_item_state'>Đang thực hiện</div>

            <div className={`ordered_products ${showOrderedProducts?'ordered_products_active':''}`}>
                <div className="ordered_products_item">
                    Bánh mì   15.000   2   30.0000
                </div>  
                <div className="ordered_products_item">
                    Bánh mì   15.000   2   30.0000
                </div>
                <div className="ordered_products_item">
                    Bánh mì   15.000   2   30.0000
                </div>
            </div>
        </div>
    );
}
export default OrderedItem;