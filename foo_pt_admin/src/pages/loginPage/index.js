import { useState } from 'react';
import { FiArrowRight, FiEye, FiEyeOff } from 'react-icons/fi';
import { useNavigate } from 'react-router-dom';
import logo from '../../assets/images/logo.png';
import { loginApi } from '../../axios/admin_api';
import { Message, useAction } from '../../components/adminUi';

export default function LoginPage() {
    const [visible, setVisible] = useState(false);
    const action = useAction();
    const navigate = useNavigate();

    async function login(event) {
        event.preventDefault();
        const { email, password } = Object.fromEntries(new FormData(event.currentTarget));
        await action.run(async () => {
            const { data } = await loginApi(email.trim(), password);
            localStorage.setItem('logined', JSON.stringify({ token: data.token }));
            navigate('/admin', { replace: true });
        });
    }

    return <main className="admin-login">
        <section className="admin-login-card">
            <div className="admin-login-logo"><img src={logo} alt="" /><span>Food PT</span></div>
            <h1>Đăng nhập quản trị</h1>
            <form onSubmit={login} className="admin-form">
                <label>Email <input name="email" type="email" autoComplete="username" required /></label>
                <label>Mật khẩu
                    <span className="admin-password"><input name="password" type={visible ? 'text' : 'password'} autoComplete="current-password" required />
                    <button type="button" className="admin-icon-button" aria-label={visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                        onClick={() => setVisible(!visible)}>{visible ? <FiEyeOff /> : <FiEye />}</button></span>
                </label>
                <Message error={action.error} />
                <button className="admin-primary" disabled={action.busy}>{action.busy ? 'Đang đăng nhập…' : 'Đăng nhập'} <FiArrowRight /></button>
            </form>
        </section>
    </main>;
}
