# Food PT Admin

Trang quản trị React dùng API Laravel ở thư mục `food_pt_api`.

## Chạy local

Khởi chạy Laravel trong `food_pt_api`:

```powershell
php artisan migrate
php artisan serve --host=127.0.0.1 --port=8000
```

Dùng tài khoản quản trị hiện có hoặc tạo tài khoản mới bằng `php artisan admin:create-owner email-cua-ban@example.com`. Lệnh hỏi mật khẩu trực tiếp trên terminal.

Khởi chạy React trong `foo_pt_admin`:

```powershell
$env:PORT='3001'
$env:HOST='127.0.0.1'
npm.cmd start
```

Mở http://127.0.0.1:3001. Có thể cấu hình `REACT_APP_API_URL` và `REACT_APP_STOREFRONT_URL` trong `.env.local` để đổi API và liên kết xem món trên cửa hàng. Khi đổi origin admin, cập nhật `ADMIN_FRONTEND_URL` ở Laravel.

## Quyền sử dụng

- Quản trị chính có toàn quyền, gồm cài đặt và quản lý nhân viên.
- Vận hành đơn xem khách hàng, cập nhật tiến độ, hủy đơn và ghi nhận tiền COD.
- Quản lý thực đơn chỉnh sản phẩm, danh mục, nguyên liệu và duyệt nhận xét.
- Xem báo cáo truy cập số liệu tổng hợp và tải CSV.

Tiến độ đơn được lưu riêng với trạng thái thanh toán. Báo cáo tiền đã thu dựa trên các đơn **đặt trong khoảng ngày đã chọn**. VNPay sandbox đang tạm ngưng.
