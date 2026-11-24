# Database Payment QA — đủ các loại phí và tình huống

**11 căn hộ · 10 khoản phí thuộc đủ 7 nhóm · 86 nghĩa vụ/đợt · 22 phiếu thu · 47 dòng thực thu · 3 người thu.**
Dữ liệu hoàn toàn giả lập, dành riêng cho bản Payment mới có phân biệt bắt buộc/tự nguyện. Không thay đổi mã nguồn hay database sprint 1.

## 1. Tạo database mới

Giải nén thư mục `payment-qa` vào gốc dự án `apartment-management`, ngang hàng `backend`, `frontend`, `payment-sandbox`.
Mở Docker Desktop. Từ thư mục gốc dự án:

```bash
docker compose -f payment-qa/compose.yaml up -d --wait
```

Bộ này chạy **cổng 3309**, tên database **apartment_payment_qa**, project Docker **apartment-payment-qa** và volume riêng.
Không đụng database cũ ở cổng 3307/3308. Schema trong thư mục này có `USE apartment_payment_qa` trước khi tạo bảng; không import nó vào database chính.

| Thuộc tính | Giá trị |
|---|---|
| Host | 127.0.0.1 |
| Port | 3309 |
| Database | apartment_payment_qa |
| User | payment_qa |
| Password | payment-qa-only |
| Root password cục bộ | payment-qa-root |

Nếu Compose chưa hỗ trợ `--wait`, dùng `up -d` rồi đợi service healthy:

```bash
docker compose -f payment-qa/compose.yaml ps
docker compose -f payment-qa/compose.yaml logs mysql-qa
```

## 2. Trỏ backend vào bộ mới

Dừng backend cũ đang chiếm cổng 8080 bằng Ctrl+C. Từ thư mục `backend`:

```bash
bash gradlew bootRun --args='--spring.datasource.url=jdbc:mysql://127.0.0.1:3309/apartment_payment_qa --spring.datasource.username=payment_qa --spring.datasource.password=payment-qa-only'
```

Từ thư mục `frontend`:

```bash
npm run dev
```

Không sửa application.properties, không cần `--mode payment-demo`.
Tài khoản 66/67/68 chỉ dùng cho trường người thu; mật khẩu trong bảng users không phải tài khoản đăng nhập. Phần đăng nhập vẫn thuộc module tài khoản.
Dấu hiệu kết nối đúng: dropdown có căn **E101/141** và **10 khoản phí**, bao gồm cả ba quỹ, xe máy và ô tô. Lịch sử ban đầu có **22 phiếu**.

## 3. Bắt đầu kiểm thử

1. Đọc **CHECKLIST.md**: 53 ca kiểm thử, có thao tác và kết quả kỳ vọng.
2. Làm phần **A** trước, chưa ghi thêm tiền.
3. Làm **B01–B06 theo thứ tự**, không reset giữa các ca; đối chiếu tổng sau B.
4. Reset riêng QA trước phần C nếu muốn quay về baseline.
5. Tiếp tục D (mạng/gửi lặp), E (xuất file và giao diện).

Các file tra cứu:

| File | Nội dung |
|---|---|
| CHECKLIST.md | Danh sách công việc, có ô ghi kết quả |
| EXPECTED_TOTALS.md | Tổng theo căn hộ, tháng/quý/năm và phương thức |
| DATA_MAP.md | Mã từng nghĩa vụ, phí, phiếu, người thu, số tiền và hạn |
| baseline.sql | Đối chiếu SQL ngay sau khi khởi tạo |
| verify.sql | Kiểm tra tính nhất quán cả trước/sau các ca ghi tiền |
| check_api.py | Smoke check chỉ đọc trên baseline, không cần thư viện ngoài |
| API_EXAMPLES.http | Request tham khảo cho các ca API hợp lệ/bị từ chối |
| validate_fixture.py | Kiểm tra offline bằng SQLite/Decimal, không đụng MySQL |
| fixtures.json / expected.json | Dữ liệu nguồn và số kỳ vọng để đối chiếu máy |

## 4. Các căn hộ đại diện

| ID | Căn | Dùng kiểm tra |
|---|---|---|
| 131 | A101 | Đủ 10 khoản chưa đóng; các ca ghi nhận chính; có cả trong hạn/quá hạn/đến hạn hôm nay |
| 132 | A102 | Đóng một phần các khoản; nhiều phiếu và phương thức; đóng góp thấp/cao hơn gợi ý |
| 133 | A201 | Tất cả đã đóng; công nợ bằng 0 |
| 134 | A202 | Không có phí xe/điện/nước/Internet; các quỹ chưa đóng không thành nợ |
| 135 | B101 | Phí tháng 10 nhận tiền tháng 11; đợt đóng góp không theo YYYY-MM |
| 136 | B102 | Nhiều tháng/quý, tạo đủ lịch sử hơn một trang |
| 137 | C101 | Phí tháng 12/2026 chưa thu, không tự lẫn vào tháng 11 |
| 138 | C102 | Kỳ phí 2025-12, nhận tiền tháng 1/2026 |
| 139 | D101 | Không có bất kỳ nghĩa vụ, phiếu hoặc công nợ nào |
| 140 | D102 | Hóa đơn điện/nước có số lẻ; đóng góp 0,01 và 999.999,99 |
| 141 | E101 | Dữ liệu năm 2027, kiểm tra ranh giới năm |

