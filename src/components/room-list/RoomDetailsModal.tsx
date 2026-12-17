import React, { useState, useRef, useEffect, useMemo } from 'react';
import { RoomTypeWithRatePlans } from '../../data/types';
import { X, ChevronLeft, ChevronRight, BedDouble, User } from 'lucide-react';
import { SafeHtml } from '../common/SafeHtml';
import { getSafeExcerpt } from '../../utils/htmlHelper';
import { formatRoomBeds } from '../../utils/bedHelper';
import { useLanguage } from '../../i18n';

interface RoomDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  room: RoomTypeWithRatePlans;
}

export const RoomDetailsModal: React.FC<RoomDetailsModalProps> = ({
  isOpen,
  onClose,
  room,
}) => {
  const { t, language } = useLanguage();
  const [activeImgIndex, setActiveImgIndex] = useState(0);
  const [isDescExpanded, setIsDescExpanded] = useState(false);
  const [isAmenitiesExpanded, setIsAmenitiesExpanded] = useState(false);
  const thumbnailsRef = useRef<HTMLDivElement>(null);
  const thumbnailButtonRefs = useRef<(HTMLButtonElement | null)[]>([]);

  // Lấy các ảnh thực tế từ mock data
  const validImages = (room.images || []).filter(
    (img) => img.url && !img.url.includes('placehold.co')
  );
  const images = validImages.length > 0 ? validImages : room.images || [];

  // Reset về ảnh đầu tiên và thu gọn danh sách tiện nghi khi mở popup hoặc đổi phòng
  useEffect(() => {
    if (isOpen) {
      setActiveImgIndex(0);
      setIsAmenitiesExpanded(false);
      if (thumbnailsRef.current) {
        thumbnailsRef.current.scrollTo({ left: 0 });
      }
    }
  }, [isOpen, room.id]);

  // Tự động trượt dải thumbnail khi click chọn ảnh hoặc bấm next/prev:
  // Mặc định hiển thị 4 ảnh. Khi chọn/click đến ảnh thứ 3 (index >= 2) thì dải ảnh sẽ trượt qua để thấy tiếp các ảnh phía sau.
  useEffect(() => {
    const container = thumbnailsRef.current;
    if (!container || !isOpen || images.length <= 4) return;

    if (activeImgIndex < 2) {
      container.scrollTo({ left: 0, behavior: 'smooth' });
    } else {
      const firstBtn = thumbnailButtonRefs.current[0];
      const secondBtn = thumbnailButtonRefs.current[1];
      const stride =
        secondBtn && firstBtn
          ? secondBtn.offsetLeft - firstBtn.offsetLeft
          : (container.clientWidth - 48) / 4 + 16;

      const scrollTarget = (activeImgIndex - 1) * stride;
      container.scrollTo({ left: scrollTarget, behavior: 'smooth' });
    }
  }, [activeImgIndex, isOpen, images.length]);

  const fullDescription =
    (language === 'en' ? (room?.descriptionEn || room?.description) : (room?.descriptionVi || room?.description)) ||
    '';

  const { excerpt: shortExcerpt, isLong: isLongDescription } = useMemo(
    () => getSafeExcerpt(fullDescription, 165),
    [fullDescription]
  );

  if (!isOpen) return null;

  const handleNext = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (images.length > 0) {
      setActiveImgIndex((prev) => (prev + 1) % images.length);
    }
  };

  const handlePrev = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (images.length > 0) {
      setActiveImgIndex((prev) => (prev - 1 + images.length) % images.length);
    }
  };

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

  const allAmenities = room.amenities?.length ? room.amenities : [];
  const hasMoreAmenities = allAmenities.length > 4;
  const displayedAmenities = isAmenitiesExpanded ? allAmenities : allAmenities.slice(0, 4);

  const displayName = language === 'en'
    ? (room.nameEn || room.name)
    : (room.nameVi || room.name);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 lg:p-6 animate-in fade-in duration-150 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl sm:rounded-3xl max-w-4xl w-full p-6 sm:p-8 shadow-2xl space-y-5 border border-slate-100 relative my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* THANH TIÊU ĐỀ: TÊN HẠNG PHÒNG VÀ NÚT ĐÓNG '×' THEO ĐÚNG MẪU image_b82d6615.png */}
        <div className="flex items-center justify-between pb-1">
          <h3 className="font-bold text-2xl sm:text-3xl text-[#0c2f54] tracking-tight">
            {displayName}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer z-10"
            aria-label={t('common.close')}
          >
            <X className="w-5 h-5 sm:w-6 sm:h-6" />
          </button>
        </div>

        {/* PHẦN NỘI DUNG: 2 CỘT (THÔNG TIN PHÒNG BÊN TRÁI & ẢNH LỚN BÊN PHẢI) THEO MẪU image_b82d6615.png */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* CỘT TRÁI (md: 5/12): ICON GIƯỜNG/NGƯỜI & MÔ TẢ */}
          <div className="md:col-span-5 space-y-3.5 pr-2">
            {/* Thông số giường và người */}
            <div className="flex items-center gap-4 text-xs sm:text-sm text-slate-700 font-medium">
              {bedText && (
                <div className="flex items-center gap-1.5">
                  <BedDouble className="w-4 h-4 text-primary shrink-0" />
                  <span>{bedText}</span>
                </div>
              )}
              <div className="flex items-center gap-1.5">
                <User className="w-4 h-4 text-primary shrink-0" />
                <span>{capacityText}</span>
              </div>
            </div>

            {/* Đoạn mô tả phòng an toàn */}
            <div className="text-slate-600 text-xs sm:text-sm leading-relaxed max-h-56 overflow-y-auto pr-1">
              {isDescExpanded ? (
                <SafeHtml content={fullDescription} />
              ) : (
                <p>{shortExcerpt}</p>
              )}
            </div>

            {/* Link 'Xem thêm' / 'Thu gọn' */}
            {isLongDescription && (
              <button
                type="button"
                onClick={() => setIsDescExpanded(!isDescExpanded)}
                className="text-xs sm:text-sm text-primary hover:underline font-medium cursor-pointer"
              >
                {isDescExpanded ? t('hotel.viewLess') : t('hotel.viewMore')}
              </button>
            )}
          </div>

          {/* CỘT PHẢI (md: 7/12): CAROUSEL ẢNH LỚN VỪA VẶN KÈM BỘ ĐẾM '1/4' */}
          <div className="md:col-span-7 flex justify-end">
            <div className="relative w-full max-w-[472px] h-52 sm:h-60 md:h-[260px] rounded-2xl overflow-hidden bg-slate-100 group shadow-2xs">
              {images.length > 0 ? (
                <img
                  src={images[activeImgIndex]?.url}
                  alt={images[activeImgIndex]?.alt || displayName}
                  className="w-full h-full object-cover object-center"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-slate-400 text-xs">
                  {t('roomList.modalNoPhotos')}
                </div>
              )}

              {/* Nút lùi ảnh prev */}
              {images.length > 1 && (
                <button
                  type="button"
                  onClick={handlePrev}
                  className="absolute left-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center transition cursor-pointer"
                  aria-label={t('common.prev')}
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
              )}

              {/* Nút tiến ảnh next */}
              {images.length > 1 && (
                <button
                  type="button"
                  onClick={handleNext}
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center transition cursor-pointer"
                  aria-label={t('common.next')}
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              )}

              {/* BỘ ĐẾM 1/4 Ở ĐÁY PHẢI ẢNH THEO MẪU image_b82d6615.png */}
              {images.length > 0 && (
                <div className="absolute bottom-3 right-3 px-2.5 py-1 rounded-md bg-black/70 text-white text-xs font-mono font-medium tracking-wide">
                  {activeImgIndex + 1}/{images.length}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* PHẦN DƯỚI: TIỆN NGHI VÀ DẢI THUMBNAIL 4 ẢNH THEO MẪU image_b82d6615.png */}
        <div className="space-y-4 pt-2">
          {/* Tiêu đề Tiện nghi */}
          <h4 className="font-bold text-base sm:text-lg text-slate-900 tracking-tight">
            {t('roomList.modalAmenitiesTitle')}
          </h4>

          {/* Dải pill tiện nghi bo tròn: hiển thị tối đa 4 tiện nghi, còn lại hiện '+ Xem thêm' */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
            {displayedAmenities.map((item, idx) => (
              <div
                key={idx}
                className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 rounded-full bg-[#edf5fc] text-[#0c5387] text-xs font-medium border border-blue-100/60"
              >
                <span className="font-bold text-xs select-none">✓</span>
                <span>{item}</span>
              </div>
            ))}

            {hasMoreAmenities && (
              <button
                type="button"
                onClick={() => setIsAmenitiesExpanded((prev) => !prev)}
                className="text-xs text-[#0c5387] hover:text-blue-700 font-semibold hover:underline cursor-pointer px-1.5 py-1"
              >
                {isAmenitiesExpanded ? t('hotel.viewLess') : `+ ${t('hotel.viewMore')}`}
              </button>
            )}
          </div>

          {/* DẢI THUMBNAIL PHÍA DƯỚI: HIỂN THỊ MẶC ĐỊNH 4 ẢNH, CLICK ĐẾN ẢNH THỨ 3 SẼ TRƯỢT QUA HIỂN THỊ CÁC ẢNH CÒN LẠI */}
          {images.length > 0 && (
            <div className="relative group/thumbs pt-1">
              {/* Nút cuộn sang trái nếu có nhiều hơn 4 ảnh */}
              {images.length > 4 && (
                <button
                  type="button"
                  onClick={() => {
                    if (thumbnailsRef.current) {
                      thumbnailsRef.current.scrollBy({ left: -200, behavior: 'smooth' });
                    }
                  }}
                  className="absolute -left-2 sm:-left-3.5 top-1/2 -translate-y-1/2 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white/95 hover:bg-white shadow-md border border-slate-200 flex items-center justify-center text-slate-700 hover:text-primary transition z-20 cursor-pointer"
                  aria-label="Cuộn ảnh về trước"
                >
                  <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>
              )}

              {/* Dải ảnh cuộn ngang: Mặc định hiển thị vừa vặn 4 ảnh */}
              <div
                ref={thumbnailsRef}
                className="flex gap-2.5 sm:gap-4 overflow-x-auto scroll-smooth select-none py-1 px-0.5"
                style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
              >
                {images.map((img, idx) => (
                  <button
                    key={img.id || idx}
                    ref={(el) => {
                      thumbnailButtonRefs.current[idx] = el;
                    }}
                    type="button"
                    onClick={() => setActiveImgIndex(idx)}
                    className={`w-[calc((100%-3*10px)/4)] sm:w-[calc((100%-3*16px)/4)] shrink-0 h-16 sm:h-20 md:h-24 rounded-lg sm:rounded-xl overflow-hidden cursor-pointer transition-all duration-150 ${
                      activeImgIndex === idx
                        ? 'ring-2 ring-primary ring-offset-1 scale-[1.02]'
                        : 'opacity-80 hover:opacity-100 border border-slate-200'
                    }`}
                    aria-label={`Xem ảnh ${idx + 1}`}
                  >
                    <img
                      src={img.url}
                      alt={img.alt || `Ảnh ${idx + 1}`}
                      className="w-full h-full object-cover object-center"
                    />
                  </button>
                ))}
              </div>

              {/* Nút cuộn sang phải nếu có nhiều hơn 4 ảnh */}
              {images.length > 4 && (
                <button
                  type="button"
                  onClick={() => {
                    if (thumbnailsRef.current) {
                      thumbnailsRef.current.scrollBy({ left: 200, behavior: 'smooth' });
                    }
                  }}
                  className="absolute -right-2 sm:-right-3.5 top-1/2 -translate-y-1/2 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white/95 hover:bg-white shadow-md border border-slate-200 flex items-center justify-center text-slate-700 hover:text-primary transition z-20 cursor-pointer"
                  aria-label="Cuộn ảnh tiếp theo"
                >
                  <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
