## API Lấy chính sách (policy)

**URL:** GET [https://be2026.bluejaypms.com/api/policy?hotelId=5636&lang=vi-VN](https://be2026.bluejaypms.com/api/policy?hotelId=5636&lang=vi-VN)

| Tham số | Ý nghĩa |
| ------- | ------- |
| hotelId | ID property (propertyId) |
| lang | Ngôn ngữ nội dung (ví dụ vi-VN, en-US) |

**Response** (mảng các chính sách; nội dung detail là HTML, ví dụ đã rút gọn)

```json
[
  {
    "hotelId": 5636,
    "policyId": 3,
    "name": "Cancellation",
    "description": "Policy detail for cancel",
    "detail": "<ul><li>Hủy trước ngày nhận phòng từ <strong>7 ngày trở lên</strong>: miễn phí hủy ...</li></ul>",
    "langCode": "vi-VN"
  },
  {
    "hotelId": 5636,
    "policyId": 4,
    "name": "Payment",
    "description": "Policy detail for payment",
    "detail": "<ul><li>Đặt phòng được xác nhận sau khi hoàn tất thanh toán hoặc đặt cọc ...</li></ul>",
    "langCode": "vi-VN"
  },
  {
    "hotelId": 5636,
    "policyId": 5,
    "name": "General",
    "description": "Policy general, you can add check-in, check-out, cancel and payment policy for hotel",
    "detail": "<h1><strong>BOOKING AND ACCOMMODATION POLICY</strong></h1> ...",
    "langCode": "en-US"
  },
  {
    "hotelId": 5636,
    "policyId": 8,
    "name": "Registration",
    "description": "Policy detail for Registration form",
    "detail": "<ul><li>Thời gian nhận phòng (Check-in): <strong>Từ 14:00</strong></li> ...</ul>",
    "langCode": "vi-VN"
  }
]
```

**Các loại chính sách (policyId / name):**

| policyId | name | Nội dung |
| -------- | ------------ | ---------------------------------------------------------------------------------- |
| 5 | General | Chính sách chung (đặt phòng, nhận/trả phòng, khách thêm và giường phụ, khuyến mãi) |
| 3 | Cancellation | Chính sách hủy phòng |
| 8 | Registration | Chính sách nhận phòng (giờ check-in/check-out, giấy tờ, yêu cầu đặc biệt) |
| 4 | Payment | Chính sách thanh toán |

Ghi chú:

- API trả về nhiều bản ghi cho cùng một policyId theo từng langCode (ví dụ vi-VN và en-US). Bản ghi của ngôn ngữ chưa nhập nội dung có detail rỗng (""), nên cần lọc theo langCode và bỏ qua bản ghi detail rỗng khi hiển thị.
