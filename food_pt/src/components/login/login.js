import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LoginApi } from '../../axios/user_api';
import { setAccessToken } from '../../func/session';
import AuthLayout, { requestError } from './auth_layout';
import { GoogleAuthButton } from './google_auth';

export default function LoginPage() {
    const [identifier, setIdentifier] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [needsVerification, setNeedsVerification] = useState(false);
    const [busy, setBusy] = useState(false);
    const navigate = useNavigate();
    const location = useLocation();

    async function handleLogin(event) {
        event.preventDefault();
        setBusy(true);
        setError('');
        setNeedsVerification(false);
        try {
            const { data } = await LoginApi(identifier.trim(), password);
            if (!data.access_token) {
                setError('Tên tài khoản, email hoặc mật khẩu không đúng.');
                return;
            }
            setAccessToken(data.access_token);
            const from = location.state?.from ?? '/';
            if (data.profile_required) {
                navigate('/complete-profile', { replace: true, state: { from } });
            } else {
                navigate(from, { replace: true });
            }
        } catch (error) {
            setNeedsVerification(error.response?.data?.code === 'email_unverified');
            setError(requestError(error, 'Chưa đăng nhập được. Vui lòng thử lại.'));
        } finally {
            setBusy(false);
        }
    }

    return (
        <AuthLayout title="Đăng nhập">
            <GoogleAuthButton>Tiếp tục với Google</GoogleAuthButton>
            <p className="auth-divider">Hoặc đăng nhập bằng mật khẩu Food PT</p>
            <form onSubmit={handleLogin}>
                <label>
                    Tên tài khoản hoặc email
                    <input name="username" autoComplete="username" required maxLength={254}
                        value={identifier} onChange={(event) => setIdentifier(event.target.value)} />
                </label>
                <label>
                    Mật khẩu
                    <input type="password" name="password" autoComplete="current-password" required
                        value={password} onChange={(event) => setPassword(event.target.value)} />
                </label>
                {error && <p className="auth-error" role="alert">{error}</p>}
                <button className="auth-submit" disabled={busy}>{busy ? 'Đang đăng nhập…' : 'Đăng nhập'}</button>
            </form>
            <div className="auth-links">
                <p>Chưa có tài khoản? <Link to="/register">Đăng ký</Link></p>
                {needsVerification && <Link to="/resend-verification" state={{ email: identifier.trim() }}>Gửi lại liên kết xác minh</Link>}
            </div>
        </AuthLayout>
    );
}
