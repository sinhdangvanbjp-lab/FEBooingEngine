/**
 * Giao diện dịch vụ (Service Interface) cho Booking Engine.
 * Định nghĩa chuẩn các phương thức truy xuất dữ liệu để dễ dàng thay thế
 * nguồn dữ liệu từ Mockdata sang PMS API thực tế mà không cần sửa đổi các tầng khác.
 */

import {
  RoomType,
  RatePlan,
  RoomTypeWithRatePlans,
  HotelData,
  SearchCriteria,
  HotelPolicyItem,
} from "../data/types";
import type { TenantConfig } from "./tenant.service";

export interface IBookingService {
  /**
   * Lấy danh sách toàn bộ hạng phòng
   */
  getRoomTypes(tenant?: TenantConfig): Promise<RoomType[]>;

  /**
   * Lấy chi tiết một hạng phòng theo ID
   */
  getRoomTypeById(id: string, tenant?: TenantConfig): Promise<RoomType | null>;

  /**
   * Lấy toàn bộ danh sách gói giá
   */
  getRatePlans(tenant?: TenantConfig): Promise<RatePlan[]>;

  /**
   * Lấy danh sách các gói giá tương ứng với một hạng phòng (qua roomTypeId)
   */
  getRatePlansByRoomTypeId(
    roomTypeId: string,
    tenant?: TenantConfig,
  ): Promise<RatePlan[]>;

  /**
   * Lấy danh sách hạng phòng đã liên kết kèm các gói giá tương ứng
   */
  getRoomTypesWithRatePlans(
    tenant?: TenantConfig,
    lang?: string,
  ): Promise<RoomTypeWithRatePlans[]>;

  /**
   * Lấy thông tin cấu hình khách sạn (theo Tenant xác định)
   */
  getHotelInfo(tenant?: TenantConfig, lang?: string): Promise<HotelData | null>;

  /**
   * Gửi điều kiện tìm kiếm phòng đến service
   */
  searchRooms(
    criteria: SearchCriteria,
    tenant?: TenantConfig,
    lang?: string,
  ): Promise<RoomTypeWithRatePlans[]>;

  /**
   * Gửi yêu cầu tạo booking về hệ thống PMS
   */
  createBooking(
    bookingPayload: any,
    tenant?: TenantConfig,
  ): Promise<{
    success: boolean;
    bookingCode: string;
    imageUrl?: string | null;
    bookingStatus?: string;
    paymentStatus?: string;
    message?: string;
  }>;

  /**
   * Gửi email xác nhận đặt phòng từ hệ thống PMS
   * POST /api/email/send-confirmation
   */
  sendConfirmationEmail(
    params: SendConfirmationEmailParams,
    tenant?: TenantConfig,
  ): Promise<{
    success: boolean;
    message?: string;
  }>;

  /**
   * Xác thực Google reCAPTCHA v2 token với Backend PMS
   * POST /api/form/submit
   */
  verifyCaptcha(captchaToken: string): Promise<{
    success: boolean;
    message?: string;
  }>;

  /**
   * Lấy danh sách chính sách khách sạn (policy) theo ngôn ngữ
   * GET /api/policy?hotelId=...&lang=...
   */
  getPolicies?(
    tenant?: TenantConfig,
    lang?: string,
  ): Promise<HotelPolicyItem[]>;

  /**
   * Cập nhật thông tin booking hoặc ghi nhận thanh toán về hệ thống PMS
   */
  modifyBooking?(
    modifyPayload: any,
    tenant?: TenantConfig,
  ): Promise<{
    success: boolean;
    bookingCode?: string;
    message?: string;
    data?: any;
  }>;
}

export interface SendConfirmationEmailParams {
  propertyId?: number;
  reservationCode: string;
  imageUrl?: string | null;
  cultureCode?: string;
  qrString?: string | null;
  isCash?: boolean;
  accountHolder?: string | null;
  accountNumber?: string | null;
  bankName?: string | null;
  amount?: number;
}
