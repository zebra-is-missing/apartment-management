# Checklist kiểm thử Payment — BlueMoon

Ghi kết quả vào cột cuối: **Đạt / Lỗi / Bỏ qua**, kèm ảnh hoặc mã phiếu nếu có lỗi.
Bộ này dành cho bản `payment-assignment-update` trở lên. Chạy database mới ở cổng **3309** và trỏ backend vào `apartment_payment_qa`.

**Thứ tự:** A (chỉ đọc) → B (ghi tiền theo đúng thứ tự) → reset riêng QA → C (ca lỗi) → D (mạng/đồng thời) → E (xuất file/giao diện).
Không reset database chính hoặc database cũ. Các số baseline trong A sẽ thay đổi sau khi chạy B/D.

## A. Dữ liệu ban đầu — không ghi nhận thêm tiền

| Mã | Việc cần làm | Kết quả kỳ vọng | Kết quả |
|---|---|---|---|
| A01 | Mở Thu phí, xem danh sách căn hộ và người thu | 11 căn 131–141; người thu 66 Nguyễn Lan Anh, 67 Trần Minh Đức, 68 Lê Thu Hà | ☐ |
| A02 | Mở bộ lọc Loại phí và Khoản thu | Đủ 7 nhóm; 10 khoản: dịch vụ, quản lý, 3 quỹ, xe máy, ô tô, điện, nước, Internet | ☐ |
| A03 | Chọn căn 131/A101, kỳ 2026-11 | 10 dòng; 7 bắt buộc + 3 tự nguyện; tất cả chưa ghi nhận | ☐ |
| A04 | Kiểm tra 3 quỹ của căn 131 | Phải đóng = Tùy tâm; Còn thiếu = —; không báo quá hạn dù hạn dữ liệu cũ | ☐ |
| A05 | Chọn căn 134/A202 | Chỉ 2 khoản bắt buộc và 3 quỹ; không tự xuất hiện phí xe/điện/nước/Internet | ☐ |
| A06 | Chọn căn 133/A201 | Tất cả đã ghi nhận; checkbox đã đóng bị khóa; công nợ bằng 0 | ☐ |
| A07 | Chọn căn 139/D101 | Không có khoản thu, không có lịch sử, không có công nợ; trang không lỗi | ☐ |
| A08 | Tìm `A101`, `131`, tìm người thu `lan anh` không dấu | Lọc được đúng lựa chọn tương ứng; không cần nhớ ID | ☐ |
| A09 | Lọc căn 131 + nhóm Gửi xe | Hai dòng: xe máy 70.000 và ô tô 1.200.000 | ☐ |
| A10 | Lọc căn 131 + nhóm Đóng góp + Quỹ biển đảo | Một dòng ID 1009; giá trị gợi ý trong DB là 0 nhưng vẫn có thể nhập tiền thực đóng | ☐ |
| A11 | Mở Công nợ, lọc căn 131 | Tổng nợ 3.240.000; không cộng gợi ý của 3 quỹ | ☐ |
| A12 | Công nợ căn 131, bật chỉ quá hạn ngay ngày khởi tạo | Chỉ dịch vụ 300.000 (7 ngày) và điện 850.000 (2 ngày); tổng 1.150.000 | ☐ |
| A13 | Kiểm tra xe máy căn 131, ID 1003 | Hạn đúng ngày khởi tạo; trong ngày đó không bị coi là quá hạn | ☐ |
| A14 | Công nợ căn 134 | 660.000 từ dịch vụ/quản lý; các quỹ chưa đóng không là nợ hoặc quá hạn | ☐ |
| A15 | Lịch sử không lọc, chuyển trang | Tổng 22 phiếu; trang đầu 20, trang sau 2; không trùng phiếu | ☐ |
| A16 | Lịch sử lọc căn 132 + người thu 67 + Gửi xe + kỳ 2026-11 | Chỉ phiếu 2002; tiền khớp bộ lọc 140.000; tổng phiếu 1.390.000 | ☐ |
| A17 | Xem chi tiết phiếu 2002 | Xe máy 140.000 + điện 1.250.000; tổng 1.390.000; chuyển khoản; người thu 67 | ☐ |
| A18 | Xem phiếu 2003 | Quỹ người nghèo thực đóng 10.000 (gợi ý 50.000), quỹ từ thiện 200.000 (gợi ý 100.000); tổng 210.000 | ☐ |
| A19 | Xem phiếu 2013 của căn 140 | Hai khoản đóng góp 0,01 và 999.999,99; tổng đúng 1.000.000; không có số làm tròn sai | ☐ |
| A20 | Thống kê theo kỳ phí: tháng 11/2026 | Phải thu 15.348.024,67; đã thu bắt buộc 5.805.000; còn thiếu 9.543.024,67; đóng góp 1.390.000 | ☐ |
| A21 | Vẫn tháng 11, kiểm tra biểu đồ | 9 biểu đồ; có dữ liệu ở cả 7 nhóm; đóng góp: 3/5 căn đã tham gia = 60%, không hiển thị phần còn lại là nợ | ☐ |
| A22 | Đổi sang ngày nhận tiền: tháng 11/2026 | Tổng thực thu 8.070.000; tiền mặt 2.570.000, chuyển khoản 5.500.000; tỷ lệ xấp xỉ 31,8%/68,2% | ☐ |
| A23 | Đổi quý III, quý IV, năm 2026, rồi năm 2025 và 2027 | Đối chiếu từng dòng trong EXPECTED_TOTALS.md; kỳ/quý/năm không lẫn dữ liệu | ☐ |
| A24 | Chọn kỳ không có dữ liệu: năm 2028; sau đó trở lại tháng 11/2026 | Hiển thị 0/Chưa có dữ liệu, không NaN/Infinity; trở lại kỳ có dữ liệu khôi phục đúng | ☐ |

