import React, { useState, useMemo } from 'react';
import { RoomType, HotelData } from '../data/types';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';
import { useLanguage } from '../i18n';

interface HotelGallerySectionProps {
  roomTypes: RoomType[];
  hotel?: HotelData | null;
  hotelName?: string;
  isLoading?: boolean;
  className?: string;
}

export interface FlatGalleryImage {
  id: string;
  url: string;
  alt: string;
  roomName: string;
}

export const HotelGallerySection: React.FC<HotelGallerySectionProps> = ({
  roomTypes,
  hotel,
  hotelName,
  isLoading = false,
  className = '',
}) => {
  const { t } = useLanguage();
  // Trạng thái mở popup gallery theo mẫu image_a20a5d7b.png & image_4c840dcc.png
  const [showGalleryModal, setShowGalleryModal] = useState<boolean>(false);

  // Trạng thái phóng to 1 ảnh riêng lẻ nếu click vào ảnh trong popup
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const resolvedHotelName = hotelName || hotel?.name || '';

  // Lấy toàn bộ ảnh của property từ API GET /api/property/{propertyId}?lang=...&image=full
  // Chỉ fallback sang ảnh roomTypes khi chế độ Mock không có URL ảnh trong hotel.media.gallery
  const allImages: FlatGalleryImage[] = useMemo(() => {
    const seenUrls = new Set<string>();
    const propertyPhotos: FlatGalleryImage[] = [];

    for (const img of hotel?.media?.gallery || []) {
      const url = typeof img?.url === 'string' ? img.url.trim() : '';
      if (!url || url.includes('placehold.co') || seenUrls.has(url)) continue;
      seenUrls.add(url);
      propertyPhotos.push({
        id: img.id || `prop-${propertyPhotos.length}`,
        url,
        alt: img.alt || resolvedHotelName,
        roomName: resolvedHotelName,
      });
    }

    if (propertyPhotos.length > 0) {
      return propertyPhotos;
    }

    const rawImages = roomTypes.flatMap((room) =>
      room.images
        .filter((img) => img.url && !img.url.includes('placehold.co'))
        .map((img) => ({
          id: img.id,
          url: img.url,
          alt: img.alt || room.nameVi,
          roomName: room.nameVi || room.name,
        }))
    );

    const priorityIds = ['RT001_IMG1', 'RT001_IMG5', 'RT001_IMG4', 'RT001_IMG3'];
    return [...rawImages].sort((a, b) => {
      const idxA = priorityIds.indexOf(a.id);
      const idxB = priorityIds.indexOf(b.id);
      if (idxA !== -1 && idxB !== -1) return idxA - idxB;
      if (idxA !== -1) return -1;
      if (idxB !== -1) return 1;
      return 0;
    });
  }, [hotel?.media?.gallery, resolvedHotelName, roomTypes]);

  if (isLoading && allImages.length === 0) {
    return (
      <section aria-hidden="true" className={`w-full ${className}`}>
        <div className="grid grid-cols-4 gap-2 sm:gap-3 md:gap-4 animate-pulse">
          {[1, 2, 3, 4].map((idx) => (
            <div
              key={idx}
              className="aspect-square sm:aspect-auto sm:h-52 md:h-56 rounded-xl sm:rounded-2xl bg-slate-200"
            />
          ))}
        </div>
      </section>
    );
  }

  if (allImages.length === 0) return null;

  // Hiển thị 4 ảnh đầu tiên ở khu vực gallery ngoài trang chính
  const displayedImages = allImages.slice(0, 4);
  const remainingCount = Math.max(0, allImages.length - 4);

  const nextLightboxImage = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (lightboxIndex !== null) {
      setLightboxIndex((lightboxIndex + 1) % allImages.length);
    }
  };

  const prevLightboxImage = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (lightboxIndex !== null) {
      setLightboxIndex((lightboxIndex - 1 + allImages.length) % allImages.length);
    }
  };

  return (
    <section className={`w-full ${className}`}>
      {/* LƯỚI 4 ẢNH PROPERTY TRÊN TRANG CHỦ: 4 ẢNH 1 HÀNG NGANG CẢ MOBILE & DESKTOP */}
      <div className="grid grid-cols-4 gap-2 sm:gap-3 md:gap-4">
        {displayedImages.map((image, index) => {
          const isLastCardWithMore = index === 3 && remainingCount > 0;

          return (
            <div
              key={image.id || index}
              onClick={() => setShowGalleryModal(true)}
              className="relative group aspect-square sm:aspect-auto sm:h-52 md:h-56 rounded-xl sm:rounded-2xl overflow-hidden cursor-pointer shadow-xs hover:shadow-md transition-all duration-200 bg-slate-100"
            >
              {/* Hình ảnh */}
              <img
                src={image.url}
                alt={image.alt}
                className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-300"
              />

              {/* Lớp phủ hover nhẹ */}
              <div className="absolute inset-0 bg-black/10 group-hover:bg-black/25 transition-colors" />

              {/* KHUNG '+ N ẢNH' TRÊN ẢNH THỨ 4 KHI PROPERTY CÓ NHIỀU HƠN 4 ẢNH */}
              {isLastCardWithMore ? (
                <div className="absolute inset-0 bg-black/40 flex items-center justify-center p-1 sm:p-2">
                  <div className="px-1.5 sm:px-5 py-1 sm:py-2 border border-white text-white text-[11px] sm:text-base font-semibold tracking-normal sm:tracking-wider group-hover:bg-white/10 group-hover:scale-105 transition-all whitespace-nowrap">
                    {t('hotel.photosCount', { count: remainingCount })}
                  </div>
                </div>
              ) : (
                <div className="hidden sm:block absolute bottom-2 left-2 right-2 text-white text-[11px] font-medium opacity-0 group-hover:opacity-100 transition-opacity drop-shadow-md truncate bg-black/40 px-2 py-1 rounded backdrop-blur-xs">
                  {image.roomName}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* POPUP XEM TOÀN BỘ ẢNH PROPERTY (Desktop: 4 cột, Mobile: 2 cột) */}
      {showGalleryModal && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 md:p-8 animate-in fade-in duration-150"
          onClick={() => setShowGalleryModal(false)}
        >
          <div
            className="bg-white rounded-2xl sm:rounded-3xl shadow-2xl max-w-5xl w-full overflow-hidden border border-slate-100 animate-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header popup: Tên khách sạn & nút đóng '✕' */}
            <div className="px-5 sm:px-6 py-4 sm:py-5 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-bold text-lg sm:text-xl text-[#0c2f54] tracking-tight">
                {resolvedHotelName}
              </h3>
              <button
                type="button"
                onClick={() => setShowGalleryModal(false)}
                className="p-1.5 rounded-full hover:bg-slate-100 text-slate-500 hover:text-slate-800 transition cursor-pointer"
                aria-label={t('common.close')}
              >
                <X className="w-5 h-5 sm:w-6 sm:h-6" />
              </button>
            </div>

            {/* Thân popup: Lưới 4 cột trên Desktop, 2 cột trên Mobile */}
            <div className="p-4 sm:p-6 max-h-[82vh] overflow-y-auto">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
                {allImages.map((image, idx) => (
                  <div
                    key={image.id || idx}
                    onClick={() => setLightboxIndex(idx)}
                    className="aspect-4/3 rounded-xl sm:rounded-2xl overflow-hidden bg-slate-100 shadow-2xs group relative cursor-pointer"
                  >
                    <img
                      src={image.url}
                      alt={image.alt}
                      className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/15 transition-colors" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* LIGHTBOX PHÓNG TO ẢNH NẾU NGƯỜI DÙNG CLICK VÀO TỪNG ẢNH TRONG POPUP */}
      {lightboxIndex !== null && (
        <div
          className="fixed inset-0 z-60 bg-black/95 flex flex-col justify-between p-4 sm:p-6 animate-in fade-in duration-150"
          onClick={() => setLightboxIndex(null)}
        >
          {/* Header Lightbox */}
          <div
            className="flex items-center justify-between text-white z-10"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <div className="text-sm font-semibold text-slate-200">
                {resolvedHotelName}
              </div>
              <div className="text-xs text-slate-400">
                {lightboxIndex + 1} / {allImages.length} &bull; {allImages[lightboxIndex].roomName}
              </div>
            </div>

            <button
              onClick={() => setLightboxIndex(null)}
              className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
              aria-label={t('common.close')}
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          {/* Vùng ảnh chính & Điều hướng */}
          <div
            className="relative flex-1 flex items-center justify-center my-4 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={prevLightboxImage}
              className="absolute left-2 sm:left-4 z-20 p-2.5 sm:p-3 rounded-full bg-black/50 hover:bg-black/80 text-white border border-white/20 transition cursor-pointer"
              aria-label={t('hotel.prevPhoto')}
            >
              <ChevronLeft className="w-6 h-6" />
            </button>

            <img
              src={allImages[lightboxIndex].url}
              alt={allImages[lightboxIndex].alt}
              className="max-h-[75vh] max-w-[90vw] object-contain rounded-lg shadow-2xl"
            />

            <button
              onClick={nextLightboxImage}
              className="absolute right-2 sm:right-4 z-20 p-2.5 sm:p-3 rounded-full bg-black/50 hover:bg-black/80 text-white border border-white/20 transition cursor-pointer"
              aria-label={t('hotel.nextPhoto')}
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
