/**
 * @file pmsBookingService.test.ts
 * @description Kiểm thử tích hợp và chuyển đổi dữ liệu (DTO Mapping) của PmsBookingService
 * theo đặc tả từ tài liệu Blue Jay PMS (https://be2026.bluejaypms.com).
 */

import { PmsBookingService } from '../pmsBookingService';
import { formatBedsArray, formatRoomBeds } from '../../utils/bedHelper';
import type { TenantConfig } from '../tenant.service';

function assert(condition: boolean, message: string) {
  if (!condition) {
    console.error(`❌ FAIL: ${message}`);
    process.exit(1);
  }
  console.log(`  ✅ PASS: ${message}`);
}

async function runPmsServiceTests() {
  console.log('🧪 Bắt đầu kiểm thử PmsBookingService & DTO Mapping cho Blue Jay PMS...');

  // Sample data từ tài liệu hướng dẫn
  const mockPropertyApiResponse = {
    data: {
      type: 'property',
      attributes: {
        id: 5636,
        title: 'Lịch 2',
        email: 'sinhdangvanbjp@gmail.com',
        phone: '+84 792 897 434',
        currency: 'VND',
        states: 'Gia Lai',
        country: 'Việt Nam',
        address: '12-14 Hàn Mặc Tử, Phường Quy Nhơn Nam, Tỉnh Gia Lai',
        lowestPrice: 500000.0,
        website: 'https://elysian.vn',
        logo: 'https://s3-north1.viettelidc.com.vn/pms/5636/logo.png',
        photos: [
          { id: 48922, url: 'https://s3-north1.viettelidc.com.vn/pms/5636/photo1.jpg' },
          { id: 48924, url: 'https://s3-north1.viettelidc.com.vn/pms/5636/photo2.jpg' },
        ],
        content: {
          descriptions: [{ description: '<p><strong>Quy Nhon Sea Hotel</strong></p>' }],
          amenities: [
            { id: 1207, title: 'Tivi màn hình phẳng', nameByLang: 'Tivi màn hình phẳng' },
            { id: 1213, title: 'Wifi miễn phí', nameByLang: 'Wifi miễn phí' },
          ],
          policies: [{ arrival: '14:00', departure: '12:00', general: '' }],
        },
      },
    },
  };

  const mockSearchApiResponse = {
    data: {
      type: 'search',
      attributes: [
        {
          id: 8258,
          code: 'R',
          title: 'ERA THÀNH CÔNG - Paranoma',
          occAdult: 2,
          occChild: 1,
          occMax: 3,
          defaultOrder: 2,
          numOfRooms: 17,
          available: 17,
          rates: [
            {
              rateplanId: 5374,
              title: 'Standard Double',
              total: 20000000.0,
              preDiscountTotal: 20000000.0,
              priceInDay: [
                { night: '2026-12-01', price: 5000000.0, preDiscountTotal: 5000000.0 },
                { night: '2026-12-02', price: 5000000.0, preDiscountTotal: 5000000.0 },
              ],
              mealplan: { breakfast: true, lunch: false, dinner: false },
              condition: {
                deposits: [
                  { id: 196, name: null, type: 1, amount: 0, daysBeforeArrival: 0 },
                ],
                cancellations: [
                  {
                    id: 1,
                    daysBeforeArrival: 3,
                    amount: 50,
                    amountType: 5,
                    description: 'Hủy trước 3 ngày phạt 50% tổng tiền phòng',
                    langCode: 'vi-VN',
                  },
                ],
                earlyBook: { beforeDay: 10, offer: 1, value: -15, adjustType: 2 },
                lastMinutes: { beforeDay: 0, offer: 0, value: 0, adjustType: 0 },
              },
            },
            {
              rateplanId: 5377,
              title: 'Giá ưu đãi',
              total: 17000000.0,
              preDiscountTotal: 20000000.0,
              priceInDay: [
                { night: '2026-12-01', price: 4250000.0, preDiscountTotal: 5000000.0 },
                { night: '2026-12-02', price: 4250000.0, preDiscountTotal: 5000000.0 },
              ],
              mealplan: { breakfast: false, lunch: false, dinner: false },
              condition: {
                deposits: [
                  { id: 319, name: 'Custom', type: 3, amount: 50, daysBeforeArrival: null },
                ],
                cancellations: [],
                earlyBook: { beforeDay: 0, offer: 0, value: 0, adjustType: 0 },
                lastMinutes: { beforeDay: 2, offer: 1, value: -100000, adjustType: 1 },
              },
            },
          ],
          image: 'https://s3vt.bluejaypms.com/pms/5636/room.jpg',
          beds: [{ id: 4951, name: 'Giường đôi', nameByLang: 'Giường đôi', quantity: 1 }],
          photos: [
            { id: 101, url: 'https://s3vt.bluejaypms.com/pms/5636/room-detail-1.jpg' },
            { id: 102, url: 'https://s3vt.bluejaypms.com/pms/5636/room.jpg' },
          ],
          content: {
            descriptions: [
              {
                description: '<p>Phòng hướng biển tuyệt đẹp với ban công riêng thoáng đãng.</p>',
                langCode: 'vi-VN',
              },
            ],
            amenities: [
              { id: 1207, langCode: 'vi-VN', title: 'Tivi màn hình phẳng', nameByLang: 'Tivi màn hình phẳng' },
              { id: 1213, langCode: 'vi-VN', title: 'Wifi miễn phí', nameByLang: 'Wifi miễn phí' },
            ],
          },
        },
      ],
    },
  };

  // Mock global fetch cho unit test
  const originalFetch = global.fetch;
  let lastFetchUrl = '';
  let lastFetchOptions: any = null;

  global.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    lastFetchUrl = String(input);
    lastFetchOptions = init;

    if (lastFetchUrl.includes('/property/')) {
      return {
        ok: true,
        status: 200,
        statusText: 'OK',
        json: async () => mockPropertyApiResponse,
      } as Response;
    }

    if (lastFetchUrl.includes('/SearchRoomTypes')) {
      return {
        ok: true,
        status: 200,
        statusText: 'OK',
        json: async () => mockSearchApiResponse,
      } as Response;
    }

    if (lastFetchUrl.includes('/booking/create')) {
      const parsedReq = init?.body ? JSON.parse(String(init.body)) : {};
      return {
        ok: true,
        status: 200,
        statusText: 'OK',
        json: async () => ({
          data: {
            type: 'booking',
            attributes: {
              booking: {
                id: 123456,
                code: 'BK2612-0001',
                status: 'new',
                book_date: '2026-11-09',
              },
            },
          },
          imageUrl: parsedReq.image
            ? 'https://be2026.bluejaypms.com/uploads/bookings/BK2612-0001.jpg'
            : null,
          meta: { message: 'Booking created successfully' },
        }),
      } as Response;
    }

    if (lastFetchUrl.includes('/email/send-confirmation')) {
      return {
        ok: true,
        status: 200,
        statusText: 'OK',
        json: async () => ({
          message: 'Email is being sent.',
        }),
      } as Response;
    }

    if (lastFetchUrl.includes('/form/submit')) {
      const parsedReq = init?.body ? JSON.parse(String(init.body)) : {};
      if (!parsedReq.CaptchaToken) {
        return {
          ok: false,
          status: 400,
          statusText: 'Bad Request',
          text: async () => JSON.stringify({ errors: { CaptchaToken: ['Vui lòng xác nhận captcha'] } }),
        } as Response;
      }
      return {
        ok: true,
        status: 200,
        statusText: 'OK',
        json: async () => ({
          success: true,
          message: 'Gửi thành công!',
        }),
      } as Response;
    }

    if (lastFetchUrl.includes('/policy')) {
      return {
        ok: true,
        status: 200,
        statusText: 'OK',
        json: async () => [
          {
            hotelId: 5636,
            policyId: 3,
            name: 'Cancellation',
            description: 'Cancel policy',
            detail: '<ul><li>Ch&iacute;nh s&aacute;ch hủy ph&ograve;ng</li></ul>',
            langCode: 'vi-VN',
          },
          {
            hotelId: 5636,
            policyId: 4,
            name: 'Payment',
            description: 'Payment policy',
            detail: '<ul><li>Ch&iacute;nh s&aacute;ch thanh to&aacute;n</li></ul>',
            langCode: 'vi-VN',
          },
          {
            hotelId: 5636,
            policyId: 5,
            name: 'General',
            description: 'General policy',
            detail: '<ul><li>Ch&iacute;nh s&aacute;ch chung</li></ul>',
            langCode: 'vi-VN',
          },
          {
            hotelId: 5636,
            policyId: 5,
            name: 'General',
            description: 'General policy EN',
            detail: '<p>General English Policy</p>',
            langCode: 'en-US',
          },
          {
            hotelId: 5636,
            policyId: 3,
            name: 'Cancellation',
            description: 'Empty EN',
            detail: '',
            langCode: 'en-US',
          },
          {
            hotelId: 5636,
            policyId: 8,
            name: 'Registration',
            description: 'Registration policy',
            detail: '<ul><li>Quy định nhận ph&ograve;ng</li></ul>',
            langCode: 'vi-VN',
          },
        ],
      } as Response;
    }

    if (lastFetchUrl.includes('/ModifyBooking/modify')) {
      return {
        ok: true,
        status: 200,
        statusText: 'OK',
        json: async () => ({
          data: {
            type: 'booking',
            attributes: {
              booking: {
                id: 618622,
                code: 'CT000289',
                reference_code: 'REF-20261109-003',
                status: 'confirm',
                book_date: '2026-11-09 11:24:47',
              },
              url_direct: 'https://example.com/redirect',
            },
          },
          meta: { message: 'modify booking succesful' },
        }),
      } as Response;
    }

    return {
      ok: false,
      status: 404,
      statusText: 'Not Found',
      json: async () => ({ error: 'Not found' }),
    } as Response;
  };

  try {
    const service = new PmsBookingService('https://be2026.bluejaypms.com/api');
    const tenant: TenantConfig = {
      slug: 'elysian',
      propertyId: '5636',
      name: 'Elysian Hotel',
      enabled: true,
    };

    // Test 1: getHotelInfo mapping
    console.log('\n--- 1. Kiểm thử getHotelInfo DTO Mapping ---');
    const hotel = await service.getHotelInfo(tenant);
    assert(hotel !== null, 'hotelData không được null');
    assert(hotel?.name === 'Lịch 2', 'Tên khách sạn khớp với title từ PMS');
    assert(Boolean(hotel?.address?.includes('12-14 Hàn Mặc Tử')), 'Địa chỉ khách sạn khớp chính xác');
    assert(hotel?.phone === '+84 792 897 434', 'Số điện thoại khớp');
    assert(Boolean(hotel?.amenities?.includes('Wifi miễn phí')), 'Tiện ích chứa Wifi miễn phí');
    assert(hotel?.media.gallery.length === 2, 'Gallery có 2 ảnh');
    assert(hotel?.checkInTime === '14:00', 'Giờ check-in là 14:00');
    assert(hotel?.checkOutTime === '12:00', 'Giờ check-out là 12:00');

    // Test 2: searchRooms mapping
    console.log('\n--- 2. Kiểm thử searchRooms DTO Mapping ---');
    const rooms = await service.searchRooms(
      {
        checkInDate: '2026-12-01',
        checkOutDate: '2026-12-03',
        rooms: 1,
        adults: 2,
        children: 1,
      },
      tenant
    );

    assert(lastFetchUrl.includes('Image=full'), 'Query URL có chứa Image=full để lấy đầy đủ ảnh');
    assert(lastFetchUrl.includes('Description=true'), 'Query URL có chứa Description=true để lấy mô tả');
    assert(lastFetchUrl.includes('Amenities=true'), 'Query URL có chứa Amenities=true để lấy tiện nghi');
    assert(rooms.length === 1, 'Trả về 1 loại phòng');
    assert(rooms[0].name === 'ERA THÀNH CÔNG - Paranoma', 'Tên phòng khớp title');
    assert(rooms[0].maxAdults === 2, 'Số người lớn là 2');
    assert(rooms[0].maxChildren === 1, 'Số trẻ em là 1');
    assert(rooms[0].occAdult === 2, 'Số người lớn occAdult lấy đúng từ API SearchRoomTypes (2)');
    assert(rooms[0].occChild === 1, 'Số trẻ em occChild lấy đúng từ API SearchRoomTypes (1)');
    assert(rooms[0].available === 17, 'Số phòng trống available lấy đúng từ API SearchRoomTypes (17)');
    assert(rooms[0].numOfRooms === 17, 'Tổng số phòng numOfRooms lấy đúng từ API SearchRoomTypes (17)');
    assert(rooms[0].bedConfiguration === '1 Giường đôi', 'Cấu hình giường định dạng đúng "{quantity} {nameByLang}" (1 Giường đôi)');
    assert(formatRoomBeds(rooms[0]) === '1 Giường đôi', 'formatRoomBeds trả về đúng "1 Giường đôi"');
    assert(
      formatBedsArray([
        { id: 4951, name: 'Giường đôi', quantity: 1, nameByLang: 'Giường đôi', langCode: 'vi-VN' },
        { id: 4958, name: 'Giường đơn', quantity: 2, nameByLang: '', langCode: 'vi-VN' },
      ]) === '1 Giường đôi + 2 Giường đơn',
      'Nhiều loại giường nối bằng dấu " + " và fallback sang name khi nameByLang rỗng'
    );
    assert(
      formatBedsArray([{ id: 4951, name: 'King Bed', quantity: 1, nameByLang: null }]) === '1 King Bed',
      'Fallback sang name khi nameByLang là null'
    );
    assert(
      formatBedsArray([]) === '' && formatRoomBeds({ beds: [], bedConfiguration: '' }) === '',
      'Không hardcode số lượng hoặc tên giường khi mảng beds rỗng'
    );
    assert(rooms[0].ratePlans.length === 2, 'Hạng phòng có đúng 2 gói giá');
    assert(rooms[0].ratePlans[0].pricePerNight === 5000000, 'Giá mỗi đêm gói Standard là 5.000.000');
    assert(rooms[0].ratePlans[0].mealPlan === 'BREAKFAST', 'Gói Standard có ăn sáng (BREAKFAST)');
    assert(rooms[0].ratePlans[1].mealPlan === 'ROOM_ONLY', 'Gói ưu đãi không có ăn sáng (ROOM_ONLY)');
    assert(rooms[0].descriptionVi.includes('Phòng hướng biển tuyệt đẹp'), 'Mô tả phòng lấy đúng từ content.descriptions và loại bỏ HTML tag');
    assert(rooms[0].amenities.includes('Tivi màn hình phẳng'), 'Tiện nghi lấy đúng từ content.amenities (Tivi màn hình phẳng)');
    assert(rooms[0].amenities.includes('Wifi miễn phí'), 'Tiện nghi lấy đúng từ content.amenities (Wifi miễn phí)');
    assert(rooms[0].ratePlans[0].depositPolicy?.type === 1, 'Gói Standard có deposit type = 1');
    assert(rooms[0].ratePlans[0].depositPolicy?.amount === 0, 'Gói Standard có deposit amount = 0');
    assert(rooms[0].ratePlans[0].depositPolicy?.daysBeforeArrival === 0, 'Gói Standard có deposit daysBeforeArrival = 0');
    assert(rooms[0].ratePlans[0].cancellationPolicy?.rules?.[0]?.amountType === 5, 'Gói Standard có cancellation amountType = 5');
    assert(rooms[0].ratePlans[0].earlyBook?.adjustType === 2, 'Gói Standard có earlyBook adjustType = 2 (Phần trăm)');
    assert(rooms[0].ratePlans[0].earlyBook?.value === -15, 'Gói Standard có earlyBook value = -15');
    assert(rooms[0].ratePlans[1].depositPolicy?.type === 3, 'Gói ưu đãi có deposit type = 3 (Phần trăm)');
    assert(rooms[0].ratePlans[1].depositPolicy?.amount === 50, 'Gói ưu đãi có deposit amount = 50%');
    assert(rooms[0].ratePlans[1].lastMinutes?.adjustType === 1, 'Gói ưu đãi có lastMinutes adjustType = 1 (Số tiền VND)');
    assert(rooms[0].ratePlans[1].lastMinutes?.value === -100000, 'Gói ưu đãi có lastMinutes value = -100000');
    assert(rooms[0].images.length === 2, 'Khử trùng lặp ảnh giữa image và photos (chỉ còn 2 ảnh độc nhất)');

    // Test 3: createBooking
    console.log('\n--- 3. Kiểm thử createBooking ---');
    const createResult = await service.createBooking(
      {
        roomTypeId: 8258,
        ratePlanId: 5374,
        checkInDate: '2026-12-01',
        checkOutDate: '2026-12-03',
        nights: 2,
        rooms: 1,
        adults: 2,
        children: 0,
        totalPrice: 10000000,
        customer: {
          fullName: 'Nguyen Van A',
          email: 'a.nguyen@example.com',
          phone: '0901234567',
          specialRequests: 'Nhận phòng sớm',
        },
      },
      tenant
    );

    assert(createResult.success === true, 'Tạo booking thành công');
    assert(createResult.bookingCode === 'BK2612-0001', 'Mã booking khớp với code trả về từ PMS');
    assert(createResult.bookingStatus === 'new', 'Trạng thái booking là new theo đặc tả mới');

    // Kiểm tra request body đã gửi lên PMS
    const sentBody = JSON.parse(lastFetchOptions.body);
    assert(sentBody.propertyId === 5636, 'Payload propertyId gửi đúng 5636');
    assert(sentBody.customer.customerName === 'Nguyen Van A', 'Payload customerName đúng');
    assert(sentBody.rooms[0].roomTypeId === 8258, 'Payload roomTypeId đúng 8258');
    assert(sentBody.rooms[0].rateplan.ratePlanId === 5374, 'Payload ratePlanId đúng 5374');
    assert(sentBody.channel === 'BEL', 'Payload channel gửi chuẩn BEL');
    assert(sentBody.extraServices === null, 'Payload extraServices là null');
    assert(sentBody.discounts === null, 'Payload discounts là null');
    assert(sentBody.rooms[0].priceInDay.length === 2, 'Tự động sinh 2 bản ghi priceInDay cho 2 đêm');
    assert(sentBody.grandTotal === 10000000, 'Payload grandTotal đúng 10.000.000');
    assert(!('image' in sentBody), 'Không gửi field image khi không có ảnh chuyển khoản');
    assert(createResult.imageUrl === null, 'imageUrl trả về null khi không gửi ảnh chuyển khoản');

    // Test 3b: createBooking kèm ảnh chuyển khoản Base64 & gọi sendConfirmationEmail
    console.log('\n--- 3b. Kiểm thử createBooking có ảnh Base64 & sendConfirmationEmail ---');
    const sampleBase64 = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/';
    const createWithImgResult = await service.createBooking(
      {
        roomTypeId: 8258,
        ratePlanId: 5374,
        checkInDate: '2026-12-01',
        checkOutDate: '2026-12-03',
        nights: 2,
        rooms: 1,
        adults: 2,
        children: 0,
        totalPrice: 10000000,
        image: sampleBase64,
        customer: {
          fullName: 'Nguyen Van A',
          email: 'a.nguyen@example.com',
          phone: '0901234567',
        },
      },
      tenant
    );

    const sentBodyWithImg = JSON.parse(lastFetchOptions.body);
    assert(sentBodyWithImg.image === sampleBase64, 'Gửi đúng field image Base64 có tiền tố ở cấp ngoài cùng');
    assert(
      createWithImgResult.imageUrl === 'https://be2026.bluejaypms.com/uploads/bookings/BK2612-0001.jpg',
      'Trích xuất đúng imageUrl từ cấp ngoài cùng của response CreateBooking'
    );

    const emailRes = await service.sendConfirmationEmail(
      {
        reservationCode: createWithImgResult.bookingCode,
        imageUrl: createWithImgResult.imageUrl,
        cultureCode: 'vi-VN',
        qrString: 'https://img.vietqr.io/image/970436-0123456789-compact2.png?amount=1500000&addInfo=BK2612-0001',
        isCash: false,
        accountHolder: 'CONG TY TNHH ABC',
        accountNumber: '0123456789',
        bankName: 'Vietcombank',
        amount: 1500000,
      },
      tenant
    );
    const sentEmailBody = JSON.parse(lastFetchOptions.body);
    assert(lastFetchUrl.endsWith('/api/email/send-confirmation'), 'URL gọi đúng /api/email/send-confirmation');
    assert(emailRes.success === true, 'Gửi email xác nhận thành công');
    assert(sentEmailBody.PropertyId === 5636, 'Email body PropertyId đúng 5636');
    assert(sentEmailBody.ReservationCode === 'BK2612-0001', 'Email body ReservationCode đúng BK2612-0001');
    assert(
      sentEmailBody.ImageUrl === 'https://be2026.bluejaypms.com/uploads/bookings/BK2612-0001.jpg',
      'Email body ImageUrl khớp với imageUrl từ CreateBooking'
    );
    assert(sentEmailBody.CultureCode === 'vi-VN', 'Email body CultureCode đúng vi-VN');
    assert(
      sentEmailBody.QrString === 'https://img.vietqr.io/image/970436-0123456789-compact2.png?amount=1500000&addInfo=BK2612-0001',
      'Email body QrString khớp link QR code'
    );
    assert(sentEmailBody.IsCash === false, 'Email body IsCash là false khi chuyển khoản ngân hàng');
    assert(sentEmailBody.AccountHolder === 'CONG TY TNHH ABC', 'Email body AccountHolder đúng CONG TY TNHH ABC');
    assert(sentEmailBody.AccountNumber === '0123456789', 'Email body AccountNumber đúng 0123456789');
    assert(sentEmailBody.BankName === 'Vietcombank', 'Email body BankName đúng Vietcombank');
    assert(sentEmailBody.Amount === 1500000, 'Email body Amount đúng 1500000');

    const emailResEnNoImg = await service.sendConfirmationEmail(
      {
        reservationCode: createResult.bookingCode,
        imageUrl: createResult.imageUrl,
        cultureCode: 'en',
        isCash: true,
        amount: 10000000,
      },
      tenant
    );
    const sentEmailBodyEn = JSON.parse(lastFetchOptions.body);
    assert(emailResEnNoImg.success === true, 'Gửi email xác nhận (không có ảnh, tiếng Anh) thành công');
    assert(sentEmailBodyEn.ImageUrl === '', 'Email body ImageUrl là chuỗi rỗng "" (không gửi null tránh lỗi 400 ASP.NET Core)');
    assert(sentEmailBodyEn.CultureCode === 'en-US', 'Email body CultureCode map đúng sang en-US');
    assert(sentEmailBodyEn.IsCash === true, 'Email body IsCash là true khi thanh toán tại khách sạn');
    assert(sentEmailBodyEn.QrString === '', 'Email body QrString là chuỗi rỗng khi thanh toán tiền mặt/tại khách sạn');
    assert(sentEmailBodyEn.Amount === 10000000, 'Email body Amount đúng 10000000');

    // Test 4: modifyBooking
    console.log('\n--- 4. Kiểm thử modifyBooking ---');
    const modifyResult = await service.modifyBooking(
      {
        bookCode: 'CT000289',
        totalPay: 5000000,
        grandTotal: 10000000,
        paymentMethod: 'vietqr',
      },
      tenant
    );

    assert(modifyResult.success === true, 'Modify booking thành công');
    assert(modifyResult.bookingCode === 'CT000289', 'Mã booking trả về đúng');

    // Test 4b: verifyCaptcha (/api/form/submit)
    console.log('\n--- 4b. Kiểm thử verifyCaptcha (/api/form/submit) ---');
    const captchaRes = await service.verifyCaptcha('TEST_RECAPTCHA_TOKEN_123');
    const sentCaptchaBody = JSON.parse(lastFetchOptions.body);
    assert(lastFetchUrl.endsWith('/api/form/submit'), 'URL gọi đúng /api/form/submit');
    assert(sentCaptchaBody.CaptchaToken === 'TEST_RECAPTCHA_TOKEN_123', 'Request body CaptchaToken khớp token từ Google reCAPTCHA');
    assert(captchaRes.success === true, 'verifyCaptcha trả về success = true');

    // Test 4c: getPolicies (/api/policy)
    console.log('\n--- 4c. Kiểm thử getPolicies (/api/policy) ---');
    const viPolicies = await service.getPolicies(tenant, 'vi');
    assert(lastFetchUrl.includes('/policy?hotelId=5636&lang=vi-VN'), 'URL policy tiếng Việt đúng hotelId=5636&lang=vi-VN');
    assert(viPolicies.length === 4, 'Trả về đủ 4 chính sách cho vi-VN');
    assert(
      viPolicies.map((p) => p.policyId).join(',') === '5,3,8,4',
      'Sắp xếp đúng thứ tự policyId: 5 (General) -> 3 (Cancellation) -> 8 (Registration) -> 4 (Payment)'
    );

    const enPolicies = await service.getPolicies(tenant, 'en');
    assert(lastFetchUrl.includes('/policy?hotelId=5636&lang=en-US'), 'URL policy tiếng Anh đúng hotelId=5636&lang=en-US');
    assert(enPolicies.length === 1 && enPolicies[0].policyId === 5, 'Lọc đúng en-US và bỏ qua bản ghi có detail rỗng');

    // Test 5: Yêu cầu 8 & 9 - Từ chối khi data là null hoặc thiếu booking code (không sinh mã giả)
    console.log('\n--- 5. Kiểm thử Yêu cầu 8 & 9: Không chấp nhận data: null hoặc thiếu booking code ---');
    global.fetch = async (): Promise<Response> => ({
      ok: true,
      status: 200,
      statusText: 'OK',
      json: async () => ({
        data: null,
        meta: { message: 'Out of rooms or validation failed' },
      }),
    } as Response);

    let caughtError = false;
    try {
      await service.createBooking(
        {
          roomTypeId: 8258,
          ratePlanId: 5374,
          checkInDate: '2026-12-01',
          checkOutDate: '2026-12-03',
          nights: 2,
          rooms: 1,
          totalPrice: 10000000,
        },
        tenant
      );
    } catch (err: any) {
      caughtError = true;
      assert(Boolean(err.message.includes('Out of rooms') || err.message.includes('PMS không trả về mã')), 'Bắt lỗi chính xác khi data: null');
    }
    assert(caughtError === true, 'Ném ngoại lệ thành công và tuyệt đối không sinh mã booking giả khi data là null');

    // Test 6: Multi-tenant propertyId isolation & strict error when tenant/propertyId is missing
    console.log('\n--- 6. Kiểm thử Multi-Tenant Property ID & Không fallback về 5636 ---');
    let missingTenantFailed = false;
    try {
      await service.getHotelInfo(undefined, 'vi');
    } catch (err: any) {
      missingTenantFailed = true;
      assert(err.message.includes('Property ID'), 'Ném lỗi rõ ràng khi không có tenant/propertyId, không fallback về 5636');
    }
    assert(missingTenantFailed === true, 'getHotelInfo từ chối chạy khi thiếu tenant/propertyId');

    const tenant5954: TenantConfig = {
      slug: 'eraapart',
      propertyId: '5954',
      name: 'ERA APARTMENT',
      enabled: true,
    };
    global.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
      lastFetchUrl = String(input);
      lastFetchOptions = init;
      if (lastFetchUrl.includes('/property/5954')) {
        return {
          ok: true,
          status: 200,
          statusText: 'OK',
          json: async () => ({
            data: {
              type: 'property',
              attributes: { id: 5954, title: 'Sontra Sea Hotel', photos: [], content: {} },
            },
          }),
        } as Response;
      }
      if (lastFetchUrl.includes('/SearchRoomTypes')) {
        return {
          ok: true,
          status: 200,
          statusText: 'OK',
          json: async () => ({ data: { type: 'search', attributes: [] } }),
        } as Response;
      }
      return { ok: false, status: 404, statusText: 'Not Found', json: async () => ({}) } as Response;
    };

    const hotel5954 = await service.getHotelInfo(tenant5954, 'vi');
    assert(lastFetchUrl.includes('/property/5954'), 'Gọi đúng endpoint /property/5954 cho tenant eraapart');
    assert(hotel5954?.propertyId === '5954' && hotel5954?.slug === 'eraapart', 'HotelData trả về đúng propertyId 5954 và slug eraapart');

    await service.searchRooms(
      { checkInDate: '2026-12-01', checkOutDate: '2026-12-02', rooms: 1, adults: 2, children: 0 },
      tenant5954,
      'vi'
    );
    assert(lastFetchUrl.includes('Property=5954'), 'SearchRoomTypes truyền đúng Property=5954 cho tenant eraapart');

    console.log('\n🎉 Hoàn thành kiểm thử PmsBookingService: TẤT CẢ TEST ĐỀU ĐẠT 100%!');
  } finally {
    global.fetch = originalFetch;
  }
}

runPmsServiceTests().catch((err) => {
  console.error('Unhandled test failure:', err);
  process.exit(1);
});
