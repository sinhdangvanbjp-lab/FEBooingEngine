import { vietQrService, VietQrService } from '../vietQrService';
import { mockBookingService } from '../mockBookingService';
import paymentData from '../../data/mock/payment.json';

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
  console.log(`✓ PASS: ${message}`);
}

async function runTests() {
  console.log('=== BẮT ĐẦU KIỂM THỬ VIETQR SERVICE VÀ BOOKING ENGINE ===\n');

  const sampleConfig = paymentData;

  // Test 1: Booking có tổng tiền 2.500.000 VND: QR phải chứa đúng 2.500.000
  {
    const result1 = vietQrService.generateQr({
      bookingCode: '001234',
      totalAmount: 2500000,
      paymentConfig: sampleConfig,
    });
    assert(result1.isValid === true, 'Test 1.1: Tạo QR hợp lệ với tổng tiền 2.500.000');
    assert(result1.qrUrl!.includes('amount=2500000'), 'Test 1.2: QR URL chứa đúng tham số amount=2500000');
    assert(result1.displayInfo?.totalAmount === 2500000, 'Test 1.3: displayInfo tổng tiền là 2.500.000');
  }

  // Test 2: Booking khác có tổng tiền 3.800.000 VND: QR phải chứa đúng 3.800.000
  {
    const result2 = vietQrService.generateQr({
      bookingCode: '005678',
      totalAmount: 3800000,
      paymentConfig: sampleConfig,
    });
    assert(result2.isValid === true, 'Test 2.1: Tạo QR hợp lệ với tổng tiền 3.800.000');
    assert(result2.qrUrl!.includes('amount=3800000'), 'Test 2.2: QR URL chứa đúng tham số amount=3800000');
    assert(result2.displayInfo?.totalAmount === 3800000, 'Test 2.3: displayInfo tổng tiền là 3.800.000');
  }

  // Test 3: Hai booking phải có nội dung chuyển khoản khác nhau (addInfo)
  {
    const bookingA = vietQrService.generateQr({ bookingCode: 'BK_001', totalAmount: 1000000, paymentConfig: sampleConfig });
    const bookingB = vietQrService.generateQr({ bookingCode: 'BK_002', totalAmount: 1000000, paymentConfig: sampleConfig });
    assert(bookingA.qrUrl !== bookingB.qrUrl, 'Test 3.1: Hai QR URL của 2 booking khác nhau');
    assert(bookingA.qrUrl!.includes('addInfo=BK_001'), 'Test 3.2: QR Booking A chứa addInfo=BK_001');
    assert(bookingB.qrUrl!.includes('addInfo=BK_002'), 'Test 3.3: QR Booking B chứa addInfo=BK_002');
    assert(bookingA.displayInfo?.transferContent !== bookingB.displayInfo?.transferContent, 'Test 3.4: Nội dung chuyển khoản hiển thị khác nhau');
  }

  // Test 4: Thay đổi thông tin ngân hàng trong Payment: QR phải sử dụng thông tin mới
  {
    const customPaymentConfig = {
      paymentMethods: {
        bankTransfer: {
          enabled: true,
          provider: 'VIETQR',
          bank: {
            bankCode: 'VCB',
            bankBin: '970436', // Vietcombank
            bankName: 'Ngân hàng TMCP Ngoại thương Việt Nam',
            accountNumber: '9988776655',
            accountName: 'NGUYEN VAN A',
          },
          qrConfig: {
            template: 'compact',
            currency: 'VND',
            includeAmount: true,
            includeTransferContent: true,
            transferContentPrefix: 'BOOKING',
          },
        },
      },
    };

    const customResult = vietQrService.generateQr({
      bookingCode: '009999',
      totalAmount: 1500000,
      paymentConfig: customPaymentConfig,
    });

    assert(customResult.isValid === true, 'Test 4.1: Tạo QR thành công với config mới');
    assert(customResult.qrUrl!.includes('970436-9988776655-compact.png'), 'Test 4.2: QR URL chứa mã BIN và STK mới');
    assert(customResult.qrUrl!.includes('accountName=NGUYEN+VAN+A') || customResult.qrUrl!.includes('accountName=NGUYEN%20VAN%20A'), 'Test 4.3: QR URL chứa tên chủ tài khoản mới được URL encode');
    assert(customResult.displayInfo?.bankName === 'Ngân hàng TMCP Ngoại thương Việt Nam', 'Test 4.4: Tên ngân hàng mới cập nhật trong displayInfo');
  }

  // Test 5: Thiếu thông tin ngân hàng hoặc dữ liệu không hợp lệ -> Không tạo QR và không fallback Mock Data
  {
    const resNoConfig = vietQrService.generateQr({
      bookingCode: '001',
      totalAmount: 100000,
    });
    assert(resNoConfig.isValid === false, 'Test 5.0: Không fallback sang Mock Data khi chưa có cấu hình ngân hàng');

    // Thiếu mã BIN
    const invalidConfigNoBin = {
      paymentMethods: {
        bankTransfer: {
          enabled: true,
          bank: {
            bankBin: '',
            bankName: 'Test Bank',
            accountNumber: '123456',
            accountName: 'TEST',
          },
        },
      },
    };
    const resNoBin = vietQrService.generateQr({
      bookingCode: '001',
      totalAmount: 100000,
      paymentConfig: invalidConfigNoBin,
    });
    assert(resNoBin.isValid === false, 'Test 5.1: Không tạo QR khi thiếu mã BIN');
    assert(typeof resNoBin.errorMessage === 'string' && resNoBin.errorMessage.length > 0, 'Test 5.2: Trả về thông báo lỗi thích hợp khi thiếu BIN');

    // Thiếu mã booking
    const resNoBooking = vietQrService.generateQr({
      bookingCode: '',
      totalAmount: 100000,
      paymentConfig: sampleConfig,
    });
    assert(resNoBooking.isValid === false, 'Test 5.3: Không tạo QR khi thiếu mã booking');

    // Tổng tiền <= 0
    const resZeroAmount = vietQrService.generateQr({
      bookingCode: '001',
      totalAmount: 0,
      paymentConfig: sampleConfig,
    });
    assert(resZeroAmount.isValid === false, 'Test 5.4: Không tạo QR khi tổng tiền <= 0');

    // Tổng tiền âm
    const resNegativeAmount = vietQrService.generateQr({
      bookingCode: '001',
      totalAmount: -50000,
      paymentConfig: sampleConfig,
    });
    assert(resNegativeAmount.isValid === false, 'Test 5.5: Không tạo QR khi tổng tiền âm');
  }

  // Test 6: Không ảnh hưởng đến phương thức Thanh toán tại khách sạn
  {
    const hotelBookingPayload = {
      hotelId: 'Elysian Home',
      roomTypeId: 'RT001',
      ratePlanId: 'RP001',
      checkInDate: '2026-11-06',
      checkOutDate: '2026-11-07',
      nights: 1,
      rooms: 1,
      adults: 2,
      children: 0,
      totalPrice: 780000,
      paymentMethod: 'hotel',
    };

    const bookingRes = await mockBookingService.createBooking(hotelBookingPayload);
    assert(bookingRes.success === true, 'Test 6.1: Tạo booking cho phương thức thanh toán tại khách sạn thành công');
    assert(bookingRes.bookingCode.length >= 6, 'Test 6.2: Sinh mã booking hợp lệ cho phương thức khách sạn');
    assert(bookingRes.bookingStatus === 'Chờ xác nhận', 'Test 6.3: Booking status là Chờ xác nhận');
    assert(bookingRes.paymentStatus === 'Chưa thanh toán', 'Test 6.4: Payment status là Chưa thanh toán');
  }

  // Test 7: Kiểm tra tính đồng nhất của dữ liệu thanh toán khi truyền cấu hình
  {
    const currentBank = paymentData.paymentMethods.bankTransfer.bank;
    const currentResult = vietQrService.generateQr({
      bookingCode: '000993',
      totalAmount: 780000,
      paymentConfig: sampleConfig,
    });
    assert(currentResult.displayInfo?.bankBin === currentBank.bankBin, 'Test 7.1: BankBin trùng khớp cấu hình');
    assert(currentResult.displayInfo?.accountNumber === currentBank.accountNumber, 'Test 7.2: Số tài khoản trùng khớp cấu hình');
    assert(currentResult.displayInfo?.accountName === currentBank.accountName, 'Test 7.3: Tên tài khoản trùng khớp cấu hình');
    assert(currentResult.displayInfo?.bankName === currentBank.bankName, 'Test 7.4: Tên ngân hàng trùng khớp cấu hình');
    assert(currentResult.displayInfo?.transferContent === '000993', 'Test 7.5: Nội dung chuyển khoản là mã booking 000993');
  }

  // Test 8: Đọc cấu hình ngân hàng từ biến môi trường VITE_TENANT_PAYMENTS theo từng Tenant
  {
    process.env.VITE_TENANT_PAYMENTS = JSON.stringify([
      {
        slug: 'eraapart',
        propertyId: '5954',
        paymentMethods: paymentData.paymentMethods,
      },
    ]);
    vietQrService.clearCache();

    const eraResult = vietQrService.generateQr({
      bookingCode: 'CT000316',
      totalAmount: 1500000,
      tenant: { slug: 'eraapart', propertyId: '5954', name: 'ERA APARTMENT', enabled: true },
    });
    assert(eraResult.isValid === true, 'Test 8.1: Tạo QR thành công từ VITE_TENANT_PAYMENTS cho eraapart (5954)');
    assert(
      Boolean(eraResult.qrUrl?.includes('970415-0937730678-qr_only.png')),
      'Test 8.2: QR URL sử dụng đúng bankBin, STK và template qr_only từ VITE_TENANT_PAYMENTS'
    );
    assert(eraResult.displayInfo?.accountName === 'HUYNH THI CAM VAN', 'Test 8.3: Đúng tên chủ tài khoản từ VITE_TENANT_PAYMENTS');

    const otherTenantResult = vietQrService.generateQr({
      bookingCode: 'CT000317',
      totalAmount: 1500000,
      tenant: { slug: 'elysian', propertyId: '5636', name: 'Elysian', enabled: true },
    });
    assert(
      otherTenantResult.isValid === false,
      'Test 8.4: Tenant khác chưa cấu hình ngân hàng không bị trộn cấu hình của eraapart'
    );
  }

  console.log('\n🎉 TẤT CẢ CÁC BÀI TEST ĐỀU ĐẠT THÀNH CÔNG 100%!');
}

runTests().catch((err) => {
  console.error('Test thất bại:', err);
  process.exit(1);
});
