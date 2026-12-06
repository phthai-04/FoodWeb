import { useState } from 'react';
import './login.css';
import { LoginApi } from '../../axios/user_api';
import {useNavigate} from 'react-router-dom';

const LoginPage=()=>{

    const [username,setUsername]=useState('');
    const [password,setPassword]=useState('');
    const [showMessage,setShowMessage]=useState(false);
    const navigate=useNavigate();
    const handleLogin= async()=>{
        if(username && password){
            let res=await LoginApi(username,password);
            if(res && res.data.state===200){
                localStorage.setItem('access_token',res.data.access_token);
                localStorage.setItem('username',res.data.username);
                setShowMessage(false);
                navigate('/');
            }else{
                setShowMessage(true);
            }
        }
    }



    return(
        <div className='login_box'>
            <div className='login_box_inside'>
                <h3>Login</h3>
                <form method='post'>
                    <div className='div_label_input'>
                        <label>Tên tài khoản</label>
                        <input type='text' id='input_username' value={username} onChange={(event)=>setUsername(event.target.value)} required/>
                    </div>
                    <div className='div_label_input'>
                        <label>Mật khẩu</label>
                        <input type='text' id='input_password' value={password} onChange={(event)=>setPassword(event.target.value)} required/>
                    </div>
                    <span className='btn_login' onClick={()=>handleLogin()}>LOGIN</span>
                </form>
                <p className={`mess ${showMessage?'':'none'}`}>Tên tài khoản hoặc mật khẩu không đúng</p>
            </div>
        </div>
    );
}

export default LoginPage;