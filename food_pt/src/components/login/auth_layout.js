import './login.css';

export default function AuthLayout({ title, description, children }) {
    return (
        <main className="auth-page">
            <section className="auth-card" aria-labelledby="auth-title">
                <h1 id="auth-title">{title}</h1>
                {description && <p className="auth-description">{description}</p>}
                {children}
            </section>
        </main>
    );
}

export function requestError(error, fallback) {
    const response = error.response;
    if (response?.status === 429) return 'Bạn đã thử nhiều lần. Vui lòng đợi một phút rồi thử lại.';
    const [firstError] = Object.values(response?.data?.errors ?? {});
    return firstError?.[0] ?? response?.data?.message ?? fallback;
}
