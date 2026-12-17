/**
 * Quy tắc nghiệp vụ cho Đặt phòng (Booking Rules theo PRD-01)
 *
 * Quy tắc:
 * 1. Single Room Type Booking: Không cho phép lựa chọn nhiều hạng phòng khác nhau trong cùng một booking.
 * 2. Tính toán tổng tiền theo: Giá mỗi đêm * Số đêm * Số phòng.
 * 3. Hạng phòng hợp lệ phải thỏa mãn quy tắc sức chứa và trạng thái isActive = true.
 * 4. Gói giá hợp lệ phải có isActive = true và thuộc về đúng roomTypeId.
 */

import { RoomType, RatePlan, SearchCriteria, BookingSelection, RoomTypeWithRatePlans } from '../data/types';
import { isRoomSuitableForCriteria } from './occupancyRules';
import { calculateNights } from '../utils/date';

export const BOOKING_RULES = {
  ALLOW_MULTI_ROOM_TYPES_PER_BOOKING: false, // Rule BE: Chỉ 1 loại hạng phòng trên mỗi lượt booking
  MAX_ROOMS_PER_BOOKING: 9,
  DEFAULT_ROOMS_COUNT: 1,
};

/**
 * Lọc danh sách hạng phòng phù hợp với điều kiện tìm kiếm và quy tắc sức chứa
 */
export function filterSuitableRoomTypes(
  rooms: RoomTypeWithRatePlans[],
  criteria: SearchCriteria
): RoomTypeWithRatePlans[] {
  return rooms.filter((room) => {
    if (!room.isActive) return false;
    // Phải có ít nhất 1 gói giá khả dụng
    const hasActivePlans = room.ratePlans && room.ratePlans.some((p) => p.isActive);
    if (!hasActivePlans) return false;

    // Kiểm tra sức chứa
    return isRoomSuitableForCriteria(room, criteria);
  });
}

/**
 * Tính toán thông tin tóm tắt đặt phòng khi khách hàng chọn gói giá
 */
export function createBookingSelection(
  roomType: RoomType,
  ratePlan: RatePlan,
  criteria: SearchCriteria,
  selectedRooms: number = 1
): BookingSelection {
  // Kiểm tra liên kết ID giữa RoomType và RatePlan
  if (ratePlan.roomTypeId !== roomType.id) {
    throw new Error(`Gói giá ${ratePlan.id} không thuộc hạng phòng ${roomType.id}`);
  }

  const nights = Math.max(1, calculateNights(criteria.checkInDate, criteria.checkOutDate));
  const validRooms = Math.max(1, selectedRooms);
  const totalPrice = ratePlan.pricePerNight * nights * validRooms;

  return {
    roomType,
    ratePlan,
    criteria: { ...criteria, rooms: validRooms },
    selectedRooms: validRooms,
    nights,
    totalPrice,
  };
}
