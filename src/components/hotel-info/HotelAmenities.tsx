import React, { useState } from 'react';
import { Check, X, Sparkles, Building2 } from 'lucide-react';
import { useLanguage } from '../../i18n';

interface HotelAmenitiesProps {
  amenities?: string[];
  facilities?: string[];
  className?: string;
}

export const HotelAmenities: React.FC<HotelAmenitiesProps> = ({
  amenities = [],
  facilities = [],
  className = '',
}) => {
  const { t } = useLanguage();
  const [showAllModal, setShowAllModal] = useState(false);

  if (!amenities || amenities.length === 0) {
    return null;
  }

  // Theo mẫu image_9f83a962.png: Hiển thị tối đa 6 tiện ích nổi bật đầu tiên
  const maxDisplay = 6;
  const displayedAmenities = amenities.slice(0, maxDisplay);
  const remainingCount = Math.max(0, amenities.length - maxDisplay);

  return (
    <div className={`space-y-3 ${className}`}>
      {/* TIÊU ĐỀ TIỆN NGHI NỔI BẬT THEO MẪU image_9f83a962.png */}
      <h3 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">
        {t('hotel.featuredAmenities')}
      </h3>

      {/* DANH SÁCH DẠNG PILL BO TRÒN THEO MẪU THIẾT KẾ */}
      <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
        {displayedAmenities.map((amenity, idx) => (
          <div
            key={idx}
            className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 rounded-full bg-[#edf5fc] text-[#0c5387] text-xs sm:text-sm font-medium border border-blue-100/60 shadow-2xs"
          >
            <span className="text-[#0c5387] font-bold text-xs select-none">✓</span>
            <span>{amenity}</span>
          </div>
        ))}

        {/* NÚT '+N TIỆN NGHI' THEO MẪU image_9f83a962.png */}
        {remainingCount > 0 && (
          <button
            type="button"
            onClick={() => setShowAllModal(true)}
            className="inline-flex items-center px-3 sm:px-3.5 py-1.5 rounded-full bg-[#edf5fc] text-[#0c5387] text-xs sm:text-sm font-semibold border border-blue-100/80 hover:bg-blue-100/80 transition cursor-pointer shadow-2xs"
          >
            {t('hotel.moreAmenities', { count: remainingCount })}
          </button>
        )}
      </div>

      {/* MODAL XEM TOÀN BỘ TIỆN NGHI & DỊCH VỤ CỦA KHÁCH SẠN */}
      {showAllModal && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => setShowAllModal(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-5 border border-slate-100 relative"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header modal */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-[#0c5387]" />
                <h4 className="font-bold text-slate-900 text-lg">
                  Tiện ích & Dịch vụ khách sạn
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setShowAllModal(false)}
                className="p-1.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition cursor-pointer"
                aria-label="Đóng"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Danh sách Tiện ích (Amenities) */}
            <div className="space-y-2.5">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Tiện ích phòng & khách sạn ({amenities.length})
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {amenities.map((item, index) => (
                  <div
                    key={index}
                    className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-50 border border-slate-100 text-xs sm:text-sm text-slate-700"
                  >
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Danh sách Dịch vụ & Cơ sở vật chất (Facilities) nếu có trong Mockdata */}
            {facilities && facilities.length > 0 && (
              <div className="space-y-2.5 pt-3 border-t border-slate-100">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-blue-600" />
                  Cơ sở vật chất & Dịch vụ ({facilities.length})
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {facilities.map((fac, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-2 px-3 py-2 rounded-lg bg-blue-50/60 border border-blue-100 text-xs sm:text-sm text-[#0c5387] font-medium"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-[#0c5387]" />
                      <span>{fac}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Nút đóng modal */}
            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setShowAllModal(false)}
                className="px-5 py-2 rounded-xl bg-[#0c5387] hover:bg-[#09416b] text-white text-sm font-semibold transition cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
