UI SPECIFICATION – CHÍNH SÁCH GIÁ BOOKING ENGINE

Khu vực: Giá này đã gồm

I. MỤC TIÊU

Khu vực "Giá này đã gồm" hiển thị các chính sách thuộc gói giá (Rate Plan), bao gồm:

Chính sách hủy phòng (Cancellation).

Chính sách đặt cọc (Deposit).

Chính sách đặt phòng sớm (Early Bird).

Chính sách đặt phòng sát ngày (Last Minute).

Toàn bộ nội dung phải được lấy từ API PMS và render động.

Không hardcode:

Số ngày hủy.

Hình thức phạt hủy.

Số tiền hoặc tỷ lệ đặt cọc.

Số ngày đặt phòng sớm/sát ngày.

Tỷ lệ hoặc giá trị giảm giá.

Nội dung chính sách theo từng gói giá.

II. NGUYÊN TẮC HIỂN THỊ CHUNG

Mỗi chính sách được xử lý độc lập.

Chỉ hiển thị chính sách có cấu hình hợp lệ hoặc thuộc trường hợp mặc định được PMS xác định.

Không có dữ liệu thì không hiển thị.

Không hiển thị giá trị null, undefined hoặc nội dung rỗng.

Không tự tạo dữ liệu mặc định khi API không trả về.

Khi thay đổi ngày nhận phòng, phải tính toán lại điều kiện áp dụng Early Bird và Last Minute.

Early Bird và Last Minute không được đồng thời tồn tại trong cấu hình.

Không thay đổi dữ liệu API gốc trong quá trình xử lý hiển thị.

III. ĐẶC TẢ TỪNG CHÍNH SÁCH

3.1. CHÍNH SÁCH HỦY PHÒNG (CANCELLATION)

Nguồn dữ liệu: condition.cancellations

A. Chính sách hủy mặc định

Khi PMS xác định gói giá đang sử dụng chính sách hủy mặc định:

Hiển thị: Điều kiện hủy: 0 ngày

Không tự hiểu mảng cancellations rỗng là mặc định nếu chưa xác nhận quy ước dữ liệu của PMS.

B. Chính sách hủy tùy chỉnh

Khi API trả về chính sách hủy tùy chỉnh:

Hiển thị hai thông tin:

Điều kiện hủy: Hủy trước [số ngày] ngày.

Số tiền hủy phòng: Nội dung tương ứng với hình thức phạt hủy.

C. Mapping 6 hình thức phạt hủy

Mã

Hình thức phạt

Nội dung hiển thị

1

Không phạt

Miễn phí hủy

2

Số tiền cố định của đặt cọc

Phạt hủy: [Số tiền] tiền đặt cọc

3

Số tiền cố định của tổng tiền phòng

Phạt hủy: [Số tiền]

4

Phần trăm của đặt cọc

Phạt hủy: [Tỷ lệ]% tiền đặt cọc

5

Phần trăm của tổng tiền phòng

Phạt hủy: [Tỷ lệ]% tổng tiền phòng

6

Số đêm

Phạt hủy: [Số đêm] đêm tiền phòng

Quy tắc UI:

Căn cứ mã hình thức phạt từ API để xác định nội dung.

Giá trị tiền, tỷ lệ hoặc số đêm lấy từ trường dữ liệu tương ứng của API.

Không hardcode giá trị.

Nếu có nhiều chính sách hủy, hiển thị đầy đủ từng điều kiện theo dữ liệu PMS.

Không tự gộp nhiều chính sách thành một chính sách.

Không tự suy diễn hình thức phạt khi thiếu mã hoặc giá trị.

Ví dụ hiển thị:

Điều kiện hủy: Hủy trước 3 ngày.

Số tiền hủy phòng: 50% tổng tiền phòng.

Ví dụ chỉ minh họa cách hiển thị, không phải dữ liệu mặc định.

3.2. CHÍNH SÁCH ĐẶT CỌC (DEPOSIT)

Nguồn dữ liệu: condition.deposits

A. Chính sách đặt cọc mặc định

Nếu PMS xác định chính sách đặt cọc là mặc định:

Hiển thị:

Đặt cọc trước: 0 ngày.

Cần đặt cọc: 0%.

B. Chính sách đặt cọc tùy chỉnh

Nếu API trả về một hoặc nhiều chính sách đặt cọc:

Hiển thị theo dữ liệu từng chính sách:

Đặt cọc trước: [daysBeforeArrival] ngày.

Cần đặt cọc: [Giá trị] [Đơn vị theo type].

Mapping dữ liệu:

Trường API

Ý nghĩa

UI

id

ID chính sách

Không hiển thị

name

Tên loại chính sách

Không bắt buộc hiển thị

type

Loại hình thức đặt cọc

Dùng để xác định cách hiển thị

amount

Giá trị đặt cọc

Hiển thị theo đơn vị của type

daysBeforeArrival

Số ngày đặt cọc trước

Hiển thị số ngày

Ví dụ cấu trúc dữ liệu:

type = 3, amount = 50, daysBeforeArrival = null.

UI phải căn cứ mapping type chính thức của PMS để xác định 50 là phần trăm hay số tiền.

Không tự mặc định:

null thành 0 ngày.

type = 3 thành 50%.

Không có object thành chính sách đặt cọc mặc định.

Chỉ áp dụng cách hiển thị mặc định khi PMS có quy ước nhận diện rõ ràng.

3.3. CHÍNH SÁCH ĐẶT PHÒNG SỚM (EARLY BIRD)

Nguồn dữ liệu: condition.earlyBook

Điều kiện áp dụng:

Ngày nhận phòng - Ngày đặt phòng ≥ beforeDay.

Công thức:

Giá bán = Giá phòng × (1 - Tỷ lệ giảm giá).

