# MySQL test riêng cho Payment sprint 2

Gói này chỉ thêm thư mục `payment-sandbox`. Không sửa backend, schema gốc hay cấu hình sprint 1.
Cần Docker Desktop đang chạy và JDK phù hợp với dự án. Chạy frontend theo cấu hình hiện có.

## 1. Khởi tạo database

Giải nén thư mục `payment-sandbox` vào thư mục gốc `apartment-management`.
Từ thư mục gốc dự án:

```bash
docker compose -f payment-sandbox/compose.yaml up -d --wait
```

Nếu Docker Compose chưa hỗ trợ `--wait`, dùng `up -d`, rồi chờ trạng thái healthy:

```bash
docker compose -f payment-sandbox/compose.yaml ps
docker compose -f payment-sandbox/compose.yaml logs mysql-test
```

| Thuộc tính | Giá trị |
| --- | --- |
| Host | 127.0.0.1 |
| Port | 3308 |
| Database | apartment_payment_test |
| User | payment_test |
| Password | payment-test-only |
| Root password, chỉ trong sandbox | payment-test-root |

Thông tin trên chỉ dành cho dữ liệu giả lập chạy cục bộ. Tài khoản 66/67 trong bảng users chỉ để kiểm tra receivedBy và khóa ngoại, không dùng để đăng nhập.

## 2. Kết nối backend, không sửa application.properties

Dừng backend đang chạy ở cổng 8080 trước khi chạy phiên test.
Từ thư mục `backend`, chạy trên macOS/Linux:

```bash
bash gradlew bootRun --args='--spring.datasource.url=jdbc:mysql://127.0.0.1:3308/apartment_payment_test --spring.datasource.username=payment_test --spring.datasource.password=payment-test-only'
```

Trên Windows PowerShell, từ thư mục `backend`:

```powershell
.\gradlew.bat bootRun --args="--spring.datasource.url=jdbc:mysql://127.0.0.1:3308/apartment_payment_test --spring.datasource.username=payment_test --spring.datasource.password=payment-test-only"
```

Tham số này chỉ áp dụng cho lần chạy test, không thay đổi cấu hình đã hoàn thành ở sprint 1.
Frontend tiếp tục gọi backend tại cổng 8080 qua proxy hiện có. Từ thư mục `frontend`:

```bash
npm run dev
```

## 3. Dữ liệu có sẵn để nhập trên giao diện

| Mã căn hộ | Tình huống ban đầu | Phải đóng | Đã đóng | Còn thiếu |
| --- | --- | ---: | ---: | ---: |
| 131 | Ba khoản chưa đóng | 450.000 | 0 | 450.000 |
| 132 | Một khoản đã đóng, một khoản chưa đóng | 475.000 | 375.000 | 100.000 |
| 133 | Hai khoản đã đóng hết | 400.000 | 400.000 | 0 |
| 134 | Không có nghĩa vụ phí | 0 | 0 | 0 |
| 135 | Hai kỳ phí; có số tiền thập phân | 500.000,50 | 0 | 500.000,50 |
| **Tổng** | | **1.825.000,50** | **775.000** | **1.050.000,50** |

Dùng **mã người thu 66 hoặc 67** khi ghi nhận. Phiếu thu mẫu: 2001 (căn 132, người thu 66), 2002 (căn 133, người thu 67).
Khoản nghĩa vụ 1001–1003 thuộc căn 131; 1004–1005 thuộc căn 132; 1006–1007 thuộc căn 133; 1008–1009 thuộc căn 135.

## 4. Một luồng test đầy đủ

1. Mở Thu phí, nhập căn hộ 131: ba khoản UNPAID, tổng 450.000 đồng.
2. Chọn cả ba, nhập người thu 66, chọn CASH và xác nhận.
3. Kỳ vọng: ba khoản chuyển PAID; tổng đã thu toàn hệ thống là 1.225.000; còn thiếu 600.000,50; phải thu giữ nguyên 1.825.000,50.
4. Sang Lịch sử, nhập căn hộ 131 hoặc người thu 66; mở chi tiết phiếu mới và đối chiếu tổng 450.000.
5. Thử căn 132 và BANK_TRANSFER để thu khoản còn lại 100.000.
6. Căn 133 không cho chọn khoản đã đóng; căn 134 hiển thị không có nghĩa vụ.
7. Có thể test API lỗi: dùng căn 131 với nghĩa vụ 1005 (khác căn), gửi lại khoản đã PAID, gửi danh sách ID trùng hoặc ID không tồn tại. Các request này phải thất bại; backend hiện tại quyết định mã lỗi.

Kiểm tra API trước khi ghi nhận tiền:

```bash
curl http://localhost:8080/api/payments/statistics
curl http://localhost:8080/api/apartment-fees/apartment/131
curl http://localhost:8080/api/payments/2002/details
```

Đối chiếu trực tiếp trong database, từ thư mục gốc dự án (macOS/Linux hoặc Windows CMD):

```bash
docker compose -f payment-sandbox/compose.yaml exec -T mysql-test mysql -upayment_test -ppayment-test-only apartment_payment_test < payment-sandbox/verify.sql
```

PowerShell:

```powershell
Get-Content payment-sandbox/verify.sql | docker compose -f payment-sandbox/compose.yaml exec -T mysql-test mysql -upayment_test -ppayment-test-only apartment_payment_test
```

Ba chỉ số kiểm tra tính nhất quán đều phải bằng 0. Tổng tiền ban đầu chỉ đúng trước khi bạn test ghi nhận thanh toán.

## 5. Dừng và tạo lại dữ liệu

Dừng, giữ nguyên dữ liệu test:

```bash
docker compose -f payment-sandbox/compose.yaml down
```

Để quay về dữ liệu mẫu ban đầu, dừng backend test rồi xóa riêng volume sandbox và khởi tạo lại:

```bash
docker compose -f payment-sandbox/compose.yaml down -v
docker compose -f payment-sandbox/compose.yaml up -d --wait
```

`down -v` ở lệnh trên xóa dữ liệu của project `apartment-payment-sandbox`. Luôn giữ đúng đường dẫn compose để chỉ thao tác sandbox.
Các script init chỉ tự chạy khi volume mới, không chạy lại mỗi lần restart.

## Kiểm chứng khi tạo gói

- Schema trong gói giống nguyên bản schema.sql của dự án.
- Đã kiểm tra offline dữ liệu mẫu: khóa ngoại, tổng tiền phiếu/chi tiết, PAID/UNPAID và các tổng tiền kỳ vọng.
- Chưa khởi động MySQL/Docker hay chạy tích hợp Spring Boot trong môi trường tạo gói vì không có Docker/MySQL. Hãy dùng bước 4 để xác nhận trên máy của bạn.
