/**
 * Định nghĩa Type/Interface cho Blue Jay Booking Engine.
 * Được ánh xạ chính xác từ cấu trúc Mockdata và PRD-01.
 */

export interface RoomImage {
  id: string;
  url: string;
  alt: string;
}

export interface RoomBed {
  id?: number | string;
  name?: string | null;
  quantity?: number | null;
  nameByLang?: string | null;
  langCode?: string | null;
}

export interface RoomType {
  id: string; // Khóa chính (ví dụ: RT001)
  code: string; // Mã hạng phòng (ví dụ: DELUXE_GARDEN)
  name: string; // Tên tiếng Anh
  nameVi: string; // Tên tiếng Việt
  nameEn?: string; // Tên tiếng Anh (tuỳ chọn)
  description: string;
  descriptionVi: string;
  descriptionEn?: string; // Mô tả tiếng Anh (tuỳ chọn)
  areaSqm: number; // Diện tích phòng (m2)
  maxAdults: number; // Số người lớn tối đa
  maxChildren: number; // Số trẻ em tối đa
  maxOccupancy: number; // Tổng số khách tối đa
  bedConfiguration: string; // Cấu hình giường đã định dạng
  beds?: RoomBed[]; // Danh sách giường gốc từ API SearchRoomTypes
  amenities: string[]; // Danh sách tiện ích
  images: RoomImage[]; // Danh sách hình ảnh
  displayOrder: number;
  isActive: boolean;
  available?: number; // Số phòng còn trống trả về từ API SearchRoomTypes
  numOfRooms?: number; // Tổng số phòng của hạng phòng
  occAdult?: number; // Số người lớn từ API SearchRoomTypes
  occChild?: number; // Số trẻ em từ API SearchRoomTypes
  occMax?: number; // Sức chứa tối đa từ API SearchRoomTypes
}

export interface CancellationRule {
  id?: number | null;
  daysBeforeArrival?: number | null;
  amount?: number | null;
  amountType?: number | null; // 1: Miễn phí hủy, 2: Cố định của cọc, 3: Cố định tổng, 4: % cọc, 5: % tổng, 6: Số đêm
  description?: string | null;
  langCode?: string;
}

export interface CancellationPolicy {
  type: string;
  description: string;
  rules?: CancellationRule[];
}

export interface DepositRule {
  id?: number | null;
  name?: string | null;
  type: number; // 1: Không đặt cọc, 2: Số tiền cố định, 3: Phần trăm, 4: Số đêm
  amount: number;
  daysBeforeArrival?: number | null;
}

export interface DepositPolicy {
  type: number; // 1: không đặt cọc, 2: số tiền cố định, 3: phần trăm, 4: số đêm
  amount: number;
  daysBeforeArrival?: number | null;
  rules?: DepositRule[];
}

export interface RateDiscountRule {
  beforeDay: number;
  offer: number;
  value: number;
  adjustType: number; // 1: Số tiền (VND), 2: Phần trăm (%)
}

export interface RatePlanCondition {
  deposits?: DepositRule[];
  cancellations?: CancellationRule[];
  earlyBook?: RateDiscountRule;
  lastMinutes?: RateDiscountRule;
}

export type MealPlanCode = 'ROOM_ONLY' | 'BREAKFAST' | string;

export interface RatePlan {
  id: string; // Khóa chính (ví dụ: RP001)
  roomTypeId: string; // Khóa ngoại liên kết tới RoomType.id
  code: string; // Mã gói giá (ví dụ: FLEXIBLE, NON_REFUNDABLE)
  name: string; // Tên tiếng Anh
  nameVi: string; // Tên tiếng Việt
  nameEn?: string; // Tên tiếng Anh (tuỳ chọn)
  description: string;
  mealPlan: MealPlanCode;
  mealPlanLabel: string;
  cancellationPolicy: CancellationPolicy;
  depositPolicy?: DepositPolicy;
  condition?: RatePlanCondition;
  earlyBook?: RateDiscountRule;
  lastMinutes?: RateDiscountRule;
  pricePerNight: number; // Giá mỗi đêm
  currency: string; // Đơn vị tiền tệ (ví dụ: VND)
  isActive: boolean;
}

/**
 * Hạng phòng kèm các gói giá áp dụng tương ứng (quan hệ 1-N giữa RoomType và RatePlan)
 */
export interface RoomTypeWithRatePlans extends RoomType {
  ratePlans: RatePlan[];
}

/**
 * Điều kiện tìm kiếm phòng theo PRD-01 (Khu vực 2)
 */
export interface SearchCriteria {
  checkInDate: string; // YYYY-MM-DD
  checkOutDate: string; // YYYY-MM-DD
  rooms: number; // Mặc định: 1
  adults: number; // Mặc định: 2
  children: number; // Mặc định: 0
}

export interface HotelLanguage {
  code: string;
  name: string;
}

export interface HotelLogo {
  id: string;
  url: string;
  alt: string;
  placeholder?: string;
}

export interface HotelGalleryItem {
  id: string;
  url: string;
  alt: string;
  placeholder?: string;
  sortOrder?: number;
}

export interface HotelMedia {
  logo: HotelLogo;
  gallery: HotelGalleryItem[];
}

/**
 * Cấu trúc thông tin khách sạn khớp chính xác với hotel_mock_data.json
 */
export interface HotelData {
  propertyId?: string;
  slug?: string;
  name: string;
  address: string;
  description: string;
  languages: HotelLanguage[];
  checkInTime: string;
  checkOutTime: string;
  amenities: string[];
  facilities: string[];
  media: HotelMedia;
  // Các trường thông tin liên hệ:
  phone?: string;
  hotline?: string | string[];
  Hotline?: string | string[];
  email?: string;
  Email?: string;
  website?: string;
  Website?: string;
  latitude?: number;
  longitude?: number;
  directionsGuide?: string;
}

export interface HotelInfoResponse {
  hotel: HotelData;
}

export interface BookingSelection {
  roomType: RoomType;
  ratePlan: RatePlan;
  criteria: SearchCriteria;
  selectedRooms: number;
  nights: number;
  totalPrice: number;
}

export interface CustomerInfo {
  fullName: string;
  email: string;
  phone: string;
  specialRequests?: string;
}

export interface MockDataRaw {
  roomTypes: RoomType[];
  ratePlans: RatePlan[];
  hotel?: HotelData;
  _demoNotice?: {
    roomTypesNotice?: string;
    ratePlansNotice?: string;
  };
}

export interface HotelPolicyItem {
  hotelId: number;
  policyId: number;
  name: string;
  description: string;
  detail: string;
  langCode: string;
}

