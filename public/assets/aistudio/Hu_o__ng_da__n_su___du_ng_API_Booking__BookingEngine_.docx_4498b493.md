# **Hướng dẫn sử dụng API Booking (BookingEngine)**

Bốn API: tạo booking, modify booking (cập nhật thanh toán), lấy thông tin property và tìm phòng trống. Mỗi API gồm URL, header, request và response (JSON).

## **URL – Tạo booking**

POST https\://\<your-host\>/api/booking/create

## **Header – Tạo booking**

Content-Type: application/json  
Tên header secret key phụ thuộc cấu hình của SecretKeyAuthorize; thay X-Secret-Key cho đúng.

## **Request – Tạo booking**

{  
  "propertyId": 1001,  
  "customer": {  
    "customerName": "Nguyen Van A",  
    "customerEmail": "a.nguyen@example.com",  
    "customerPhone": "0901234567"  
  },  
  "checkIn": "2026-12-20",  
  "checkOut": "2026-12-22",  
  "arrival": "14:00",  
  "departure": "12:00",  
  "channel": "website",  
  "referenceCode": "WEB-20261109-0001",  
  "rooms": \[  
    {  
      "roomTypeId": 11,  
      "quantity": 1,  
      "amount": 1800000,  
      "total": 3600000,  
      "rateplan": {  
        "ratePlanId": 5,  
        "occAdult": 2,  
        "occChild": 0,  
        "mealPlans": {  
          "breakfast": true,  
          "lunch": false,  
          "dinner": false  
        }  
      },  
      "priceInDay": \[  
        { "night": "2026-12-20", "amount": 1800000, "preDiscountPrice": 2000000 },  
        { "night": "2026-12-21", "amount": 1800000, "preDiscountPrice": 2000000 }  
      \],  
      "guests": \[  
        {  
          "guestName": "Nguyen Van A",  
          "guestEmail": "a.nguyen@example.com",  
          "guestPhone": "0901234567",  
          "primary": true  
        }  
      \]  
    }  
  \],  
  "extraServices": \[  
    {  
      "extraId": 7,  
      "type": "transfer",  
      "name": "Đưa đón sân bay",  
      "price": 300000,  
      "quantity": 1,  
      "total": 300000,  
      "dayUser": "2026-12-20"  
    }  
  \],  
  "discounts": \[  
    { "type": "promo", "code": "WELCOME10", "amount": 400000 }  
  \],  
  "total": 3600000,  
  "servicesPrice": 300000,  
  "discount": 400000,  
  "grandTotal": 3500000,  
  "currency": "VND",  
  "note": "Khách đến muộn sau 20h"  
}  
Các field bắt buộc: propertyId, customer, checkIn, checkOut, arrival, departure, channel, rooms, total, servicesPrice, grandTotal, currency. Các field còn lại có thể bỏ.

## **Response – Tạo booking**

{  
  "data": {  
    "type": "booking",  
    "attributes": {  
      "booking": {  
        "id": 123456,  
        "code": "BK2612-0001",  
        "status": "confirmed",  
        "book\_date": "2026-11-09"  
      }  
    }  
  },  
  "meta": {  
    "message": "Booking created successfully"  
  }  
}

## **URL – Modify booking**

POST https\://\<your-host\>/api/ModifyBooking/modify

## **Header – Modify booking**

Content-Type: application/json

## **Request – Modify booking**

{  
  "propertyId": 5636,  
  "channel": "BEL",  
  "bookCode": "CT000289",  
  "referenceCode": "REF-20261109-003",  
  "urlRedirect": "https\://example.com/redirect",  
  "grandTotal": 3000000,  
  "totalPay": 1500000,  
  "currency": "VND",  
  "payments": {  
    "amount": 1500000,  
    "payTime": "2026-11-09 11:30:00",  
    "paymentMethod": 2,  
    "paymentFor": "2",  
    "payCurrency": "VND",  
    "payNote": "Đặt cọc 50% tiền phòng"  
  }  
}

## **Response – Modify booking**

