/**
 * Quy tắc về sức chứa (Occupancy Rules) theo cấu trúc Mockdata:
 * - maxAdults: Số người lớn tối đa của hạng phòng
 * - maxChildren: Số trẻ em tối đa của hạng phòng
 * - maxOccupancy: Tổng số khách tối đa (người lớn + trẻ em)
 */

import { RoomType, SearchCriteria } from '../data/types';

export function isRoomSuitableForCriteria(room: RoomType, criteria: SearchCriteria): boolean {
  if (!room.isActive) return false;

  // Tính trung bình mỗi phòng cần chứa bao nhiêu khách
  const requiredRooms = Math.max(1, criteria.rooms);
  const adultsPerRoom = Math.ceil(criteria.adults / requiredRooms);
  const childrenPerRoom = Math.ceil(criteria.children / requiredRooms);
  const totalGuestsPerRoom = Math.ceil((criteria.adults + criteria.children) / requiredRooms);

  // Điều kiện kiểm tra
  const adultsOk = room.maxAdults >= adultsPerRoom;
  const childrenOk = room.maxChildren >= childrenPerRoom;
  const totalOccupancyOk = room.maxOccupancy >= totalGuestsPerRoom;

  return adultsOk && childrenOk && totalOccupancyOk;
}
