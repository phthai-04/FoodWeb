import { useEffect, useState } from 'react';
import './index.css';
import { getDoashBoardApi } from '../../axios/admin_api';
import { FormatMoney } from '../../func';

const StatisticPage=()=>{

    const [data,setData]=useState(null);

    useEffect(()=>{
        loadData();
    },[])

    const loadData=async()=>{
        try{
            let res=await getDoashBoardApi();
            if(res && res.data){
                setData(res.data);
                return;
            }
        }catch(error){
            return;
        }
    }

    return(
        <div className='category_page stt_page'>
            {
                data && data.today &&
                <div className='stt w_24'>
                    <h3>Hôm nay</h3>
                    <div className='stt_item'>
                        <div className='se_title'>Đơn đặt hàng</div>
                        <div className='bold number_im'>{data.today.paidOrders+data.today.unpaidOrders}</div>
                        <div className='sttit_divide'>
                            <div>
                                <div className='se_title'>Đã thanh toán</div>
                                <div className='bold number_im done'>{data.today.paidOrders}</div>
                            </div>
                            <div>
                                <div className='se_title'>Chưa thanh toán</div>
                                <div className='bold number_im not_done'>{data.today.unpaidOrders}</div>
                            </div>
                        </div>
                    </div>
                    <div className='stt_item'>
                        <div className='se_title'>Doanh thu VNĐ</div>
                        <div className='bold number_im revenue'>{FormatMoney(data.today.revenue)}</div>
                    </div>
                    <div className='state_sell'>
                        <div className='ssi'>
                            <h4 className='se_title'>Bán chạy nhất</h4>
                            <div>
                                {data.today.bestSellers.map((product,index)=>(
                                    <div key={'bsl'+index}>{product.foodName}: <span className='bold'>{product.totalSold}</span> lượt</div>
                                ))}
                                
                            </div>
                        </div>
                        <div className='ssi'>
                            <h4 className='se_title'>Bán chậm nhất</h4>
                            <div>
                                {data.today.worstSellers.map((product,index)=>(
                                    <div key={'wsl'+index}>{product.foodName}: <span className='bold'>{product.totalSold}</span> lượt</div>
                                ))}
                            </div>
                        </div>
                        
                    </div>
                </div>
            }
            {
                data && data.thisWeek &&
                <div className='stt w_24'>
                    <h3>Tuần</h3>
                    <div className='stt_item'>
                        <div className='se_title'>Đơn đặt hàng</div>
                        <div className='bold number_im'>{data.thisWeek.paidOrders+data.thisWeek.unpaidOrders}</div>
                        <div className='sttit_divide'>
                            <div>
                                <div className='se_title'>Đã thanh toán</div>
                                <div className='bold number_im done'>{data.thisWeek.paidOrders}</div>
                            </div>
                            <div>
                                <div className='se_title'>Chưa thanh toán</div>
                                <div className='bold number_im not_done'>{data.thisWeek.unpaidOrders}</div>
                            </div>
                        </div>
                    </div>
                    <div className='stt_item'>
                        <div className='se_title'>Doanh thu VNĐ</div>
                        <div className='bold number_im revenue'>{FormatMoney(data.thisWeek.revenue)}</div>
                    </div>
                    <div className='state_sell'>
                        <div className='ssi'>
                            <h4 className='se_title'>Bán chạy nhất</h4>
                            <div>
                                {data.thisWeek.bestSellers.map((product,index)=>(
                                    <div key={'bsl'+index}>{product.foodName}: <span className='bold'>{product.totalSold}</span> lượt</div>
                                ))}
                                
                            </div>
                        </div>
                        <div className='ssi'>
                            <h4 className='se_title'>Bán chậm nhất</h4>
                            <div>
                                {data.thisWeek.worstSellers.map((product,index)=>(
                                    <div key={'wsl'+index}>{product.foodName}: <span className='bold'>{product.totalSold}</span> lượt</div>
                                ))}
                            </div>
                        </div>
                        
                    </div>
                </div>
            }
                
            {
                data && data.thisMonth &&
                <div className='stt w_24'>
                    <h3>Tháng</h3>
                    <div className='stt_item'>
                        <div className='se_title'>Đơn đặt hàng</div>
                        <div className='bold number_im'>{data.thisMonth.paidOrders+data.thisMonth.unpaidOrders}</div>
                        <div className='sttit_divide'>
                            <div>
                                <div className='se_title'>Đã thanh toán</div>
                                <div className='bold number_im done'>{data.thisMonth.paidOrders}</div>
                            </div>
                            <div>
                                <div className='se_title'>Chưa thanh toán</div>
                                <div className='bold number_im not_done'>{data.thisMonth.unpaidOrders}</div>
                            </div>
                        </div>
                    </div>
                    <div className='stt_item'>
                        <div className='se_title'>Doanh thu VNĐ</div>
                        <div className='bold number_im revenue'>{data.thisMonth.revenue}</div>
                    </div>
                    <div className='state_sell'>
                        <div className='ssi'>
                            <h4 className='se_title'>Bán chạy nhất</h4>
                            <div>
                                {data.thisMonth.bestSellers.map((product,index)=>(
                                    <div key={'bsl'+index}>{product.foodName}: <span className='bold'>{product.totalSold}</span> lượt</div>
                                ))}
                                
                            </div>
                        </div>
                        <div className='ssi'>
                            <h4 className='se_title'>Bán chậm nhất</h4>
                            <div>
                                {data.thisMonth.worstSellers.map((product,index)=>(
                                    <div key={'wsl'+index}>{product.foodName}: <span className='bold'>{product.totalSold}</span> lượt</div>
                                ))}
                            </div>
                        </div>
                        
                    </div>
                </div>
            }
            {
                data && data.allTime &&
                <div className='stt w_24'>
                    <h3>Tổng</h3>
                    <div className='stt_item'>
                        <div className='se_title'>Đơn đặt hàng</div>
                        <div className='bold number_im'>{data.allTime.paidOrders+data.allTime.unpaidOrders}</div>
                        <div className='sttit_divide'>
                            <div>
                                <div className='se_title'>Đã thanh toán</div>
                                <div className='bold number_im done'>{data.allTime.paidOrders}</div>
                            </div>
                            <div>
                                <div className='se_title'>Chưa thanh toán</div>
                                <div className='bold number_im not_done'>{data.allTime.unpaidOrders}</div>
                            </div>
                        </div>
                    </div>
                    <div className='stt_item'>
                        <div className='se_title'>Doanh thu VNĐ</div>
                        <div className='bold number_im revenue'>{FormatMoney(data.allTime.revenue)}</div>
                    </div>
                    <div className='state_sell'>
                        <div className='ssi'>
                            <h4 className='se_title'>Bán chạy nhất</h4>
                            <div>
                                {data.allTime.bestSellers.map((product,index)=>(
                                    <div key={'bsl'+index}>{product.foodName}: <span className='bold'>{product.totalSold}</span> lượt</div>
                                ))}
                                
                            </div>
                        </div>
                        <div className='ssi'>
                            <h4 className='se_title'>Bán chậm nhất</h4>
                            <div>
                                {data.allTime.worstSellers.map((product,index)=>(
                                    <div key={'wsl'+index}>{product.foodName}: <span className='bold'>{product.totalSold}</span> lượt</div>
                                ))}
                            </div>
                        </div>
                        
                    </div>
                </div>
            }
        </div>
    );
}
export default StatisticPage;