{  
  "data": {  
    "type": "booking",  
    "attributes": {  
      "booking": {  
        "id": 618622,  
        "code": "CT000289",  
        "reference\_code": "REF-20261109-003",  
        "status": "confirm",  
        "book\_date": "2026-11-09 11:24:47"  
      },  
      "url\_direct": "https\://example.com/redirect"  
    }  
  },  
  "meta": {  
    "message": "modify booking succesful"  
  }  
}

## **URL – Lấy thông tin property**

GET https\://\<your-host\>/api/property/5636?lang=vi-VN\&image=full  
Trong đó 5636 là propertyId, lang là ngôn ngữ nội dung, image=full trả về đầy đủ danh sách ảnh.

## **Response – Lấy thông tin property**

Mô tả description (HTML) trong ví dụ đã được rút gọn.

{  
  "data": {  
    "type": "property",  
    "attributes": {  
      "id": 5636,  
      "title": "Lịch 2",  
      "email": "sinhdangvanbjp@gmail.com",  
      "phone": "+84 792 897 434",  
      "currency": "VND",  
      "states": "Gia Lai",  
      "country": "Việt Nam",  
      "address": "12-14 Hàn Mặc Tử, Phường Quy Nhơn Nam, Tỉnh Gia Lai",  
      "lowestPrice": 500000.0000,  
      "website": "",  
      "logo": "https\://s3-north1.viettelidc.com.vn/pms/5636/3e5a2310-4e16-4c0d-87d6-f6ee0c8d3882",  
      "language": "vi-VN",  
      "embedMap": null,  
      "photos": \[  
        {  
          "id": 48922,  
          "propertyId": 5636,  
          "url": "https\://s3-north1.viettelidc.com.vn/pms/5636/3a19b395-5691-4836-9591-ddf0054ed476"  
        },  
        {  
          "id": 48924,  
          "propertyId": 5636,  
          "url": "https\://s3-north1.viettelidc.com.vn/pms/5636/ca53f716-0160-447d-a9ff-91abacb8053a"  
        }  
      \],  
      "content": {  
        "descriptions": \[  
          {  
            "description": "\<p\>\<strong\>Quy Nhon Sea Hotel\</strong\>\</p\>\<p\>Nằm bên thành phố biển Quy Nhơn xinh đẹp, ...\</p\>"  
          }  
        \],  
        "amenities": \[  
          {  
            "id": 1207,  
            "langCode": "vi-VN",  
            "title": "Tivi màn hình phẳng",  
            "nameByLang": "Tivi màn hình phẳng"  
          },  
          {  
            "id": 1213,  
            "langCode": "vi-VN",  
            "title": "Wifi miễn phí",  
            "nameByLang": "Wifi miễn phí"  
          }  
        \],  
        "policies": \[  
          {  
            "arrival": "14:00",  
            "departure": "12:00",  
            "general": ""  
          }  
        \]  
      }  
    }  
  }  
}  
Rút gọn: photos chỉ còn 2 ảnh (thực tế có 6\) và amenities chỉ còn 2 mục (thực tế có 21).

## **URL – Tìm phòng trống**

GET https\://\<your-host\>/api/SearchRoomTypes?Property=5636\&From=2026-12-01\&To=2026-12-05\&Adult=2\&Child=0\&Lang=vi-VN\&Description=true\&Amenities=true

| Tham số | Ý nghĩa |
| :---- | :---- |
| Property | ID property |
| From, To | Ngày nhận phòng, ngày trả phòng (yyyy-MM-dd) |
| Adult, Child | Số người lớn, số trẻ em |
| Lang | Ngôn ngữ nội dung |
| Description | true để trả về mô tả loại phòng |
| Amenities | true để trả về tiện nghi |

## **Response – Tìm phòng trống**

Ví dụ đã rút gọn: chỉ giữ 1 loại phòng (thực tế trả nhiều loại phòng), priceInDay còn 2 đêm và description hủy phòng (HTML) viết ngắn lại.

