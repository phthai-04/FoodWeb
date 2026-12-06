import { BrowserRouter, Routes,Route } from 'react-router-dom';
import './App.css';
import LoginPage from './pages/loginPage';
import MainComponent from './components/mainComponent';
import StatisticPage from './pages/statisticPage';
import OrderPage from './pages/orderPage';
import CategoryPage from './pages/categoryPage';
import ProductPage from './pages/productPage';

function App() {
  return (
    <div className="App">
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LoginPage />}></Route>
          <Route path="/admin" element={<MainComponent />}>
            <Route index element={<StatisticPage />} />
            <Route path="orders" element={<OrderPage />} />
            <Route path="categories" element={<CategoryPage />} />
            <Route path="products" element={<ProductPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </div>
  );
}

export default App;
