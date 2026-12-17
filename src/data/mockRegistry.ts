/**
 * @file mockRegistry.ts
 * @description Mock Data Registry quản lý ánh xạ dữ liệu theo propertyId.
 * - Ánh xạ propertyId -> Bộ Mock Data tương ứng (hotel, roomTypes, ratePlans, payment).
 * - PROP_001 (Hotel A / Elysian): Sử dụng toàn bộ Mock Data hiện tại.
 * - Các propertyId khác (như PROP_002 - Hotel B) nếu chưa cấu hình sẽ trả về null / chưa được cấu hình.
 * - Tuyệt đối không fallback sang dữ liệu của Tenant khác.
 */

import roomTypesData from './mock/roomTypes.json';
import ratePlansData from './mock/ratePlans.json';
import hotelData from './mock/hotel.json';
import paymentData from './mock/payment.json';
import { RoomType, RatePlan, HotelData } from './types';

export interface TenantMockData {
  propertyId: string;
  hotel: HotelData;
  roomTypes: RoomType[];
  ratePlans: RatePlan[];
  payment?: any;
}

// Bộ Mock Data gốc của Khách sạn hiện tại (Elysian Home / Hotel A)
const ELYSIAN_HOTEL_DATA: HotelData = {
  ...(hotelData.hotel as HotelData),
  propertyId: 'PROP_001',
  slug: 'elysian',
};

const ELYSIAN_ROOM_TYPES: RoomType[] = roomTypesData.roomTypes as RoomType[];
const ELYSIAN_RATE_PLANS: RatePlan[] = ratePlansData.ratePlans as RatePlan[];
const ELYSIAN_PAYMENT_DATA = paymentData;

// Registry ánh xạ từng propertyId với bộ Mock Data riêng
const MOCK_REGISTRY: Record<string, TenantMockData> = {
  // PROP_001: Liên kết 100% với bộ Mock Data hiện tại của Hotel A / Elysian
  PROP_001: {
    propertyId: 'PROP_001',
    hotel: ELYSIAN_HOTEL_DATA,
    roomTypes: ELYSIAN_ROOM_TYPES,
    ratePlans: ELYSIAN_RATE_PLANS,
    payment: ELYSIAN_PAYMENT_DATA,
  },
  // PROP_002 (Hotel B): Chưa có dữ liệu cấu hình riêng -> không khai báo
};

/**
 * Kiểm tra xem một propertyId đã có bộ Mock Data cấu hình riêng hay chưa
 */
export function hasTenantMockData(propertyId?: string | null): boolean {
  if (!propertyId) return false;
  return Boolean(MOCK_REGISTRY[propertyId]);
}

/**
 * Lấy bộ Mock Data theo propertyId
 * Trả về null nếu tenant chưa có cấu hình, tuyệt đối không fallback sang tenant khác
 */
export function getTenantMockData(propertyId?: string | null): TenantMockData | null {
  if (!propertyId) return null;
  const data = MOCK_REGISTRY[propertyId];
  if (!data) return null;
  return data;
}

/**
 * Hỗ trợ mở rộng: Đăng ký Mock Data cho khách sạn mới mà không cần sửa UI
 */
export function registerTenantMockData(mockData: TenantMockData): void {
  MOCK_REGISTRY[mockData.propertyId] = mockData;
}