**Ca phân biệt kỳ phí và ngày thu:** phiếu 2007 gồm phí kỳ 2026-10 nhưng nhận ngày 08/11/2026. Phiếu 2012 gồm phí kỳ 2025-12 nhưng nhận ngày 05/01/2026. Chúng phải vào đúng báo cáo tương ứng, không bị cộng nhầm kỳ.
Ngày quá hạn trong A12/A13 dựa trên ngày vừa tạo database. Nếu đã qua ngày khác, xem `qa_metadata.initialized_on` và tính lại số ngày; reset riêng QA nếu muốn lặp đúng điều kiện ban đầu.

## B. Ghi nhận thành công — làm lần lượt B01 → B06, không reset giữa các ca

Bắt đầu từ baseline mới, dùng người thu như chỉ định. Mã phiếu mới lấy từ thông báo của ứng dụng, không tự đoán mã.

| Mã | Việc cần làm | Kết quả kỳ vọng | Kết quả |
|---|---|---|---|
| B01 | Căn 131: chọn dịch vụ 1001 và quản lý 1002, người thu 66, tiền mặt; kiểm tra rồi xác nhận | Thu 720.000; 2 dòng PAID; xuất hiện đúng 1 phiếu; cả hai dòng công nợ biến mất | ☐ |
| B02 | Căn 131: chọn ô tô 1004, người thu 67, chuyển khoản | Thu 1.200.000; đúng phương thức/người thu trên lịch sử và biên lai | ☐ |
| B03 | Căn 131: quỹ người nghèo 1008, nhập 10.000, người thu 68, tiền mặt | Chấp nhận thấp hơn gợi ý; ghi thực thu 10.000; không sinh phần nợ 40.000 | ☐ |
| B04 | Căn 131: quỹ biển đảo 1009, nhập 123.456,78 (ô số nhập `123456.78`), người thu 68, chuyển khoản | Chấp nhận dù gợi ý là 0; ghi đúng 123.456,78; không có công nợ | ☐ |
| B05 | Căn 131: quỹ từ thiện 1010, nhập 200.000, người thu 68, tiền mặt | Chấp nhận cao hơn gợi ý 100.000; ghi đủ 200.000, không chỉ ghi theo gợi ý | ☐ |
| B06 | Căn 140: điện 1061 + nước 1062, người thu 67, chuyển khoản | Tổng đúng 1.358.024,67; không lỗi sai số tiền; sau thu, cả hai dòng hết nợ | ☐ |

