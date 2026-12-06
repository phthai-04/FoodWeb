import { Outlet } from 'react-router-dom';
import SibarComponent from '../sibarComponent';
import './index.css';
import HeaderComponent from '../headerComponent';
import { useEffect } from 'react';
import { jwtDecode } from 'jwt-decode';
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { fetchCategories } from '../../redux/categorySlice';

const MainComponent=()=>{

    const dispatch=useDispatch();
    const navigate=useNavigate();
     useEffect(()=>{
        const loginedInfo=localStorage.getItem('logined');
        if(loginedInfo){
            const loginedInfoDecode=jwtDecode(JSON.parse(loginedInfo).token);
            if(loginedInfoDecode.role !=='Admin'){
                navigate('/');
            }else{
                dispatch(fetchCategories());
            }
        }else{
            navigate('/');
        }
    },[navigate])
    return(
        <>
            <HeaderComponent/>
            <div className='bodyer'>
                    <SibarComponent />
                    <Outlet />
            </div>
        </>
    );
}
export default MainComponent;
