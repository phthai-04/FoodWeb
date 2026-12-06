import './index.css';
import Logo from '../../assets/images/logo.png';
import { useState } from 'react';
import { FaRegEye } from "react-icons/fa";
import { FaRegEyeSlash } from "react-icons/fa";
import { loginApi } from '../../axios/admin_api';
import { useNavigate } from 'react-router-dom';
import { jwtDecode } from 'jwt-decode';
const LoginPage = () => {
    // string adminEmail = "admin@example.com";
    // string adminPassword = "Admin@123";
    const [showPassword, setShowPassword] = useState(false);
    const [email,setEmail]=useState('');
    const [password,setPassWord]=useState('');
    const [messErr,setMessErr]=useState('');
    const navigate = useNavigate();
    const handleLogin= async()=>{
        if(email && email.trim() && password && password.trim()){
            try{
                let resLogin=await loginApi(email,password);
                if(resLogin && resLogin.data){
                    const decodeToken=jwtDecode(resLogin.data.token);
                        console.log('haha');

                    if(decodeToken.role && decodeToken.role==='Admin'){
                        localStorage.setItem('logined',JSON.stringify(resLogin.data));
                        navigate('/admin');
                    }
                }
                
            }catch (error) {
                if (error.response) {
                    setMessErr(error.response.data);
                } else if (error.request) {
                    setMessErr("Không nhận được phản hồi từ server:");
                } else {
                    setMessErr("Lỗi không xác định:");
                }
            }
        }

    }
    return (
        <div className='login_page'>
            <div className='login_box'>
                <div className='lb_top'>
                    <img src={Logo} alt='logo_img' />
                    <span>LOGIN</span>
                </div>
                <div className='lb_bottom'>
                    <input 
                        type='text' 
                        placeholder='Email của bạn...' 
                        value={email}
                        onChange={(event)=>setEmail(event.target.value)}
                    />
                    <div className='div_input_password'>
                        <input
                            type={showPassword ? 'text' : 'password'}
                            placeholder='Mật khẩu...'
                            value={password}
                            onChange={(event)=>setPassWord(event.target.value)}
                        />
                        <span className='toggle_icon' onClick={() => setShowPassword(!showPassword)}>
                            {showPassword ? <FaRegEyeSlash /> : <FaRegEye />}
                        </span>
                    </div>
                    <div className='div_btn_login'>
                        <span className='btn_span' onClick={()=>handleLogin()}>Login now!</span>
                    </div>
                    {
                        messErr && <p className='mess'>{messErr}</p>
                    }
                </div>
            </div>
        </div>
    );
};

export default LoginPage;
