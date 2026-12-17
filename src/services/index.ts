/**
 * Điểm xuất phát của tầng Services.
 * Sử dụng trực tiếp PmsBookingService gọi API Blue Jay PMS thật (không dùng Mock Data fallback).
 */

import { IBookingService } from './bookingServiceInterface';
import { PmsBookingService } from './pmsBookingService';

export * from './bookingServiceInterface';
export * from './pmsBookingService';
export * from './vietQrService';
export * from './tenant.service';
export * from './api.service';

export const bookingService: IBookingService = new PmsBookingService();
