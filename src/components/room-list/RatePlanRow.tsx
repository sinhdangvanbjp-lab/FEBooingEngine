import React, { useState, useMemo } from 'react';
import { RoomType, RatePlan, SearchCriteria } from '../../data/types';
import { formatCurrency } from '../../utils/currency';
import { X, ShieldCheck, Tag } from 'lucide-react';
import { SafeHtml } from '../common/SafeHtml';
import { useLanguage } from '../../i18n';

interface RatePlanRowProps {
  room: RoomType;
  ratePlan: RatePlan;
  searchCriteria: SearchCriteria;
  selectedRooms: number;
  onRoomsChange: (count: number) => void;
  onBookNow: () => void;
  isFirstRow?: boolean;
}

export const RatePlanRow: React.FC<RatePlanRowProps> = ({
  room,
  ratePlan,
  searchCriteria,
  selectedRooms,
  onRoomsChange,
  onBookNow,
}) => {
  const { t, language, formatPrice } = useLanguage();
  const [showDepositModal, setShowDepositModal] = useState(false);

  const priceFormatted = formatPrice(ratePlan.pricePerNight, ratePlan.currency);

  // Nhãn phụ gói giá (Special Rate / OTA rate / Standard) theo mẫu image_c407510c.png
  const subRateLabel =
    ratePlan.code === 'FLEXIBLE'
      ? 'Special Rate'
      : ratePlan.code === 'NON_REFUNDABLE'
      ? 'OTA rate'
      : language === 'en'
      ? (ratePlan.nameEn || ratePlan.name)
      : (ratePlan.nameVi || ratePlan.name);

  // Lấy dữ liệu người lớn ở trường occAdult, trẻ em ở trường occChild do API SearchRoomTypes trả về (không hardcode)
  const occAdult = typeof room.occAdult === 'number'
    ? room.occAdult
    : (typeof room.maxAdults === 'number' ? room.maxAdults : 0);
  const occChild = typeof room.occChild === 'number'
    ? room.occChild
    : (typeof room.maxChildren === 'number' ? room.maxChildren : 0);

  const capacityText = occChild > 0
    ? `${occAdult} ${occAdult > 1 ? t('common.adults') : t('common.adult')}, ${occChild} ${occChild > 1 ? t('common.children') : t('common.child')}`
    : `${occAdult} ${t('common.adults')}`;

  // Lấy số phòng còn trống động từ trường available do API SearchRoomTypes trả lại (không hardcode)
  const availableRooms = typeof room.available === 'number' ? room.available : undefined;
  const isOutOfStock = availableRooms !== undefined && availableRooms <= 0;
  const maxSelectable = availableRooms !== undefined ? Math.max(1, Math.min(availableRooms, 10)) : 5;
  const roomOptions = Array.from({ length: maxSelectable }, (_, i) => i + 1);

  // 1. Danh sách chính sách đặt cọc (Deposit) từ API PMS
  const depositItems = useMemo(() => {
    const rawList = ratePlan.condition?.deposits?.length
      ? ratePlan.condition.deposits
      : (ratePlan.depositPolicy?.rules?.length
          ? ratePlan.depositPolicy.rules
          : (ratePlan.depositPolicy ? [ratePlan.depositPolicy] : []));

    const isEn = language === 'en';

    return rawList.map((dep) => {
      let amountLabel = '';
      const type = Number(dep.type);
      const amount = Number(dep.amount) || 0;

      if (type === 1) {
        amountLabel = amount > 0
          ? (isEn ? 'Deposit required: No deposit' : 'Cần đặt cọc: Không đặt cọc')
          : (isEn ? 'Deposit required: 0%' : 'Cần đặt cọc: 0%');
      } else if (type === 2) {
        amountLabel = isEn
          ? `Deposit required: ${formatPrice(amount, ratePlan.currency)}`
          : `Cần đặt cọc: ${formatCurrency(amount, ratePlan.currency)}`;
      } else if (type === 3) {
        amountLabel = isEn ? `Deposit required: ${amount}%` : `Cần đặt cọc: ${amount}%`;
      } else if (type === 4) {
        amountLabel = isEn ? `Deposit required: ${amount} night(s)` : `Cần đặt cọc: ${amount} đêm tiền phòng`;
      } else if (amount > 0) {
        amountLabel = isEn ? `Deposit required: ${amount}%` : `Cần đặt cọc: ${amount}%`;
      }

      const daysBeforeArrival = dep.daysBeforeArrival !== null && dep.daysBeforeArrival !== undefined
        ? Number(dep.daysBeforeArrival)
        : null;

      return {
        daysBeforeArrival,
        amountLabel,
        type,
        amount,
      };
    });
  }, [ratePlan.condition?.deposits, ratePlan.depositPolicy, ratePlan.currency, language, formatPrice]);

  // 2. Danh sách chính sách hủy phòng (Cancellation) từ API PMS
  const cancellationItems = useMemo(() => {
    const rawList = ratePlan.condition?.cancellations?.length
      ? ratePlan.condition.cancellations
      : (ratePlan.cancellationPolicy?.rules?.length
          ? ratePlan.cancellationPolicy.rules
          : []);

    const isEn = language === 'en';

    return rawList
      .map((canc) => {
        let daysText = '';
        if (canc.daysBeforeArrival !== null && canc.daysBeforeArrival !== undefined) {
          const days = Number(canc.daysBeforeArrival);
          if (isEn) {
            daysText = days === 0 ? 'Cancellation condition: 0 days' : `Cancel before: ${days} day(s)`;
          } else {
            daysText = days === 0 ? 'Điều kiện hủy: 0 ngày' : `Điều kiện hủy: Hủy trước ${days} ngày`;
          }
        }

        let penaltyText = '';
        const aType = canc.amountType !== null && canc.amountType !== undefined ? Number(canc.amountType) : null;
        const amount = canc.amount !== null && canc.amount !== undefined ? Number(canc.amount) : 0;

        if (aType === 1) {
          penaltyText = isEn ? 'Cancellation fee: Free cancellation' : 'Số tiền hủy phòng: Miễn phí hủy';
        } else if (aType === 2) {
          penaltyText = isEn
            ? `Cancellation fee: ${formatPrice(amount, ratePlan.currency)} of deposit`
            : `Số tiền hủy phòng: Phạt hủy: ${formatCurrency(amount, ratePlan.currency)} tiền đặt cọc`;
        } else if (aType === 3) {
          penaltyText = isEn
            ? `Cancellation fee: ${formatPrice(amount, ratePlan.currency)}`
            : `Số tiền hủy phòng: Phạt hủy: ${formatCurrency(amount, ratePlan.currency)}`;
        } else if (aType === 4) {
          penaltyText = isEn
            ? `Cancellation fee: ${amount}% of deposit`
            : `Số tiền hủy phòng: Phạt hủy: ${amount}% tiền đặt cọc`;
        } else if (aType === 5) {
          penaltyText = isEn
            ? `Cancellation fee: ${amount}% of total room price`
            : `Số tiền hủy phòng: Phạt hủy: ${amount}% tổng tiền phòng`;
        } else if (aType === 6) {
          penaltyText = isEn
            ? `Cancellation fee: ${amount} night(s) room charge`
            : `Số tiền hủy phòng: Phạt hủy: ${amount} đêm tiền phòng`;
        }

        return {
          daysText,
          penaltyText,
          description: canc.description,
        };
      })
      .filter((item) => item.daysText || item.penaltyText);
  }, [ratePlan.condition?.cancellations, ratePlan.cancellationPolicy, ratePlan.currency, language, formatPrice]);

  // 3. Tính số ngày chênh lệch giữa ngày nhận phòng và ngày đặt phòng (hôm nay)
  // Xử lý chuẩn date-only (local date) để tránh lệch múi giờ UTC
  const daysDiff = useMemo(() => {
    if (!searchCriteria.checkInDate) return 0;
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    const parts = searchCriteria.checkInDate.split('-').map(Number);
    if (parts.length !== 3 || isNaN(parts[0]) || isNaN(parts[1]) || isNaN(parts[2])) {
      return 0;
    }
    const checkIn = new Date(parts[0], parts[1] - 1, parts[2]);
    return Math.round((checkIn.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  }, [searchCriteria.checkInDate]);

  // 4. Bảng quy ước chính thức cho adjustType trong earlyBook / lastMinutes từ PMS:
  // Nếu thoả điều kiện Early Bird:
  //   - adjustType = 1 (Số tiền): Tag: Early Bird - Giảm [X]VND
  //   - adjustType = 2 (Phần trăm): Tag: Early Bird - Giảm [X]%
  // Nếu thoả điều kiện Last minute:
  //   - adjustType = 1 (Số tiền): Tag: Last Minutes - Giảm [X]VND
  //   - adjustType = 2 (Phần trăm): Tag: Last Minutes - Giảm [X]%
  const promotionTag = useMemo(() => {
    const earlyBird = ratePlan.earlyBook || ratePlan.condition?.earlyBook;
    const hasEarlyBirdConfig = Boolean(
      earlyBird &&
      Number(earlyBird.offer) === 1 &&
      Number(earlyBird.value) !== 0
    );
    // Điều kiện Early Bird: Số ngày từ hôm nay đến ngày check-in >= beforeDay
    const isEarlyBirdActive = Boolean(
      hasEarlyBirdConfig &&
      earlyBird &&
      daysDiff >= (Number(earlyBird.beforeDay) || 0)
    );

    if (isEarlyBirdActive && earlyBird) {
      const val = Math.abs(Number(earlyBird.value) || 0);
      const isEn = language === 'en';
      const label = Number(earlyBird.adjustType) === 0
        ? (isEn ? `Early Bird - Save ${formatPrice(val, ratePlan.currency)}` : `Early Bird - Giảm ${new Intl.NumberFormat('vi-VN').format(val)}VND`)
        : (isEn ? `Early Bird - Save ${val}%` : `Early Bird - Giảm ${val}%`);

      return {
        label,
        type: 'early' as const,
      };
    }

    const lastMinute = ratePlan.lastMinutes || ratePlan.condition?.lastMinutes;
    const hasLastMinuteConfig = Boolean(
      lastMinute &&
      Number(lastMinute.offer) === 1 &&
      Number(lastMinute.value) !== 0
    );
    // Điều kiện Last Minutes: Số ngày từ hôm nay đến ngày check-in <= beforeDay (và check-in >= hôm nay)
    const isLastMinuteActive = Boolean(
      hasLastMinuteConfig &&
      lastMinute &&
      daysDiff <= (Number(lastMinute.beforeDay) || 0) &&
      daysDiff >= 0
    );

    if (isLastMinuteActive && lastMinute) {
      const val = Math.abs(Number(lastMinute.value) || 0);
      const isEn = language === 'en';
      const label = Number(lastMinute.adjustType) === 0
        ? (isEn ? `Last Minutes - Save ${formatPrice(val, ratePlan.currency)}` : `Last Minutes - Giảm ${new Intl.NumberFormat('vi-VN').format(val)}VND`)
        : (isEn ? `Last Minutes - Save ${val}%` : `Last Minutes - Giảm ${val}%`);

      return {
        label,
        type: 'last' as const,
      };
    }

    return null;
  }, [ratePlan.earlyBook, ratePlan.condition?.earlyBook, ratePlan.lastMinutes, ratePlan.condition?.lastMinutes, daysDiff, language, formatPrice, ratePlan.currency]);

  const depositAdvanceText = (days: number) =>
    language === 'en' ? `Deposit in advance: ${days} day(s)` : `Đặt cọc trước: ${days} ngày`;

  return (
    <div className="bg-white w-full">
      <div className="w-full grid grid-cols-1 md:grid-cols-[33%_12%_23%_11%_21%] md:min-h-[224px] lg:min-h-[240px] items-stretch divide-y md:divide-y-0 divide-slate-300">
        {/* CỘT 1: GIÁ NÀY ĐÃ GỒM */}
        <div className="p-3.5 sm:p-4 flex flex-col justify-start md:border-r md:border-slate-300">
          <div>
            <h4 className="font-semibold text-slate-900 text-xs sm:text-[13.5px] leading-snug">
              {language === 'en' ? (ratePlan.nameEn || ratePlan.name) : (ratePlan.nameVi || 'Chương trình thưởng và giảm giá khác')}
            </h4>

            {/* TAG KHUYẾN MÃI EARLY BIRD / LAST MINUTE NẾU ĐỦ ĐIỀU KIỆN */}
            {promotionTag && (
              <div className="mt-1.5">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                  <Tag className="w-3 h-3 text-amber-600 shrink-0" />
                  <span>{promotionTag.label}</span>
                </span>
              </div>
            )}

            {/* NÚT MỞ ĐIỀU KIỆN ĐẶT CỌC */}
            <div className="mt-1.5">
              <button
                type="button"
                onClick={() => setShowDepositModal(true)}
                className="text-xs text-primary hover:text-primary-hover hover:underline font-semibold cursor-pointer inline-block"
              >
                {t('ratePlan.depositConditions')}
              </button>
            </div>
          </div>

          {/* CÁC ĐIỀU KIỆN ĐẶT CỌC & THANH TOÁN TỪ API PMS (KHÔNG HARDCODE) */}
          <div className="mt-2 space-y-1.5 text-xs text-slate-700">
            {/* Render các dòng Deposit từ API PMS */}
            {depositItems.map((dep, idx) => (
              <React.Fragment key={`dep-${idx}`}>
                {dep.daysBeforeArrival !== null && dep.daysBeforeArrival !== undefined && (
                  <div className="flex items-center gap-2">
                    <span className="text-primary font-bold text-xs select-none">✓</span>
                    <span>{depositAdvanceText(dep.daysBeforeArrival)}</span>
                  </div>
                )}
                {dep.amountLabel && (
                  <div className="flex items-center gap-2">
                    <span className="text-primary font-bold text-xs select-none">✓</span>
                    <span>{dep.amountLabel}</span>
                  </div>
                )}
              </React.Fragment>
            ))}

            {/* Render các dòng Cancellation nếu có mã phạt hoặc ngày hủy */}
            {cancellationItems.map((canc, idx) => (
              <React.Fragment key={`canc-${idx}`}>
                {canc.daysText && (
                  <div className="flex items-center gap-2">
                    <span className="text-primary font-bold text-xs select-none">✓</span>
                    <span>{canc.daysText}</span>
                  </div>
                )}
                {canc.penaltyText && (
                  <div className="flex items-center gap-2">
                    <span className="text-primary font-bold text-xs select-none">✓</span>
                    <span>{canc.penaltyText}</span>
                  </div>
                )}
              </React.Fragment>
            ))}

            {/* Fallback an toàn khi không có deposit/cancellation chi tiết */}
            {depositItems.length === 0 && cancellationItems.length === 0 && (
              <div className="flex items-center gap-2">
                <span className="text-primary font-bold text-xs select-none">✓</span>
                <span>{t('ratePlan.hotelStandardDeposit')}</span>
              </div>
            )}
          </div>
        </div>

        {/* CỘT 2: SỨC CHỨA */}
        <div className="p-3.5 sm:p-4 flex flex-col justify-start md:border-r md:border-slate-300 text-xs sm:text-[13px] text-slate-800 font-normal leading-relaxed">
          <span className="md:hidden text-xs text-slate-500 font-medium mb-1">{t('roomList.colCapacity')}:</span>
          <div>{capacityText}</div>
        </div>

        {/* CỘT 3: GIÁ PHÒNG/ĐÊM */}
        <div className="p-3.5 sm:p-4 flex flex-col justify-start space-y-1 md:border-r md:border-slate-300">
          <div className="text-xs sm:text-[13px] text-slate-900 font-semibold">
            {t('roomList.originalPrice')}: <span className="font-bold">{priceFormatted}</span>
          </div>

          <div className="text-xs sm:text-[13px] text-slate-800 font-normal">
            {subRateLabel}
          </div>

          <div className="text-xl sm:text-2xl font-bold text-primary tracking-tight leading-none pt-1">
            {priceFormatted}
          </div>
        </div>

        {/* CỘT 4: SỐ PHÒNG */}
        <div className="p-3.5 sm:p-4 flex flex-col items-start justify-start md:border-r md:border-slate-300">
          <span className="md:hidden text-xs text-slate-500 font-medium mb-1">{t('roomList.colRooms')}:</span>
          {/* Dropdown chọn số phòng theo số phòng còn trống thực tế */}
          <select
            disabled={isOutOfStock}
            value={isOutOfStock ? 0 : selectedRooms}
            onChange={(e) => onRoomsChange(parseInt(e.target.value, 10))}
            className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm font-semibold text-slate-800 bg-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary cursor-pointer shadow-2xs disabled:bg-slate-100 disabled:cursor-not-allowed"
            aria-label={t('roomList.colRooms')}
          >
            {isOutOfStock ? (
              <option value={0}>0</option>
            ) : (
              roomOptions.map((num) => (
                <option key={num} value={num}>
                  {num}
                </option>
              ))
            )}
          </select>

          {/* THÔNG BÁO SỐ PHÒNG CÒN TRỐNG TỪ TRƯỜNG available DO API SearchRoomTypes TRẢ LẠI (KHÔNG HARDCODE) */}
          <div className="text-xs text-rose-600 font-medium mt-2 leading-tight">
            {availableRooms !== undefined
              ? availableRooms > 0
                ? t('roomList.availableRooms', { count: availableRooms })
                : t('roomList.outOfStock')
              : (language === 'en' ? 'Available' : 'Còn phòng')}
          </div>
        </div>

        {/* CỘT 5: NÚT ĐẶT NGAY */}
        <div className="p-3.5 sm:p-4 flex flex-col items-center justify-start">
          <button
            type="button"
            disabled={isOutOfStock}
            onClick={onBookNow}
            className={`font-semibold text-sm px-6 py-2 rounded-full shadow-xs transition-all shrink-0 ${
              isOutOfStock
                ? 'bg-slate-300 text-slate-500 cursor-not-allowed'
                : 'bg-primary hover:bg-primary-hover active:bg-primary-active text-white hover:shadow-md cursor-pointer'
            }`}
          >
            {isOutOfStock ? t('roomList.outOfStock') : t('roomList.bookNow')}
          </button>
        </div>
      </div>

      {/* MODAL ĐIỀU KIỆN ĐẶT CỌC VÀ CHÍNH SÁCH THANH TOÁN */}
      {showDepositModal && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => setShowDepositModal(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4 border border-slate-100"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-primary" />
                <h4 className="font-bold text-slate-900 text-base">
                  {t('ratePlan.modalTitle')}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setShowDepositModal(false)}
                className="p-1 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs sm:text-sm text-slate-600">
              <div>
                <span className="font-semibold text-slate-800">{t('ratePlan.modalRatePlan')}: </span>
                <span>{language === 'en' ? (ratePlan.nameEn || ratePlan.name) : (ratePlan.nameVi || ratePlan.name)} ({ratePlan.code})</span>
              </div>

              <div>
                <span className="font-semibold text-slate-800">{t('ratePlan.modalDepositRules')}: </span>
                <div className="mt-1 p-3 rounded-xl bg-blue-50/70 border border-blue-100 text-xs text-blue-900 leading-relaxed space-y-1.5">
                  {depositItems.length > 0 ? (
                    depositItems.map((dep, idx) => (
                      <div key={idx} className="flex flex-col">
                        <span className="font-semibold">• {dep.amountLabel}</span>
                        {dep.daysBeforeArrival !== null && dep.daysBeforeArrival !== undefined && (
                          <span className="text-blue-800 text-[11.5px] mt-0.5">
                            {language === 'en'
                              ? `Deadline: Deposit at least ${dep.daysBeforeArrival} day(s) before check-in.`
                              : `Thời hạn: Đặt cọc trước ngày nhận phòng ${dep.daysBeforeArrival} ngày.`}
                          </span>
                        )}
                      </div>
                    ))
                  ) : (
                    <p>{t('ratePlan.hotelStandardDeposit')}</p>
                  )}
                </div>
              </div>

              {promotionTag && (
                <div>
                  <span className="font-semibold text-slate-800">{t('ratePlan.modalPromotion')}: </span>
                  <p className="mt-1 p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 font-medium">
                    ✓ {promotionTag.label} {language === 'en' ? '(Already factored into room rate)' : '(Đã được tính vào giá phòng)'}
                  </p>
                </div>
              )}

              <div>
                <span className="font-semibold text-slate-800">{t('ratePlan.modalCancelPolicy')}: </span>
                <div className="mt-1 text-xs text-slate-700 space-y-1">
                  {cancellationItems.length > 0 ? (
                    cancellationItems.map((c, idx) => (
                      <div key={idx} className="flex flex-col">
                        {c.daysText && <span className="font-medium">• {c.daysText}</span>}
                        {c.penaltyText && <span className="text-slate-600 pl-3">{c.penaltyText}</span>}
                      </div>
                    ))
                  ) : (
                    <SafeHtml
                      content={ratePlan.cancellationPolicy?.description || (language === 'en' ? 'Free cancellation according to hotel policy.' : 'Miễn phí hủy phòng theo chính sách của khách sạn.')}
                      className="text-xs text-slate-700 max-h-36 overflow-y-auto"
                    />
                  )}
                </div>
              </div>

              <div>
                <span className="font-semibold text-slate-800">{t('ratePlan.modalTaxFees')}: </span>
                <p className="mt-1 text-xs text-slate-700">
                  {t('ratePlan.modalTaxInclusive')}
                </p>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setShowDepositModal(false)}
                className="px-5 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-sm font-semibold transition"
              >
                {t('ratePlan.modalUnderstood')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
