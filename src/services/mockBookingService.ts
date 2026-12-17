/**
 * MockBookingService - Triển khai IBookingService sử dụng Mock Data Registry theo propertyId.
 * Đảm bảo:
 * 1. Dữ liệu phòng, giá, ảnh, chính sách và thông tin khách sạn luôn gắn với đúng propertyId của Tenant.
 * 2. Tuyệt đối không fallback sang dữ liệu của Tenant khác nếu Tenant chưa có cấu hình.
 * 3. Hoạt động dưới dạng bất đồng bộ (async/Promise) để tương thích hoàn toàn khi chuyển sang API PMS.
 */

import { IBookingService } from './bookingServiceInterface';
import { RoomType, RatePlan, RoomTypeWithRatePlans, HotelData, SearchCriteria, HotelPolicyItem } from '../data/types';
import { getTenantMockData, TenantMockData } from '../data/mockRegistry';
import { tenantService, TenantConfig } from './tenant.service';
import { filterSuitableRoomTypes } from '../rules/bookingRules';

export class MockBookingService implements IBookingService {
  /**
   * Xác định bộ Mock Data của Tenant đang hoạt động
   */
  private getMockDataForTenant(tenant?: TenantConfig): TenantMockData | null {
    const propertyId = tenant?.propertyId || tenantService.getCurrentTenant()?.propertyId;
    if (!propertyId) return null;
    return getTenantMockData(propertyId);
  }

  /**
   * Lấy danh sách hạng phòng theo Tenant
   */
  async getRoomTypes(tenant?: TenantConfig): Promise<RoomType[]> {
    const mockData = this.getMockDataForTenant(tenant);
    if (!mockData) return [];
    return structuredClone(mockData.roomTypes);
  }

  /**
   * Lấy chi tiết hạng phòng theo ID và Tenant
   */
  async getRoomTypeById(id: string, tenant?: TenantConfig): Promise<RoomType | null> {
    const mockData = this.getMockDataForTenant(tenant);
    if (!mockData) return null;
    const room = mockData.roomTypes.find((item) => item.id === id);
    return room ? structuredClone(room) : null;
  }

  /**
   * Lấy danh sách toàn bộ gói giá theo Tenant
   */
  async getRatePlans(tenant?: TenantConfig): Promise<RatePlan[]> {
    const mockData = this.getMockDataForTenant(tenant);
    if (!mockData) return [];
    return structuredClone(mockData.ratePlans);
  }

  /**
   * Lấy danh sách gói giá theo roomTypeId và Tenant
   */
  async getRatePlansByRoomTypeId(roomTypeId: string, tenant?: TenantConfig): Promise<RatePlan[]> {
    const mockData = this.getMockDataForTenant(tenant);
    if (!mockData) return [];
    const plans = mockData.ratePlans.filter((plan) => plan.roomTypeId === roomTypeId);
    return structuredClone(plans);
  }

  /**
   * Kết hợp dữ liệu hạng phòng và các gói giá tương ứng của Tenant
   */
  async getRoomTypesWithRatePlans(tenant?: TenantConfig): Promise<RoomTypeWithRatePlans[]> {
    const mockData = this.getMockDataForTenant(tenant);
    if (!mockData) return [];

    const roomTypes = structuredClone(mockData.roomTypes);
    const ratePlans = structuredClone(mockData.ratePlans);

    return roomTypes.map((room) => {
      const associatedPlans = ratePlans.filter((plan) => plan.roomTypeId === room.id);
      return {
        ...room,
        ratePlans: associatedPlans,
      };
    });
  }

  /**
   * Lấy thông tin cấu hình khách sạn theo Tenant
   */
  async getHotelInfo(tenant?: TenantConfig): Promise<HotelData | null> {
    const mockData = this.getMockDataForTenant(tenant);
    if (!mockData) return null;

    const data = structuredClone(mockData.hotel);
    if (tenant) {
      data.propertyId = tenant.propertyId;
      data.slug = tenant.slug;
    }
    return data;
  }

  /**
   * Tiếp nhận điều kiện tìm kiếm và trả về danh sách phòng kết hợp gói giá phù hợp của Tenant
   */
  async searchRooms(criteria: SearchCriteria, tenant?: TenantConfig): Promise<RoomTypeWithRatePlans[]> {
    const allRooms = await this.getRoomTypesWithRatePlans(tenant);
    if (!allRooms || allRooms.length === 0) {
      return [];
    }
    return filterSuitableRoomTypes(allRooms, criteria);
  }

  /**
   * Gửi yêu cầu tạo booking về hệ thống PMS
   */
  async createBooking(bookingPayload: any, tenant?: TenantConfig): Promise<{
    success: boolean;
    bookingCode: string;
    imageUrl?: string | null;
    bookingStatus: string;
    paymentStatus: string;
    message?: string;
  }> {
    await new Promise((resolve) => setTimeout(resolve, 350));
    const randomNum = Math.floor(Math.random() * 900000) + 1000;
    const bookingCode = String(randomNum).padStart(6, '0');
    const propertyId = tenant?.propertyId || tenantService.getCurrentTenant()?.propertyId || 'UNKNOWN';
    const imageUrl =
      typeof bookingPayload?.image === 'string' && bookingPayload.image.trim().length > 0
        ? bookingPayload.image.trim()
        : null;

    return {
      success: true,
      bookingCode,
      imageUrl,
      bookingStatus: 'Chờ xác nhận',
      paymentStatus: 'Chưa thanh toán',
      message: `Booking created successfully for property ${propertyId}`,
    };
  }

