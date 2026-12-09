# BlueMoon

Ứng dụng quản lý căn hộ, cư dân và thu phí chung cư. Xem [hướng dẫn cài đặt trên Windows](docs/SETUP_README.md) để cấu hình MySQL và chạy frontend.

## Tạo tài khoản Ban quản trị đầu tiên

1. Từ thư mục gốc của dự án, mở PowerShell có biến `DB_PASSWORD` đã đặt đúng cho MySQL. Tạo mã thiết lập và khởi động backend trong chính cửa sổ đó.

   ```powershell
   cd .\backend
   $env:APP_ADMIN_SETUP_CODE = [guid]::NewGuid().ToString('N')
   $env:APP_ADMIN_SETUP_CODE
   .\gradlew.bat bootRun
   ```

2. Mở ứng dụng BlueMoon. Trên trang **Đăng ký**, mở **Thiết lập Ban quản trị lần đầu**, nhập mã vừa hiện trong PowerShell cùng thông tin tài khoản, rồi gửi biểu mẫu.
3. Đăng nhập bằng tài khoản vừa tạo và chọn vai trò **Ban quản trị**. Mở menu tài khoản rồi chọn **Nhân sự và phân quyền** để tạo hoặc duyệt người dùng tiếp theo.

Mã thiết lập chỉ dùng khi cơ sở dữ liệu chưa có Ban quản trị. Giữ mã trong PowerShell và bỏ biến `APP_ADMIN_SETUP_CODE` ở lần khởi động backend tiếp theo.
