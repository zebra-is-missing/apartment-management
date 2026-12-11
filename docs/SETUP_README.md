# Apartment Management – Windows setup

## Purpose

`setup.ps1` checks or installs **WSL 2, Docker Desktop, JDK 17, Node.js LTS and Git**; installs React packages, compiles the Gradle backend, then starts **MySQL in Docker** using `compose.yaml` and `database/schema.sql` if the Docker Engine and `.env` are ready.

**It does not install MySQL Server directly on Windows, remove existing databases, remove Docker volumes, or automatically alter BIOS/UEFI settings.**

## Files in repository

```text
apartment-management/
├── setup.ps1
├── compose.yaml
├── .env.example
├── .gitignore
├── database/schema.sql
├── backend/
├── frontend/
└── docs/SETUP_README.md
```

## Run

Open PowerShell in the repository root and review `setup.ps1` before running:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\setup.ps1
```

On a fresh Windows machine, Windows features / WSL may require an **Administrator** PowerShell and a **restart**. Rerun `setup.ps1` after restart. Docker Desktop may request an interactive install and first launch. Select **WSL 2 / Linux containers**; installing Ubuntu is not required for Docker Desktop.

In case virtualization is disabled, enable Intel VT-x / VMX or AMD SVM in BIOS/UEFI. Verify Windows Virtual Machine Platform is enabled. See [Microsoft WSL instructions](https://learn.microsoft.com/windows/wsl/install) and [Docker Desktop for Windows](https://docs.docker.com/desktop/setup/install/windows-install/).

## Configure `.env`

Keep `.env` local (do **not** commit it). Copy `.env.example` to `.env` and set a **strong** `MYSQL_ROOT_PASSWORD` before running setup again. Verify `.gitignore` excludes `.env`.

The password is used **only at first initialization** of an empty MySQL volume. Changing `.env` later will not update an existing MySQL user's password.

## MySQL and application

The expected `compose.yaml` exposes MySQL as `localhost:3307` on Windows, and the expected database is `apartment_management`. The SQL initializer runs only on an **empty** Docker data volume.

```powershell
docker compose ps
docker compose logs mysql
```

Set in `backend/src/main/resources/application.properties`:

```properties
spring.datasource.url=jdbc:mysql://localhost:3307/apartment_management
spring.datasource.username=${DB_USERNAME:root}
spring.datasource.password=${DB_PASSWORD}
spring.jpa.hibernate.ddl-auto=validate
```

Set `DB_PASSWORD` in the backend terminal (prefer secure input) and run `./gradlew.bat bootRun`. Run Frontend with `npm.cmd run dev` from `frontend`.

Với cơ sở dữ liệu đã tạo trước khi có lịch sử biến động cư trú, hãy chạy một lần `database/migrations/20261210_residence_history.sql` trên cơ sở dữ liệu hiện tại trước khi khởi động backend mới. Dữ liệu cài mới từ `database/schema.sql` đã có các cột này.

Với cơ sở dữ liệu đang dùng, sao lưu dữ liệu và dừng backend trước khi chạy `database/migrations/20261211_fund_and_vehicles.sql` trên đúng database. Tệp này bổ sung số thứ tự đóng góp, bảng kiểm toán chỉnh sửa phiếu thu và bảng đăng ký xe. Nếu kết quả `legacy_duplicate_charges_require_review` là `1`, cần kiểm tra các khoản trùng trước khi áp dụng ràng buộc duy nhất. Cài mới từ `database/schema.sql` đã có các phần này.

**Do not use `docker compose down -v` unless you intend to delete all MySQL data stored in the project volume.**

### Cấp quyền Ban quản trị lần đầu

1. Người vận hành mở PowerShell ở thư mục `backend`, tạo mã ngẫu nhiên và chạy backend với cấu hình MySQL đang dùng.

   ```powershell
   $env:APP_ADMIN_SETUP_CODE = [guid]::NewGuid().ToString('N')
   $env:APP_ADMIN_SETUP_CODE
   .\gradlew.bat bootRun
   ```

2. Người vận hành chuyển mã riêng cho thành viên Ban quản trị đã được xác minh. Trên màn **Đăng ký**, mở **Thiết lập Ban quản trị lần đầu**, nhập mã cùng thông tin tài khoản và gửi biểu mẫu. Sau đó đăng nhập bằng tài khoản vừa tạo. Nếu đã có tài khoản đang hoạt động, có thể dùng mục **Tài khoản → Thiết lập Ban quản trị**.
3. Đăng ký thông thường tạo yêu cầu **Chờ duyệt**. Ban quản trị mở menu tài khoản rồi chọn **Nhân sự và phân quyền** để duyệt, cấp quyền hoặc khóa tài khoản. Tài khoản khóa mất quyền truy cập, còn lịch sử nghiệp vụ được giữ lại.

Có thể bỏ biến `APP_ADMIN_SETUP_CODE` ở lần khởi động sau. Các vai trò `ADMIN` và `MANAGER` từ phiên bản cũ được xem là Người thu tiền cho đến khi được cấp lại quyền. Mặc định khóa phiên được tạo khi backend khởi động. Đặt `APP_AUTH_SECRET` bằng một giá trị ngẫu nhiên và lưu ngoài Git nếu cần giữ phiên qua lần khởi động lại hoặc dùng nhiều máy chủ.
