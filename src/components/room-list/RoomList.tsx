import React from 'react';
import { RoomTypeWithRatePlans, RatePlan, SearchCriteria, BookingSelection } from '../../data/types';
import { RoomCard } from './RoomCard';
import { RoomCardSkeleton } from './RoomCardSkeleton';
import { calculateNights } from '../../utils/date';
import { createBookingSelection } from '../../rules/bookingRules';
import { AlertCircle, SearchX, Bed } from 'lucide-react';
import { useLanguage } from '../../i18n';

interface RoomListProps {
  rooms: RoomTypeWithRatePlans[];
  searchCriteria: SearchCriteria;
  isLoading?: boolean;
  onBookRatePlan: (selection: BookingSelection) => void;
  className?: string;
}

export const RoomList: React.FC<RoomListProps> = ({
  rooms,
  searchCriteria,
  isLoading = false,
  onBookRatePlan,
  className = '',
}) => {
  const { t, language } = useLanguage();
  const nights = Math.max(1, calculateNights(searchCriteria.checkInDate, searchCriteria.checkOutDate));

  const handleBookRatePlan = (
    room: RoomTypeWithRatePlans,
    ratePlan: RatePlan,
    selectedRooms: number
  ) => {
    // Ghi nhận đầy đủ: ID hạng phòng, ID gói giá, các điều kiện tìm kiếm, số phòng
    const selection = createBookingSelection(room, ratePlan, searchCriteria, selectedRooms);
    onBookRatePlan(selection);
  };

  const guestsSummary = `${searchCriteria.adults} ${searchCriteria.adults > 1 ? t('common.adults') : t('common.adult')}${
    searchCriteria.children > 0 ? ` · ${searchCriteria.children} ${searchCriteria.children > 1 ? t('common.children') : t('common.child')}` : ''
  }${searchCriteria.rooms > 1 ? ` (${searchCriteria.rooms} ${t('common.rooms')})` : ''}`;

  return (
    <section id="room-list" className={`scroll-mt-24 space-y-5 ${className}`}>
      {/* TIÊU ĐỀ KHU VỰC 4 THEO MẪU image_498c80c4.png */}
      <div>
        <h2 className="text-2xl sm:text-3xl lg:text-[32px] font-bold text-[#0c2f54] tracking-tight">
          {t('roomList.title')}
        </h2>
        <p className="text-sm sm:text-[15px] text-slate-600 mt-1 font-normal">
          {t('roomList.priceForSummary', { nights, guests: guestsSummary })}
        </p>
      </div>

      {/* TRẠNG THÁI ĐANG TẢI (ROOM CARD SKELETON) */}
      {isLoading ? (
        <div className="space-y-6">
          {[1, 2].map((i) => (
            <RoomCardSkeleton key={i} />
          ))}
        </div>
      ) : rooms.length === 0 ? (
        /* TRẠNG THÁI KHÔNG TÌM THẤY PHÒNG PHÙ HỢP THEO RULE BE */
        <div className="bg-white rounded-2xl border border-slate-200 p-8 sm:p-12 text-center space-y-4">
          <div className="w-16 h-16 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
            <SearchX className="w-8 h-8" />
          </div>
          <div className="max-w-md mx-auto space-y-2">
            <h3 className="text-lg font-bold text-slate-900">
              {t('roomList.noRoomsFound')}
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              {t('roomList.noRoomsFoundDesc', {
                adults: searchCriteria.adults,
                children: searchCriteria.children > 0 ? (language === 'en' ? ` and ${searchCriteria.children} children` : ` và ${searchCriteria.children} trẻ em`) : '',
                rooms: searchCriteria.rooms
              })}
            </p>
          </div>
        </div>
      ) : (
        /* DANH SÁCH CÁC HẠNG PHÒNG */
        <div className="space-y-6">
          {rooms.map((room) => (
            <RoomCard
              key={room.id}
              room={room}
              searchCriteria={searchCriteria}
              onBookRatePlan={handleBookRatePlan}
            />
          ))}
        </div>
      )}
    </section>
  );
};
