import React from 'react';
import { HotelData, SearchCriteria } from '../data/types';
import { SearchBar } from './SearchBar';

interface HeroSearchSectionProps {
  hotel: HotelData | null;
  onSearch: (criteria: SearchCriteria) => void;
  currentCriteria?: SearchCriteria;
  isLoading?: boolean;
}

export const HeroSearchSection: React.FC<HeroSearchSectionProps> = ({
  hotel,
  onSearch,
  currentCriteria,
  isLoading = false,
}) => {
  const fallbackHeroImage = '/assets/aistudio/hotel-01_f44223bb.webp';
  // Lấy ảnh đầu tiên trong album ảnh của property từ API GET /api/property/{propertyId}?lang=...&image=full
  const firstPropertyPhoto = hotel?.media?.gallery?.find(
    (item) => typeof item?.url === 'string' && item.url.trim().length > 0
  )?.url;
  const heroImage = firstPropertyPhoto || fallbackHeroImage;

  if (isLoading) {
    return (
      <div aria-hidden="true" className="relative w-full mb-10 sm:mb-14">
        {/* Hero Banner Skeleton */}
        <div className="relative h-[290px] sm:h-[460px] md:h-[520px] w-full overflow-hidden bg-slate-200 animate-pulse">
          <div className="absolute inset-x-0 top-0 bottom-16 sm:bottom-14 flex items-center">
            <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="max-w-2xl space-y-3">
                <div className="h-8 sm:h-11 md:h-12 w-60 sm:w-96 bg-slate-300/80 rounded-xl" />
                <div className="h-4 sm:h-5 w-48 sm:w-80 bg-slate-300/70 rounded-lg" />
              </div>
            </div>
          </div>
        </div>

        {/* SearchBar Skeleton */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-16 sm:-mt-14 relative z-20">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200/80 p-3 sm:p-4 md:p-5 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 lg:gap-0 animate-pulse">
            <div className="flex-1 px-3 sm:px-4 py-2 flex items-center gap-3">
              <div className="w-6 h-6 rounded bg-slate-200 shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="h-3 w-24 bg-slate-200 rounded" />
                <div className="h-5 w-28 bg-slate-200 rounded" />
              </div>
            </div>

            <div className="hidden lg:block w-px h-10 bg-slate-200 self-center" />

            <div className="flex-1 px-3 sm:px-4 py-2 flex items-center gap-3">
              <div className="w-6 h-6 rounded bg-slate-200 shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="h-3 w-24 bg-slate-200 rounded" />
                <div className="h-5 w-28 bg-slate-200 rounded" />
              </div>
            </div>

            <div className="hidden lg:block w-px h-10 bg-slate-200 self-center" />

            <div className="flex-1 px-3 sm:px-4 py-2 flex items-center gap-3">
              <div className="w-6 h-6 rounded bg-slate-200 shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="h-3 w-20 bg-slate-200 rounded" />
                <div className="h-5 w-40 bg-slate-200 rounded" />
              </div>
            </div>

            <div className="px-1 lg:pl-3">
              <div className="w-full lg:w-36 h-11 sm:h-12 bg-slate-200 rounded-xl" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full mb-10 sm:mb-14">
      {/* KHUNG HERO BANNER FULL WIDTH DÍNH LIỀN VỚI HEADER */}
      <div className="relative h-[290px] sm:h-[460px] md:h-[520px] w-full overflow-hidden">
        <img
          src={heroImage}
          alt={hotel?.name || 'Hotel Room Preview'}
          onError={(e) => {
            const target = e.currentTarget;
            if (!target.src.endsWith(fallbackHeroImage)) {
              target.src = fallbackHeroImage;
            }
          }}
          className="w-full h-full object-cover object-center"
        />

        {/* LỚP PHỦ GRADIENT ĐỂ CHỮ NỔI BẬT THEO MẪU image_98bdfbc1.png */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-black/25" />

        {/* TIÊU ĐỀ KHÁCH SẠN TRÊN HERO LẤY TỪ HOTEL.JSON */}
        <div className="absolute inset-x-0 top-0 bottom-16 sm:bottom-14 flex items-center z-10 pointer-events-none">
          <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-white">
            <div className="max-w-2xl text-left pointer-events-auto">
              <h1 className="font-serif text-2xl sm:text-4xl md:text-5xl font-bold tracking-tight leading-tight drop-shadow-md">
                {hotel?.name || ''}
              </h1>
              {hotel?.address && (
                <p className="mt-2 sm:mt-3 text-xs sm:text-base text-white/90 font-medium flex items-center gap-2 drop-shadow-sm">
                  <span className="inline-block w-3.5 h-3.5 rounded-full border-2 border-white flex items-center justify-center shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-white" />
                  </span>
                  <span className="line-clamp-2 sm:line-clamp-none">{hotel.address}</span>
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* THANH TÌM KIẾM PHÒNG (SEARCHBAR) ĐẶT NỔI Ở ĐÁY HERO BANNER */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-16 sm:-mt-14 relative z-20">
        <SearchBar
          initialCriteria={currentCriteria}
          onSearch={onSearch}
        />
      </div>
    </div>
  );
};