### Đối chiếu sau khi hoàn thành đủ B01–B06

- Lịch sử: **28 phiếu** (22 + 6).
- Theo kỳ phí tháng 11/2026: phải thu **15.348.024,67**; đã thu bắt buộc **9.083.024,67**; còn thiếu **6.265.000**; đóng góp đã nhận **1.723.456,78**.
- Căn 131 còn nợ **1.320.000**: xe máy 70.000 + điện 850.000 + nước 180.000 + Internet 220.000.
- Căn 140 còn nợ **2.330.000**: dịch vụ 350.000 + quản lý 490.000 + xe máy 70.000 + ô tô 1.200.000 + Internet 220.000.
- Theo ngày nhận tiền, các giao dịch mới thuộc ngày bạn thực sự thao tác. Nếu kiểm thử sau tháng 11/2026, chúng không tự xuất hiện trong thực thu tháng 11/2026.
- Chạy verify.sql: mọi cột bắt đầu bằng `invalid_`, `wrong_`, `non_positive_`, `mixed_` đều bằng 0.

## C. Chặn dữ liệu sai — reset riêng QA trước phần này

Các ca ghi API thủ công là tùy chọn nếu chỉ kiểm thử giao diện. Body mẫu ở API_EXAMPLES.http. Sau mỗi ca bị từ chối, kiểm tra không có phiếu/dòng chi tiết mới và khoản gốc không đổi trạng thái.

| Mã | Việc cần làm | Kết quả kỳ vọng | Kết quả |
|---|---|---|---|
| C01 | Không chọn khoản nào hoặc chưa chọn người thu | Không ghi nhận; có hướng dẫn hoặc nút xác nhận bị khóa | ☐ |
| C02 | Chọn 1001 của căn 131, thử chọn 1012 của căn 132 | Không cho trộn hai căn hộ trong một phiếu | ☐ |
| C03 | Chọn 1001 bắt buộc, thử chọn 1008 tự nguyện | Không cho trộn hai tính chất; bỏ chọn hết mới chọn loại khác | ☐ |
| C04 | API bắt buộc gửi `apartmentFeeIds:[1001,1001]` | Báo lỗi, không thu hai lần cùng khoản | ☐ |
| C05 | API căn 131 nhưng gửi nghĩa vụ 1012 của căn 132 | Báo lỗi khác căn hộ; không tạo phiếu | ☐ |
| C06 | API gửi khoản đã PAID, ví dụ 1011 | Bị từ chối; số phiếu và tổng tiền không tăng | ☐ |
| C07 | Gửi nghĩa vụ không tồn tại 999999 hoặc danh sách rỗng | Báo lỗi rõ ràng, không có giao dịch rỗng | ☐ |
| C08 | Đóng góp 1008 nhập 0 hoặc để trống | Không lập phiếu; hộ chưa tham gia vẫn không là nợ | ☐ |
| C09 | Đóng góp nhập số âm hoặc `0.001` (3 chữ số thập phân) | Bị chặn; không lưu số âm hoặc tự làm tròn thành số khác | ☐ |
| C10 | Đóng góp nhập `10000000000` (vượt giới hạn) | Bị chặn; không tạo phiếu vượt decimal(12,2) | ☐ |
| C11 | API đóng góp gửi khoản bắt buộc 1001 với số tiền tùy ý | Bị từ chối; không cho giảm nghĩa vụ bắt buộc qua endpoint đóng góp | ☐ |
| C12 | API gửi người thu không tồn tại hoặc phương thức `CARD` | Báo lỗi; không lưu phiếu thiếu người thu, phương thức sai hoặc dữ liệu nửa chừng | ☐ |

## D. Mạng, gửi lặp và cập nhật dữ liệu

