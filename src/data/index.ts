/**
 * Quản lý và cung cấp dữ liệu Mock cho Blue Jay Booking Engine.
 * Giữ nguyên ID, giá trị và quan hệ giữa các thực thể, không tự ý chỉnh sửa hay tạo dữ liệu giả lập.
 */

import roomTypesData from './mock/roomTypes.json';
import ratePlansData from './mock/ratePlans.json';
import hotelData from './mock/hotel.json';
import paymentData from './mock/payment.json';
import { RoomType, RatePlan, HotelData } from './types';

export * from './types';
export * from './mockRegistry';

// Dữ liệu thô từ mock data
export const RAW_ROOM_TYPES: RoomType[] = roomTypesData.roomTypes as RoomType[];
export const RAW_RATE_PLANS: RatePlan[] = ratePlansData.ratePlans as RatePlan[];
export const RAW_HOTEL_DATA: HotelData = hotelData.hotel as HotelData;
export const RAW_PAYMENT_DATA = paymentData;

export const DEMO_NOTICES = {
  roomTypes: roomTypesData._demoNotice,
  ratePlans: ratePlansData._demoNotice,
};
