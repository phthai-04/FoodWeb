import { Routes, Route } from 'react-router-dom';
import './App.css';
import Footer from './components/footer/footer';
import Header from './components/header/header';
import HomePage from './components/body/home/home';
import AboutPage from './components/body/about/about';
import CartPage from './components/body/cart/cart';
import LoginPage from './components/login/login';
import ProductDetailPage from './components/body/product_detail/product_detail';
import { getCoordinates, getDistance } from './axios/distance_api';
function App() {
  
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
    <Header/>
    <Routes>
      <Route path='/' element={<HomePage/>}/>
      <Route path='/about' element={<AboutPage/>}/>
      <Route path='/cart' element={<CartPage/>}/>
      <Route path='/login' element={<LoginPage/>}/>
      <Route path='/products/:id' element={<ProductDetailPage/>}/>
    </Routes>
    <Footer/>
    </>
  );
}

export default App;