{  
  "data": {  
    "type": "search",  
    "attributes": \[  
      {  
        "id": 8258,  
        "code": "R",  
        "title": "ERA THÀNH CÔNG \- Paranoma",  
        "occAdult": 2,  
        "occChild": 1,  
        "occMax": 3,  
        "defaultOrder": 2,  
        "numOfRooms": 17,  
        "available": 17,  
        "rates": \[  
          {  
            "rateplanId": 5374,  
            "title": "Standard Double",  
            "total": 20000000.0000,  
            "preDiscountTotal": 20000000.0000,  
            "priceInDay": \[  
              { "night": "2026-12-01", "price": 5000000.0000, "preDiscountTotal": 5000000.0000 },  
              { "night": "2026-12-02", "price": 5000000.0000, "preDiscountTotal": 5000000.0000 }  
            \],  
            "checkIn": "2026-12-01",  
            "checkOut": "2026-12-05",  
            "arrival": "14:00",  
            "departure": "12:00",  
            "incluMax": 2,  
            "incluAdult": 2,  
            "incluChild": 1,  
            "mealplan": { "breakfast": false, "lunch": false, "dinner": false },  
            "benefit": "",  
            "condition": {  
              "deposits": \[  
                { "id": 196, "name": null, "type": 1, "amount": 50, "daysBeforeArrival": 0 }  
              \],  
              "cancellations": \[  
                {  
                  "id": null,  
                  "daysBeforeArrival": null,  
                  "amount": null,  
                  "amountType": null,  
                  "description": "\<ul\>\<li\>Miễn phí hủy phòng trước 72 giờ ...\</li\>\</ul\>",  
                  "langCode": "vi-VN"  
                }  
              \],  
              "lastMinutes": { "beforeDay": 0, "offer": 1, "value": 0, "adjustType": 0 },  
              "earlyBook": { "beforeDay": 0, "offer": 1, "value": 0, "adjustType": 0 }  
            }  
          },  
          {  
            "rateplanId": 5377,  
            "title": "Giá ưu đãi",  
            "total": 17000000.00000000,  
            "preDiscountTotal": 20000000.0000,  
            "priceInDay": \[  
              { "night": "2026-12-01", "price": 4250000.00000000, "preDiscountTotal": 5000000.0000 },  
              { "night": "2026-12-02", "price": 4250000.00000000, "preDiscountTotal": 5000000.0000 }  
            \],  
            "checkIn": "2026-12-01",  
            "checkOut": "2026-12-05",  
            "arrival": "14:00",  
            "departure": "12:00",  
            "incluMax": 2,  
            "incluAdult": 2,  
            "incluChild": 1,  
            "mealplan": { "breakfast": false, "lunch": false, "dinner": false },  
            "benefit": "",  
            "condition": {  
              "deposits": \[  
                { "id": 196, "name": null, "type": 1, "amount": 50, "daysBeforeArrival": 0 }  
              \],  
              "cancellations": \[  
                {  
                  "id": null,  
                  "daysBeforeArrival": null,  
                  "amount": null,  
                  "amountType": null,  
                  "description": "\<ul\>\<li\>Miễn phí hủy phòng trước 72 giờ ...\</li\>\</ul\>",  
                  "langCode": "vi-VN"  
                }  
              \],  
              "lastMinutes": { "beforeDay": 0, "offer": 1, "value": 0, "adjustType": 0 },  
              "earlyBook": { "beforeDay": 10, "offer": 1, "value": \-15.0000, "adjustType": 1 }  
            }  
          }  
        \],  
        "image": "https\://s3vt.bluejaypms.com/pms/5636/a7fc8eb0-3b94-4625-a50f-b51fb57fd1ab",  
        "beds": \[  
          {  
            "id": 4951,  
            "name": "Giường đôi",  
            "quantity": 1,  
            "nameByLang": "Giường đôi",  
            "langCode": "vi-VN"  
          }  
        \],  
        "photos": \[\],  
        "content": {  
          "descriptions": null,  
          "amenities": null  
        },  
        "address": \[  
          {  
            "id": 10132,  
            "langCode": "vi-VN",  
            "addressText": "Số 3 ngách 110 ngõ 491 Đê La Thành, phường Giảng Võ, Hà Nội"  
          }  
        \]  
      }  
    \]  
  }  
}  
Ghi chú: data.attributes là mảng các loại phòng còn trống; rates\[\].total là tổng tiền sau giảm cho cả kỳ lưu trú, preDiscountTotal là tổng trước giảm.