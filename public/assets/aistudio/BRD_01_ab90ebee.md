### **Đặc tả chức năng**

#### **PRD-01. Trang chủ Booking Engine**

Mục tiêu: Hiển thị đầy đủ thông tin khách sạn, hỗ trợ tìm kiếm và lựa chọn phòng.

Trang chủ được chia thành 4 khu vực:

#### **Khu vực 1 – Header**

Các thành phần:

| Thành phần | Mô tả |
| ----- | ----- |
| Logo khách sạn | Hiển thị logo theo cấu hình của khách sạn. |
| Menu điều hướng | Gồm 3 mục tương ứng với các khu vực nội dung chính trên trang. |
| Ngôn ngữ | Cho phép khách hàng lựa chọn ngôn ngữ hiển thị. |

Menu điều hướng dự kiến:

* Giới thiệu khách sạn.  
* Phòng nghỉ.  
* Liên hệ / Thông tin khách sạn.

Khi khách hàng nhấn một mục menu, hệ thống điều hướng đến khu vực nội dung tương ứng trên trang.

#### **Khu vực 2 – Thanh tìm kiếm phòng**

Các trường thông tin:

| Trường | Loại dữ liệu | Giá trị mặc định |
| ----- | ----- | ----- |
| Ngày nhận phòng | Date picker | Ngày hiện tại |
| Ngày trả phòng | Date picker | Ngày hiện tại \+ 1 |
| Số phòng | Number selector | 1 |
| Người lớn | Number selector | 2 |
| Trẻ em | Number selector | 0 |
| Tìm kiếm | Button | Thực hiện tìm kiếm |

Hành vi:

* Khách hàng có thể thay đổi các điều kiện tìm kiếm.  
* Khi nhấn Tìm kiếm, hệ thống kiểm tra tính hợp lệ của dữ liệu.  
* Nếu hợp lệ, hệ thống truy vấn dữ liệu phòng và cập nhật danh sách phòng tại khu vực 4\.  
* Nếu không hợp lệ, hệ thống hiển thị thông báo để khách hàng điều chỉnh.

#### **Khu vực 3 – Thông tin khách sạn**

Khu vực này hiển thị thông tin giới thiệu khách sạn, gồm:

| Thành phần | Nội dung |
| ----- | ----- |
| Giới thiệu chung | Tên khách sạn, mô tả, nội dung giới thiệu. |
| Tiện ích | Danh sách tiện ích và dịch vụ của khách sạn. |
| Gallery ảnh | Bộ sưu tập hình ảnh khách sạn. |
| Bản đồ | Vị trí khách sạn và hướng dẫn chỉ đường. |

Nội dung được lấy theo cấu hình của khách sạn.

#### **Khu vực 4 – Danh sách hạng phòng**

Thông tin hiển thị trên mỗi hạng phòng:

| Thành phần | Mô tả |
| ----- | ----- |
| Hình ảnh | Hình ảnh đại diện hạng phòng. |
| Tên hạng phòng | Tên hạng phòng được cấu hình trên PMS. |
| Số giường | Thông tin số lượng và loại giường. |
| Sức chứa | Số lượng khách tối đa. |
| Gói giá | Danh sách các gói giá áp dụng cho hạng phòng. |
| Giá | Giá tương ứng với từng gói giá. |
| Đặt phòng | Nút lựa chọn gói giá và tiếp tục đặt phòng. |

Hành vi:

1. Hệ thống hiển thị các hạng phòng phù hợp với điều kiện tìm kiếm.  
2. Trong mỗi hạng phòng, hệ thống hiển thị danh sách gói giá tương ứng.  
3. Khách hàng xem thông tin và lựa chọn một gói giá.  
4. Khách hàng nhấn Đặt phòng tại gói giá đã chọn.  
5. Hệ thống ghi nhận hạng phòng, gói giá và các thông tin tìm kiếm.  
6. Chuyển sang màn hình thông tin khách hàng.  
* .

#### **Khu vực 5 – Footer**

Bố cục:

* Bên trái: Logo khách sạn.  
* Bên phải: Powered by Blue Jay Booking Engine.