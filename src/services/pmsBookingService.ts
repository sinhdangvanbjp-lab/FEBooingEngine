/**
 * @file pmsBookingService.ts
 * @description Triển khai IBookingService kết nối trực tiếp với API Blue Jay PMS (https://be2026.bluejaypms.com).
 * Cung cấp 4 API chính theo tài liệu:
 * 1. GET /api/property/{propertyId}?lang=vi-VN&image=full
 * 2. GET /api/SearchRoomTypes?Property=...&From=...&To=...
 * 3. POST /api/booking/create
 * 4. POST /api/ModifyBooking/modify
 */

import { IBookingService, SendConfirmationEmailParams } from './bookingServiceInterface';
import { RoomType, RatePlan, RoomTypeWithRatePlans, HotelData, SearchCriteria, RoomImage, RoomBed, DepositRule, CancellationRule, RateDiscountRule, HotelPolicyItem } from '../data/types';
import { formatBedsArray } from '../utils/bedHelper';
import { TenantConfig, tenantService } from './tenant.service';
import { getConfig } from '../config/runtimeConfig';

export class PmsBookingService implements IBookingService {
  private customBaseUrl?: string;

  constructor(baseUrl?: string) {
    this.customBaseUrl = baseUrl;
  }

  private get baseUrl(): string {
    if (!this.customBaseUrl && !getConfig().USE_PMS_API) {
      throw new Error('PMS API hiện đang tắt theo cấu hình runtime (USE_PMS_API = false).');
    }
    return this.customBaseUrl || getConfig().PMS_API_URL || '/api/pms';
  }

  /**
   * Xác định Property ID từ Tenant context hiện tại.
   * Không hardcode hay fallback về Property ID mặc định khi thiếu tenant.
   */
  private resolvePropertyId(tenant?: TenantConfig): number {
    const rawId = tenant?.propertyId ?? tenantService.getCurrentTenant()?.propertyId;
    if (!rawId || !String(rawId).trim()) {
      throw new Error('Không xác định được Property ID của khách sạn hiện tại.');
    }

    const parsed = Number.parseInt(String(rawId).trim(), 10);
    if (Number.isNaN(parsed) || parsed <= 0) {
      throw new Error(`Property ID của khách sạn không hợp lệ: "${rawId}".`);
    }

    return parsed;
  }

  /**
   * API 1: Lấy thông tin khách sạn từ PMS
   * GET /api/property/{propertyId}?lang=vi-VN&image=full
   */
  async getHotelInfo(tenant?: TenantConfig, lang: string = 'vi'): Promise<HotelData | null> {
    const propertyId = this.resolvePropertyId(tenant);
    const apiLang = lang === 'en' ? 'en-US' : 'vi-VN';
    const url = `${this.baseUrl}/property/${propertyId}?lang=${apiLang}&image=full`;

    try {
      const response = await fetch(url, {
        headers: {
          Accept: 'application/json',
        },
      });

      if (response.status === 404) return null;
      if (!response.ok) {
        throw new Error(`PMS API Error: ${response.status} ${response.statusText}`);
      }

      const resData = await response.json();
      const attr = resData?.data?.attributes;
      if (!attr) return null;

      const gallery = (attr.photos || [])
        .filter((p: any) => typeof p?.url === 'string' && p.url.trim().length > 0)
        .map((p: any, idx: number) => ({
          id: String(p.id || idx),
          url: p.url.trim(),
          alt: attr.title || 'Hotel Photo',
          sortOrder: idx + 1,
        }));

      const hotelDescs = attr.content?.descriptions;
      let hotelDescription = '';
      if (Array.isArray(hotelDescs) && hotelDescs.length > 0) {
        const targetDesc = hotelDescs.find((d: any) =>
          lang === 'en'
            ? d?.langCode === 'en-US' || d?.langCode === 'en'
            : d?.langCode === 'vi-VN' || d?.langCode === 'vi'
        ) || hotelDescs[0];
        hotelDescription = typeof targetDesc === 'string'
          ? targetDesc
          : (targetDesc?.description || targetDesc?.content || '');
      } else if (typeof hotelDescs === 'string') {
        hotelDescription = hotelDescs;
      } else if (hotelDescs && typeof hotelDescs === 'object') {
        hotelDescription = (hotelDescs as any).description || (hotelDescs as any).content || '';
      }

      const hotelData: HotelData = {
        propertyId: String(attr.id ?? propertyId),
        slug: tenant?.slug || tenantService.getCurrentTenant()?.slug || '',
        name: attr.title || '',
        address: attr.address || '',
        description: hotelDescription,
        languages: [
          { code: 'vi', name: 'Tiếng Việt' },
          { code: 'en', name: 'English' },
        ],
        checkInTime: attr.content?.policies?.[0]?.arrival || '14:00',
        checkOutTime: attr.content?.policies?.[0]?.departure || '12:00',
        amenities: attr.content?.amenities?.map((a: any) => a.nameByLang || a.title) || [],
        facilities: [],
        media: {
          logo: {
            id: 'logo',
            url: attr.logo || '',
            alt: attr.title || 'Logo',
          },
          gallery,
        },
        phone: attr.phone || '',
        hotline: attr.phone || '',
        Hotline: attr.phone || '',
        email: attr.email || '',
        Email: attr.email || '',
        website: attr.website || '',
        Website: attr.website || '',
      };

      return hotelData;
    } catch (err) {
      console.error('[PmsBookingService] getHotelInfo error:', err);
      throw err;
    }
  }

