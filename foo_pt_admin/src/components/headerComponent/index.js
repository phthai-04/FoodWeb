import './index.css';
import Logo from '../../assets/images/logo.png';
import { useNavigate } from 'react-router-dom';
import { logoutAdminApi } from '../../axios/admin_api';

const HeaderComponent=()=>{
    const navigate=useNavigate();
    const handleLogout=()=>{
        logoutAdminApi().catch(() => {});
        localStorage.removeItem('logined');
        navigate('/', { replace: true });
    }
    return(
        <div className='header'>
            <div className='header_left'>
                <img src={Logo} alt='logo_img'/>
                <span className='food'>Food</span>
                <span className='pt'>pt</span>
            </div>
            <div className='header_middle'>
                <span>Trang quản lý</span>
            </div>
            <div className='header_right'>
                <span onClick={()=>handleLogout()}>Logout</span>
            </div>
        </div>
    );
}
export default HeaderComponent;
