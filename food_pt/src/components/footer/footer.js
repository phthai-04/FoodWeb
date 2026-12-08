import { useEffect, useState } from 'react';
import { FiArrowRight, FiArrowUp, FiClock, FiMail, FiMapPin, FiPhone } from 'react-icons/fi';
import { Link } from 'react-router-dom';
import logo from '../../assets/images/logo.png';
import { getStoreSettingsApi } from '../../axios/user_api';
import './footer.css';

export default function Footer() {
    const [contact, setContact] = useState(null);
    useEffect(() => {
        const controller = new AbortController();
        getStoreSettingsApi(controller.signal).then(({ data }) => {
            if (!controller.signal.aborted) setContact(data);
        }).catch(() => {});
        return () => controller.abort();
    }, []);
    return (
        <footer className="site-footer">
            <div className="site-footer-inner">
                <div className="site-footer-content">
                    <div className="site-footer-intro">
                        <Link to="/" className="site-footer-brand">
                            <img src={logo} width="46" height="46" loading="lazy" alt="" />
                            <span>Food PT</span>
                        </Link>
                        <p>Chọn món yêu thích và đặt giao tận nơi.</p>
                    </div>

                    <nav className="site-footer-nav" aria-labelledby="footer-nav-title">
                        <h2 id="footer-nav-title">Điều hướng</h2>
                        <ul>
                            <li><Link to="/#thuc-don">Thực đơn <FiArrowRight aria-hidden="true" /></Link></li>
                            <li><Link to="/cart">Giỏ hàng và đơn đã đặt</Link></li>
                            <li><Link to="/login">Tài khoản</Link></li>
                        </ul>
                    </nav>

                    {contact && <section className="site-footer-contact" aria-labelledby="footer-contact-title">
                        <h2 id="footer-contact-title">Liên hệ</h2>
                        <address>
                            <ul>
                                <li><FiPhone aria-hidden="true" /><a href={`tel:${contact.contact_phone}`}>{contact.contact_phone}</a></li>
                                <li><FiMail aria-hidden="true" /><a href={`mailto:${contact.contact_email}`}>{contact.contact_email}</a></li>
                                <li><FiMapPin aria-hidden="true" /><span>{contact.contact_address}</span></li>
                                {contact.opening_hours && <li><FiClock aria-hidden="true" /><span>{contact.opening_hours}</span></li>}
                            </ul>
                        </address>
                    </section>}
                </div>

                <div className="site-footer-bottom">
                    <small>© {new Date().getFullYear()} Food PT</small>
                    <button type="button" onClick={() => window.scrollTo({ top: 0 })}>
                        Về đầu trang <FiArrowUp aria-hidden="true" />
                    </button>
                </div>
            </div>
        </footer>
    );
}
