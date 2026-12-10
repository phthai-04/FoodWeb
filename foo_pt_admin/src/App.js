import { BrowserRouter, Navigate, Route, Routes, useLocation, useOutletContext } from 'react-router-dom';
import LoginPage from './pages/loginPage';
import MainComponent, { RequirePermission, stationPaths } from './components/mainComponent';
import StatisticPage from './pages/statisticPage';
import OrderPage from './pages/orderPage';
import CategoryPage from './pages/categoryPage';
import ProductPage from './pages/productPage';
import IngredientPage from './pages/ingredients';
import { CustomerPage, ReviewPage, StaffPage } from './pages/people';
import { SettingsPage } from './pages/operations';
import { DeliveryPage, KitchenPage } from './pages/fulfillment';
import './App.css';

const sections = [
    ['orders', 'orders', OrderPage],
    ['categories', 'catalog', CategoryPage],
    ['products', 'catalog', ProductPage],
    ['ingredients', 'catalog', IngredientPage],
    ['customers', 'customers', CustomerPage],
    ['reviews', 'reviews', ReviewPage],
    ['settings', 'settings', SettingsPage],
    ['staff', 'staff', StaffPage],
    ['kitchen', 'kitchen', KitchenPage],
    ['delivery', 'delivery', DeliveryPage],
];

function AdminHome() {
    const admin = useOutletContext();
    const station = stationPaths[admin.role];
    return station ? <Navigate to={station} replace /> : <StatisticPage />;
}

function ReportsRedirect() {
    const { search } = useLocation();
    return <Navigate to={{ pathname: '/admin', search }} replace />;
}

export default function App() {
    return <BrowserRouter><Routes>
        <Route path="/" element={<LoginPage />} />
        <Route path="/admin" element={<MainComponent />}>
            <Route index element={<AdminHome />} />
            <Route path="reports" element={<ReportsRedirect />} />
            {sections.map(([path, permission, Page]) => (
                <Route key={path} path={path} element={<RequirePermission permission={permission}><Page /></RequirePermission>} />
            ))}
        </Route>
        <Route path="*" element={<Navigate to="/admin" replace />} />
    </Routes></BrowserRouter>;
}
