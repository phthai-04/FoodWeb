import './footer.css';
import Logo from '../../assets/images/logo.png';
import { FiPhone } from "react-icons/fi";
import { LuMapPin } from "react-icons/lu";
import { MdOutlineMailOutline } from "react-icons/md";
import { SlSocialFacebook } from "react-icons/sl";

const Footer=()=>{
    return(
        <>
        <div className="footer">
            {/* logo */}
            <div className='footer_logo'>
                <div className='div_logo'>
                    <img src={Logo} alt='logo'/>
                    <span className='name'>
                        <span className='pt'>pt</span>
                        <span className='food'>Food</span>
                    </span>
                </div>
                <p className='slogan'>Đói hãy tìm tới, chúng tôi có cả thể giới!</p>
            </div>
            <div className='center_line'></div>
            {/* contact */}
            <div className='footer_contact'>
                <p className='ft_ct_item'><span className='item_icon'><FiPhone/></span><span>0359846960</span></p>
                <p className='ft_ct_item'><span className='item_icon'><LuMapPin/></span><span>123, Nguyễn Văn Cừ, Ninh Kiều, Cần Thơ</span></p>
                <p className='ft_ct_item'><span className='item_icon'><MdOutlineMailOutline/></span><span>foodpt@gmail.com</span></p>
                <p className='ft_ct_item'><span className='item_icon'><SlSocialFacebook/></span><span>foodpt.facebook.com</span></p>
            </div>
        </div>
        </>
    );
}
export default Footer;