import React, { useState, useMemo } from 'react';
import { RoomTypeWithRatePlans, RatePlan, SearchCriteria } from '../../data/types';
import { RatePlanRow } from './RatePlanRow';
import { RoomDetailsModal } from './RoomDetailsModal';
import { BedDouble, User, ChevronLeft, ChevronRight, ArrowUpDown } from 'lucide-react';
import { formatRoomBeds } from '../../utils/bedHelper';
import { useLanguage } from '../../i18n';

interface RoomCardProps {
  room: RoomTypeWithRatePlans;
  searchCriteria: SearchCriteria;
  onBookRatePlan: (room: RoomTypeWithRatePlans, ratePlan: RatePlan, selectedRooms: number) => void;
}

export const RoomCard: React.FC<RoomCardProps> = ({
  room,
  searchCriteria,
  onBookRatePlan,
}) => {
  const { t, language } = useLanguage();
  // Trạng thái chọn ảnh carousel
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [showRoomDetailsModal, setShowRoomDetailsModal] = useState(false);

  // Trạng thái sắp xếp theo giá (Giá cao nhất / Giá thấp nhất theo mẫu image_c407510c.png)
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');

  // Quản lý số phòng chọn cho từng gói giá (mặc định lấy theo searchCriteria.rooms hoặc 1)
  const [selectedRoomsMap, setSelectedRoomsMap] = useState<Record<string, number>>({});

  const validImages = (room.images || []).filter(
    (img) => img.url && !img.url.includes('placehold.co')
  );
  // Nếu không có ảnh thực tế thì dùng ảnh có sẵn
  const images = validImages.length > 0 ? validImages : room.images || [];

  const handleRoomsChange = (ratePlanId: string, count: number) => {
    setSelectedRoomsMap((prev) => ({
      ...prev,
      [ratePlanId]: count,
    }));
  };

  const getSelectedRooms = (ratePlanId: string) => {
    return selectedRoomsMap[ratePlanId] || searchCriteria.rooms || 1;
  };

  const nextImage = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (images.length > 0) {
      setActiveImageIndex((prev) => (prev + 1) % images.length);
    }
  };

  const prevImage = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (images.length > 0) {
      setActiveImageIndex((prev) => (prev - 1 + images.length) % images.length);
    }
  };

  // Sắp xếp các gói giá theo giá cao nhất / thấp nhất
  const sortedRatePlans = useMemo(() => {
    const plans = (room.ratePlans || []).filter((plan) => plan.isActive);
    return [...plans].sort((a, b) => {
      return sortOrder === 'desc'
        ? b.pricePerNight - a.pricePerNight
        : a.pricePerNight - b.pricePerNight;
    });
  }, [room.ratePlans, sortOrder]);

  const displayedAmenities = room.amenities?.length ? room.amenities.slice(0, 4) : [];

  // Cấu hình giường hiển thị từ mảng beds của API (không hardcode)
  const bedText = formatRoomBeds(room);
  const occAdult = typeof room.occAdult === 'number'
    ? room.occAdult
    : (typeof room.maxAdults === 'number' ? room.maxAdults : 0);
  const occChild = typeof room.occChild === 'number'
    ? room.occChild
    : (typeof room.maxChildren === 'number' ? room.maxChildren : 0);
  const capacityText = occChild > 0
    ? `${occAdult} ${occAdult > 1 ? t('common.adults') : t('common.adult')}, ${occChild} ${occChild > 1 ? t('common.children') : t('common.child')}`
    : `${occAdult} ${t('common.adults')}`;

  const displayName = language === 'en'
    ? (room.nameEn || room.name)
    : (room.nameVi || room.name);

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden mb-6 sm:mb-8 transition-shadow hover:shadow-sm">
      {/* 1. THANH HEADER HẠNG PHÒNG: Tên phòng bên trái, Giường & Sức chứa ở cột phải ngay trên 'Giá này đã gồm' */}
      <div className="grid grid-cols-1 lg:grid-cols-12 items-center border-b border-slate-200 bg-white">
        <div className="lg:col-span-4 px-5 sm:px-6 py-3.5 sm:py-4">
          <h3 className="font-bold text-xl sm:text-2xl text-[#0c2f54] tracking-tight">
            {displayName}
          </h3>
        </div>

        <div className="lg:col-span-8 px-4 sm:px-5 py-2 sm:py-4 border-t lg:border-t-0 border-slate-100">
          <div className="flex items-center gap-5 sm:gap-6 text-xs sm:text-sm text-slate-700">
            {bedText && (
              <div className="flex items-center gap-1.5 font-medium">
                <BedDouble className="w-4 h-4 text-blue-600 shrink-0" />
                <span>{bedText}</span>
              </div>
            )}
            <div className="flex items-center gap-1.5 font-medium">
              <User className="w-4 h-4 text-blue-600 shrink-0" />
              <span>{capacityText}</span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. DÒNG TIÊU ĐỀ BẢNG CÁC CỘT (DESKTOP) THEO MẪU image_c407510c.png */}
      <div className="hidden lg:grid grid-cols-12 gap-0 border-b border-slate-200 bg-slate-50/70 text-xs sm:text-sm font-semibold text-slate-800">
        <div className="col-span-4 px-6 py-2.5 border-r border-slate-200">
          {t('roomList.colPhotosAmenities')}
        </div>
        <div className="col-span-8 px-5 py-2.5">
          <div className="grid grid-cols-[33%_12%_23%_11%_21%] items-center text-xs font-semibold text-slate-800">
            <div>{t('roomList.colIncludes')}</div>
            <div>{t('roomList.colCapacity')}</div>
            <div>{t('roomList.colPricePerNight')}</div>
            <div>{t('roomList.colRooms')}</div>
            <div className="text-right flex justify-end">
              <button
                type="button"
                onClick={() => setSortOrder((prev) => (prev === 'desc' ? 'asc' : 'desc'))}
                className="text-primary hover:text-primary-hover font-medium text-xs flex items-center gap-1 cursor-pointer transition-colors"
                title="Bấm để đổi thứ tự sắp xếp"
              >
                <span>{sortOrder === 'desc' ? t('roomList.sortHighest') : t('roomList.sortLowest')}</span>
                <ArrowUpDown className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 3. THÂN CARD CHỨA HÌNH ẢNH & DANH SÁCH GÓI GIÁ */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-0">
        {/* CỘT TRÁI: HÌNH ẢNH VÀ TIỆN ÍCH (lg: 4/12) */}
        <div className="lg:col-span-4 p-5 sm:p-6 lg:border-r border-slate-200 flex flex-col justify-start bg-white">
          {/* Vùng ảnh Carousel với các dot ở đáy */}
          <div className="relative w-full h-56 lg:h-60 rounded-xl overflow-hidden bg-slate-100 group select-none">
            {images.length > 0 ? (
              <img
                src={images[activeImageIndex]?.url}
                alt={images[activeImageIndex]?.alt || room.nameVi}
                className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-102 cursor-pointer"
                onClick={() => setShowRoomDetailsModal(true)}
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-slate-400 text-xs">
                {t('roomList.modalNoPhotos')}
              </div>
            )}

            {/* NÚT XEM THÊM CHÍNH GIỮA ẢNH KHI RÊ CHUỘT THEO YÊU CẦU */}
            <div
              onClick={() => setShowRoomDetailsModal(true)}
              className="absolute inset-0 bg-black/25 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center cursor-pointer z-20 pointer-events-auto"
            >
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowRoomDetailsModal(true);
                }}
                className="px-4 py-2 rounded-lg bg-white/95 hover:bg-white text-slate-900 font-semibold text-xs sm:text-sm shadow-md transition-transform duration-150 hover:scale-105 cursor-pointer backdrop-blur-xs"
              >
                {t('roomList.viewDetails')}
              </button>
            </div>

            {/* Nút điều hướng ảnh prev/next khi hover */}
            {images.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={prevImage}
                  className="absolute left-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-black/40 text-white hover:bg-black/70 transition opacity-0 group-hover:opacity-100 cursor-pointer z-30"
                  aria-label={t('common.prev')}
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={nextImage}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-black/40 text-white hover:bg-black/70 transition opacity-0 group-hover:opacity-100 cursor-pointer z-30"
                  aria-label={t('common.next')}
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </>
            )}

            {/* DẢI 4 DOTS Ở ĐÁY ẢNH THEO MẪU image_498c80c4.png */}
            {images.length > 1 && (
              <div className="absolute bottom-2.5 left-0 right-0 flex items-center justify-center gap-1.5 z-30 pointer-events-auto">
                {images.slice(0, 5).map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveImageIndex(idx);
                    }}
                    className={`transition-all duration-200 cursor-pointer rounded-full ${
                      activeImageIndex === idx
                        ? 'w-5 h-2 bg-white'
                        : 'w-2 h-2 bg-white/60 hover:bg-white/90'
                    }`}
                    aria-label={`Ảnh ${idx + 1}`}
                  />
                ))}
              </div>
            )}
          </div>

          {/* DANH SÁCH TIỆN ÍCH DẠNG PILL NGAY DƯỚI ẢNH ĐẠI DIỆN */}
          <div className="mt-3.5 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              {displayedAmenities.map((amenity, idx) => (
                <div
                  key={idx}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#edf5fc] text-[#0c5387] text-xs font-medium border border-blue-100/60"
                >
                  <span className="font-bold text-xs select-none">✓</span>
                  <span>{amenity}</span>
                </div>
              ))}

              {/* NÚT '+ XEM THÊM' MỞ CHI TIẾT PHÒNG */}
              <button
                type="button"
                onClick={() => setShowRoomDetailsModal(true)}
                className="text-xs text-[#0c5387] hover:text-blue-700 font-semibold hover:underline cursor-pointer px-1 py-1"
              >
                + {t('hotel.viewMore')}
              </button>
            </div>
          </div>
        </div>

        {/* CỘT PHẢI: BẢNG CÁC GÓI GIÁ TƯƠNG ỨNG VỚI HẠNG PHÒNG (lg: 8/12) */}
        <div className="lg:col-span-8 p-4 sm:p-5 flex flex-col justify-start">
          {sortedRatePlans.length > 0 ? (
            <div className="border border-slate-300 bg-white divide-y divide-slate-300 overflow-hidden shadow-2xs">
              {sortedRatePlans.map((plan, index) => (
                <RatePlanRow
                  key={plan.id}
                  room={room}
                  ratePlan={plan}
                  searchCriteria={searchCriteria}
                  selectedRooms={getSelectedRooms(plan.id)}
                  onRoomsChange={(count) => handleRoomsChange(plan.id, count)}
                  onBookNow={() =>
                    onBookRatePlan(room, plan, getSelectedRooms(plan.id))
                  }
                  isFirstRow={index === 0}
                />
              ))}
            </div>
          ) : (
            <div className="p-8 text-center text-slate-500 text-sm italic border border-slate-200 rounded-lg">
              {t('roomList.noRatePlans')}
            </div>
          )}
        </div>
      </div>

      {/* POPUP CHI TIẾT HẠNG PHÒNG THEO MẪU image_b82d6615.png */}
      <RoomDetailsModal
        isOpen={showRoomDetailsModal}
        onClose={() => setShowRoomDetailsModal(false)}
        room={room}
      />
    </div>
  );
};