  /**
   * API 2: Tìm phòng trống và các gói giá từ PMS
   * GET /api/SearchRoomTypes?Property=...&From=...&To=...&Adult=...&Child=...&Lang=vi-VN&Description=true&Amenities=true
   */
  async searchRooms(
    criteria: SearchCriteria,
    tenant?: TenantConfig,
    lang: string = 'vi'
  ): Promise<RoomTypeWithRatePlans[]> {
    const propertyId = this.resolvePropertyId(tenant);
    const apiLang = lang === 'en' ? 'en-US' : 'vi-VN';
    const isEn = lang === 'en';

    const query = new URLSearchParams({
      Property: String(propertyId),
      From: criteria.checkInDate,
      To: criteria.checkOutDate,
      Adult: String(criteria.adults || 2),
      Child: String(criteria.children || 0),
      Lang: apiLang,
      Description: 'true',
      Amenities: 'true',
      Image: 'full',
    });

    const response = await fetch(`${this.baseUrl}/SearchRoomTypes?${query.toString()}`, {
      headers: {
        Accept: 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`PMS API Error: ${response.status} ${response.statusText}`);
    }

    const resData = await response.json();
    const rawRooms = resData?.data?.attributes || [];

    const checkIn = new Date(criteria.checkInDate);
    const checkOut = new Date(criteria.checkOutDate);
    const nights = Math.max(1, Math.round((checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60 * 24)));

    const mappedRooms: RoomTypeWithRatePlans[] = rawRooms.map((room: any) => {
      const roomId = String(room.id);

      const rates: RatePlan[] = (room.rates || []).map((rate: any) => {
        const rateId = String(rate.rateplanId);
        const pricePerNight = rate.priceInDay?.[0]?.price
          ? Number(rate.priceInDay[0].price)
          : (Number(rate.total) > 0 ? Math.round(Number(rate.total) / nights) : 0);

        // 1. Trích xuất chính sách hủy (cancellations)
        const rawCancellations: CancellationRule[] = Array.isArray(rate.condition?.cancellations)
          ? rate.condition.cancellations.map((c: any) => ({
              id: c.id ?? null,
              daysBeforeArrival: c.daysBeforeArrival !== null && c.daysBeforeArrival !== undefined
                ? Number(c.daysBeforeArrival)
                : null,
              amount: c.amount !== null && c.amount !== undefined ? Number(c.amount) : null,
              amountType: c.amountType !== null && c.amountType !== undefined ? Number(c.amountType) : null,
              description: c.description ?? null,
              langCode: c.langCode ?? apiLang,
            }))
          : [];

        const cancellationDesc =
          rawCancellations[0]?.description ||
          (isEn
            ? 'Free cancellation according to hotel policy.'
            : 'Miễn phí hủy phòng theo chính sách của khách sạn.');

        // 2. Trích xuất chính sách đặt cọc (deposits)
        // type = 1: không đặt cọc, 2: số tiền cố định, 3: phần trăm, 4: số đêm
        const rawDeposits: DepositRule[] = Array.isArray(rate.condition?.deposits)
          ? rate.condition.deposits.map((d: any) => ({
              id: d.id ?? null,
              name: d.name ?? null,
              type: Number(d.type) || 1,
              amount: Number(d.amount) || 0,
              daysBeforeArrival: d.daysBeforeArrival !== null && d.daysBeforeArrival !== undefined
                ? Number(d.daysBeforeArrival)
                : null,
            }))
          : [];

        const depositPolicy = rawDeposits.length > 0
          ? {
              type: rawDeposits[0].type,
              amount: rawDeposits[0].amount,
              daysBeforeArrival: rawDeposits[0].daysBeforeArrival,
              rules: rawDeposits,
            }
          : undefined;

        // 3. Trích xuất Early Bird & Last Minute
        // adjustType = 1: Số tiền (VND), adjustType = 2: Phần trăm (%)
        const rawEarlyBook: RateDiscountRule | undefined = rate.condition?.earlyBook
          ? {
              beforeDay: Number(rate.condition.earlyBook.beforeDay) || 0,
              offer: Number(rate.condition.earlyBook.offer) || 0,
              value: Number(rate.condition.earlyBook.value) || 0,
              adjustType: Number(rate.condition.earlyBook.adjustType) || 0,
            }
          : undefined;

        const rawLastMinutes: RateDiscountRule | undefined = rate.condition?.lastMinutes
          ? {
              beforeDay: Number(rate.condition.lastMinutes.beforeDay) || 0,
              offer: Number(rate.condition.lastMinutes.offer) || 0,
              value: Number(rate.condition.lastMinutes.value) || 0,
              adjustType: Number(rate.condition.lastMinutes.adjustType) || 0,
            }
          : undefined;

        const defaultRateName = isEn ? 'Standard Rate' : 'Giá tiêu chuẩn';

        return {
          id: rateId,
          roomTypeId: roomId,
          code: String(rate.rateplanId),
          name: rate.title || defaultRateName,
          nameVi: rate.title || defaultRateName,
          description: rate.benefit || '',
          mealPlan: rate.mealplan?.breakfast ? 'BREAKFAST' : 'ROOM_ONLY',
          mealPlanLabel: rate.mealplan?.breakfast
            ? (isEn ? 'Breakfast included' : 'Bao gồm bữa sáng')
            : (isEn ? 'Room only (No breakfast)' : 'Không bao gồm bữa sáng'),
          cancellationPolicy: {
            type: 'FLEXIBLE',
            description: cancellationDesc,
            rules: rawCancellations,
          },
          depositPolicy,
          condition: {
            deposits: rawDeposits,
            cancellations: rawCancellations,
            earlyBook: rawEarlyBook,
            lastMinutes: rawLastMinutes,
          },
          earlyBook: rawEarlyBook,
          lastMinutes: rawLastMinutes,
          pricePerNight,
          currency: 'VND',
          isActive: true,
        };
      });

      // 1. Trích xuất mô tả từ room.content?.descriptions (hỗ trợ mảng description, object, hoặc string fallback)
      let extractedDesc = '';
      const rawDescs = room.content?.descriptions;
      if (Array.isArray(rawDescs) && rawDescs.length > 0) {
        const targetDesc = rawDescs.find((d: any) =>
          isEn
            ? d?.langCode === 'en-US' || d?.langCode === 'en'
            : d?.langCode === 'vi-VN' || d?.langCode === 'vi'
        ) || rawDescs[0];
        extractedDesc = typeof targetDesc === 'string'
          ? targetDesc
          : (targetDesc?.description || targetDesc?.content || '');
      } else if (typeof rawDescs === 'string') {
        extractedDesc = rawDescs;
      } else if (rawDescs && typeof rawDescs === 'object') {
        extractedDesc = (rawDescs as any).description || (rawDescs as any).content || '';
      }
      if (!extractedDesc && (room.descriptionVi || room.description)) {
        extractedDesc = room.descriptionVi || room.description || '';
      }
      // Giữ nguyên dữ liệu mô tả gốc (kể cả HTML) từ API để Frontend xử lý làm sạch và render an toàn
      const rawHtmlDescription = extractedDesc || '';

      // 2. Trích xuất tiện nghi từ room.content?.amenities (hỗ trợ nameByLang, title, name, hoặc mảng string)
      let extractedAmenities: string[] = [];
      const rawAmenities = (room.content?.amenities && Array.isArray(room.content.amenities))
        ? room.content.amenities
        : (Array.isArray(room.amenities) ? room.amenities : []);

      extractedAmenities = rawAmenities
        .map((a: any) => {
          if (typeof a === 'string') return a.trim();
          if (!a) return '';
          return (a.nameByLang || a.title || a.name || '').trim();
        })
        .filter((name: string) => Boolean(name && name.length > 0));

      // 3. Trích xuất danh sách ảnh phòng từ room.image và room.photos (loại bỏ trùng URL)
      const primaryImage = room.image ? [{ id: `main-${roomId}`, url: room.image, alt: room.title || (isEn ? 'Room' : 'Phòng') }] : [];
      const additionalPhotos = (room.photos || []).map((p: any, idx: number) => ({
        id: String(p?.id || idx),
        url: typeof p === 'string' ? p : p?.url,
        alt: room.title || (isEn ? 'Room' : 'Phòng'),
      })).filter((img: any) => Boolean(img.url));

      const seenUrls = new Set<string>();
      const images: RoomImage[] = [];
      for (const img of [...primaryImage, ...additionalPhotos]) {
        if (!seenUrls.has(img.url)) {
          seenUrls.add(img.url);
          images.push(img);
        }
      }

      const mappedBeds: RoomBed[] = Array.isArray(room.beds)
        ? room.beds.map((b: any) => ({
            id: b?.id,
            name: b?.name ?? null,
            quantity:
              b?.quantity !== null && b?.quantity !== undefined && String(b.quantity).trim() !== ''
                ? Number(b.quantity)
                : null,
            nameByLang: b?.nameByLang ?? null,
            langCode: b?.langCode ?? null,
          }))
        : [];

      return {
        id: roomId,
        code: room.code || `R${room.id}`,
        name: room.title || (isEn ? 'Room Type' : 'Hạng phòng'),
        nameVi: room.title || (isEn ? 'Room Type' : 'Hạng phòng'),
        description: rawHtmlDescription,
        descriptionVi: rawHtmlDescription,
        areaSqm: room.area || 28,
        maxAdults: typeof room.occAdult === 'number' ? room.occAdult : (Number(room.occAdult) || 2),
        maxChildren: typeof room.occChild === 'number' ? room.occChild : (Number(room.occChild) || 0),
        maxOccupancy: typeof room.occMax === 'number' ? room.occMax : (Number(room.occMax) || 2),
        occAdult: typeof room.occAdult === 'number' ? room.occAdult : (Number(room.occAdult) || 0),
        occChild: typeof room.occChild === 'number' ? room.occChild : (Number(room.occChild) || 0),
        occMax: typeof room.occMax === 'number' ? room.occMax : (Number(room.occMax) || 0),
        bedConfiguration: formatBedsArray(mappedBeds),
        beds: mappedBeds,
        amenities: extractedAmenities,
        images,
        displayOrder: room.defaultOrder ?? 1,
        isActive: (room.available ?? 1) > 0,
        available: typeof room.available === 'number' ? room.available : (Number(room.available) || 0),
        numOfRooms: typeof room.numOfRooms === 'number' ? room.numOfRooms : (Number(room.numOfRooms) || undefined),
        ratePlans: rates,
      };
    });

    return mappedRooms;
  }

  /**
   * Lấy danh sách hạng phòng kèm gói giá (sử dụng ngày mặc định hôm nay -> ngày mai)
   */
  async getRoomTypesWithRatePlans(tenant?: TenantConfig, lang: string = 'vi'): Promise<RoomTypeWithRatePlans[]> {
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const pad = (n: number) => String(n).padStart(2, '0');
    const formatDate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

    return this.searchRooms(
      {
        checkInDate: formatDate(today),
        checkOutDate: formatDate(tomorrow),
        rooms: 1,
        adults: 2,
        children: 0,
      },
      tenant,
      lang
    );
  }

  async getRoomTypes(tenant?: TenantConfig, lang: string = 'vi'): Promise<RoomType[]> {
    const list = await this.getRoomTypesWithRatePlans(tenant, lang);
    return list.map(({ ratePlans, ...rest }) => rest);
  }

  async getRoomTypeById(id: string, tenant?: TenantConfig): Promise<RoomType | null> {
    const list = await this.getRoomTypes(tenant);
    return list.find((r) => r.id === id) || null;
  }

  async getRatePlans(tenant?: TenantConfig): Promise<RatePlan[]> {
    const list = await this.getRoomTypesWithRatePlans(tenant);
    return list.flatMap((r) => r.ratePlans);
  }

  async getRatePlansByRoomTypeId(roomTypeId: string, tenant?: TenantConfig): Promise<RatePlan[]> {
    const list = await this.getRoomTypesWithRatePlans(tenant);
    const found = list.find((r) => r.id === roomTypeId);
    return found ? found.ratePlans : [];
  }

  /**
   * API 3: Tạo booking mới trên hệ thống PMS
   * POST /api/booking/create
   */
  async createBooking(
    bookingPayload: any,
    tenant?: TenantConfig
  ): Promise<{
    success: boolean;
    bookingCode: string;
    imageUrl?: string | null;
    bookingStatus?: string;
    paymentStatus?: string;
    message?: string;
  }> {
    const propertyId = this.resolvePropertyId(tenant);
    const guestCustomer = bookingPayload.customer || {};
    const guestName = guestCustomer.fullName || guestCustomer.customerName || '';
    const guestEmail = guestCustomer.email || guestCustomer.customerEmail || '';
    const guestPhone = guestCustomer.phone || guestCustomer.customerPhone || '';

    const checkIn = bookingPayload.checkInDate || bookingPayload.checkIn;
    const checkOut = bookingPayload.checkOutDate || bookingPayload.checkOut;
    if (!checkIn || !checkOut) {
      throw new Error('Thiếu ngày nhận phòng hoặc ngày trả phòng để tạo booking.');
    }

    const nights = Math.max(1, Number(bookingPayload.nights) || 1);
    const quantity = Math.max(1, Number(bookingPayload.rooms) || 1);
    const grandTotal = Number(bookingPayload.totalPrice) || Number(bookingPayload.grandTotal) || 0;
    const perRoomTotal = quantity > 0 ? Math.round(grandTotal / quantity) : grandTotal;
    const amountPerNight = nights > 0 ? Math.round(perRoomTotal / nights) : perRoomTotal;

    // Tạo mảng priceInDay cho từng đêm
    const priceInDay: any[] = [];
    const startDate = new Date(checkIn);
    for (let i = 0; i < nights; i++) {
      const current = new Date(startDate);
      current.setDate(current.getDate() + i);
      const pad = (n: number) => String(n).padStart(2, '0');
      const nightStr = `${current.getFullYear()}-${pad(current.getMonth() + 1)}-${pad(current.getDate())}`;
      priceInDay.push({
        night: nightStr,
        amount: amountPerNight,
        preDiscountPrice: amountPerNight,
      });
    }

    const roomTypeId = Number(bookingPayload.roomTypeId);
    const ratePlanId = Number(bookingPayload.ratePlanId);
    if (!roomTypeId || Number.isNaN(roomTypeId) || !ratePlanId || Number.isNaN(ratePlanId)) {
      throw new Error('Thiếu thông tin hạng phòng hoặc gói giá hợp lệ để tạo booking.');
    }
    const refCode = bookingPayload.referenceCode || `WEB-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

    const pmsRequest: Record<string, any> = {
      propertyId,
      customer: {
        customerName: guestName,
        customerEmail: guestEmail,
        customerPhone: guestPhone,
      },
      checkIn,
      checkOut,
      arrival: '14:00',
      departure: '12:00',
      channel: 'BEL',
      referenceCode: refCode,
      rooms: [
        {
          roomTypeId,
          quantity,
          amount: amountPerNight,
          total: grandTotal,
          rateplan: {
            ratePlanId,
            occAdult: Number(bookingPayload.adults) || 2,
            occChild: Number(bookingPayload.children) || 0,
            mealPlans: {
              breakfast: bookingPayload.ratePlan?.mealPlan === 'BREAKFAST',
              lunch: false,
              dinner: false,
            },
          },
          priceInDay,
          guests: [
            {
              guestName,
              guestEmail,
              guestPhone,
              primary: true,
            },
          ],
        },
      ],
      extraServices: null,
      discounts: null,
      total: grandTotal,
      servicesPrice: 0,
      discount: 0,
      grandTotal,
      currency: 'VND',
      note: guestCustomer.specialRequests || bookingPayload.note || '',
    };

    // Chỉ gửi field image (Base64 có tiền tố data:image/...;base64,) ở cấp ngoài cùng khi có ảnh chuyển khoản
    if (typeof bookingPayload.image === 'string' && bookingPayload.image.trim().length > 0) {
      pmsRequest.image = bookingPayload.image.trim();
    }

    const response = await fetch(`${this.baseUrl}/booking/create`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(pmsRequest),
    });

    if (!response.ok) {
      if (response.status === 413) {
        throw new Error(
          'Ảnh xác nhận chuyển khoản có dung lượng quá lớn so với giới hạn hệ thống (413). Vui lòng chọn ảnh nhỏ hơn.'
        );
      }
      const errText = await response.text();
      let msg = `PMS Booking Error (${response.status}): ${response.statusText}`;
      try {
        const parsed = JSON.parse(errText);
        msg = parsed.message || parsed.meta?.message || msg;
      } catch {
        // ignore
      }
      throw new Error(msg);
    }

    const result = await response.json();
    const bookingAttr = result?.data?.attributes?.booking;

    // Chỉ hợp lệ khi có ReservationCode (data.attributes.booking.code) hợp lệ từ PMS
    // Tuyệt đối không sinh mã booking giả, không báo thành công khi API lỗi hoặc trả về data: null
    if (!bookingAttr || !bookingAttr.code) {
      const errorMsg =
        result?.meta?.message ||
        'Hệ thống PMS không trả về mã hoặc ID booking hợp lệ. Yêu cầu tạo booking thất bại.';
      throw new Error(errorMsg);
    }

    // Lấy imageUrl từ cấp ngoài cùng của response Backend mới (nếu có)
    const responseImageUrl =
      typeof result?.imageUrl === 'string' && result.imageUrl.trim().length > 0
        ? result.imageUrl.trim()
        : null;

    return {
      success: true,
      bookingCode: String(bookingAttr.code),
      imageUrl: responseImageUrl,
      bookingStatus: bookingAttr.status || 'new',
      paymentStatus: 'pending',
      message: result?.meta?.message || 'Booking created successfully',
    };
  }

  /**
   * API gửi email xác nhận đặt phòng
   * POST /api/email/send-confirmation
   */
  async sendConfirmationEmail(
    params: SendConfirmationEmailParams,
    tenant?: TenantConfig
  ): Promise<{
    success: boolean;
    message?: string;
  }> {
    const propertyId =
      typeof params.propertyId === 'number' && params.propertyId > 0
        ? params.propertyId
        : this.resolvePropertyId(tenant);

    const rawCulture = params.cultureCode || 'vi-VN';
    const cultureCode =
      rawCulture === 'en' || rawCulture === 'en-US' ? 'en-US' : 'vi-VN';

    const emailRequestBody = {
      PropertyId: propertyId,
      ReservationCode: params.reservationCode,
      ImageUrl:
        typeof params.imageUrl === 'string' && params.imageUrl.trim().length > 0
          ? params.imageUrl.trim()
          : '',
      CultureCode: cultureCode,
      QrString:
        typeof params.qrString === 'string' && params.qrString.trim().length > 0
          ? params.qrString.trim()
          : '',
      IsCash: typeof params.isCash === 'boolean' ? params.isCash : false,
      AccountHolder:
        typeof params.accountHolder === 'string' && params.accountHolder.trim().length > 0
          ? params.accountHolder.trim()
          : '',
      AccountNumber:
        typeof params.accountNumber === 'string' && params.accountNumber.trim().length > 0
          ? params.accountNumber.trim()
          : '',
      BankName:
        typeof params.bankName === 'string' && params.bankName.trim().length > 0
          ? params.bankName.trim()
          : '',
      Amount:
        typeof params.amount === 'number' && !Number.isNaN(params.amount) && params.amount >= 0
          ? Math.round(params.amount)
          : 0,
    };

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);

    try {
      const response = await fetch(`${this.baseUrl}/email/send-confirmation`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(emailRequestBody),
        signal: controller.signal,
      });

      if (!response.ok) {
        const errText = await response.text();
        let msg = `PMS Send Confirmation Email Error (${response.status})${response.statusText ? `: ${response.statusText}` : ''}`;
        try {
          const parsed = JSON.parse(errText);
          if (parsed?.errors && typeof parsed.errors === 'object') {
            const validationDetails = Object.entries(parsed.errors)
              .map(([key, val]) => `${key}: ${Array.isArray(val) ? val.join(', ') : String(val)}`)
              .join('; ');
            msg = `${parsed.title || msg} (${validationDetails})`;
          } else {
            msg = parsed.message || parsed.meta?.message || parsed.title || msg;
          }
        } catch {
          // ignore
        }
        throw new Error(msg);
      }

      const resData = await response.json().catch(() => ({}));
      return {
        success: true,
        message: resData?.message || 'Email is being sent.',
      };
    } finally {
      clearTimeout(timeoutId);
    }
  }

  /**
   * API xác thực Google reCAPTCHA v2 token
   * POST /api/form/submit
   */
  async verifyCaptcha(captchaToken: string): Promise<{
    success: boolean;
    message?: string;
  }> {
    if (!captchaToken || !captchaToken.trim()) {
      throw new Error('Vui lòng xác nhận captcha');
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);

    try {
      const response = await fetch(`${this.baseUrl}/form/submit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          CaptchaToken: captchaToken.trim(),
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        const errText = await response.text();
        let msg = `reCAPTCHA Verification Error (${response.status})${response.statusText ? `: ${response.statusText}` : ''}`;
        try {
          const parsed = JSON.parse(errText);
          if (parsed?.errors && typeof parsed.errors === 'object') {
            const firstErr = Object.values(parsed.errors).flat()[0];
            if (firstErr) {
              msg = String(firstErr);
            }
          } else {
            msg = parsed.message || parsed.meta?.message || parsed.title || msg;
          }
        } catch {
          // ignore
        }
        throw new Error(msg);
      }

      const resData = await response.json().catch(() => ({}));
      if (resData?.success === false) {
        throw new Error(resData?.message || 'Xác thực reCAPTCHA thất bại.');
      }

      return {
        success: true,
        message: resData?.message || 'Gửi thành công!',
      };
    } finally {
      clearTimeout(timeoutId);
    }
  }

  /**
   * API 5: Lấy danh sách chính sách khách sạn theo thứ tự:
   * 1. Chính sách chung (policyId = 5 / General)
   * 2. Chính sách hủy phòng (policyId = 3 / Cancellation)
   * 3. Quy định nhận phòng (policyId = 8 / Registration)
   * 4. Chính sách thanh toán (policyId = 4 / Payment)
   * Lọc theo langCode hiện tại và bỏ qua bản ghi có detail rỗng.
   * GET /api/policy?hotelId={propertyId}&lang={vi-VN|en-US}
   */
  async getPolicies(tenant?: TenantConfig, lang: string = 'vi'): Promise<HotelPolicyItem[]> {
    const propertyId = this.resolvePropertyId(tenant);
    const apiLang = lang === 'en' ? 'en-US' : 'vi-VN';
    const shortLang = lang === 'en' ? 'en' : 'vi';
    const url = `${this.baseUrl}/policy?hotelId=${propertyId}&lang=${apiLang}`;

    const response = await fetch(url, {
      headers: {
        Accept: 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`PMS Policy API Error: ${response.status} ${response.statusText}`);
    }

    const rawData = await response.json();
    const list: any[] = Array.isArray(rawData)
      ? rawData
      : Array.isArray(rawData?.data)
      ? rawData.data
      : [];

    // Thứ tự bắt buộc: 5 (General) -> 3 (Cancellation) -> 8 (Registration) -> 4 (Payment)
    const POLICY_ORDER = [5, 3, 8, 4];
    const NAME_BY_ID: Record<number, string> = {
      5: 'general',
      3: 'cancellation',
      8: 'registration',
      4: 'payment',
    };

    const nonEmptyForLang = list.filter((item) => {
      if (!item || typeof item.detail !== 'string' || item.detail.trim().length === 0) {
        return false;
      }
      const itemLang = String(item.langCode || '').toLowerCase();
      return itemLang === apiLang.toLowerCase() || itemLang.startsWith(shortLang);
    });

    const ordered: HotelPolicyItem[] = [];
    for (const targetId of POLICY_ORDER) {
      const targetName = NAME_BY_ID[targetId];
      const matched = nonEmptyForLang.find(
        (item) =>
          Number(item.policyId) === targetId ||
          String(item.name || '').toLowerCase() === targetName
      );
      if (matched) {
        ordered.push({
          hotelId: Number(matched.hotelId) || propertyId,
          policyId: Number(matched.policyId) || targetId,
          name: String(matched.name || ''),
          description: String(matched.description || ''),
          detail: String(matched.detail),
          langCode: String(matched.langCode || apiLang),
        });
      }
    }

    return ordered;
  }

  /**
   * API 4: Cập nhật booking và thông tin thanh toán trên PMS
   * POST /api/ModifyBooking/modify
   */
  async modifyBooking(
    modifyPayload: any,
    tenant?: TenantConfig
  ): Promise<{
    success: boolean;
    bookingCode?: string;
    message?: string;
    data?: any;
  }> {
    const propertyId = this.resolvePropertyId(tenant);
    const pmsModifyPayload = {
      propertyId,
      channel: modifyPayload.channel || 'BEL',
      bookCode: modifyPayload.bookCode || modifyPayload.bookingCode,
      referenceCode: modifyPayload.referenceCode || `REF-${Date.now()}`,
      urlRedirect: modifyPayload.urlRedirect || '',
      grandTotal: modifyPayload.grandTotal || modifyPayload.totalPrice || 0,
      totalPay: modifyPayload.totalPay || modifyPayload.paidAmount || modifyPayload.amount || 0,
      currency: modifyPayload.currency || 'VND',
      payments: modifyPayload.payments || {
        amount: modifyPayload.totalPay || modifyPayload.amount || 0,
        payTime: new Date().toISOString().replace('T', ' ').substring(0, 19),
        paymentMethod: modifyPayload.paymentMethod === 'vietqr' ? 2 : Number(modifyPayload.paymentMethod) || 2,
        paymentFor: '2',
        payCurrency: 'VND',
        payNote: modifyPayload.payNote || 'Thanh toán đặt cọc qua VietQR',
      },
    };

    const response = await fetch(`${this.baseUrl}/ModifyBooking/modify`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(pmsModifyPayload),
    });

    if (!response.ok) {
      const errText = await response.text();
      let msg = `PMS Modify Error (${response.status}): ${response.statusText}`;
      try {
        const parsed = JSON.parse(errText);
        msg = parsed.message || parsed.meta?.message || msg;
      } catch {
        // ignore
      }
      throw new Error(msg);
    }

    const result = await response.json();
    const bookingAttr = result?.data?.attributes?.booking;
    return {
      success: true,
      bookingCode: bookingAttr?.code || modifyPayload.bookCode,
      message: result?.meta?.message || 'modify booking successful',
      data: result?.data,
    };
  }
}