Quy tắc hiển thị:

Chỉ hiển thị khi:

Có chương trình Early Bird hợp lệ.

Chương trình được kích hoạt.

Giá trị ưu đãi hợp lệ.

Booking thỏa mãn điều kiện số ngày.

Khi đủ điều kiện, hiển thị tag:

Early Bird - Giảm [X]%

Trong đó X được xác định từ dữ liệu API và mapping offer, value, adjustType của PMS.

Quy tắc ẩn:

Không có chương trình: Không hiển thị.

Chương trình chưa kích hoạt: Không hiển thị.

Không đủ điều kiện về số ngày: Không hiển thị.

Giá trị ưu đãi không hợp lệ: Không hiển thị tag giảm giá.

Không áp dụng giảm giá khi chưa xác định được ý nghĩa dữ liệu API.

3.4. CHÍNH SÁCH ĐẶT PHÒNG SÁT NGÀY (LAST MINUTE)

Nguồn dữ liệu: condition.lastMinutes

Điều kiện áp dụng:

Ngày nhận phòng - Ngày đặt phòng ≤ beforeDay.

Công thức:

Giá bán = Giá phòng × (1 - Tỷ lệ giảm giá).

Quy tắc hiển thị:

Chỉ hiển thị khi:

Có chương trình Last Minute hợp lệ.

Chương trình được kích hoạt.

Giá trị ưu đãi hợp lệ.

Booking thỏa mãn điều kiện số ngày.

Khi đủ điều kiện, hiển thị tag:

Last Minute - Giảm [X]%

Giá trị X lấy theo dữ liệu API sau khi xác định chính xác mapping offer, value, adjustType.

Quy tắc ẩn:

Không có chương trình: Không hiển thị.

Chương trình chưa kích hoạt: Không hiển thị.

Không đủ điều kiện: Không hiển thị.

Giá trị ưu đãi không hợp lệ: Không hiển thị tag.

Không tự hiểu giá trị âm là phần trăm giảm giá.

IV. QUY TẮC XỬ LÝ EARLY BIRD VÀ LAST MINUTE

Hai chương trình không được cùng tồn tại trong cấu hình.

Không tự áp dụng đồng thời hai mức giảm giá.

Chỉ xử lý chương trình được cấu hình hợp lệ.

Nếu không đủ điều kiện áp dụng thì giữ nguyên giá phòng.

Không hiển thị tag nếu không thực sự áp dụng ưu đãi.

V. THIẾT KẾ HIỂN THỊ TỔNG THỂ

Khu vực "Giá này đã gồm" có cấu trúc hiển thị linh hoạt:

Ví dụ 1 – Có chính sách hủy và đặt cọc:

Điều kiện hủy: Hủy trước 3 ngày.

Số tiền hủy phòng: 50% tổng tiền phòng.

Đặt cọc trước: 0 ngày.

Cần đặt cọc: 50%.

Ví dụ 2 – Có chính sách đặt cọc và Early Bird:

Đặt cọc trước: 2 ngày.

Cần đặt cọc: 30%.

Tag: Early Bird - Giảm 10%.

Ví dụ 3 – Có Last Minute:

Điều kiện hủy: 0 ngày.

Đặt cọc trước: 0 ngày.

Cần đặt cọc: 0%.

Tag: Last Minute - Giảm 15%.

Ví dụ 4 – Không có chính sách:

Không hiển thị nội dung chính sách rỗng hoặc placeholder.

Không để lại khoảng trống không cần thiết trong thẻ giá phòng.

Các ví dụ trên chỉ minh họa bố cục, không phải giá trị hardcode.

VI. RESPONSIVE VÀ DESIGN SYSTEM

Giữ nguyên giao diện thẻ phòng hiện tại.

Không thay đổi cấu trúc tổng thể Booking Engine.

Giữ nguyên màu sắc, font chữ và hệ thống khoảng cách hiện có.

Nội dung chính sách có thể xuống dòng trên mobile.

Tag Early Bird/Last Minute không được che giá hoặc gây tràn layout.

Các chính sách được ẩn phải giải phóng khoảng trống tương ứng.

VII. PHẠM VI THAY ĐỔI

Chỉ thay đổi:

Logic render khu vực "Giá này đã gồm".

Mapping dữ liệu API sang nội dung chính sách.

Hiển thị tag Early Bird/Last Minute.

Hiển thị giá sau khuyến mãi nếu chương trình đủ điều kiện.

Không thay đổi:

API Backend.

Quy trình đặt phòng.

Các bước Customer Information và Confirmation.

Các chức năng khác không thuộc phạm vi này.

Layout tổng thể của Booking Engine.

VIII. TIÊU CHÍ NGHIỆM THU

Chính sách hủy mặc định hiển thị đúng Điều kiện hủy: 0 ngày khi PMS xác định là mặc định.

Chính sách hủy tùy chỉnh hiển thị đúng số ngày và một trong sáu hình thức phạt.

Hỗ trợ nhiều chính sách hủy nếu API trả về nhiều phần tử.

Chính sách cọc mặc định hiển thị 0 ngày và 0%.

Chính sách cọc tùy chỉnh hiển thị đúng số ngày, số tiền hoặc tỷ lệ theo type.

Không nhầm lẫn null với 0.

Early Bird chỉ hiển thị khi đủ điều kiện.

Last Minute chỉ hiển thị khi đủ điều kiện.

Không hiển thị tag khuyến mãi khi không có ưu đãi thực tế.

Khi thay đổi ngày nhận phòng, các chính sách khuyến mãi được tính lại.

Không hardcode dữ liệu API hoặc giá trị khuyến mãi.

Không làm thay đổi các khu vực giao diện ngoài phạm vi.
