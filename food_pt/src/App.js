import { Routes, Route } from 'react-router-dom';
import { useState } from 'react';
import './App.css';
import Footer from './components/footer/footer';
import Header from './components/header/header';
import HomePage from './components/body/home/home';
import AboutPage from './components/body/about/about';
import CartPage from './components/body/cart/cart';
import LoginPage from './components/login/login';
import { CompleteProfilePage, RegisterPage, ResendVerificationPage, VerifyRegistrationPage } from './components/login/registration';
import { GoogleCallbackPage } from './components/login/google_auth';
import ProductDetailPage from './components/body/product_detail/product_detail';
import { getCoordinates, getDistance } from './axios/distance_api';
function App() {
  const [profileRevision, setProfileRevision] = useState(0);
  
  // const handleGeocode = async () => {
  //   const result = await getCoordinates("Lê Văn Sỹ, Phường Phú Nhuận, Thành phố Hồ Chí Minh, Gia Định, 72215, Việt Nam");
  //   console.log(result.data[0]);
  // };
  // const handleDistance = async () => {
  //   const result = await getDistance('10.034830,105.768510','10.029940,105.770843');
  //   const distance= parseFloat((result.data.paths[0].distance/1000).toFixed(1));
  //   console.log( distance);
  // };
  // handleDistance();
  return (
    <>
    <Header profileRevision={profileRevision}/>
    <Routes>
      <Route path='/' element={<HomePage/>}/>
      <Route path='/about' element={<AboutPage/>}/>
      <Route path='/cart' element={<CartPage/>}/>
      <Route path='/login' element={<LoginPage/>}/>
      <Route path='/register' element={<RegisterPage/>}/>
      <Route path='/auth/google' element={<GoogleCallbackPage/>}/>
      <Route path='/resend-verification' element={<ResendVerificationPage/>}/>
      <Route path='/verify-email' element={<VerifyRegistrationPage/>}/>
      <Route path='/complete-profile' element={<CompleteProfilePage onComplete={() => setProfileRevision((revision) => revision + 1)} />}/>
      <Route path='/products/:id' element={<ProductDetailPage/>}/>
    </Routes>
    <Footer/>
    </>
  );
}

export default App;
