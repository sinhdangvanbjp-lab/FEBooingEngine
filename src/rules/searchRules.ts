/**
 * Quy tắc nghiệp vụ và xác thực dữ liệu tìm kiếm (PRD-01 - Khu vực 2).
 * Chuẩn bị sẵn logic kiểm tra hợp lệ theo đặc tả:
 * - Ngày nhận phòng >= ngày hiện tại
 * - Ngày trả phòng > ngày nhận phòng
 * - Số phòng >= 1
 * - Người lớn >= 1
 * - Trẻ em >= 0
 */

import { SearchCriteria } from '../data/types';

export interface ValidationResult {
  isValid: boolean;
  errors: Record<string, string>;
}

export function validateSearchCriteria(criteria: SearchCriteria, lang: string = 'vi'): ValidationResult {
  const errors: Record<string, string> = {};
  const isEn = lang === 'en';

  const todayStr = new Date().toISOString().split('T')[0];

  if (!criteria.checkInDate) {
    errors.checkInDate = isEn ? 'Please select a check-in date.' : 'Vui lòng chọn ngày nhận phòng.';
  } else if (criteria.checkInDate < todayStr) {
    errors.checkInDate = isEn ? 'Check-in date cannot be in the past.' : 'Ngày nhận phòng không được nhỏ hơn ngày hiện tại.';
  }

  if (!criteria.checkOutDate) {
    errors.checkOutDate = isEn ? 'Please select a check-out date.' : 'Vui lòng chọn ngày trả phòng.';
  } else if (criteria.checkInDate && criteria.checkOutDate <= criteria.checkInDate) {
    errors.checkOutDate = isEn ? 'Check-out date must be at least 1 night after check-in.' : 'Ngày trả phòng phải sau ngày nhận phòng ít nhất 1 đêm.';
  }

  if (!criteria.rooms || criteria.rooms < 1) {
    errors.rooms = isEn ? 'Minimum 1 room required.' : 'Số phòng phải tối thiểu là 1.';
  }

  if (!criteria.adults || criteria.adults < 1) {
    errors.adults = isEn ? 'Minimum 1 adult required.' : 'Số người lớn phải tối thiểu là 1.';
  }

  if (criteria.children < 0) {
    errors.children = isEn ? 'Number of children cannot be negative.' : 'Số trẻ em không được là số âm.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

/**
 * Giá trị tìm kiếm mặc định theo PRD-01:
 * - Ngày nhận phòng: Ngày hiện tại
 * - Ngày trả phòng: Ngày hiện tại + 1
 * - Số phòng: 1
 * - Người lớn: 2
 * - Trẻ em: 0
 */
export function getDefaultSearchCriteria(): SearchCriteria {
  const today = new Date();
  const tomorrow = new Date();
  tomorrow.setDate(today.getDate() + 1);

  return {
    checkInDate: today.toISOString().split('T')[0],
    checkOutDate: tomorrow.toISOString().split('T')[0],
    rooms: 1,
    adults: 2,
    children: 0,
  };
}

function isValidIsoDate(dateStr: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const [year, month, day] = dateStr.split('-').map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

function addDaysIso(dateStr: string, days: number): string {
  const [year, month, day] = dateStr.split('-').map(Number);
  const next = new Date(Date.UTC(year, month - 1, day + days));
  const y = next.getUTCFullYear();
  const m = String(next.getUTCMonth() + 1).padStart(2, '0');
  const d = String(next.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseStrictInt(raw: string | null): number | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const parsed = Number.parseInt(trimmed, 10);
  return Number.isSafeInteger(parsed) ? parsed : null;
}

function getQueryParamIgnoreCase(params: URLSearchParams, key: string): string | null {
  const exact = params.get(key);
  if (exact !== null) return exact;

  const targetLower = key.toLowerCase();
  for (const [k, v] of params.entries()) {
    if (k.toLowerCase() === targetLower) {
      return v;
    }
  }
  return null;
}

/**
 * Đọc điều kiện tìm kiếm từ URL query parameters (hỗ trợ tích hợp Google Hotel / deep-link):
 * - checkin (YYYY-MM-DD)
 * - checkout (YYYY-MM-DD)
 * - adults (số nguyên >= 1)
 * - children (số nguyên >= 0)
 * - rooms (số nguyên >= 1)
 * Nếu không có query parameter hợp lệ thì giữ nguyên giá trị mặc định từ getDefaultSearchCriteria().
 */
export function getSearchCriteriaFromUrl(searchString?: string): SearchCriteria {
  const defaults = getDefaultSearchCriteria();

  let rawQuery = searchString ?? '';
  if (searchString === undefined && typeof window !== 'undefined') {
    rawQuery = window.location.search || '';
    if (!rawQuery && window.location.hash.includes('?')) {
      rawQuery = window.location.hash.slice(window.location.hash.indexOf('?'));
    }
  }

  if (!rawQuery) {
    return defaults;
  }

  const queryPart = rawQuery.includes('?') ? rawQuery.slice(rawQuery.indexOf('?')) : rawQuery;
  const params = new URLSearchParams(queryPart);

  const rawCheckIn = getQueryParamIgnoreCase(params, 'checkin')?.trim() ?? null;
  const rawCheckOut = getQueryParamIgnoreCase(params, 'checkout')?.trim() ?? null;

  const validCheckIn = rawCheckIn && isValidIsoDate(rawCheckIn) ? rawCheckIn : null;
  const validCheckOut = rawCheckOut && isValidIsoDate(rawCheckOut) ? rawCheckOut : null;

  let checkInDate = defaults.checkInDate;
  let checkOutDate = defaults.checkOutDate;

  if (validCheckIn) {
    checkInDate = validCheckIn;
    checkOutDate =
      validCheckOut && validCheckOut > validCheckIn
        ? validCheckOut
        : addDaysIso(validCheckIn, 1);
  } else if (validCheckOut && validCheckOut > defaults.checkInDate) {
    checkOutDate = validCheckOut;
  }

  const parsedAdults = parseStrictInt(getQueryParamIgnoreCase(params, 'adults'));
  const parsedChildren = parseStrictInt(getQueryParamIgnoreCase(params, 'children'));
  const parsedRooms = parseStrictInt(getQueryParamIgnoreCase(params, 'rooms'));

  return {
    checkInDate,
    checkOutDate,
    adults: parsedAdults !== null && parsedAdults >= 1 ? parsedAdults : defaults.adults,
    children: parsedChildren !== null && parsedChildren >= 0 ? parsedChildren : defaults.children,
    rooms: parsedRooms !== null && parsedRooms >= 1 ? parsedRooms : defaults.rooms,
  };
}

