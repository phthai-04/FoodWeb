import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import LoginPage from './pages/loginPage';
import MainComponent, { RequirePermission } from './components/mainComponent';
import StatisticPage from './pages/statisticPage';
import OrderPage from './pages/orderPage';
import CategoryPage from './pages/categoryPage';
import ProductPage from './pages/productPage';
import IngredientPage from './pages/ingredients';
import { CustomerPage, ReviewPage, StaffPage } from './pages/people';
import { ReportPage, SettingsPage } from './pages/operations';
import './App.css';

const sections = [
    ['orders', 'orders', OrderPage],
    ['categories', 'catalog', CategoryPage],
    ['products', 'catalog', ProductPage],
    ['ingredients', 'catalog', IngredientPage],
    ['customers', 'customers', CustomerPage],
    ['reviews', 'reviews', ReviewPage],
    ['reports', 'reports', ReportPage],
    ['settings', 'settings', SettingsPage],
    ['staff', 'staff', StaffPage],
];

export default function App() {
    return <BrowserRouter><Routes>
        <Route path="/" element={<LoginPage />} />
        <Route path="/admin" element={<MainComponent />}>
            <Route index element={<StatisticPage />} />
            {sections.map(([path, permission, Page]) => (
                <Route key={path} path={path} element={<RequirePermission permission={permission}><Page /></RequirePermission>} />
            ))}
        </Route>
        <Route path="*" element={<Navigate to="/admin" replace />} />
    </Routes></BrowserRouter>;
}
