# BlueMoon Residence

BlueMoon Residence là ứng dụng web quản lý chung cư dành cho Ban quản trị và nhân viên thu tiền. Hệ thống giúp quản lý hồ sơ căn hộ, theo dõi biến động cư trú và tổng hợp tình hình thu phí của tòa nhà.

## Chức năng chính

- **Căn hộ và cư dân** — Quản lý thông tin căn hộ, hồ sơ cư dân, lịch sử cư trú và xe đăng ký theo căn hộ.
- **Phí và quỹ** — Thiết lập các khoản phí, lập đợt thu, phát hành thông báo thu phí và ghi nhận đóng góp quỹ.
- **Thanh toán và báo cáo** — Ghi nhận giao dịch, in phiếu thu, theo dõi công nợ và xem báo cáo thu theo kỳ.
- **Tài khoản và phân quyền** — Duyệt tài khoản và cấp quyền theo vai trò Ban quản trị hoặc Người thu tiền.

## Công nghệ

| Thành phần | Công nghệ |
| --- | --- |
| Giao diện | React, Vite, React Router |
| Backend | Java 17, Spring Boot, Spring Data JPA, Gradle |
| Cơ sở dữ liệu | MySQL 8, chạy bằng Docker Compose trong môi trường phát triển |

## Cấu trúc dự án

- [`frontend/`](frontend/) chứa giao diện web.
- [`backend/`](backend/) chứa REST API và logic nghiệp vụ.
- [`database/`](database/) chứa lược đồ MySQL và các tệp cập nhật cơ sở dữ liệu.
- [`docs/`](docs/) chứa hướng dẫn cài đặt và thiết lập tài khoản.

## Chạy trên máy local

Dự án sử dụng JDK 17, Node.js LTS và Docker Compose. Xem [hướng dẫn cài đặt trên Windows](docs/SETUP_README.md) để cấu hình `.env`, khởi động MySQL và chạy backend cùng frontend. Giao diện chạy tại [localhost:5173](http://localhost:5173), backend dùng cổng `8080`.

Khi chạy lần đầu, làm theo [hướng dẫn thiết lập tài khoản](docs/AUTH_README.md) để tạo tài khoản Ban quản trị.
