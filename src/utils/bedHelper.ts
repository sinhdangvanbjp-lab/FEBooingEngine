import { RoomBed, RoomType } from '../data/types';

/**
 * Định dạng danh sách giường từ mảng `beds` của API theo quy tắc:
 * - Mỗi loại giường: `{quantity} {nameByLang}`
 * - Nếu `nameByLang` rỗng hoặc null thì dùng `name`
 * - Nếu có nhiều loại giường, nối bằng `' + '`
 * - Không hardcode số lượng hoặc tên giường
 */
export function formatBedsArray(beds?: RoomBed[] | null): string {
  if (!Array.isArray(beds) || beds.length === 0) {
    return '';
  }

  return beds
    .map((bed) => {
      if (!bed) return '';
      const nameByLang = typeof bed.nameByLang === 'string' ? bed.nameByLang.trim() : '';
      const fallbackName = typeof bed.name === 'string' ? bed.name.trim() : '';
      const resolvedName = nameByLang || fallbackName;
      if (!resolvedName) return '';

      const hasQuantity =
        bed.quantity !== null &&
        bed.quantity !== undefined &&
        String(bed.quantity).trim() !== '';

      if (hasQuantity) {
        const qty = Number(bed.quantity);
        if (Number.isNaN(qty) || qty <= 0) {
          return '';
        }
        return `${qty} ${resolvedName}`;
      }

      return resolvedName;
    })
    .filter((part) => part.length > 0)
    .join(' + ');
}

/**
 * Định dạng thông tin giường thống nhất cho một hạng phòng:
 * - Ưu tiên dữ liệu từ mảng `beds` trong response API.
 * - Chỉ dùng `bedConfiguration` có sẵn khi dữ liệu ở chế độ Mock (không có mảng `beds`).
 */
export function formatRoomBeds(
  room?: Pick<RoomType, 'beds' | 'bedConfiguration'> | null
): string {
  if (!room) return '';
  if (Array.isArray(room.beds)) {
    return formatBedsArray(room.beds);
  }
  return typeof room.bedConfiguration === 'string' ? room.bedConfiguration.trim() : '';
}
