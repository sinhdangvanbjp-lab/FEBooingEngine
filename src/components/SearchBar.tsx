import React, { useState, useRef, useEffect } from 'react';
import { Calendar, Users, Search, ChevronDown, Plus, Minus, AlertCircle, CheckCircle2 } from 'lucide-react';
import { SearchCriteria } from '../data/types';
import { validateSearchCriteria, getDefaultSearchCriteria, ValidationResult } from '../rules/searchRules';
import { formatDateDMY } from '../utils/date';
import { CalendarPopover } from './CalendarPopover';
import { useLanguage } from '../i18n';

interface SearchBarProps {
  initialCriteria?: SearchCriteria;
  onSearch: (criteria: SearchCriteria) => void;
  className?: string;
}

export const SearchBar: React.FC<SearchBarProps> = ({
  initialCriteria,
  onSearch,
  className = '',
}) => {
  const { t, language } = useLanguage();
  // Trạng thái các trường tìm kiếm theo PRD-01
  const [criteria, setCriteria] = useState<SearchCriteria>(
    initialCriteria || getDefaultSearchCriteria()
  );

  // Đồng bộ lại state khi initialCriteria thay đổi từ tầng cha (ví dụ đọc từ URL query parameters)
  useEffect(() => {
    if (!initialCriteria) return;
    setCriteria((prev) => {
      if (
        prev.checkInDate === initialCriteria.checkInDate &&
        prev.checkOutDate === initialCriteria.checkOutDate &&
        prev.rooms === initialCriteria.rooms &&
        prev.adults === initialCriteria.adults &&
        prev.children === initialCriteria.children
      ) {
        return prev;
      }
      return initialCriteria;
    });
    setValidationResult(null);
  }, [
    initialCriteria?.checkInDate,
    initialCriteria?.checkOutDate,
    initialCriteria?.rooms,
    initialCriteria?.adults,
    initialCriteria?.children,
  ]);

  // Trạng thái mở Popover
  const [isGuestsOpen, setIsGuestsOpen] = useState(false);
  const [isCheckInOpen, setIsCheckInOpen] = useState(false);
  const [isCheckOutOpen, setIsCheckOutOpen] = useState(false);

  // Trạng thái thông báo lỗi / thành công theo Rule BE
  const [validationResult, setValidationResult] = useState<ValidationResult | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const guestsDropdownRef = useRef<HTMLDivElement>(null);
  const checkInRef = useRef<HTMLDivElement>(null);
  const checkOutRef = useRef<HTMLDivElement>(null);

  // Đóng popover khi click ra ngoài
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (guestsDropdownRef.current && !guestsDropdownRef.current.contains(e.target as Node)) {
        setIsGuestsOpen(false);
      }
      if (checkInRef.current && !checkInRef.current.contains(e.target as Node)) {
        setIsCheckInOpen(false);
      }
      if (checkOutRef.current && !checkOutRef.current.contains(e.target as Node)) {
        setIsCheckOutOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Xử lý thay đổi số lượng (chỉ cập nhật điều kiện ở thanh tìm kiếm, không tự ý kích hoạt tìm kiếm)
  const handleUpdateRooms = (delta: number) => {
    setCriteria((prev) => {
      const nextRooms = Math.max(1, prev.rooms + delta);
      return { ...prev, rooms: nextRooms };
    });
    setValidationResult(null);
  };

  const handleUpdateAdults = (delta: number) => {
    setCriteria((prev) => {
      const nextAdults = Math.max(1, prev.adults + delta);
      return { ...prev, adults: nextAdults };
    });
    setValidationResult(null);
  };

  const handleUpdateChildren = (delta: number) => {
    setCriteria((prev) => {
      const nextChildren = Math.max(0, prev.children + delta);
      return { ...prev, children: nextChildren };
    });
    setValidationResult(null);
  };

  // Chọn ngày nhận phòng từ lịch tùy chỉnh (chỉ cập nhật ngày, không kích hoạt tìm kiếm)
  const handleSelectCheckIn = (newCheckIn: string) => {
    let newCheckOut = criteria.checkOutDate;
    if (newCheckOut <= newCheckIn) {
      const nextDay = new Date(newCheckIn);
      nextDay.setDate(nextDay.getDate() + 1);
      newCheckOut = nextDay.toISOString().split('T')[0];
    }
    const updated = { ...criteria, checkInDate: newCheckIn, checkOutDate: newCheckOut };
    setCriteria(updated);
    setValidationResult(null);
    setIsCheckInOpen(false);
    setIsCheckOutOpen(true); // Tự động mở tiếp lịch chọn ngày trả phòng
  };

  // Chọn ngày trả phòng từ lịch tùy chỉnh (chỉ cập nhật ngày, không kích hoạt tìm kiếm)
  const handleSelectCheckOut = (newCheckOut: string) => {
    const updated = { ...criteria, checkOutDate: newCheckOut };
    setCriteria(updated);
    setValidationResult(null);
    setIsCheckOutOpen(false);
  };

  // Định dạng chuỗi hiển thị số lượng khách & phòng
  const formatGuestsSummary = () => {
    const parts = [
      t('search.summaryPartRooms', { rooms: criteria.rooms }),
      t('search.summaryPartAdults', { adults: criteria.adults }),
    ];
    if (criteria.children > 0) {
      parts.push(t('search.summaryPartChildren', { children: criteria.children }));
    }
    return parts.join(' · ');
  };

  // Xử lý khi nhấn nút Tìm kiếm
  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // 1. Kiểm tra tính hợp lệ của dữ liệu theo Rule BE (tách biệt logic)
    const result = validateSearchCriteria(criteria, language);
    setValidationResult(result);

    if (!result.isValid) {
      setSuccessMessage(null);
      return;
    }

    // 2. Nếu hợp lệ, gửi điều kiện tìm kiếm lên tầng cha / bookingService
    setSuccessMessage(t('search.searchSuccess', { summary: formatGuestsSummary() }));
    onSearch(criteria);

    // Tự ẩn thông báo thành công sau 4 giây
    setTimeout(() => {
      setSuccessMessage(null);
    }, 4000);
  };

  return (
    <div className={`w-full relative ${className}`}>
      {/* KHUNG THANH TÌM KIẾM THEO UI MẪU image_98bdfbc1.png */}
      <form
        onSubmit={handleSearchSubmit}
        className="bg-white rounded-2xl shadow-xl border border-slate-200/80 p-3 sm:p-4 md:p-5 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 lg:gap-0 transition-shadow hover:shadow-2xl"
      >
        {/* CỘT 1: NGÀY NHẬN PHÒNG */}
        <div
          ref={checkInRef}
          className="relative flex-1 px-3 sm:px-4 py-2 hover:bg-slate-50/80 rounded-xl transition cursor-pointer select-none"
          onClick={() => {
            setIsCheckInOpen(!isCheckInOpen);
            setIsCheckOutOpen(false);
            setIsGuestsOpen(false);
          }}
        >
          <div className="flex items-center gap-3">
            <div className="text-[#005a9e] shrink-0">
              <Calendar className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
            <div className="flex-1 min-w-0">
              <span className="block text-[11px] sm:text-xs font-medium text-slate-500 uppercase tracking-wider">
                {t('search.checkIn')}
              </span>
              <span className="block text-sm sm:text-base font-bold text-slate-900 mt-0.5 truncate">
                {formatDateDMY(criteria.checkInDate)}
              </span>
            </div>
            <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
          </div>

          {/* Date Picker Popover cho Ngày nhận phòng theo UI image_5f2bab53.png */}
          {isCheckInOpen && (
            <CalendarPopover
              selectedDate={criteria.checkInDate}
              minDate={new Date().toISOString().split('T')[0]}
              onSelectDate={handleSelectCheckIn}
              onClose={() => setIsCheckInOpen(false)}
            />
          )}
        </div>

        {/* PHÂN CÁCH DỌC */}
        <div className="hidden lg:block w-px h-10 bg-slate-200 self-center" />

        {/* CỘT 2: NGÀY TRẢ PHÒNG */}
        <div
          ref={checkOutRef}
          className="relative flex-1 px-3 sm:px-4 py-2 hover:bg-slate-50/80 rounded-xl transition cursor-pointer select-none"
          onClick={() => {
            setIsCheckOutOpen(!isCheckOutOpen);
            setIsCheckInOpen(false);
            setIsGuestsOpen(false);
          }}
        >
          <div className="flex items-center gap-3">
            <div className="text-[#005a9e] shrink-0">
              <Calendar className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
            <div className="flex-1 min-w-0">
              <span className="block text-[11px] sm:text-xs font-medium text-slate-500 uppercase tracking-wider">
                {t('search.checkOut')}
              </span>
              <span className="block text-sm sm:text-base font-bold text-slate-900 mt-0.5 truncate">
                {formatDateDMY(criteria.checkOutDate)}
              </span>
            </div>
            <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
          </div>

          {/* Date Picker Popover cho Ngày trả phòng theo UI image_5f2bab53.png */}
          {isCheckOutOpen && (
            <CalendarPopover
              selectedDate={criteria.checkOutDate}
              minDate={criteria.checkInDate || new Date().toISOString().split('T')[0]}
              onSelectDate={handleSelectCheckOut}
              onClose={() => setIsCheckOutOpen(false)}
            />
          )}
        </div>

        {/* PHÂN CÁCH DỌC */}
        <div className="hidden lg:block w-px h-10 bg-slate-200 self-center" />

        {/* CỘT 3: SỐ LƯỢNG (PHÒNG · NGƯỜI LỚN · TRẺ EM) */}
        <div
          ref={guestsDropdownRef}
          className="relative flex-1 px-3 sm:px-4 py-2 hover:bg-slate-50/80 rounded-xl transition cursor-pointer select-none"
          onClick={() => {
            setIsGuestsOpen(!isGuestsOpen);
            setIsCheckInOpen(false);
            setIsCheckOutOpen(false);
          }}
        >
          <div className="flex items-center gap-3">
            <div className="text-[#005a9e] shrink-0">
              <Users className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
            <div className="flex-1 min-w-0">
              <span className="block text-[11px] sm:text-xs font-medium text-slate-500 uppercase tracking-wider">
                {t('search.guests')}
              </span>
              <span className="block text-sm sm:text-base font-bold text-slate-900 mt-0.5 truncate">
                {formatGuestsSummary()}
              </span>
            </div>
            <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
          </div>

          {/* NUMBER SELECTOR POPOVER THEO PRD-01 */}
          {isGuestsOpen && (
            <div
              className="absolute right-0 lg:left-0 top-full mt-2 w-80 bg-white rounded-xl shadow-2xl border border-slate-200 p-5 z-50 animate-in fade-in"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="space-y-4">
                {/* Selector 1: Đặt phòng */}
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div className="text-sm font-semibold text-slate-900">{t('search.roomsLabel')}</div>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => handleUpdateRooms(-1)}
                      disabled={criteria.rooms <= 1}
                      className="w-8 h-8 rounded-full border border-slate-300 flex items-center justify-center text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-6 text-center font-bold text-slate-800 text-sm">
                      {criteria.rooms}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleUpdateRooms(1)}
                      className="w-8 h-8 rounded-full border border-slate-300 flex items-center justify-center text-slate-600 hover:bg-slate-100 transition cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Selector 2: Người lớn */}
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div>
                    <div className="text-sm font-semibold text-slate-900">{t('search.adultsLabel')}</div>
                    <div className="text-[11px] text-slate-400">{t('search.adultsAge')}</div>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => handleUpdateAdults(-1)}
                      disabled={criteria.adults <= 1}
                      className="w-8 h-8 rounded-full border border-slate-300 flex items-center justify-center text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-6 text-center font-bold text-slate-800 text-sm">
                      {criteria.adults}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleUpdateAdults(1)}
                      className="w-8 h-8 rounded-full border border-slate-300 flex items-center justify-center text-slate-600 hover:bg-slate-100 transition cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Selector 3: Trẻ em */}
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm font-semibold text-slate-900">{t('search.childrenLabel')}</div>
                    <div className="text-[11px] text-slate-400">{t('search.childrenAge')}</div>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => handleUpdateChildren(-1)}
                      disabled={criteria.children <= 0}
                      className="w-8 h-8 rounded-full border border-slate-300 flex items-center justify-center text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-6 text-center font-bold text-slate-800 text-sm">
                      {criteria.children}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleUpdateChildren(1)}
                      className="w-8 h-8 rounded-full border border-slate-300 flex items-center justify-center text-slate-600 hover:bg-slate-100 transition cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* CỘT 4: NÚT TÌM PHÒNG THEO MẪU image_98bdfbc1.png */}
        <div className="px-1 lg:pl-3">
          <button
            type="submit"
            className="w-full lg:w-auto px-7 sm:px-9 py-3 sm:py-3.5 bg-primary hover:bg-primary-hover active:bg-primary-active text-white rounded-xl font-semibold text-sm sm:text-base flex items-center justify-center gap-2 shadow-xs hover:shadow-md transition-all duration-150 cursor-pointer select-none"
          >
            <Search className="w-5 h-5 shrink-0" />
            <span>{t('search.searchButton')}</span>
          </button>
        </div>
      </form>

      {/* THÔNG BÁO LỖI / XÁC THỰC THEO RULE BE */}
      {validationResult && !validationResult.isValid && (
        <div className="mt-3 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs sm:text-sm text-rose-800 flex items-start gap-2 animate-in fade-in">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <div className="font-semibold">
              {language === 'en' ? 'Please adjust your search criteria:' : 'Vui lòng điều chỉnh điều kiện tìm kiếm:'}
            </div>
            <ul className="list-disc list-inside space-y-0.5 text-xs text-rose-700">
              {Object.values(validationResult.errors).map((err, idx) => (
                <li key={idx}>{err}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* THÔNG BÁO THÀNH CÔNG GỬI TIÊU CHÍ */}
      {successMessage && (
        <div className="mt-3 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs sm:text-sm text-emerald-800 flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}
    </div>
  );
};
