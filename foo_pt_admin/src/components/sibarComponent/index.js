import './index.css';
import { FaCircleDollarToSlot } from "react-icons/fa6";
import { FaClipboardList } from "react-icons/fa";
import { MdCategory } from "react-icons/md";
import { IoFastFoodSharp } from "react-icons/io5";
import { Link } from 'react-router-dom';
const SibarComponent=()=>{
    return(
        <div className='sibar'>
            <ul className='sibar_list'>
                <li><Link to={'/admin'}><FaCircleDollarToSlot/>Thống kê</Link></li>
                <li><Link to={'/admin/orders'}><FaClipboardList/>Danh sách đơn hàng</Link></li>
                <li><Link to={'/admin/categories'}><MdCategory/>Danh mục sản phẩm</Link></li>
                <li><Link to={'/admin/products'}><IoFastFoodSharp/>Sản phẩm</Link></li>
            </ul>
        </div>
    );
}
export default SibarComponent;