  /**
   * Gửi email xác nhận đặt phòng (Mock)
   */
  async sendConfirmationEmail(
    _params: {
      propertyId?: number;
      reservationCode: string;
      imageUrl?: string | null;
      cultureCode?: string;
    },
    _tenant?: TenantConfig
  ): Promise<{
    success: boolean;
    message?: string;
  }> {
    await new Promise((resolve) => setTimeout(resolve, 150));
    return {
      success: true,
      message: 'Email is being sent.',
    };
  }

  /**
   * Xác thực Google reCAPTCHA token (Mock)
   */
  async verifyCaptcha(captchaToken: string): Promise<{
    success: boolean;
    message?: string;
  }> {
    await new Promise((resolve) => setTimeout(resolve, 150));
    if (!captchaToken || !captchaToken.trim()) {
      throw new Error('Vui lòng xác nhận captcha');
    }
    return {
      success: true,
      message: 'Gửi thành công!',
    };
  }

  /**
   * Lấy danh sách chính sách khách sạn theo thứ tự 5 -> 3 -> 8 -> 4 (Mock)
   */
  async getPolicies(tenant?: TenantConfig, lang: string = 'vi'): Promise<HotelPolicyItem[]> {
    const mockData = this.getMockDataForTenant(tenant);
    const hotel = mockData?.hotel;
    const propertyId = Number(tenant?.propertyId || hotel?.propertyId || 5636);
    const checkIn = hotel?.checkInTime || '14:00';
    const checkOut = hotel?.checkOutTime || '12:00';
    const isEn = lang === 'en';
    const langCode = isEn ? 'en-US' : 'vi-VN';

    if (isEn) {
      return [
        {
          hotelId: propertyId,
          policyId: 5,
          name: 'General',
          description: 'General hotel policy',
          detail: `<ul><li>Smoking is not permitted inside guest rooms.</li><li>Featured amenities: ${hotel?.amenities?.slice(0, 6).join(', ') || 'Free Wi-Fi, Air conditioning, 24h Front desk'}.</li><li>All displayed room rates include VAT and service charges.</li></ul>`,
          langCode,
        },
        {
          hotelId: propertyId,
          policyId: 3,
          name: 'Cancellation',
          description: 'Cancellation policy',
          detail: '<ul><li>Cancellation conditions apply according to the selected rate plan.</li><li>Free cancellation up to 3 days before check-in unless otherwise stated on promotional or non-refundable rates.</li></ul>',
          langCode,
        },
        {
          hotelId: propertyId,
          policyId: 8,
          name: 'Registration',
          description: 'Check-in policy',
          detail: `<ul><li>Check-in time: <strong>From ${checkIn}</strong></li><li>Check-out time: <strong>Before ${checkOut}</strong></li><li>Please present a valid ID card or Passport matching the booking details upon check-in.</li></ul>`,
          langCode,
        },
        {
          hotelId: propertyId,
          policyId: 4,
          name: 'Payment',
          description: 'Payment policy',
          detail: '<ul><li>Bookings are confirmed upon completion of payment or required deposit.</li><li>Accepted methods: Bank transfer (VietQR) or Pay at Hotel (depending on the rate plan).</li></ul>',
          langCode,
        },
      ];
    }

    return [
      {
        hotelId: propertyId,
        policyId: 5,
        name: 'General',
        description: 'Chính sách chung',
        detail: `<ul><li>Không hút thuốc trong phòng nghỉ.</li><li>Tiện ích phục vụ: ${hotel?.amenities?.slice(0, 6).join(', ') || 'Wi-Fi miễn phí, Điều hòa, Lễ tân 24h'}.</li><li>Toàn bộ giá phòng hiển thị đã bao gồm thuế VAT và phí dịch vụ theo quy định hiện hành.</li></ul>`,
        langCode,
      },
      {
        hotelId: propertyId,
        policyId: 3,
        name: 'Cancellation',
        description: 'Chính sách hủy phòng',
        detail: '<ul><li>Áp dụng theo điều kiện của gói giá đã chọn.</li><li>Hỗ trợ hủy miễn phí trước ngày nhận phòng 3 ngày đối với các gói giá tiêu chuẩn (trừ gói không hoàn hủy hoặc khuyến mãi đặc biệt).</li></ul>',
        langCode,
      },
      {
        hotelId: propertyId,
        policyId: 8,
        name: 'Registration',
        description: 'Quy định nhận phòng',
        detail: `<ul><li>Thời gian nhận phòng (Check-in): <strong>Từ ${checkIn}</strong> hàng ngày.</li><li>Thời gian trả phòng (Check-out): <strong>Trước ${checkOut}</strong> trưa ngày rời đi.</li><li>Quý khách vui lòng xuất trình CCCD/CMND hoặc Hộ chiếu còn hiệu lực trùng khớp thông tin đặt phòng khi làm thủ tục nhận phòng.</li></ul>`,
        langCode,
      },
      {
        hotelId: propertyId,
        policyId: 4,
        name: 'Payment',
        description: 'Chính sách thanh toán',
        detail: '<ul><li>Đặt phòng được xác nhận sau khi hoàn tất thanh toán hoặc đặt cọc theo quy định của từng gói giá.</li><li>Hỗ trợ thanh toán chuyển khoản ngân hàng (VietQR) hoặc thanh toán tại khách sạn tùy theo gói giá.</li></ul>',
        langCode,
      },
    ];
  }

  /**
   * Cập nhật thông tin booking / thanh toán (Mock)
   */
  async modifyBooking(modifyPayload: any, tenant?: TenantConfig): Promise<{
    success: boolean;
    bookingCode?: string;
    message?: string;
    data?: any;
  }> {
    await new Promise((resolve) => setTimeout(resolve, 300));
    return {
      success: true,
      bookingCode: modifyPayload?.bookCode,
      message: 'Modify booking successful (mock)',
      data: modifyPayload,
    };
  }
}

export const mockBookingService = new MockBookingService();
