<p align="center"><a href="https://laravel.com" target="_blank"><img src="https://raw.githubusercontent.com/laravel/art/master/logo-lockup/5%20SVG/2%20CMYK/1%20Full%20Color/laravel-logolockup-cmyk-red.svg" width="400" alt="Laravel Logo"></a></p>

<p align="center">
<a href="https://github.com/laravel/framework/actions"><img src="https://github.com/laravel/framework/workflows/tests/badge.svg" alt="Build Status"></a>
<a href="https://packagist.org/packages/laravel/framework"><img src="https://img.shields.io/packagist/dt/laravel/framework" alt="Total Downloads"></a>
<a href="https://packagist.org/packages/laravel/framework"><img src="https://img.shields.io/packagist/v/laravel/framework" alt="Latest Stable Version"></a>
<a href="https://packagist.org/packages/laravel/framework"><img src="https://img.shields.io/packagist/l/laravel/framework" alt="License"></a>
</p>

## Đăng ký và đăng nhập bằng Google

1. Tạo OAuth client loại **Web application** trong Google Cloud. Thêm `http://127.0.0.1:8000/auth/google/callback` vào **Authorized redirect URIs** khi phát triển local. Nếu ứng dụng Google đang ở chế độ thử nghiệm, thêm tài khoản dùng thử vào danh sách test users. [Hướng dẫn OAuth của Google](https://developers.google.com/identity/openid-connect/openid-connect)
2. Điền `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI` và `FRONTEND_URL` trong `.env` của Laravel. Giá trị mặc định của `FRONTEND_URL` là `http://localhost:3000`. Callback trong `.env` phải khớp chính xác với callback đã khai báo ở Google Cloud.
3. Chạy `php artisan migrate` và `php artisan config:clear`. Mở trang Đăng ký và chọn **Tiếp tục với Google**. Sau lần đăng ký đầu tiên, nhập số điện thoại và địa chỉ giao hàng.

Khi triển khai, phục vụ ứng dụng React tại đường dẫn `/auth/google` bằng SPA fallback. Dùng HTTPS cho frontend và callback, đồng thời cấu hình kho session và cache dùng chung nếu Laravel có nhiều máy chủ.

## Đăng ký bằng biểu mẫu email

Trang Đăng ký nhận tên, email, số điện thoại, địa chỉ và mật khẩu Food PT. Người dùng có thể nhập tên Gmail hoặc địa chỉ đầy đủ như `tenban@student.ctuet.edu.vn`. Liên kết xác minh email có hiệu lực 1 giờ. Khi chạy với `MAIL_MAILER=log`, liên kết nằm trong log Laravel ở `storage/logs`. Để gửi thư thật, cấu hình dịch vụ SMTP qua các biến `MAIL_*` trong `.env` rồi chạy `php artisan config:clear`.

## About Laravel

Laravel is a web application framework with expressive, elegant syntax. We believe development must be an enjoyable and creative experience to be truly fulfilling. Laravel takes the pain out of development by easing common tasks used in many web projects, such as:

- [Simple, fast routing engine](https://laravel.com/docs/routing).
- [Powerful dependency injection container](https://laravel.com/docs/container).
- Multiple back-ends for [session](https://laravel.com/docs/session) and [cache](https://laravel.com/docs/cache) storage.
- Expressive, intuitive [database ORM](https://laravel.com/docs/eloquent).
- Database agnostic [schema migrations](https://laravel.com/docs/migrations).
- [Robust background job processing](https://laravel.com/docs/queues).
- [Real-time event broadcasting](https://laravel.com/docs/broadcasting).

Laravel is accessible, powerful, and provides tools required for large, robust applications.

## Learning Laravel

Laravel has the most extensive and thorough [documentation](https://laravel.com/docs) and video tutorial library of all modern web application frameworks, making it a breeze to get started with the framework.

You may also try the [Laravel Bootcamp](https://bootcamp.laravel.com), where you will be guided through building a modern Laravel application from scratch.

If you don't feel like reading, [Laracasts](https://laracasts.com) can help. Laracasts contains thousands of video tutorials on a range of topics including Laravel, modern PHP, unit testing, and JavaScript. Boost your skills by digging into our comprehensive video library.

## Laravel Sponsors

We would like to extend our thanks to the following sponsors for funding Laravel development. If you are interested in becoming a sponsor, please visit the [Laravel Partners program](https://partners.laravel.com).

### Premium Partners

- **[Vehikl](https://vehikl.com)**
- **[Tighten Co.](https://tighten.co)**
- **[Kirschbaum Development Group](https://kirschbaumdevelopment.com)**
- **[64 Robots](https://64robots.com)**
- **[Curotec](https://www.curotec.com/services/technologies/laravel)**
- **[DevSquad](https://devsquad.com/hire-laravel-developers)**
- **[Redberry](https://redberry.international/laravel-development)**
- **[Active Logic](https://activelogic.com)**

## Contributing

Thank you for considering contributing to the Laravel framework! The contribution guide can be found in the [Laravel documentation](https://laravel.com/docs/contributions).

## Code of Conduct

In order to ensure that the Laravel community is welcoming to all, please review and abide by the [Code of Conduct](https://laravel.com/docs/contributions#code-of-conduct).

## Security Vulnerabilities

If you discover a security vulnerability within Laravel, please send an e-mail to Taylor Otwell via [taylor@laravel.com](mailto:taylor@laravel.com). All security vulnerabilities will be promptly addressed.

## License

The Laravel framework is open-sourced software licensed under the [MIT license](https://opensource.org/licenses/MIT).
