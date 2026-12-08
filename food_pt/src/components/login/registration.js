import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { completeProfileApi, registerApi, resendRegistrationApi, verifyRegistrationApi } from '../../axios/user_api';
import { setAccessToken, useAccessToken } from '../../func/session';
import AuthLayout, { requestError } from './auth_layout';
import { GoogleAuthButton } from './google_auth';

const gmailDomain = '@gmail.com';
const gmailName = (value) => value.trim().replace(/@gmail\.com$/i, '');
const registrationEmail = (value) => value.includes('@') ? value.trim() : value.trim() + gmailDomain;

export function RegisterPage() {
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [fieldErrors, setFieldErrors] = useState({});
    const [submittedEmail, setSubmittedEmail] = useState('');
    const [message, setMessage] = useState('');
    const [resendEmail, setResendEmail] = useState('');

    async function register(event) {
        event.preventDefault();
        const form = Object.fromEntries(new FormData(event.currentTarget));
        form.email = registrationEmail(form.email);
        setError('');
        setFieldErrors({});
        setResendEmail('');
        if (form.password !== form.password_confirmation) {
            setError('Hai mật khẩu chưa khớp.');
            return;
        }

        setBusy(true);
        try {
            const { data } = await registerApi(form);
            setMessage(data.message);
            setSubmittedEmail(form.email);
        } catch (error) {
            const errors = error.response?.data?.errors;
            if (errors?.email || errors?.number) {
                setFieldErrors({ email: errors.email?.[0], number: errors.number?.[0] });
            } else {
                setError(requestError(error, 'Chưa đăng ký được. Vui lòng thử lại.'));
            }
            if (error.response?.status === 503 || errors?.email?.[0] === 'Địa chỉ email này đã được đăng ký.') {
                setResendEmail(form.email);
            }
        } finally {
            setBusy(false);
        }
    }

    if (submittedEmail) {
        return (
            <AuthLayout title="Xác minh email" description={message}>
                <div className="auth-links">
                    <Link to="/resend-verification" state={{ email: submittedEmail }}>Gửi lại liên kết</Link>
                    <Link to="/login">Về trang đăng nhập</Link>
                </div>
            </AuthLayout>
        );
    }

    return (
        <AuthLayout title="Tạo tài khoản">
            <GoogleAuthButton>Tiếp tục với Google</GoogleAuthButton>
            <p className="auth-divider">Hoặc đăng ký bằng email và mật khẩu Food PT</p>
            <form onSubmit={register} onChange={(event) => {
                const field = event.target.name;
                if (field === 'email') setResendEmail('');
                if (field === 'email' || field === 'number') {
                    setFieldErrors((current) => current[field] ? { ...current, [field]: undefined } : current);
                }
            }}>
                <label>Tên hiển thị <input name="name" autoComplete="name" required maxLength={100} /></label>
                <EmailField error={fieldErrors.email} />
                <DeliveryFields numberError={fieldErrors.number} />
                <label>Mật khẩu <input type="password" name="password" autoComplete="new-password"
                    minLength={8} maxLength={72} required aria-describedby="registration-password-hint" /></label>
                <small id="registration-password-hint">Ít nhất 8 ký tự.</small>
                <label>Nhập lại mật khẩu <input type="password" name="password_confirmation" autoComplete="new-password"
                    minLength={8} maxLength={72} required /></label>
                {error && <p className="auth-error" role="alert">{error}</p>}
                {resendEmail && <Link to="/resend-verification" state={{ email: resendEmail }}>Gửi lại liên kết xác minh</Link>}
                <button className="auth-submit" disabled={busy}>{busy ? 'Đang gửi…' : 'Tạo tài khoản'}</button>
            </form>
            <div className="auth-links"><p>Đã có tài khoản? <Link to="/login">Đăng nhập</Link></p></div>
        </AuthLayout>
    );
}

export function ResendVerificationPage() {
    const { state } = useLocation();
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');

    async function resend(event) {
        event.preventDefault();
        const email = registrationEmail(new FormData(event.currentTarget).get('email'));
        setBusy(true);
        setError('');
        setMessage('');
        try {
            const { data } = await resendRegistrationApi(email);
            setMessage(data.message);
        } catch (error) {
            setError(requestError(error, 'Chưa gửi lại được email. Vui lòng thử lại.'));
        } finally {
            setBusy(false);
        }
    }

    return (
        <AuthLayout title="Gửi lại liên kết xác minh">
            <form onSubmit={resend}>
                <EmailField defaultValue={state?.email} />
                {error && <p className="auth-error" role="alert">{error}</p>}
                {message && <p className="auth-status" role="status">{message}</p>}
                <button className="auth-submit" disabled={busy}>{busy ? 'Đang gửi…' : 'Gửi lại liên kết'}</button>
            </form>
            <div className="auth-links"><Link to="/login">Về trang đăng nhập</Link></div>
        </AuthLayout>
    );
}

