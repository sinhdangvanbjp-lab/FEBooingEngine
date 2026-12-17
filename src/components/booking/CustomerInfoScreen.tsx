import React, { useState, useMemo, useEffect } from 'react';
import { BookingSelection, HotelData, HotelPolicyItem, RatePlan, RoomTypeWithRatePlans } from '../../data/types';
import { bookingService, vietQrService, TenantConfig } from '../../services';
import { formatCurrency } from '../../utils/currency';
import { htmlToPlainText } from '../../utils/htmlHelper';
import { compressImageToDataUrl } from '../../utils/imageHelper';
import { useLanguage } from '../../i18n';
import { SafeHtml } from '../common/SafeHtml';
import { GoogleRecaptcha } from './GoogleRecaptcha';
import { RatePlanIncludesCard } from './RatePlanIncludesCard';
import {
  Check,
  CheckCircle2,
  ArrowLeft,
  Building2,
  Calendar,
  Users,
  ShieldCheck,
  Landmark,
  Banknote,
  QrCode,
  X,
  Copy,
  MapPin,
  Clock,
  User,
  Phone,
  Mail,
  CreditCard,
  Loader2,
  Image as ImageIcon,
} from 'lucide-react';

interface CustomerInfoScreenProps {
  selection: BookingSelection;
  hotel?: HotelData | null;
  tenant?: TenantConfig;
  onBack: () => void;
  onSuccess?: (info: {
    fullName: string;
    email: string;
    phone: string;
    bookingFor: 'self' | 'other';
    guestInfo?: { fullName: string; email: string; phone: string };
    specialRequests?: string;
    ratePlan: RatePlan;
    totalPrice: number;
    paymentMethod: 'vietqr' | 'hotel';
    bookingCode: string;
    receiptImageName?: string;
  }) => void;
}

const COUNTRY_CODES = [
  { code: '+84', label: 'VN (+84)' },
  { code: '+1', label: 'US (+1)' },
  { code: '+82', label: 'KR (+82)' },
  { code: '+81', label: 'JP (+81)' },
  { code: '+65', label: 'SG (+65)' },
  { code: '+66', label: 'TH (+66)' },
  { code: '+86', label: 'CN (+86)' },
  { code: '+44', label: 'UK (+44)' },
  { code: '+61', label: 'AU (+61)' },
  { code: '+33', label: 'FR (+33)' },
];