| Mã | Việc cần làm | Kết quả kỳ vọng | Kết quả |
|---|---|---|---|
| D01 | Căn 134, chọn nghĩa vụ 1031: nhấp nhanh nút xác nhận nhiều lần | Chỉ một phiếu và một dòng chi tiết cho 1031; không ghi tiền nhiều lần | ☐ |
| D02 | Với khoản chưa PAID khác, ví dụ 1032: kiểm tra phiếu, bật Network Offline trong DevTools rồi xác nhận | Hiện phiếu chờ đối chiếu; không tự kết luận đã thất bại và không cho lập phiếu mới | ☐ |
| D03 | Trong trạng thái D02, tải lại trang | Phiếu chờ vẫn còn trong cùng tab; các lựa chọn thu mới vẫn bị khóa | ☐ |
| D04 | Chuyển Online, Kiểm tra kết quả; nếu chưa có thì gửi lại đúng phiếu | Nếu đã lưu: trả đúng mã phiếu, không POST lại. Nếu chưa lưu: cho gửi lại cùng phiếu; sau thành công chỉ một dòng cho 1032 | ☐ |
| D05 | Hai tab cùng chọn một khoản chưa đóng, ví dụ 1033 tự nguyện; cùng xác nhận | Chỉ một tab ghi thành công; tab còn lại báo đã ghi nhận/tra cứu; database không có hai dòng cho cùng nghĩa vụ | ☐ |
| D06 | Đổi nhanh bộ lọc căn hộ/kỳ thu, tắt rồi mở lại backend khi đang tra cứu | Không để dữ liệu căn cũ ghi đè căn mới; có lỗi và thử lại được; không giả báo hết nợ khi tải thất bại | ☐ |

D01 có thể cần reset nếu 1031 đã PAID. D02–D04 là một chuỗi; không reset hoặc xóa sessionStorage giữa các bước. D05 dùng khoản còn UNPAID và nhập số tiền thực đóng >0 trong cả hai tab.
Nếu muốn thử mất phản hồi SAU khi server nhận yêu cầu, thời điểm ngắt mạng có thể cho ra đã lưu hoặc chưa lưu; ứng dụng phải đối chiếu đúng cả hai trường hợp, không giả định trước kết quả.

## E. Xuất file và giao diện

Muốn đối chiếu chính xác 47 dòng/22 phiếu ở E01, reset riêng QA trước phần E. Nếu giữ dữ liệu đã thu ở B/D, số dòng/phiếu xuất phải bao gồm cả giao dịch mới.

| Mã | Việc cần làm | Kết quả kỳ vọng | Kết quả |
|---|---|---|---|
| E01 | Lịch sử không lọc: Xuất Excel khi đang ở trang 1 | File chứa tất cả dòng thực thu khớp bộ lọc, không chỉ 20 phiếu của trang đang xem. Baseline: 47 dòng chi tiết cho 22 phiếu | ☐ |
| E02 | Lọc lịch sử 4 điều kiện như A16, xuất Excel | Chỉ dòng xe máy 140.000; không lặp nguyên tổng phiếu 1.390.000 để cộng trùng | ☐ |
| E03 | Công nợ: lọc căn hộ + chỉ quá hạn, xuất Excel | Dữ liệu đúng với các dòng đang lọc; không có các quỹ chưa tham gia | ☐ |
| E04 | Chi tiết phiếu 2003/2013 → In / Lưu PDF | Có mã phiếu, căn hộ, người thu, ngày, phương thức, tính chất và tiền thực nhận. Không in sidebar/nút/ô lọc; tiếng Việt và số lẻ đúng | ☐ |
| E05 | Xuất báo cáo tháng/quý/năm ở cả hai cơ sở; mở giao diện trên màn hình hẹp | File giữ số tiền dạng số và đúng kỳ; phân bổ phương thức không cộng lại vào tổng nhóm. Giao diện không che nút; bảng có thể cuộn ngang | ☐ |

## Ghi lỗi

Mỗi lỗi ghi: **Mã ca → trạng thái dữ liệu trước khi thử → thao tác → mong đợi → thực tế → mã căn/phiếu → ảnh hoặc response API**.
Ưu tiên sửa trước: ghi trùng tiền, sai tổng, tự nguyện bị tính nợ, sai người thu/phương thức, mất dữ liệu sau lỗi mạng, báo cáo/Excel khác dữ liệu đã lưu.