export function VerifyRegistrationPage() {
    const { search } = useLocation();
    const navigate = useNavigate();
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const params = new URLSearchParams(search);
    const hasLink = ['id', 'hash', 'expires', 'signature'].every((key) => params.has(key));

    async function verify(event) {
        event.preventDefault();
        const password = new FormData(event.currentTarget).get('password');
        setBusy(true);
        setError('');
        try {
            const { data } = await verifyRegistrationApi(search, password);
            setAccessToken(data.access_token);
            navigate(data.profile_required ? '/complete-profile' : '/', { replace: true });
        } catch (error) {
            setError(error.response?.status === 403
                ? 'Liên kết xác minh đã hết hạn hoặc không hợp lệ. Hãy yêu cầu gửi lại.'
                : requestError(error, 'Chưa xác minh được email. Vui lòng thử lại.'));
        } finally {
            setBusy(false);
        }
    }

    return (
        <AuthLayout title="Xác minh email" description={hasLink ? 'Nhập mật khẩu đã dùng khi đăng ký để xác nhận tài khoản.' : undefined}>
            {hasLink ? (
                <form onSubmit={verify}>
                    <label>Mật khẩu <input name="password" type="password" autoComplete="current-password" required /></label>
                    {error && <p className="auth-error" role="alert">{error}</p>}
                    <button className="auth-submit" disabled={busy}>{busy ? 'Đang xác minh…' : 'Xác minh tài khoản'}</button>
                </form>
            ) : <p className="auth-error" role="alert">Liên kết xác minh bị thiếu thông tin.</p>}
            <div className="auth-links">
                <Link to="/resend-verification">Gửi lại liên kết</Link>
                <Link to="/login">Về trang đăng nhập</Link>
            </div>
        </AuthLayout>
    );
}

export function CompleteProfilePage({ onComplete }) {
    const token = useAccessToken();
    const location = useLocation();
    const navigate = useNavigate();
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');

    async function saveProfile(event) {
        event.preventDefault();
        const form = Object.fromEntries(new FormData(event.currentTarget));
        setBusy(true);
        setError('');
        try {
            await completeProfileApi(form);
            onComplete();
            navigate(location.state?.from ?? '/', { replace: true });
        } catch (error) {
            if (error.response?.status === 401) {
                setAccessToken(null);
                return;
            }
            setError(requestError(error, 'Chưa lưu được thông tin giao hàng. Vui lòng thử lại.'));
        } finally {
            setBusy(false);
        }
    }

    if (!token) return <Navigate to="/login" replace />;

    return (
        <AuthLayout title="Thông tin giao hàng" description="Thêm số điện thoại và địa chỉ để Food PT có thể giao đơn của bạn.">
            <form onSubmit={saveProfile}>
                <DeliveryFields />
                {error && <p className="auth-error" role="alert">{error}</p>}
                <button className="auth-submit" disabled={busy}>{busy ? 'Đang lưu…' : 'Lưu và tiếp tục'}</button>
            </form>
        </AuthLayout>
    );
}

function DeliveryFields({ numberError } = {}) {
    return (
        <>
            <label>Số điện thoại liên lạc <input type="tel" name="number" autoComplete="tel"
                placeholder="Nhập số điện thoại" required maxLength={30} aria-invalid={Boolean(numberError)}
                aria-describedby={numberError ? 'delivery-number-error' : undefined} /></label>
            {numberError && <p className="auth-error" id="delivery-number-error" role="alert">{numberError}</p>}
            <label>Địa chỉ giao hàng <textarea name="address" autoComplete="street-address"
                placeholder="Số nhà, tên đường, phường/xã, tỉnh/thành phố" required rows={3} maxLength={255} /></label>
        </>
    );
}

function EmailField({ defaultValue, error }) {
    const [email, setEmail] = useState(() => gmailName(defaultValue ?? ''));
    const showGmailDomain = !email.includes('@');
    return (
        <>
            <label>
                Địa chỉ email
                <span className={showGmailDomain ? 'auth-gmail-field' : undefined}>
                    <input name="email" type="text" inputMode="email" autoComplete="email" autoCapitalize="none" spellCheck={false}
                        required maxLength={254} pattern="[^\s@]+(@[^\s@]+)?"
                        title="Nhập tên Gmail hoặc địa chỉ email đầy đủ"
                        placeholder="Tên Gmail hoặc email đầy đủ" value={email} onChange={(event) => setEmail(gmailName(event.target.value))}
                        aria-invalid={Boolean(error)} aria-describedby={error ? 'registration-email-error' : undefined} />
                    {showGmailDomain && <span className="auth-gmail-domain" aria-hidden="true">{gmailDomain}</span>}
                </span>
            </label>
            {error && <p className="auth-error" id="registration-email-error" role="alert">{error}</p>}
        </>
    );
}
