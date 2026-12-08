import { useEffect, useRef, useState } from 'react';
import { FcGoogle } from 'react-icons/fc';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { exchangeGoogleGrantApi, googleRedirectUrl } from '../../axios/user_api';
import { setAccessToken } from '../../func/session';
import AuthLayout, { requestError } from './auth_layout';

const verifierKey = 'foodpt:google-verifier';
const errorMessages = {
    not_configured: 'Đăng ký Google chưa được cấu hình cho môi trường này.',
    invalid_request: 'Phiên Google đã hết hạn hoặc không hợp lệ. Vui lòng thử lại.',
    cancelled: 'Bạn đã hủy đăng nhập Google.',
    google_unavailable: 'Chưa kết nối được với Google. Vui lòng thử lại.',
    email_unverified: 'Google chưa xác nhận được email của tài khoản này.',
    existing_account: 'Email này đã có tài khoản Food PT. Vui lòng đăng nhập bằng mật khẩu Food PT.',
};
const toHex = (bytes) => Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');

export function GoogleAuthButton({ children }) {
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');

    async function openGoogle() {
        setBusy(true);
        setError('');
        try {
            const verifier = toHex(window.crypto.getRandomValues(new Uint8Array(32)));
            const digest = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
            sessionStorage.setItem(verifierKey, verifier);
            window.location.assign(googleRedirectUrl(toHex(new Uint8Array(digest))));
        } catch {
            setError('Chưa mở được Google. Hãy dùng localhost hoặc kết nối HTTPS rồi thử lại.');
            setBusy(false);
        }
    }

    return (
        <>
            <button type="button" className="auth-google" onClick={openGoogle} disabled={busy}>
                <FcGoogle aria-hidden="true" />
                {busy ? 'Đang mở Google…' : children}
            </button>
            {error && <p className="auth-error" role="alert">{error}</p>}
        </>
    );
}

export function GoogleCallbackPage() {
    const { hash } = useLocation();
    const navigate = useNavigate();
    const submitted = useRef(false);
    const [error, setError] = useState('');

    useEffect(() => {
        if (submitted.current) return;
        submitted.current = true;
        const params = new URLSearchParams(hash.slice(1));
        const grant = params.get('grant');
        const problem = params.get('error');
        const verifier = sessionStorage.getItem(verifierKey);
        sessionStorage.removeItem(verifierKey);
        window.history.replaceState(window.history.state, '', window.location.pathname);

        if (problem || !grant || !verifier) {
            setError(errorMessages[problem] ?? errorMessages.invalid_request);
            return;
        }

        exchangeGoogleGrantApi(grant, verifier).then(({ data }) => {
            setAccessToken(data.access_token);
            navigate(data.profile_required ? '/complete-profile' : '/', { replace: true });
        }).catch((requestFailure) => {
            setError(requestError(requestFailure, 'Chưa hoàn tất được đăng nhập Google. Vui lòng thử lại.'));
        });
    }, [hash, navigate]);

    return (
        <AuthLayout title={error ? 'Đăng nhập Google chưa hoàn tất' : 'Đang xác nhận tài khoản Google…'}>
            {error && <>
                <p className="auth-error" role="alert">{error}</p>
                <div className="auth-links">
                    <Link to="/register">Thử lại với Google</Link>
                    <Link to="/login">Về trang đăng nhập</Link>
                </div>
            </>}
        </AuthLayout>
    );
}