export const CustomerInfoScreen: React.FC<CustomerInfoScreenProps> = ({
  selection,
  hotel,
  tenant,
  onBack,
  onSuccess,
}) => {
  const { t, language, formatPrice } = useLanguage();
  const { roomType, ratePlan: initialRatePlan, criteria, selectedRooms, nights } = selection;

  // Quản lý các bước trong tiến trình:
  // 1: Thông tin khách hàng (PRD-02, image_55c97948.png)
  // 2: Thông tin thanh toán (PRD-03, image_7d462551.png)
  // 'bank_transfer': Màn hình thanh toán chuyển khoản ngân hàng (image_7ef93c90.png)
  // 3: Đặt phòng thành công (image_87ae6f18.png)
  const [currentStep, setCurrentStep] = useState<1 | 2 | 'bank_transfer' | 3>(1);
  const [bookingError, setBookingError] = useState<string | null>(null);

  // Gói giá được chọn
  const [selectedRatePlan, setSelectedRatePlan] = useState<RatePlan>(initialRatePlan);

  // Lấy toàn bộ các gói giá hợp lệ thuộc cùng hạng phòng
  const availableRatePlans = useMemo(() => {
    const plansFromRoom = (roomType as RoomTypeWithRatePlans).ratePlans;
    if (plansFromRoom && plansFromRoom.length > 0) {
      return plansFromRoom.filter((p) => p.isActive);
    }
    return [initialRatePlan];
  }, [roomType, initialRatePlan]);

  // Thông tin liên hệ khách hàng
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [countryCode, setCountryCode] = useState('+84');
  const [phone, setPhone] = useState('');

  // Đối tượng đặt phòng
  const [bookingFor, setBookingFor] = useState<'self' | 'other'>('self');
  const [guestFullName, setGuestFullName] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [guestCountryCode, setGuestCountryCode] = useState('+84');
  const [guestPhone, setGuestPhone] = useState('');

  // Yêu cầu đặc biệt
  const [specialRequests, setSpecialRequests] = useState('');

  // Xác thực Google reCAPTCHA v2 ở Màn hình 2
  const [captchaToken, setCaptchaToken] = useState<string>('');
  const [captchaResetKey, setCaptchaResetKey] = useState<number>(0);
  const [isVerifyingCaptcha, setIsVerifyingCaptcha] = useState<boolean>(false);

  // Phương thức thanh toán: 'vietqr' (Chuyển khoản ngân hàng) | 'hotel' (Thanh toán tại khách sạn)
  const [paymentMethod, setPaymentMethod] = useState<'vietqr' | 'hotel'>('vietqr');

  // Checkbox đồng ý Điều khoản và điều kiện
  const [isTermsAccepted, setIsTermsAccepted] = useState(false);

  // Popup hiển thị Điều khoản và điều kiện (lấy từ API /api/policy)
  const [showTermsModal, setShowTermsModal] = useState(false);
  const [hotelPolicies, setHotelPolicies] = useState<HotelPolicyItem[]>([]);
  const [isLoadingPolicies, setIsLoadingPolicies] = useState<boolean>(false);
  const [policiesLoadedKey, setPoliciesLoadedKey] = useState<string>('');

  // Tên và dữ liệu Base64 (data:image/...;base64,) của ảnh chứng từ chuyển khoản đã upload
  const [receiptFileName, setReceiptFileName] = useState<string>('');
  const [receiptImageBase64, setReceiptImageBase64] = useState<string>('');
  const [isReadingReceipt, setIsReadingReceipt] = useState<boolean>(false);

  // Trạng thái đang gửi booking về PMS
  const [isSubmittingBooking, setIsSubmittingBooking] = useState(false);

  // Quản lý lỗi validation
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Mã tham chiếu phiên đặt phòng (dùng làm nội dung chuyển khoản VietQR trước khi tạo booking)
  const [referenceCode] = useState(() => {
    const rand = Math.floor(1000 + Math.random() * 9000);
    return `WEB${Date.now().toString().slice(-6)}${rand}`;
  });

  // Mã đặt phòng thật được sinh bởi PMS (chỉ có khi API createBooking thành công)
  const [bookingCode, setBookingCode] = useState<string>('');

  // Tính toán tổng tiền phòng theo gói giá đang chọn (số nguyên VND)
  const currentTotalPrice = Math.round(selectedRatePlan.pricePerNight * nights * selectedRooms);

  // Tính toán số tiền cần thanh toán theo chính sách của Rate Plan (100%, tỷ lệ % đặt cọc hoặc số tiền cố định)
  const payableAmount = useMemo(() => {
    const deposit = selectedRatePlan.depositPolicy;
    if (deposit && typeof deposit.amount === 'number' && deposit.amount > 0) {
      if (deposit.type === 1) {
        // Tỷ lệ % (vd: 50% tiền phòng)
        return Math.round((currentTotalPrice * deposit.amount) / 100);
      } else if (deposit.type === 2) {
        // Số tiền cố định (vd: 500,000 VND)
        return Math.min(Math.round(deposit.amount), currentTotalPrice);
      }
    }
    // Mặc định thanh toán 100%
    return currentTotalPrice;
  }, [currentTotalPrice, selectedRatePlan]);

  // Trích xuất cấu hình ngân hàng & tạo QR động qua VietQRService
  const vietQrResult = useMemo(() => {
    // Ưu tiên dùng bookingCode nếu đã có từ PMS, hoặc dùng referenceCode trước khi tạo booking
    const transferRef = bookingCode || referenceCode;
    return vietQrService.generateQr({
      bookingCode: transferRef,
      totalAmount: payableAmount,
      tenant,
    });
  }, [bookingCode, referenceCode, payableAmount, tenant]);

  // Cấu hình ngân hàng thô (để fallback an toàn khi thiếu bookingCode hoặc lỗi)
  const bankConfigData = useMemo(() => {
    return vietQrService.getBankConfig(undefined, tenant);
  }, [tenant]);

  // Các trường thông tin hiển thị đồng nhất 100% với dữ liệu mã hóa trong QR Code
  const displayBankName =
    vietQrResult.displayInfo?.bankName ||
    bankConfigData?.bank?.bankName ||
    'Ngân hàng';

  const displayAccountNumber =
    vietQrResult.displayInfo?.accountNumber ||
    bankConfigData?.bank?.accountNumber ||
    '';

  const displayAccountName =
    vietQrResult.displayInfo?.accountName ||
    bankConfigData?.bank?.accountName ||
    '';

  const displayTransferContent =
    vietQrResult.displayInfo?.transferContent ||
    bookingCode ||
    referenceCode;

  const displayAmount =
    vietQrResult.displayInfo?.totalAmount ||
    payableAmount;

  // Format ngày dạng DD/MM/YYYY
  const formatLeadingZeroDMY = (dateStr: string) => {
    if (!dateStr) return '';
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      const year = parts[0];
      const month = parts[1].padStart(2, '0');
      const day = parts[2].padStart(2, '0');
      return `${day}/${month}/${year}`;
    }
    return dateStr;
  };

  // Trạng thái sao chép clipboard
  const [copiedText, setCopiedText] = useState<string | null>(null);

  const copyToClipboard = (text: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopiedText(text);
    setTimeout(() => setCopiedText(null), 2000);
  };

  // Tải 4 chính sách khách sạn theo thứ tự (General -> Cancellation -> Registration -> Payment) khi mở popup Điều khoản
  useEffect(() => {
    if (!showTermsModal) return;

    const effectivePropertyId = hotel?.propertyId || tenant?.propertyId;
    if (!effectivePropertyId) return;
    const cacheKey = `${effectivePropertyId}:${language}`;
    if (policiesLoadedKey === cacheKey) return;

    let isCancelled = false;
    const loadPolicies = async () => {
      if (!bookingService.getPolicies) {
        setHotelPolicies([]);
        setPoliciesLoadedKey(cacheKey);
        return;
      }

      try {
        setIsLoadingPolicies(true);
        const effectiveTenant: TenantConfig = tenant || {
          slug: hotel?.slug || '',
          propertyId: String(effectivePropertyId),
          name: hotel?.name || '',
          enabled: true,
        };
        const items = await bookingService.getPolicies(effectiveTenant, language);
        if (!isCancelled) {
          setHotelPolicies(items);
          setPoliciesLoadedKey(cacheKey);
        }
      } catch (err) {
        console.error('[CustomerInfoScreen] Không thể tải danh sách policy khách sạn:', err);
        if (!isCancelled) {
          setHotelPolicies([]);
        }
      } finally {
        if (!isCancelled) {
          setIsLoadingPolicies(false);
        }
      }
    };

    loadPolicies();
    return () => {
      isCancelled = true;
    };
  }, [showTermsModal, hotel?.propertyId, hotel?.slug, hotel?.name, tenant, language, policiesLoadedKey]);

  const getPolicySectionTitle = (policy: HotelPolicyItem): string => {
    const id = Number(policy.policyId);
    const nameKey = String(policy.name || '').toLowerCase();
    const isEn = language === 'en';

    if (id === 5 || nameKey === 'general') {
      return isEn ? 'General Policy' : 'Chính sách chung';
    }
    if (id === 3 || nameKey === 'cancellation') {
      return isEn ? 'Cancellation Policy' : 'Chính sách hủy phòng';
    }
    if (id === 8 || nameKey === 'registration') {
      return isEn ? 'Check-in Policy' : 'Quy định nhận phòng';
    }
    if (id === 4 || nameKey === 'payment') {
      return isEn ? 'Payment Policy' : 'Chính sách thanh toán';
    }
    return policy.name;
  };

  const hotelDisplayName = hotel?.name || tenant?.name || '';
  const hotelDisplayAddress = hotel?.address || '';

  const roomImage =
    roomType.images?.[0]?.url ||
    hotel?.media?.gallery?.[0]?.url ||
    '';

  // VALIDATION FORM MÀN HÌNH 2 (PRD-02)
  const validateScreen2 = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!fullName.trim()) {
      newErrors.fullName = t('booking.errorFullNameRequired');
    }

    if (!email.trim()) {
      newErrors.email = t('booking.errorEmailRequired');
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      newErrors.email = t('booking.errorEmailInvalid');
    }

    if (!phone.trim()) {
      newErrors.phone = t('booking.errorPhoneRequired');
    } else if (!/^[0-9\s.-]{8,15}$/.test(phone.trim())) {
      newErrors.phone = t('booking.errorPhoneInvalid');
    }

    if (bookingFor === 'other') {
      if (!guestFullName.trim()) {
        newErrors.guestFullName = t('booking.errorGuestFullNameRequired');
      }
      if (!guestEmail.trim()) {
        newErrors.guestEmail = t('booking.errorGuestEmailRequired');
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(guestEmail.trim())) {
        newErrors.guestEmail = t('booking.errorGuestEmailInvalid');
      }
      if (!guestPhone.trim()) {
        newErrors.guestPhone = t('booking.errorGuestPhoneRequired');
      } else if (!/^[0-9\s.-]{8,15}$/.test(guestPhone.trim())) {
        newErrors.guestPhone = t('booking.errorGuestPhoneInvalid');
      }
    }

    if (!captchaToken) {
      newErrors.captcha = t('booking.errorCaptchaRequired');
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // KHI BẤM "TIẾP TỤC THANH TOÁN" TẠI MÀN HÌNH 2
  const handleProceedToPaymentScreen = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateScreen2()) {
      window.scrollTo({ top: 120, behavior: 'smooth' });
      return;
    }

    try {
      setIsVerifyingCaptcha(true);
      await bookingService.verifyCaptcha(captchaToken);
      setCaptchaToken('');
      setCurrentStep(2);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      const msg =
        err instanceof Error && err.message
          ? err.message
          : t('booking.errorCaptchaVerifyFailed');
      setErrors((prev) => ({ ...prev, captcha: msg }));
      setCaptchaToken('');
      setCaptchaResetKey((k) => k + 1);
    } finally {
      setIsVerifyingCaptcha(false);
    }
  };

  // KHI BẤM NÚT TIẾP TỤC / XÁC NHẬN TẠI MÀN HÌNH CHỌN PHƯƠNG THỨC THANH TOÁN
  // Yêu cầu 5: Ở bước hiển thị QR tuyệt đối chưa gọi API tạo booking
  const handleConfirmPaymentStep = async () => {
    if (!isTermsAccepted) {
      setErrors((prev) => ({
        ...prev,
        terms: t('booking.errorTermsRequired'),
      }));
      return;
    }

    if (paymentMethod === 'vietqr') {
      // Chuyển khoản VietQR: Chuyển sang màn hình hiển thị QR và thông tin tài khoản (chưa gọi API)
      setBookingError(null);
      setCurrentStep('bank_transfer');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      // Thanh toán tại khách sạn: Gửi yêu cầu tạo booking về PMS -> hiển thị màn hình đặt phòng thành công
      await sendBookingToPms();
    }
  };

  // Đọc & nén file ảnh chứng từ chuyển khoản sang chuỗi Base64 (giữ tiền tố data:image/...;base64,)
  // Đảm bảo dung lượng nhỏ gọn để không bị lỗi 413 Payload Too Large từ PMS API
  const handleReceiptFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) {
      return;
    }

    setErrors((prev) => ({ ...prev, receipt: '' }));
    setBookingError(null);
    setReceiptFileName(file.name);
    setIsReadingReceipt(true);

    try {
      const compressedDataUrl = await compressImageToDataUrl(file, {
        maxDimension: 1280,
        maxDataUrlLength: 450 * 1024,
      });
      setReceiptImageBase64(compressedDataUrl);
    } catch (err) {
      console.error('[CustomerInfoScreen] Lỗi khi xử lý/nén ảnh xác nhận chuyển khoản:', err);
      setReceiptFileName('');
      setReceiptImageBase64('');
      setErrors((prev) => ({
        ...prev,
        receipt:
          language === 'en'
            ? 'Unable to process this image or file size is too large. Please select another image (JPG/PNG).'
            : 'Không thể xử lý ảnh hoặc ảnh có dung lượng quá lớn. Vui lòng chọn ảnh khác (JPG/PNG).',
      }));
    } finally {
      setIsReadingReceipt(false);
    }
  };

  // Gửi email xác nhận đặt phòng an toàn:
  // Nếu gửi email thất bại chỉ ghi nhận log lỗi để kiểm tra, tuyệt đối không tạo lại booking,
  // không làm thay đổi trạng thái thành công của booking và không chặn khách ở màn hình thanh toán.
  const triggerConfirmationEmailSafely = async (
    reservationCode: string,
    imageUrl?: string | null,
    selectedMethod: 'vietqr' | 'hotel' = paymentMethod
  ) => {
    try {
      const parsedPropertyId = Number(hotel?.propertyId || tenant?.propertyId);
      const cultureCode = language === 'en' ? 'en-US' : 'vi-VN';
      const isCashPayment = selectedMethod === 'hotel';

      let qrString = '';
      let accountHolder = '';
      let accountNumber = '';
      let bankName = '';
      let amount = Math.round(currentTotalPrice);

      if (!isCashPayment) {
        const finalQrResult = vietQrService.generateQr({
          bookingCode: reservationCode,
          totalAmount: payableAmount,
          tenant,
        });
        qrString = finalQrResult.qrUrl || vietQrResult.qrUrl || '';
        accountHolder =
          finalQrResult.displayInfo?.accountName ||
          vietQrResult.displayInfo?.accountName ||
          bankConfigData?.bank?.accountName ||
          '';
        accountNumber =
          finalQrResult.displayInfo?.accountNumber ||
          vietQrResult.displayInfo?.accountNumber ||
          bankConfigData?.bank?.accountNumber ||
          '';
        bankName =
          finalQrResult.displayInfo?.bankName ||
          vietQrResult.displayInfo?.bankName ||
          bankConfigData?.bank?.bankName ||
          '';
        amount = Math.round(
          finalQrResult.displayInfo?.totalAmount ||
            vietQrResult.displayInfo?.totalAmount ||
            payableAmount
        );
      }

      await bookingService.sendConfirmationEmail(
        {
          propertyId: !isNaN(parsedPropertyId) && parsedPropertyId > 0 ? parsedPropertyId : undefined,
          reservationCode,
          imageUrl: imageUrl || null,
          cultureCode,
          qrString,
          isCash: isCashPayment,
          accountHolder,
          accountNumber,
          bankName,
          amount,
        },
        tenant
      );
    } catch (emailErr) {
      console.error(
        `[ConfirmationEmail] Không thể gửi email xác nhận cho mã đặt phòng ${reservationCode}:`,
        emailErr
      );
    }
  };

  // KHI KHÁCH NHẤN "XÁC NHẬN ĐẶT PHÒNG" TẠI MÀN HÌNH CHUYỂN KHOẢN NGÂN HÀNG (VIETQR)
  const handleFinalizeBankTransfer = async () => {
    if (!receiptImageBase64 || !receiptImageBase64.trim()) {
      setErrors((prev) => ({
        ...prev,
        receipt:
          language === 'en'
            ? 'Please upload a bank transfer confirmation image.'
            : 'Vui lòng tải hình xác nhận chuyển khoản lên.',
      }));
      return;
    }

    try {
      setIsSubmittingBooking(true);
      setBookingError(null);

      const bookingPayload = {
        hotelId: hotel?.propertyId || tenant?.propertyId || '',
        roomTypeId: roomType.id,
        roomTypeName: roomType.nameVi || roomType.name,
        ratePlanId: selectedRatePlan.id,
        ratePlanName: selectedRatePlan.nameVi || selectedRatePlan.name,
        ratePlan: selectedRatePlan,
        checkInDate: criteria.checkInDate,
        checkOutDate: criteria.checkOutDate,
        nights,
        rooms: selectedRooms,
        adults: criteria.adults,
        children: criteria.children,
        totalPrice: currentTotalPrice,
        payableAmount,
        paymentMethod: 'vietqr',
        bookingStatus: 'new',
        paymentStatus: 'pending',
        receiptFileName: receiptFileName || undefined,
        image: receiptImageBase64 || undefined,
        referenceCode,
        customer: {
          fullName,
          email,
          phone: `${countryCode} ${phone}`,
          bookingFor,
          guestInfo:
            bookingFor === 'other'
              ? {
                  fullName: guestFullName,
                  email: guestEmail,
                  phone: `${guestCountryCode} ${guestPhone}`,
                }
              : undefined,
          specialRequests,
        },
      };

      const result = await bookingService.createBooking(bookingPayload, tenant);

      // Chỉ hiển thị thành công khi có ReservationCode hợp lệ từ PMS
      if (!result || !result.success || !result.bookingCode) {
        throw new Error(result?.message || 'Hệ thống PMS không trả về mã đặt phòng hợp lệ.');
      }

      const generatedCode = String(result.bookingCode);

      // Gọi API gửi email xác nhận (có try/catch riêng để không chặn hiển thị thành công nếu lỗi)
      await triggerConfirmationEmailSafely(generatedCode, result.imageUrl, 'vietqr');

      setBookingCode(generatedCode);
      setCurrentStep(3);
      window.scrollTo({ top: 0, behavior: 'smooth' });

      if (onSuccess) {
        onSuccess({
          fullName,
          email,
          phone: `${countryCode} ${phone}`,
          bookingFor,
          guestInfo:
            bookingFor === 'other'
              ? {
                  fullName: guestFullName,
                  email: guestEmail,
                  phone: `${guestCountryCode} ${guestPhone}`,
                }
              : undefined,
          specialRequests,
          ratePlan: selectedRatePlan,
          totalPrice: currentTotalPrice,
          paymentMethod: 'vietqr',
          bookingCode: generatedCode,
          receiptImageName: receiptFileName || undefined,
        });
      }
    } catch (err) {
      console.error('Lỗi khi tạo booking chuyển khoản VietQR:', err);
      setBookingError(err instanceof Error ? err.message : 'Không thể tạo booking trên hệ thống. Vui lòng thử lại.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setIsSubmittingBooking(false);
    }
  };

  // GỬI YÊU CẦU TẠO BOOKING VỀ PMS (THANH TOÁN TẠI KHÁCH SẠN - KHÔNG GỬI ẢNH BASE64) VÀ GỬI EMAIL XÁC NHẬN
  const sendBookingToPms = async () => {
    try {
      setIsSubmittingBooking(true);
      setBookingError(null);
      const bookingPayload = {
        hotelId: hotel?.propertyId || tenant?.propertyId || '',
        roomTypeId: roomType.id,
        roomTypeName: roomType.nameVi || roomType.name,
        ratePlanId: selectedRatePlan.id,
        ratePlanName: selectedRatePlan.nameVi || selectedRatePlan.name,
        ratePlan: selectedRatePlan,
        checkInDate: criteria.checkInDate,
        checkOutDate: criteria.checkOutDate,
        nights,
        rooms: selectedRooms,
        adults: criteria.adults,
        children: criteria.children,
        totalPrice: currentTotalPrice,
        paymentMethod,
        customer: {
          fullName,
          email,
          phone: `${countryCode} ${phone}`,
          bookingFor,
          guestInfo:
            bookingFor === 'other'
              ? {
                  fullName: guestFullName,
                  email: guestEmail,
                  phone: `${guestCountryCode} ${guestPhone}`,
                }
              : undefined,
          specialRequests,
        },
      };

      const result = await bookingService.createBooking(bookingPayload, tenant);

      if (!result || !result.success || !result.bookingCode) {
        throw new Error(result?.message || 'Hệ thống PMS không trả về mã đặt phòng hợp lệ.');
      }

      const generatedCode = String(result.bookingCode);

      // Gọi API gửi email xác nhận (thanh toán tại khách sạn -> IsCash: true)
      await triggerConfirmationEmailSafely(generatedCode, result.imageUrl, 'hotel');

      setBookingCode(generatedCode);
      setCurrentStep(3);
      window.scrollTo({ top: 0, behavior: 'smooth' });

      if (onSuccess) {
        onSuccess({
          fullName,
          email,
          phone: `${countryCode} ${phone}`,
          bookingFor,
          guestInfo:
            bookingFor === 'other'
              ? {
                  fullName: guestFullName,
                  email: guestEmail,
                  phone: `${guestCountryCode} ${guestPhone}`,
                }
              : undefined,
          specialRequests,
          ratePlan: selectedRatePlan,
          totalPrice: currentTotalPrice,
          paymentMethod,
          bookingCode: generatedCode,
          receiptImageName: receiptFileName || undefined,
        });
      }
    } catch (err) {
      console.error('Lỗi khi gửi booking về PMS:', err);
      setBookingError(err instanceof Error ? err.message : 'Không thể gửi booking về PMS. Vui lòng kiểm tra lại.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setIsSubmittingBooking(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] py-6 sm:py-8 px-4 sm:px-6 font-sans">
      <div className="max-w-4xl mx-auto space-y-6 sm:space-y-8">
        {/* NÚT QUAY LẠI TRANG CHỦ / BƯỚC TRƯỚC (ẨN Ở MÀN HÌNH THÀNH CÔNG ĐỂ DÙNG BỘ NÚT CUỐI) */}
        {currentStep !== 3 && (
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                if (currentStep === 'bank_transfer') {
                  setCurrentStep(2);
                } else if (currentStep === 2) {
                  setCurrentStep(1);
                } else {
                  onBack();
                }
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:text-slate-900 hover:bg-slate-50 transition shadow-2xs text-xs sm:text-sm font-medium cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>
                {currentStep === 'bank_transfer'
                  ? t('booking.backToStep2')
                  : currentStep === 2
                  ? t('booking.backToStep1')
                  : t('booking.backToRooms')}
              </span>
            </button>
          </div>
        )}

        {/* THÔNG BÁO LỖI NẾU TẠO BOOKING HOẶC GỬI PMS THẤT BẠI */}
        {bookingError && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl flex items-center justify-between text-sm shadow-xs animate-in fade-in duration-200">
            <div className="flex items-center gap-2">
              <span className="font-bold">{t('booking.bookingErrorPrefix')}</span>
              <span>{bookingError}</span>
            </div>
            <button
              type="button"
              onClick={() => setBookingError(null)}
              className="text-red-500 hover:text-red-700 font-bold ml-4 cursor-pointer p-1"
            >
              ✕
            </button>
          </div>
        )}

        {/* STEPPER TIẾN TRÌNH 3 BƯỚC (HIỂN THỊ Ở BƯỚC 1 VÀ 2) */}
        {(currentStep === 1 || currentStep === 2) && (
          <div className="flex items-center justify-center gap-2 sm:gap-4 py-1 select-none">
            {/* Bước 1: Thông tin khách hàng */}
            <div className="flex items-center gap-2">
              <span
                className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
                  currentStep >= 1
                    ? 'bg-primary text-white'
                    : 'bg-slate-200 text-slate-600'
                }`}
              >
                1
              </span>
              <span
                className={`text-xs sm:text-sm ${
                  currentStep === 1
                    ? 'font-bold text-slate-900'
                    : 'font-medium text-slate-600'
                }`}
              >
                {t('booking.step1')}
              </span>
            </div>

            <div
              className={`w-8 sm:w-16 h-px transition-colors ${
                currentStep >= 2 ? 'bg-primary' : 'bg-slate-300'
              }`}
            />

            {/* Bước 2: Thông tin thanh toán */}
            <div className="flex items-center gap-2">
              <span
                className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
                  currentStep >= 2
                    ? 'bg-primary text-white'
                    : 'bg-slate-200 text-slate-600'
                }`}
              >
                2
              </span>
              <span
                className={`text-xs sm:text-sm ${
                  currentStep === 2
                    ? 'font-bold text-slate-900'
                    : 'font-medium text-slate-500'
                }`}
              >
                {t('booking.step2')}
              </span>
            </div>

            <div className="w-8 sm:w-16 h-px bg-slate-300" />

            {/* Bước 3: Xác nhận đặt phòng */}
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold transition-colors bg-slate-200 text-slate-600">
                3
              </span>
              <span className="text-xs sm:text-sm font-medium text-slate-500">
                {t('booking.step3')}
              </span>
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* MÀN HÌNH 2: TRANG NHẬP THÔNG TIN KHÁCH HÀNG (THEO MẪU image_55c97948.png) */}
        {/* ============================================================== */}
        {currentStep === 1 && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
            {/* CỘT TRÁI (lg: 8/12) - Trên mobile/tablet hiển thị sau tóm tắt đặt phòng */}
            <form onSubmit={handleProceedToPaymentScreen} className="order-2 lg:order-1 lg:col-span-8 space-y-6">
              {/* KHỐI A & B: CHỌN MỨC GIÁ */}
              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 sm:p-6 space-y-3.5">
                <h3 className="font-bold text-slate-900 text-base sm:text-lg">
                  {t('booking.selectRatePlan')}
                </h3>

                <div className="space-y-2.5">
                  {availableRatePlans.map((plan) => {
                    const isSelected = plan.id === selectedRatePlan.id;
                    return (
                      <div
                        key={plan.id}
                        onClick={() => setSelectedRatePlan(plan)}
                        className={`flex items-center justify-between p-3.5 sm:p-4 rounded-xl border transition-all cursor-pointer ${
                          isSelected
                            ? 'border-blue-400 bg-blue-50/20 shadow-2xs'
                            : 'border-slate-200 hover:border-slate-300 bg-white'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          {isSelected ? (
                            <div className="w-5 h-5 rounded-full bg-[#2563eb] text-white flex items-center justify-center shrink-0">
                              <Check className="w-3.5 h-3.5 stroke-[3]" />
                            </div>
                          ) : (
                            <div className="w-5 h-5 rounded-full border-2 border-slate-300 shrink-0" />
                          )}
                          <div>
                            <div className="font-bold text-slate-900 text-sm">
                              {language === 'en' ? (plan.nameEn || plan.name) : (plan.nameVi || plan.name)}
                            </div>
                          </div>
                        </div>

                        <div className="font-bold text-slate-900 text-sm sm:text-base shrink-0 ml-2">
                          {formatPrice(plan.pricePerNight, plan.currency)}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* KHỐI C & D: THÔNG TIN LIÊN HỆ & ĐỐI TƯỢNG ĐẶT PHÒNG */}
              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 sm:p-6 space-y-4">
                <div>
                  <h3 className="font-bold text-slate-900 text-base sm:text-lg">
                    {t('booking.contactInfo')}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {t('booking.contactInfoDesc')}
                  </p>
                </div>

                {/* Tên đầy đủ của bạn * */}
                <div className="space-y-1.5">
                  <label className="block text-xs sm:text-sm font-semibold text-slate-800">
                    {t('booking.fullName')} <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => {
                      setFullName(e.target.value);
                      if (errors.fullName) {
                        setErrors((prev) => ({ ...prev, fullName: '' }));
                      }
                    }}
                    placeholder={t('booking.fullNamePlaceholder')}
                    className={`w-full px-4 py-2.5 rounded-lg border text-sm transition focus:outline-none focus:ring-1 ${
                      errors.fullName
                        ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-200'
                        : 'border-slate-300 focus:border-blue-500 focus:ring-blue-500'
                    }`}
                  />
                  {errors.fullName && (
                    <p className="text-xs text-rose-500 font-medium">{errors.fullName}</p>
                  )}
                </div>

                {/* Email của bạn * */}
                <div className="space-y-1.5">
                  <label className="block text-xs sm:text-sm font-semibold text-slate-800">
                    {t('booking.email')} <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (errors.email) {
                        setErrors((prev) => ({ ...prev, email: '' }));
                      }
                    }}
                    placeholder={t('booking.emailPlaceholder')}
                    className={`w-full px-4 py-2.5 rounded-lg border text-sm transition focus:outline-none focus:ring-1 ${
                      errors.email
                        ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-200'
                        : 'border-slate-300 focus:border-blue-500 focus:ring-blue-500'
                    }`}
                  />
                  {errors.email && (
                    <p className="text-xs text-rose-500 font-medium">{errors.email}</p>
                  )}
                </div>

                {/* Số điện thoại di động & Đối tượng đặt phòng */}
                <div className="space-y-1.5">
                  <label className="block text-xs sm:text-sm font-semibold text-slate-800">
                    {language === 'en' ? 'Your Mobile Number' : 'Số điện thoại di động của bạn'} <span className="text-rose-500">*</span>
                  </label>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 sm:gap-4 items-center">
                    <div className="sm:col-span-7 flex gap-2">
                      <select
                        value={countryCode}
                        onChange={(e) => setCountryCode(e.target.value)}
                        className="border border-slate-300 rounded-lg px-2.5 py-2.5 text-xs sm:text-sm font-semibold text-slate-800 bg-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 cursor-pointer shrink-0"
                        aria-label={language === 'en' ? 'Country code' : 'Mã vùng quốc gia'}
                      >
                        {COUNTRY_CODES.map((item) => (
                          <option key={item.code} value={item.code}>
                            {item.label}
                          </option>
                        ))}
                      </select>

                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => {
                          setPhone(e.target.value);
                          if (errors.phone) {
                            setErrors((prev) => ({ ...prev, phone: '' }));
                          }
                        }}
                        placeholder={t('booking.phonePlaceholder')}
                        className={`flex-1 px-4 py-2.5 rounded-lg border text-sm transition focus:outline-none focus:ring-1 ${
                          errors.phone
                            ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-200'
                            : 'border-slate-300 focus:border-blue-500 focus:ring-blue-500'
                        }`}
                      />
                    </div>

                    <div className="sm:col-span-5 flex flex-col gap-1.5 text-xs sm:text-sm text-slate-800">
                      <label className="flex items-center gap-2 cursor-pointer select-none">
                        <input
                          type="radio"
                          name="bookingFor"
                          checked={bookingFor === 'self'}
                          onChange={() => setBookingFor('self')}
                          className="w-4 h-4 text-blue-600 focus:ring-blue-500 cursor-pointer"
                        />
                        <span>{language === 'en' ? 'I am the guest' : 'Tôi là khách hàng'}</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer select-none">
                        <input
                          type="radio"
                          name="bookingFor"
                          checked={bookingFor === 'other'}
                          onChange={() => setBookingFor('other')}
                          className="w-4 h-4 text-blue-600 focus:ring-blue-500 cursor-pointer"
                        />
                        <span>{language === 'en' ? 'I am booking for someone else' : 'Tôi đang đặt phòng cho người khác'}</span>
                      </label>
                    </div>
                  </div>

                  {errors.phone && (
                    <p className="text-xs text-rose-500 font-medium pt-1">{errors.phone}</p>
                  )}
                </div>

                {/* Form thông tin người lưu trú */}
                {bookingFor === 'other' && (
                  <div className="p-4 sm:p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-4 animate-in fade-in duration-150">
                    <div className="border-b border-slate-200 pb-2">
                      <h4 className="font-bold text-slate-900 text-sm">
                        {language === 'en' ? 'Staying Guest Information' : 'Thông tin người lưu trú'}
                      </h4>
                      <p className="text-xs text-slate-500">
                        {language === 'en'
                          ? 'The hotel will welcome and check in the guest using these details.'
                          : 'Khách sạn sẽ đón tiếp và làm thủ tục nhận phòng theo thông tin này.'}
                      </p>
                    </div>

                    <div className="space-y-1">
                      <label className="block text-xs font-semibold text-slate-700">
                        {language === 'en' ? 'Guest Full Name' : 'Tên khách hàng lưu trú'} <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={guestFullName}
                        onChange={(e) => {
                          setGuestFullName(e.target.value);
                          if (errors.guestFullName) {
                            setErrors((prev) => ({ ...prev, guestFullName: '' }));
                          }
                        }}
                        placeholder={t('booking.guestFullNamePlaceholder')}
                        className={`w-full px-4 py-2.5 rounded-lg border text-sm transition focus:outline-none focus:ring-1 bg-white ${
                          errors.guestFullName
                            ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-200'
                            : 'border-slate-300 focus:border-blue-500 focus:ring-blue-500'
                        }`}
                      />
                      {errors.guestFullName && (
                        <p className="text-xs text-rose-500">{errors.guestFullName}</p>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="block text-xs font-semibold text-slate-700">
                          {t('booking.guestEmail')} <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="email"
                          value={guestEmail}
                          onChange={(e) => {
                            setGuestEmail(e.target.value);
                            if (errors.guestEmail) {
                              setErrors((prev) => ({ ...prev, guestEmail: '' }));
                            }
                          }}
                          placeholder={t('booking.guestEmailPlaceholder')}
                          className={`w-full px-4 py-2.5 rounded-lg border text-sm transition focus:outline-none focus:ring-1 bg-white ${
                            errors.guestEmail
                              ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-200'
                              : 'border-slate-300 focus:border-blue-500 focus:ring-blue-500'
                          }`}
                        />
                        {errors.guestEmail && (
                          <p className="text-xs text-rose-500">{errors.guestEmail}</p>
                        )}
                      </div>

                      <div className="space-y-1">
                        <label className="block text-xs font-semibold text-slate-700">
                          {t('booking.guestPhone')} <span className="text-rose-500">*</span>
                        </label>
                        <div className="flex gap-2">
                          <select
                            value={guestCountryCode}
                            onChange={(e) => setGuestCountryCode(e.target.value)}
                            className="border border-slate-300 rounded-lg px-2.5 py-2.5 text-xs sm:text-sm font-semibold text-slate-800 bg-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 cursor-pointer shrink-0"
                            aria-label={language === 'en' ? 'Guest country code' : 'Mã vùng người lưu trú'}
                          >
                            {COUNTRY_CODES.map((item) => (
                              <option key={item.code} value={item.code}>
                                {item.code}
                              </option>
                            ))}
                          </select>
                          <input
                            type="tel"
                            value={guestPhone}
                            onChange={(e) => {
                              setGuestPhone(e.target.value);
                              if (errors.guestPhone) {
                                setErrors((prev) => ({ ...prev, guestPhone: '' }));
                              }
                            }}
                            placeholder={t('booking.phonePlaceholder')}
                            className={`w-[163px] px-4 py-2.5 rounded-lg border text-sm transition focus:outline-none focus:ring-1 bg-white ${
                              errors.guestPhone
                                ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-200'
                                : 'border-slate-300 focus:border-blue-500 focus:ring-blue-500'
                            }`}
                          />
                        </div>
                        {errors.guestPhone && (
                          <p className="text-xs text-rose-500">{errors.guestPhone}</p>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* KHỐI E: YÊU CẦU ĐẶC BIỆT */}
              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 sm:p-6 space-y-3">
                <div>
                  <h3 className="font-bold text-slate-900 text-base sm:text-lg">
                    {t('booking.specialRequests')}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                    {t('booking.specialRequestsDesc')}
                  </p>
                </div>

                <textarea
                  value={specialRequests}
                  onChange={(e) => setSpecialRequests(e.target.value)}
                  rows={4}
                  placeholder={t('booking.specialRequestsPlaceholder')}
                  className="w-full px-4 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition resize-none"
                />
              </div>

              {/* KHỐI F: XÁC THỰC GOOGLE RECAPTCHA V2 */}
              <div className="space-y-2">
                <GoogleRecaptcha
                  resetTrigger={captchaResetKey}
                  hasError={Boolean(errors.captcha)}
                  onVerify={(token) => {
                    setCaptchaToken(token);
                    if (errors.captcha) {
                      setErrors((prev) => ({ ...prev, captcha: '' }));
                    }
                  }}
                  onExpired={() => {
                    setCaptchaToken('');
                  }}
                  onError={() => {
                    setCaptchaToken('');
                    setErrors((prev) => ({
                      ...prev,
                      captcha: t('booking.errorCaptchaVerifyFailed'),
                    }));
                  }}
                />

                {errors.captcha && (
                  <p className="text-center text-xs text-rose-500 font-medium">
                    {errors.captcha}
                  </p>
                )}
              </div>

              {/* NÚT TIẾP TỤC THANH TOÁN */}
              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isVerifyingCaptcha}
                  className="w-full py-3.5 rounded-full bg-primary hover:bg-primary-hover active:bg-primary-active disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold text-base shadow-sm hover:shadow-md transition cursor-pointer flex items-center justify-center gap-2"
                >
                  {isVerifyingCaptcha && <Loader2 className="w-5 h-5 animate-spin" />}
                  <span>
                    {isVerifyingCaptcha
                      ? t('booking.verifyingCaptcha')
                      : t('booking.proceedToPayment')}
                  </span>
                </button>
              </div>
            </form>

            {/* CỘT PHẢI (lg: 4/12) - Trên mobile/tablet hiển thị lên đầu tiên */}
            <div className="order-1 lg:order-2 lg:col-span-4 space-y-5 lg:sticky lg:top-24">
              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 sm:p-6 space-y-4">
                <div>
                  <h3 className="font-bold text-slate-900 text-lg sm:text-xl">
                    {hotelDisplayName}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    {hotelDisplayAddress}
                  </p>
                </div>

                <div className="w-full h-40 sm:h-44 rounded-xl overflow-hidden bg-slate-100 shadow-2xs">
                  <img
                    src={roomImage}
                    alt={language === 'en' ? (roomType.nameEn || roomType.name) : roomType.nameVi}
                    className="w-full h-full object-cover object-center"
                  />
                </div>

                <div>
                  <div className="font-bold text-slate-900 text-base sm:text-lg">
                    {language === 'en' ? (roomType.nameEn || roomType.name) : (roomType.nameVi || roomType.name)}
                  </div>
                </div>

                <div className="space-y-2 text-xs sm:text-sm text-slate-700 pt-1 border-t border-slate-100">
                  <div>
                    <div className="text-slate-500 text-xs">{t('booking.checkInDate')}</div>
                    <div className="font-bold text-slate-900 text-sm">
                      {formatLeadingZeroDMY(criteria.checkInDate)}
                    </div>
                  </div>

                  <div>
                    <div className="text-slate-500 text-xs">{t('booking.checkOutDate')}</div>
                    <div className="font-bold text-slate-900 text-sm">
                      {formatLeadingZeroDMY(criteria.checkOutDate)}
                    </div>
                  </div>

                  <div>
                    <div className="text-slate-500 text-xs">{t('booking.guestSummary')}</div>
                    <div className="font-bold text-slate-900 text-sm">
                      {t('booking.adultsCount', { adults: criteria.adults })}
                      {criteria.children > 0 ? t('booking.childrenCount', { children: criteria.children }) : ''}
                    </div>
                  </div>
                </div>

                <div className="space-y-2 pt-3 border-t border-slate-100 text-xs sm:text-sm">
                  <div className="flex justify-between text-slate-700">
                    <span>
                      {t('booking.roomsAndNights', { rooms: selectedRooms, nights })}
                    </span>
                    <span className="font-medium text-slate-900">
                      {formatPrice(selectedRatePlan.pricePerNight * nights * selectedRooms, selectedRatePlan.currency)}
                    </span>
                  </div>

                  <div className="flex justify-between text-slate-700">
                    <span>{t('booking.discount')}</span>
                    <span className="font-medium text-slate-900">{formatPrice(0, selectedRatePlan.currency)}</span>
                  </div>

                  <div className="pt-3 border-t border-slate-200">
                    <div className="flex items-baseline justify-between">
                      <span className="font-bold text-slate-900 text-base">{t('booking.totalPrice')}</span>
                      <span className="font-bold text-xl sm:text-2xl text-primary">
                        {formatPrice(currentTotalPrice, selectedRatePlan.currency)}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 mt-1">
                      {t('booking.taxIncluded')}
                    </div>
                  </div>
                </div>
              </div>

              {/* Giá này đã gồm (đồng nhất với danh sách phòng theo gói giá đã chọn) */}
              <RatePlanIncludesCard
                ratePlan={selectedRatePlan}
                checkInDate={criteria.checkInDate}
              />
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* MÀN HÌNH 3: THÔNG TIN THANH TOÁN (PRD-03 & THEO MẪU image_7d462551.png) */}
        {/* ============================================================== */}
        {currentStep === 2 && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start animate-in fade-in duration-150">
            {/* CỘT TRÁI (lg: 8/12) - Trên mobile/tablet hiển thị sau tóm tắt đặt phòng */}
            <div className="order-2 lg:order-1 lg:col-span-8 space-y-6">
              {/* KHỐI A: LỰA CHỌN PHƯƠNG THỨC THANH TOÁN */}
              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 sm:p-6 space-y-3.5">
                <p className="text-xs sm:text-[13px] text-slate-700 font-medium">
                  {t('booking.selectPaymentPrompt')}
                </p>

                <div className="space-y-2.5">
                  {/* Lựa chọn 1: Chuyển khoản ngân hàng */}
                  <div
                    onClick={() => setPaymentMethod('vietqr')}
                    className={`flex items-center justify-between p-3.5 sm:p-4 rounded-xl border transition-all cursor-pointer ${
                      paymentMethod === 'vietqr'
                        ? 'border-blue-400 bg-blue-50/20 shadow-2xs'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                          paymentMethod === 'vietqr'
                            ? 'border-blue-600 bg-white'
                            : 'border-slate-400'
                        }`}
                      >
                        {paymentMethod === 'vietqr' && (
                          <div className="w-2 h-2 rounded-full bg-blue-600" />
                        )}
                      </div>
                      <span className="font-semibold text-slate-800 text-sm">
                        {t('booking.bankTransfer')}
                      </span>
                    </div>
                    <Landmark className="w-5 h-5 text-slate-400" />
                  </div>

                  {/* Lựa chọn 2: Thanh toán tại khách sạn */}
                  <div
                    onClick={() => setPaymentMethod('hotel')}
                    className={`flex items-center justify-between p-3.5 sm:p-4 rounded-xl border transition-all cursor-pointer ${
                      paymentMethod === 'hotel'
                        ? 'border-blue-400 bg-blue-50/20 shadow-2xs'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                          paymentMethod === 'hotel'
                            ? 'border-blue-600 bg-white'
                            : 'border-slate-400'
                        }`}
                      >
                        {paymentMethod === 'hotel' && (
                          <div className="w-2 h-2 rounded-full bg-blue-600" />
                        )}
                      </div>
                      <span className="font-semibold text-slate-800 text-sm">
                        {t('booking.payAtHotel')}
                      </span>
                    </div>
                    <Banknote className="w-5 h-5 text-slate-400" />
                  </div>
                </div>
              </div>

              {/* KHỐI B: XÁC NHẬN ĐẶT PHÒNG */}
              <div className="space-y-4">
                <h3 className="font-bold text-slate-900 text-lg sm:text-xl">
                  {t('booking.confirmBookingTitle')}
                </h3>

                {/* B1: Thông tin khách hàng */}
                <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 sm:p-6 space-y-4">
                  <h4 className="font-bold text-slate-900 text-base">
                    {t('booking.customerInfoTitle')}
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-sm">
                    <div className="space-y-3">
                      <div>
                        <div className="text-slate-400 text-xs">{t('booking.booker')}</div>
                        <div className="font-semibold text-slate-900 text-sm mt-0.5">
                          {fullName}
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-400 text-xs">Email</div>
                        <div className="font-semibold text-slate-900 text-sm mt-0.5">
                          {email}
                        </div>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <div>
                        <div className="text-slate-400 text-xs">{language === 'en' ? 'Phone number' : 'Số điện thoại'}</div>
                        <div className="font-semibold text-slate-900 text-sm mt-0.5">
                          {countryCode}
                          {phone}
                        </div>
                      </div>

                      {bookingFor === 'other' && (
                        <div>
                          <div className="text-slate-400 text-xs">{t('booking.stayGuest')}</div>
                          <div className="font-semibold text-slate-900 text-sm mt-0.5">
                            {guestFullName} ({guestCountryCode}{guestPhone})
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* D: Chi tiết thanh toán */}
                <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 sm:p-6 space-y-3">
                  <h4 className="font-bold text-slate-900 text-base">
                    {t('booking.paymentDetailsTitle')}
                  </h4>

                  <div className="space-y-2 text-xs sm:text-sm text-slate-700">
                    <div className="flex justify-between">
                      <span>
                        {t('booking.roomsAndNights', { rooms: selectedRooms, nights })}
                      </span>
                      <span className="font-semibold text-slate-900">
                        {formatPrice(currentTotalPrice, selectedRatePlan.currency)}
                      </span>
                    </div>

                    <div className="flex justify-between">
                      <span>{t('booking.discount')}</span>
                      <span className="font-semibold text-slate-900">{formatPrice(0, selectedRatePlan.currency)}</span>
                    </div>

                    <div className="pt-3 border-t border-slate-200 flex justify-between items-baseline">
                      <span className="font-bold text-slate-900 text-sm sm:text-base">
                        {t('booking.totalPayable')}
                      </span>
                      <span className="font-bold text-base sm:text-lg text-primary">
                        {formatPrice(currentTotalPrice, selectedRatePlan.currency)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* KHỐI E: ĐIỀU KHOẢN VÀ ĐIỀU KIỆN */}
              <div className="space-y-2 pt-1">
                <h4 className="font-bold text-slate-900 text-sm">
                  {t('booking.termsTitle')}
                </h4>

                <label className="flex items-start gap-2.5 cursor-pointer text-xs sm:text-sm text-slate-700 select-none">
                  <input
                    type="checkbox"
                    checked={isTermsAccepted}
                    onChange={(e) => {
                      setIsTermsAccepted(e.target.checked);
                      if (errors.terms) {
                        setErrors((prev) => ({ ...prev, terms: '' }));
                      }
                    }}
                    className="mt-0.5 w-4 h-4 rounded text-blue-600 focus:ring-blue-500 cursor-pointer"
                  />
                  <span>
                    {t('booking.termsCheckboxPrefix')}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        setShowTermsModal(true);
                      }}
                      className="text-primary hover:underline font-semibold cursor-pointer"
                    >
                      {t('booking.termsLinkText')}
                    </button>
                    {language === 'en' ? '.' : ' của khách sạn.'}
                  </span>
                </label>

                {errors.terms && (
                  <p className="text-xs text-rose-500 font-medium pl-6">
                    {errors.terms}
                  </p>
                )}
              </div>

              {/* KHỐI F: NÚT XÁC NHẬN */}
              <div className="pt-2">
                <button
                  type="button"
                  disabled={isSubmittingBooking}
                  onClick={handleConfirmPaymentStep}
                  className={`w-full py-3.5 rounded-full font-semibold text-base transition shadow-sm flex items-center justify-center gap-2 ${
                    isTermsAccepted
                      ? 'bg-primary hover:bg-primary-hover active:bg-primary-active text-white hover:shadow-md cursor-pointer'
                      : 'bg-primary-disabled text-white cursor-pointer opacity-95'
                  }`}
                >
                  {isSubmittingBooking && <Loader2 className="w-5 h-5 animate-spin" />}
                  <span>
                    {paymentMethod === 'vietqr'
                      ? t('booking.continueWithBankTransfer')
                      : t('booking.confirmBookingButton')}
                  </span>
                </button>
              </div>
            </div>

            {/* CỘT PHẢI (lg: 4/12) - Trên mobile/tablet hiển thị lên đầu tiên */}
            <div className="order-1 lg:order-2 lg:col-span-4 space-y-5 lg:sticky lg:top-24">
              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 sm:p-6 space-y-4">
                <div>
                  <h3 className="font-bold text-slate-900 text-lg sm:text-xl">
                    {hotelDisplayName}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    {hotelDisplayAddress}
                  </p>
                </div>

                <div className="w-full h-40 sm:h-44 rounded-xl overflow-hidden bg-slate-100 shadow-2xs">
                  <img
                    src={roomImage}
                    alt={language === 'en' ? (roomType.nameEn || roomType.name) : roomType.nameVi}
                    className="w-full h-full object-cover object-center"
                  />
                </div>

                <div>
                  <div className="font-bold text-slate-900 text-base sm:text-lg">
                    {language === 'en' ? (roomType.nameEn || roomType.name) : (roomType.nameVi || roomType.name)}
                  </div>
                </div>

                <div className="space-y-2 text-xs sm:text-sm text-slate-700 pt-1 border-t border-slate-100">
                  <div>
                    <div className="text-slate-500 text-xs">{t('booking.checkInDate')}</div>
                    <div className="font-bold text-slate-900 text-sm">
                      {formatLeadingZeroDMY(criteria.checkInDate)}
                    </div>
                  </div>

                  <div>
                    <div className="text-slate-500 text-xs">{t('booking.checkOutDate')}</div>
                    <div className="font-bold text-slate-900 text-sm">
                      {formatLeadingZeroDMY(criteria.checkOutDate)}
                    </div>
                  </div>

                  <div>
                    <div className="text-slate-500 text-xs">{t('booking.guestSummary')}</div>
                    <div className="font-bold text-slate-900 text-sm">
                      {t('booking.adultsCount', { adults: criteria.adults })}
                      {criteria.children > 0 ? t('booking.childrenCount', { children: criteria.children }) : ''}
                    </div>
                  </div>
                </div>

                <div className="space-y-2 pt-3 border-t border-slate-100 text-xs sm:text-sm">
                  <div className="flex justify-between text-slate-700">
                    <span>
                      {t('booking.roomsAndNights', { rooms: selectedRooms, nights })}
                    </span>
                    <span className="font-medium text-slate-900">
                      {formatPrice(selectedRatePlan.pricePerNight * nights * selectedRooms, selectedRatePlan.currency)}
                    </span>
                  </div>

                  <div className="flex justify-between text-slate-700">
                    <span>{t('booking.discount')}</span>
                    <span className="font-medium text-slate-900">{formatPrice(0, selectedRatePlan.currency)}</span>
                  </div>

                  <div className="pt-3 border-t border-slate-200">
                    <div className="flex items-baseline justify-between">
                      <span className="font-bold text-slate-900 text-base">{t('booking.totalPrice')}</span>
                      <span className="font-bold text-xl sm:text-2xl text-primary">
                        {formatPrice(currentTotalPrice, selectedRatePlan.currency)}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 mt-1">
                      {t('booking.taxIncluded')}
                    </div>
                  </div>
                </div>
              </div>

              {/* Giá này đã gồm (đồng nhất với danh sách phòng theo gói giá đã chọn) */}
              <RatePlanIncludesCard
                ratePlan={selectedRatePlan}
                checkInDate={criteria.checkInDate}
              />
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* MÀN HÌNH 2.5: MÀN HÌNH THANH TOÁN CHUYỂN KHOẢN NGÂN HÀNG (THEO MẪU image_7ef93c90.png) */}
        {/* ============================================================== */}
        {currentStep === 'bank_transfer' && (
          <div className="space-y-5 sm:space-y-6 animate-in fade-in duration-150">
            {/* 1. THÔNG BÁO XANH LÁ NHẸ Ở ĐẦU TRANG */}
            <div className="bg-[#f0fdf4] border border-[#bbf7d0] rounded-xl p-3.5 sm:p-4 text-xs sm:text-sm text-slate-800 flex items-center gap-2 shadow-2xs">
              <span className="text-emerald-600 font-bold text-base">✓</span>
              <span>
                {language === 'en'
                  ? 'Please complete your payment to secure your reservation and receive your booking confirmation by email.'
                  : 'Vui lòng hoàn tất thanh toán để nhận thông tin xác nhận đặt phòng qua email và đảm bảo đặt phòng của bạn được giữ chỗ.'}
              </span>
            </div>

            {/* 2. KHỐI THÔNG TIN ĐẶT PHÒNG */}
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 sm:p-6 space-y-4 text-left">
              <h3 className="font-bold text-slate-900 text-base">
                {language === 'en' ? 'Booking Summary' : 'Thông tin đặt phòng'}
              </h3>

              <div className="flex flex-col md:flex-row gap-5 sm:gap-6 items-start">
                <div className="w-full md:w-48 h-32 sm:h-36 rounded-xl overflow-hidden bg-slate-100 shadow-2xs shrink-0">
                  <img
                    src={roomImage}
                    alt={language === 'en' ? (roomType.nameEn || roomType.name) : (roomType.nameVi || roomType.name)}
                    className="w-full h-full object-cover object-center"
                  />
                </div>

                <div className="flex-1 space-y-3 w-full">
                  <div>
                    <h4 className="font-bold text-slate-900 text-base uppercase tracking-tight">
                      {hotelDisplayName}
                    </h4>
                    <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-1">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{hotelDisplayAddress}</span>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-100">
                    <div className="font-bold text-slate-900 text-sm">
                      {language === 'en' ? (roomType.nameEn || roomType.name) : (roomType.nameVi || roomType.name)}
                    </div>
                  </div>

                  {/* Lưới 4 thông số: Ngày nhận phòng, Ngày trả phòng, Số khách, Số đêm */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 text-xs text-slate-700">
                    <div>
                      <div className="flex items-center gap-1 text-[#2563eb] font-semibold mb-0.5">
                        <Calendar className="w-3.5 h-3.5" />
                        <span>{t('booking.checkInDate')}</span>
                      </div>
                      <div className="font-bold text-slate-900 text-xs sm:text-sm">
                        {criteria.checkInDate}
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center gap-1 text-[#2563eb] font-semibold mb-0.5">
                        <Calendar className="w-3.5 h-3.5" />
                        <span>{t('booking.checkOutDate')}</span>
                      </div>
                      <div className="font-bold text-slate-900 text-xs sm:text-sm">
                        {criteria.checkOutDate}
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center gap-1 text-[#2563eb] font-semibold mb-0.5">
                        <Users className="w-3.5 h-3.5" />
                        <span>{t('booking.guestSummary')}</span>
                      </div>
                      <div className="font-bold text-slate-900 text-xs sm:text-sm">
                        {t('booking.adultsCount', { adults: criteria.adults })}
                        {criteria.children > 0 && <span>{t('booking.childrenCount', { children: criteria.children })}</span>}
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center gap-1 text-[#2563eb] font-semibold mb-0.5">
                        <Clock className="w-3.5 h-3.5" />
                        <span>{language === 'en' ? 'Stay duration' : 'Số đêm'}</span>
                      </div>
                      <div className="font-bold text-slate-900 text-xs sm:text-sm">
                        {language === 'en' ? `${nights} night(s) · ${selectedRooms} room(s)` : `${nights} đêm · ${selectedRooms} phòng`}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* 3. KHỐI DƯỚI: 2 CỘT (THÔNG TIN KHÁCH HÀNG & PHƯƠNG THỨC THANH TOÁN CHUYỂN KHOẢN) */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 sm:gap-6 items-start">
              {/* CỘT TRÁI (md: 5/12): Thông tin khách hàng & Thông tin đơn hàng */}
              <div className="md:col-span-5 space-y-5">
                {/* Card Thông tin khách hàng */}
                <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-3.5 text-left">
                  <div className="flex items-center gap-2 text-[#2563eb] font-bold text-sm">
                    <User className="w-4 h-4" />
                    <span className="text-slate-900">{t('booking.customerInfoTitle')}</span>
                  </div>

                  <div className="space-y-3 text-xs sm:text-sm">
                    <div>
                      <div className="flex items-center gap-1.5 text-slate-400 text-xs">
                        <User className="w-3.5 h-3.5" />
                        <span>{language === 'en' ? 'Full name' : 'Họ và tên'}</span>
                      </div>
                      <div className="font-bold text-slate-900 text-sm mt-0.5">
                        {fullName}
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center gap-1.5 text-slate-400 text-xs">
                        <Phone className="w-3.5 h-3.5" />
                        <span>{language === 'en' ? 'Phone number' : 'Số điện thoại'}</span>
                      </div>
                      <div className="font-bold text-slate-900 text-sm mt-0.5">
                        {countryCode}{phone}
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center gap-1.5 text-slate-400 text-xs">
                        <Mail className="w-3.5 h-3.5" />
                        <span>Email</span>
                      </div>
                      <div className="font-bold text-slate-900 text-sm mt-0.5">
                        {email}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Card Thông tin đơn hàng */}
                <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-3 text-left">
                  <h4 className="font-bold text-slate-900 text-sm">
                    {language === 'en' ? 'Order Summary' : 'Thông tin đơn hàng'}
                  </h4>

                  <div className="space-y-2 text-xs sm:text-sm text-slate-700">
                    <div className="flex justify-between">
                      <span>{t('booking.roomsAndNights', { rooms: selectedRooms, nights })}</span>
                      <span className="font-semibold text-slate-900">{formatPrice(currentTotalPrice, selectedRatePlan.currency)}</span>
                    </div>

                    <div className="flex justify-between">
                      <span>{t('booking.discount')}</span>
                      <span className="font-semibold text-slate-900">{formatPrice(0, selectedRatePlan.currency)}</span>
                    </div>

                    <div className="pt-3 border-t border-slate-200 flex justify-between items-baseline">
                      <span className="font-bold text-slate-900 text-sm">{t('booking.totalPayable')}</span>
                      <span className="font-bold text-base text-primary">{formatPrice(currentTotalPrice, selectedRatePlan.currency)}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* CỘT PHẢI (md: 7/12): PHƯƠNG THỨC THANH TOÁN CHUYỂN KHOẢN NGÂN HÀNG (THEO MẪU image_7ef93c90.png) */}
              <div className="md:col-span-7 bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 sm:p-6 space-y-4 text-left">
                <div className="flex items-center gap-2 text-emerald-600 font-bold text-sm">
                  <CreditCard className="w-4 h-4" />
                  <span className="text-slate-900">{language === 'en' ? 'Payment Method' : 'Phương thức thanh toán'}</span>
                </div>

                <div className="flex items-center gap-2 text-sm font-bold text-primary">
                  <Landmark className="w-4 h-4" />
                  <span>{language === 'en' ? 'Pay via Bank Transfer' : 'Thanh toán bằng chuyển khoản ngân hàng'}</span>
                </div>

                {/* Hộp thông tin tài khoản ngân hàng & QR code theo đúng image_7ef93c90.png */}
                <div className="bg-[#f0f7ff] border border-blue-100 rounded-xl p-4 sm:p-5 space-y-4">
                  {/* Dòng bạn cần thanh toán - tính theo số tiền của rate plan */}
                  <div className="flex items-baseline justify-between border-b border-blue-100 pb-3">
                    <span className="font-semibold text-slate-800 text-xs sm:text-sm">
                      {language === 'en' ? 'Amount to pay' : 'Bạn cần thanh toán'}
                    </span>
                    <span className="font-bold text-lg sm:text-xl text-primary">
                      {formatPrice(displayAmount, selectedRatePlan.currency)}
                    </span>
                  </div>

                  {/* 2 cột: Chi tiết tài khoản bên trái & QR code bên phải */}
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                    {/* Thông tin tài khoản lấy từ nguồn cấu hình Payment */}
                    <div className="sm:col-span-7 space-y-2.5 text-xs text-slate-700">
                      <div>
                        <div className="text-[11px] text-slate-500">{t('booking.accountOwner')}:</div>
                        <div className="font-bold text-slate-900 text-xs sm:text-[13px] uppercase mt-0.5">
                          {displayAccountName || (language === 'en' ? 'NOT CONFIGURED' : 'CHƯA CẤU HÌNH')}
                        </div>
                      </div>

                      <div>
                        <div className="text-[11px] text-slate-500">{t('booking.accountNumber')}:</div>
                        <div className="font-bold text-slate-900 text-xs sm:text-sm font-mono mt-0.5 flex items-center gap-2">
                          <span>{displayAccountNumber || (language === 'en' ? 'NOT CONFIGURED' : 'CHƯA CẤU HÌNH')}</span>
                          {displayAccountNumber && (
                            <button
                              type="button"
                              onClick={() => copyToClipboard(displayAccountNumber)}
                              className="p-1 hover:bg-blue-100 rounded text-slate-500 transition cursor-pointer"
                              title={t('common.copy')}
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {copiedText === displayAccountNumber && (
                            <span className="text-[10px] text-emerald-600 font-semibold">{t('common.copied')}</span>
                          )}
                        </div>
                      </div>

                      <div>
                        <div className="text-[11px] text-slate-500">{t('booking.bankName')}:</div>
                        <div className="font-bold text-slate-900 text-xs sm:text-[13px] uppercase mt-0.5">
                          {displayBankName}
                        </div>
                      </div>

                      <div>
                        <div className="text-[11px] text-slate-500">{t('booking.transferContent')}:</div>
                        <div className="font-bold text-slate-900 text-xs sm:text-[13px] uppercase mt-0.5 flex items-center gap-2">
                          <span>{displayTransferContent}</span>
                          {displayTransferContent && (
                            <button
                              type="button"
                              onClick={() => copyToClipboard(displayTransferContent)}
                              className="p-1 hover:bg-blue-100 rounded text-slate-500 transition cursor-pointer"
                              title={t('common.copy')}
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {copiedText === displayTransferContent && (
                            <span className="text-[10px] text-emerald-600 font-semibold">{t('common.copied')}</span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* QR code bên phải với viền phân cách nét đứt */}
                    <div className="sm:col-span-5 sm:border-l sm:border-dashed sm:border-blue-200 sm:pl-4 flex flex-col items-center justify-center text-center">
                      

                      {vietQrResult.isValid && vietQrResult.qrUrl ? (
                        <div className="w-36 h-auto sm:w-44 bg-white rounded-lg p-1.5 border border-slate-200 shadow-2xs relative flex flex-col items-center justify-center">
                          <img
                            src={vietQrResult.qrUrl}
                            alt={`VietQR ${displayTransferContent}`}
                            className="w-full h-auto object-contain rounded"
                            loading="eager"
                          />
                        </div>
                      ) : (
                        <div className="w-full p-2.5 bg-amber-50 border border-amber-200 text-amber-800 text-[11px] rounded-md text-left">
                          <div className="font-semibold mb-0.5">{language === 'en' ? 'Unable to generate VietQR:' : 'Không thể tạo mã VietQR:'}</div>
                          <div>{vietQrResult.errorMessage || (language === 'en' ? 'Incomplete bank details.' : 'Thông tin ngân hàng chưa đầy đủ.')}</div>
                          <div className="text-[10px] text-amber-700 mt-1">
                            {language === 'en' ? 'Please transfer manually using the account details.' : 'Vui lòng sử dụng thông tin tài khoản bên cạnh để chuyển khoản.'}
                          </div>
                        </div>
                      )}

                      <div className="text-[10px] text-slate-400 mt-1">
                        {language === 'en' ? 'Scan with your banking app' : 'Quét mã bằng ứng dụng ngân hàng'}
                      </div>
                    </div>
                  </div>

                  {/* Nút tải ảnh xác nhận chuyển khoản theo mẫu image_7ef93c90.png */}
                  <div className="pt-1">
                    <label
                      className={`w-full border border-dashed rounded-lg py-2.5 px-4 text-center text-xs font-semibold cursor-pointer flex items-center justify-center gap-2 transition ${
                        errors.receipt
                          ? 'border-rose-400 text-rose-600 bg-rose-50/40 hover:bg-rose-50/70'
                          : 'border-blue-300 text-[#2563eb] bg-white/80 hover:bg-white'
                      }`}
                    >
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleReceiptFileChange}
                      />
                      {isReadingReceipt ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <ImageIcon className="w-4 h-4" />
                      )}
                      <span>
                        {isReadingReceipt ? (
                          language === 'en' ? 'Processing image...' : 'Đang tối ưu dung lượng ảnh...'
                        ) : receiptFileName ? (
                          language === 'en' ? `✓ Selected: ${receiptFileName}` : `✓ Đã chọn ảnh: ${receiptFileName}`
                        ) : (
                          <>
                            {language === 'en' ? 'Upload transfer receipt' : 'Tải ảnh xác nhận chuyển khoản'}
                            <span className="text-rose-500 ml-0.5">*</span>
                          </>
                        )}
                      </span>
                    </label>
                    {errors.receipt && (
                      <p className="text-xs text-rose-500 font-medium mt-1.5">
                        {errors.receipt}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* 4. NÚT XÁC NHẬN ĐẶT PHÒNG Ở ĐÁY MÀN HÌNH THEO MẪU image_7ef93c90.png */}
            <div className="pt-2">
              <button
                type="button"
                disabled={isSubmittingBooking || isReadingReceipt}
                onClick={handleFinalizeBankTransfer}
                className="w-full py-3.5 rounded-full bg-primary hover:bg-primary-hover disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold text-base transition shadow-sm hover:shadow-md cursor-pointer flex items-center justify-center gap-2"
              >
                {(isSubmittingBooking || isReadingReceipt) && <Loader2 className="w-5 h-5 animate-spin" />}
                <span>
                  {isSubmittingBooking
                    ? (language === 'en' ? 'Creating booking...' : 'Đang tạo đặt phòng...')
                    : t('booking.confirmBookingButton')}
                </span>
              </button>
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* MÀN HÌNH 4: ĐẶT PHÒNG THÀNH CÔNG KHỚP 100% MẪU image_87ae6f18.png */}
        {/* ============================================================== */}
        {currentStep === 3 && (
          <div className="space-y-5 sm:space-y-6 animate-in fade-in duration-200">
            {/* 1. KHUNG THÔNG BÁO THÀNH CÔNG MÀU XANH LÁ */}
            <div className="bg-[#f0fdf4] border border-[#bbf7d0] rounded-2xl p-5 sm:p-6 space-y-2 text-left shadow-2xs">
              <div className="flex items-center gap-3">
                <div className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0">
                  <Check className="w-4 h-4 stroke-[3]" />
                </div>
                <h2 className="font-bold text-lg sm:text-xl text-slate-900 tracking-tight">
                  {language === 'en'
                    ? 'Your booking request has been submitted successfully!'
                    : 'Yêu cầu đặt phòng của quý khách đã được gửi thành công!'}
                </h2>
              </div>
              <p className="text-xs sm:text-sm text-slate-700 pl-9">
                {language === 'en' ? 'We have sent your booking details to: ' : 'Chúng tôi đã gửi thông tin đặt phòng của bạn qua email: '}
                <span className="font-medium text-slate-900">{email}</span>
              </p>
              <p className="text-xs sm:text-sm text-slate-700 pl-9">
                {language === 'en' ? (
                  <>Your booking code is <strong className="font-bold text-slate-900">{bookingCode}</strong> — please keep this code to present upon check-in!</>
                ) : (
                  <>Mã đặt phòng của bạn <strong className="font-bold text-slate-900">{bookingCode}</strong> vui lòng giữ mã của bạn để cung cấp với chúng tôi khi nhận phòng!</>
                )}
              </p>
            </div>

            {/* 2. CARD THÔNG TIN ĐẶT PHÒNG */}
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 sm:p-6 space-y-4 text-left">
              <h3 className="font-bold text-slate-900 text-base">
                {language === 'en' ? 'Booking Summary' : 'Thông tin đặt phòng'}
              </h3>

              <div className="flex flex-col md:flex-row gap-5 sm:gap-6 items-start">
                <div className="w-full md:w-56 h-36 sm:h-40 rounded-xl overflow-hidden bg-slate-100 shadow-2xs shrink-0">
                  <img
                    src={roomImage}
                    alt={language === 'en' ? (roomType.nameEn || roomType.name) : (roomType.nameVi || roomType.name)}
                    className="w-full h-full object-cover object-center"
                  />
                </div>

                <div className="flex-1 space-y-3 w-full">
                  <div>
                    <h4 className="font-bold text-slate-900 text-base sm:text-lg uppercase tracking-tight">
                      {hotelDisplayName}
                    </h4>
                    <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-1">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{hotelDisplayAddress}</span>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-100">
                    <div className="font-bold text-slate-900 text-base">
                      {language === 'en' ? (roomType.nameEn || roomType.name) : (roomType.nameVi || roomType.name)}
                    </div>
                  </div>

                  {/* Lưới 4 thông số */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 text-xs text-slate-700">
                    <div>
                      <div className="flex items-center gap-1 text-[#2563eb] font-semibold mb-0.5">
                        <Calendar className="w-3.5 h-3.5" />
                        <span>{t('search.checkIn')}</span>
                      </div>
                      <div className="font-bold text-slate-900 text-sm">
                        {criteria.checkInDate}
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center gap-1 text-[#2563eb] font-semibold mb-0.5">
                        <Calendar className="w-3.5 h-3.5" />
                        <span>{t('search.checkOut')}</span>
                      </div>
                      <div className="font-bold text-slate-900 text-sm">
                        {criteria.checkOutDate}
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center gap-1 text-[#2563eb] font-semibold mb-0.5">
                        <Users className="w-3.5 h-3.5" />
                        <span>{t('booking.guestSummary')}</span>
                      </div>
                      <div className="font-bold text-slate-900 text-sm">
                        {criteria.adults} {language === 'en' ? 'Adult(s)' : 'Người lớn'}
                        {criteria.children > 0 && (
                          <div className="text-xs font-normal text-slate-600">
                            {criteria.children} {language === 'en' ? 'Child(ren)' : 'Trẻ em'}
                          </div>
                        )}
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center gap-1 text-[#2563eb] font-semibold mb-0.5">
                        <Clock className="w-3.5 h-3.5" />
                        <span>{language === 'en' ? 'Nights' : 'Số đêm'}</span>
                      </div>
                      <div className="font-bold text-slate-900 text-sm">
                        {nights} {t('common.nights')}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* 3. HAI KHỐI SONG SONG: THÔNG TIN KHÁCH HÀNG & PHƯƠNG THỨC THANH TOÁN */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6 text-left">
              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 sm:p-6 space-y-3.5">
                <div className="flex items-center gap-2 text-[#2563eb] font-bold text-sm sm:text-base">
                  <User className="w-4 h-4" />
                  <span className="text-slate-900">{t('booking.customerInfoTitle')}</span>
                </div>

                <div className="space-y-3 pt-1 text-xs sm:text-sm">
                  <div>
                    <div className="flex items-center gap-1.5 text-slate-400 text-xs">
                      <User className="w-3.5 h-3.5" />
                      <span>{language === 'en' ? 'Full name' : 'Họ và tên'}</span>
                    </div>
                    <div className="font-bold text-slate-900 text-sm mt-0.5">
                      {fullName}
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center gap-1.5 text-slate-400 text-xs">
                      <Phone className="w-3.5 h-3.5" />
                      <span>{language === 'en' ? 'Phone number' : 'Số điện thoại'}</span>
                    </div>
                    <div className="font-bold text-slate-900 text-sm mt-0.5">
                      {countryCode}{phone}
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center gap-1.5 text-slate-400 text-xs">
                      <Mail className="w-3.5 h-3.5" />
                      <span>Email</span>
                    </div>
                    <div className="font-bold text-slate-900 text-sm mt-0.5">
                      {email}
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 sm:p-6 flex flex-col justify-between space-y-4">
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-emerald-600 font-bold text-sm sm:text-base">
                    <CreditCard className="w-4 h-4" />
                    <span className="text-slate-900">{language === 'en' ? 'Payment Method' : 'Phương thức thanh toán'}</span>
                  </div>

                  <div className="flex items-center gap-2 font-bold text-slate-800 text-sm pt-1">
                    {paymentMethod === 'vietqr' ? (
                      <Landmark className="w-4 h-4 text-blue-600" />
                    ) : (
                      <Building2 className="w-4 h-4 text-blue-600" />
                    )}
                    <span>
                      {paymentMethod === 'vietqr'
                        ? (language === 'en' ? 'Pay via Bank Transfer' : 'Thanh toán bằng chuyển khoản ngân hàng')
                        : t('booking.payAtHotel')}
                    </span>
                  </div>

                  {paymentMethod === 'vietqr' ? (
                    <p className="text-xs text-slate-500 leading-relaxed">
                      {language === 'en'
                        ? 'The hotel has received your booking request and will verify the transfer transaction to confirm your reservation.'
                        : 'Khách sạn đã nhận được yêu cầu đặt phòng của bạn. Khách sạn sẽ tiến hành đối soát giao dịch để xác nhận đặt phòng và đảm bảo giữ chỗ cho quý khách.'}
                    </p>
                  ) : (
                    <p className="text-xs text-slate-500 leading-relaxed">
                      {language === 'en'
                        ? `Please complete payment upon check-in at the hotel: ${hotelDisplayAddress}`
                        : `Quý khách vui lòng thanh toán khi làm thủ tục nhận phòng tại khách sạn theo địa chỉ: ${hotelDisplayAddress}`}
                    </p>
                  )}
                </div>

                <div className="pt-3 border-t border-dashed border-slate-200 flex items-baseline justify-between">
                  <span className="font-bold text-slate-900 text-sm">
                    {language === 'en' ? 'Total Amount:' : 'Số tiền thanh toán:'}
                  </span>
                  <span className="font-bold text-lg sm:text-xl text-emerald-600">
                    {formatPrice(currentTotalPrice, selectedRatePlan.currency)}
                  </span>
                </div>
              </div>
            </div>

            {/* 4. DÒNG THÔNG TIN HỖ TRỢ Ở ĐÁY */}
            {(((hotel as any)?.Hotline || (hotel as any)?.hotline || hotel?.phone) || ((hotel as any)?.Email || (hotel as any)?.email)) && (
              <div className="text-center text-xs text-slate-500 space-y-1 py-1">
                <p>{language === 'en' ? 'If you have any questions or need assistance' : 'Nếu bạn có bất cứ câu hỏi hoặc thắc mắc nào'}</p>
                {((hotel as any)?.Hotline || (hotel as any)?.hotline || hotel?.phone) && (
                  <p>
                    {language === 'en' ? 'Please feel free to call us: ' : 'Đừng ngần ngại, hãy gọi cho chúng tôi: '}
                    <strong className="text-slate-700 font-semibold">
                      {(hotel as any)?.Hotline || (hotel as any)?.hotline || hotel?.phone}
                    </strong>
                  </p>
                )}
                {((hotel as any)?.Email || (hotel as any)?.email) && (
                  <p>
                    {language === 'en' ? 'or send us an email: ' : 'hoặc gửi cho chúng tôi một email: '}
                    <strong className="text-slate-700 font-semibold">
                      {(hotel as any)?.Email || (hotel as any)?.email}
                    </strong>
                  </p>
                )}
              </div>
            )}

            {/* 5. CẶP NÚT ĐẶT THÊM PHÒNG & VỀ TRANG CHỦ */}
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
              <button
                type="button"
                onClick={onBack}
                className="w-full sm:w-1/2 py-3 rounded-xl border border-primary text-primary hover:bg-primary-light font-semibold text-sm transition cursor-pointer text-center"
              >
                {language === 'en' ? '+ Book another room' : '+ Đặt thêm phòng'}
              </button>

              <button
                type="button"
                onClick={onBack}
                className="w-full sm:w-1/2 py-3 rounded-xl bg-primary hover:bg-primary-hover text-white font-semibold text-sm transition shadow-xs hover:shadow-md cursor-pointer text-center"
              >
                {t('booking.backHome')}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ============================================================== */}
      {/* POPUP: ĐIỀU KHOẢN VÀ ĐIỀU KIỆN (LẤY TỪ hotel.json) */}
      {/* ============================================================== */}
      {showTermsModal && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => setShowTermsModal(false)}
        >
          <div
            className="bg-white rounded-2xl sm:rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-100 space-y-4 max-h-[85vh] overflow-y-auto animate-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#2563eb]" />
                <h3 className="font-bold text-slate-900 text-base sm:text-lg">
                  {language === 'en' ? 'Booking Terms & Conditions' : 'Điều khoản và Điều kiện đặt phòng'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowTermsModal(false)}
                className="p-1.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {isLoadingPolicies ? (
              <div className="py-8 flex flex-col items-center justify-center gap-2 text-slate-500 text-xs sm:text-sm">
                <Loader2 className="w-5 h-5 animate-spin text-primary" />
                <span>{t('common.loading')}</span>
              </div>
            ) : hotelPolicies.length > 0 ? (
              <div className="space-y-4 text-xs sm:text-sm text-slate-700 leading-relaxed">
                {hotelPolicies.map((policy, idx) => (
                  <div key={`${policy.policyId}-${policy.langCode}`} className="space-y-1.5">
                    <h4 className="font-bold text-slate-900">
                      {idx + 1}. {getPolicySectionTitle(policy)}
                    </h4>
                    <SafeHtml
                      content={policy.detail}
                      className="text-xs sm:text-sm text-slate-700 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_li]:mb-1 [&_h1]:text-sm [&_h1]:font-bold [&_h1]:text-slate-900 [&_h1]:mb-1.5 [&_h2]:text-xs [&_h2]:sm:text-sm [&_h2]:font-bold [&_h2]:text-slate-800 [&_h2]:mt-2 [&_h2]:mb-1 [&_h3]:text-xs [&_h3]:font-semibold [&_h3]:text-slate-800 [&_h3]:mt-1.5 [&_p]:mb-1.5 [&_strong]:font-semibold [&_strong]:text-slate-800"
                    />
                  </div>
                ))}
              </div>
            ) : language === 'en' ? (
              <div className="space-y-4 text-xs sm:text-sm text-slate-700 leading-relaxed">
                <div>
                  <h4 className="font-bold text-slate-900">1. Check-in & Check-out Policy</h4>
                  <p className="mt-1">
                    - <strong>Check-in time:</strong> from{' '}
                    <span className="font-semibold text-blue-700">{hotel?.checkInTime || '14:00'}</span> daily.<br />
                    - <strong>Check-out time:</strong> before{' '}
                    <span className="font-semibold text-blue-700">{hotel?.checkOutTime || '12:00'}</span> on the departure date.<br />
                    - Please present a valid ID card or Passport matching the booker or staying guest information upon check-in.
                  </p>
                </div>

                <div>
                  <h4 className="font-bold text-slate-900">2. Cancellation & Refund Policy</h4>
                  <p className="mt-1">
                    - Subject to rate plan terms: <strong>{selectedRatePlan.nameEn || selectedRatePlan.name}</strong>.<br />
                    - {htmlToPlainText(selectedRatePlan.cancellationPolicy?.description) || 'Free cancellation up to 3 days before check-in.'}
                  </p>
                </div>

                <div>
                  <h4 className="font-bold text-slate-900">3. Hotel House Rules</h4>
                  <p className="mt-1">
                    - {hotelDisplayName} maintains a clean, non-smoking environment inside all guest rooms.<br />
                    - Featured amenities: {hotel?.amenities?.slice(0, 6).join(', ') || 'Free Wi-Fi, Air conditioning, Elevator, 24h Front desk'}.<br />
                    - Address: {hotelDisplayAddress}.
                  </p>
                </div>

                <div>
                  <h4 className="font-bold text-slate-900">4. Room Rates & Taxes</h4>
                  <p className="mt-1">
                    - All displayed room rates include Value Added Tax (VAT) and applicable service charges.
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-4 text-xs sm:text-sm text-slate-700 leading-relaxed">
                <div>
                  <h4 className="font-bold text-slate-900">1. Quy định nhận phòng & trả phòng</h4>
                  <p className="mt-1">
                    - <strong>Giờ nhận phòng (Check-in):</strong> từ{' '}
                    <span className="font-semibold text-blue-700">{hotel?.checkInTime || '14:00'}</span> hàng ngày.<br />
                    - <strong>Giờ trả phòng (Check-out):</strong> trước{' '}
                    <span className="font-semibold text-blue-700">{hotel?.checkOutTime || '12:00'}</span> trưa ngày rời đi.<br />
                    - Khi nhận phòng, quý khách vui lòng xuất trình CMND/CCCD hoặc Hộ chiếu còn hiệu lực trùng khớp với thông tin người đặt hoặc người lưu trú.
                  </p>
                </div>

                <div>
                  <h4 className="font-bold text-slate-900">2. Chính sách hủy phòng & hoàn tiền</h4>
                  <p className="mt-1">
                    - Áp dụng theo điều kiện gói giá: <strong>{selectedRatePlan.nameVi}</strong>.<br />
                    - {htmlToPlainText(selectedRatePlan.cancellationPolicy?.description) || 'Có thể hủy phòng miễn phí trước ngày nhận phòng 3 ngày.'}
                  </p>
                </div>

                <div>
                  <h4 className="font-bold text-slate-900">3. Quy định lưu trú tại khách sạn</h4>
                  <p className="mt-1">
                    - {hotelDisplayName} cam kết không gian lưu trú sạch sẽ, thoáng đãng. Không hút thuốc trong phòng nghỉ.<br />
                    - Khách sạn phục vụ các tiện ích: {hotel?.amenities?.slice(0, 6).join(', ') || 'Wi-Fi miễn phí, Điều hòa, Thang máy, Lễ tân 24h'}.<br />
                    - Địa chỉ khách sạn: {hotelDisplayAddress}.
                  </p>
                </div>

                <div>
                  <h4 className="font-bold text-slate-900">4. Giá phòng & Thuế phí</h4>
                  <p className="mt-1">
                    - Toàn bộ giá phòng hiển thị đã bao gồm thuế Giá trị gia tăng (VAT) và phí dịch vụ theo quy định hiện hành.
                  </p>
                </div>
              </div>
            )}

            <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  setIsTermsAccepted(true);
                  if (errors.terms) {
                    setErrors((prev) => ({ ...prev, terms: '' }));
                  }
                  setShowTermsModal(false);
                }}
                className="w-full sm:w-auto px-6 py-2.5 rounded-full bg-primary hover:bg-primary-hover text-white font-semibold text-sm transition cursor-pointer"
              >
                {language === 'en' ? 'I Understand & Agree' : 'Đã hiểu và Đồng ý'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