Bộ phí: 781 dịch vụ, 782 quản lý, 783 quỹ người nghèo, 784 quỹ biển đảo, 785 quỹ từ thiện, 786 xe máy, 787 ô tô, 788 điện, 789 nước, 790 Internet.
Các ID này chỉ áp dụng cho bộ QA này; không dùng theo bảng ID của bộ cũ.
Không tự tính điện/nước từ unit_price: số tiền là hóa đơn đã lập. Thông tin phương tiện và chỉ số sử dụng không nằm trong module Payment hiện tại.

## 5. Kiểm tra nhanh

### Không cần viết code

Từ thư mục gốc dự án trên macOS/Linux:

```bash
docker compose -f payment-qa/compose.yaml exec -T mysql-qa mysql -upayment_qa -ppayment-qa-only apartment_payment_qa < payment-qa/baseline.sql
docker compose -f payment-qa/compose.yaml exec -T mysql-qa mysql -upayment_qa -ppayment-qa-only apartment_payment_qa < payment-qa/verify.sql
```

baseline.sql chỉ dùng trước khi ghi thêm giao dịch. verify.sql dùng được sau các ca ghi tiền; mọi chỉ số lỗi phải bằng 0.
Đặc biệt, verify.sql KHÔNG coi số đóng góp khác mức gợi ý là lỗi.

### Smoke check API chỉ đọc, tùy chọn

Khi backend đã chạy và database còn baseline:

```bash
python3 payment-qa/check_api.py
```

Chương trình đối chiếu danh mục, tổng các kỳ, nhóm phí, tỷ lệ tham gia, phương thức, nghĩa vụ tự nguyện không mắc nợ, lịch sử/phân trang và phiếu thu.
Nếu báo FAIL sau các ca ghi tiền, có thể dữ liệu đã thay đổi đúng thao tác của bạn; dùng baseline mới để chạy lại, không tự kết luận là lỗi phần mềm.
Script không thử đăng nhập và không tự gửi thanh toán.

## 6. Reset riêng bộ QA

Dừng backend trước để không ghi tiền trong lúc tạo lại. Từ gốc dự án:

```bash
docker compose -f payment-qa/compose.yaml down -v
docker compose -f payment-qa/compose.yaml up -d --wait
```

Lệnh `down -v` trên xóa **dữ liệu QA ở project apartment-payment-qa**, gồm mọi giao dịch bạn vừa tạo trong bộ này. Giữ nguyên đường dẫn compose; không chạy reset trên compose gốc hoặc payment-sandbox.
Khởi động backend lại bằng lệnh ở mục 2.
Nếu chỉ muốn dừng mà giữ dữ liệu, dùng `down` KHÔNG có `-v`.

## 7. Quy tắc ngày tháng và baseline

- Kỳ phí/các ngày nhận tiền mẫu cố định ở 2025–2027 để dễ đối chiếu. Không tự chuyển sang tháng hiện tại khi kiểm thử; hãy chọn đúng tháng/quý/năm trong checklist.
- Một số hạn đóng được tạo tương đối theo ngày khởi tạo: trước 7/3/2/1 ngày, đúng hôm nay, hoặc sau 3/5/10/15/20/30/40 ngày.
- MySQL dùng múi giờ +07:00. Ngày khởi tạo được lưu ở bảng qa_metadata.
- Số ngày quá hạn sẽ tăng khi bạn test vào ngày khác. Muốn lặp đúng điều kiện “hôm nay chưa quá hạn”, reset riêng QA vào ngày thực hiện.
- Ngày nhận tiền mới là thời gian thực khi bạn bấm thu; báo cáo theo ngày nhận tiền phải theo tháng hiện tại của thao tác, còn báo cáo theo kỳ phí vẫn thuộc kỳ của nghĩa vụ.

## 8. Kiểm chứng khi tạo gói

Đã kiểm tra offline: khóa ngoại, duy nhất chi tiết/ nghĩa vụ, tổng từng phiếu và từng kỳ bằng Decimal; số thực đóng tự nguyện tách khỏi gợi ý; số tiền lẻ; baseline 22 phiếu/47 dòng; các con số sau chuỗi B01–B06.
Đã thực thi dữ liệu/SQL kiểm tra trên SQLite sau chuyển cú pháp MySQL và kiểm tra cú pháp Python.
Chưa khởi động Docker/MySQL hoặc chạy API thực trong môi trường tạo gói này. Các script và checklist dành cho bạn xác nhận trên máy đang chạy ứng dụng.
