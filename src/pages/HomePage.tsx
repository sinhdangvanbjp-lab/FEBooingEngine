import React, { useCallback, useEffect, useState } from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { bookingService, TenantConfig } from '../services';
import { RoomTypeWithRatePlans, HotelData, SearchCriteria, BookingSelection } from '../data/types';
import { getSearchCriteriaFromUrl } from '../rules/searchRules';
import {
  Header,
  HeroSearchSection,
  HotelInfoSection,
  HotelGallerySection,
  RoomList,
  ContactSection,
  CustomerInfoScreen,
  Footer,
} from '../components';

import { useLanguage } from '../i18n';

export interface HomePageProps {
  tenant: TenantConfig;
}

export const HomePage: React.FC<HomePageProps> = ({ tenant }) => {
  const { language, setLanguage } = useLanguage();
  const [hotel, setHotel] = useState<HotelData | null>(null);
  const [roomsWithPlans, setRoomsWithPlans] = useState<RoomTypeWithRatePlans[]>([]);
  const [isLoadingHotel, setIsLoadingHotel] = useState<boolean>(true);
  const [isSearchingRooms, setIsSearchingRooms] = useState<boolean>(true);
  const [hotelError, setHotelError] = useState<string | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);

  const [currentSearchCriteria, setCurrentSearchCriteria] = useState<SearchCriteria>(
    () => getSearchCriteriaFromUrl()
  );

  const [bookingSelection, setBookingSelection] = useState<BookingSelection | null>(null);

  const loadHotelData = useCallback(async () => {
    setIsLoadingHotel(true);
    setHotelError(null);

    try {
      const hotelData = await bookingService.getHotelInfo(tenant, language);
      setHotel(hotelData);
      if (hotelData?.name) {
        document.title = `${hotelData.name} - Booking Engine`;
      } else if (!hotelData) {
        setHotelError(
          language === 'en'
            ? 'Unable to load hotel information from PMS.'
            : 'Không tìm thấy thông tin khách sạn từ hệ thống PMS.'
        );
      }
    } catch (err) {
      setHotel(null);
      setHotelError(
        err instanceof Error
          ? err.message
          : language === 'en'
          ? 'Failed to load hotel information from PMS.'
          : 'Lỗi khi tải thông tin khách sạn từ hệ thống PMS.'
      );
    } finally {
      setIsLoadingHotel(false);
    }
  }, [tenant, language]);

  // Reset state khi đổi tenant
  useEffect(() => {
    setHotel(null);
    setRoomsWithPlans([]);
    setBookingSelection(null);
    setHotelError(null);
    setSearchError(null);
  }, [tenant.propertyId, tenant.slug]);

  // Tải dữ liệu thật từ PMS API khi tenant hoặc ngôn ngữ thay đổi (mỗi khu vực cập nhật độc lập ngay khi có kết quả)
  useEffect(() => {
    let isCancelled = false;

    setIsLoadingHotel(true);
    setIsSearchingRooms(true);
    setHotelError(null);
    setSearchError(null);

    bookingService
      .getHotelInfo(tenant, language)
      .then((hotelData) => {
        if (isCancelled) return;
        setHotel(hotelData);
        if (hotelData?.name) {
          document.title = `${hotelData.name} - Booking Engine`;
        } else if (!hotelData) {
          setHotelError(
            language === 'en'
              ? 'Unable to load hotel information from PMS.'
              : 'Không tìm thấy thông tin khách sạn từ hệ thống PMS.'
          );
        }
      })
      .catch((err) => {
        if (isCancelled) return;
        setHotel(null);
        setHotelError(
          err instanceof Error
            ? err.message
            : language === 'en'
            ? 'Failed to load hotel information from PMS.'
            : 'Lỗi khi tải thông tin khách sạn từ hệ thống PMS.'
        );
      })
      .finally(() => {
        if (!isCancelled) {
          setIsLoadingHotel(false);
        }
      });

    bookingService
      .searchRooms(currentSearchCriteria, tenant, language)
      .then((rooms) => {
        if (isCancelled) return;
        setRoomsWithPlans(rooms || []);
      })
      .catch((err) => {
        if (isCancelled) return;
        setRoomsWithPlans([]);
        setSearchError(
          err instanceof Error
            ? err.message
            : language === 'en'
            ? 'Failed to load room availability from PMS.'
            : 'Lỗi khi tải danh sách phòng và giá từ hệ thống PMS.'
        );
      })
      .finally(() => {
        if (!isCancelled) {
          setIsSearchingRooms(false);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [tenant, language]);

  // Đồng bộ điều kiện tìm kiếm nếu URL query parameters thay đổi qua lịch sử trình duyệt
  useEffect(() => {
    const syncCriteriaFromUrl = () => {
      const nextCriteria = getSearchCriteriaFromUrl();
      setCurrentSearchCriteria((prev) => {
        if (
          prev.checkInDate === nextCriteria.checkInDate &&
          prev.checkOutDate === nextCriteria.checkOutDate &&
          prev.rooms === nextCriteria.rooms &&
          prev.adults === nextCriteria.adults &&
          prev.children === nextCriteria.children
        ) {
          return prev;
        }
        return nextCriteria;
      });
    };

    window.addEventListener('popstate', syncCriteriaFromUrl);
    window.addEventListener('hashchange', syncCriteriaFromUrl);
    return () => {
      window.removeEventListener('popstate', syncCriteriaFromUrl);
      window.removeEventListener('hashchange', syncCriteriaFromUrl);
    };
  }, []);

  // Xử lý tìm kiếm phòng theo điều kiện người dùng chọn
  const handleSearch = async (criteria: SearchCriteria) => {
    setCurrentSearchCriteria(criteria);
    setIsSearchingRooms(true);
    setSearchError(null);

    try {
      const filtered = await bookingService.searchRooms(criteria, tenant, language);
      setRoomsWithPlans(filtered || []);

      const roomSection = document.getElementById('room-list');
      if (roomSection) {
        const offset = 90;
        const bodyRect = document.body.getBoundingClientRect().top;
        const elementRect = roomSection.getBoundingClientRect().top;
        const elementPosition = elementRect - bodyRect;
        const offsetPosition = elementPosition - offset;
        window.scrollTo({
          top: offsetPosition,
          behavior: 'smooth',
        });
      }
    } catch (err) {
      console.error('Lỗi khi tìm kiếm phòng từ PMS:', err);
      setRoomsWithPlans([]);
      setSearchError(
        err instanceof Error
          ? err.message
          : language === 'en'
          ? 'Failed to search rooms from PMS. Please try again.'
          : 'Không thể tải danh sách phòng từ hệ thống PMS. Vui lòng thử lại.'
      );
    } finally {
      setIsSearchingRooms(false);
    }
  };

  const handleBookRatePlan = (selection: BookingSelection) => {
    setBookingSelection(selection);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const isHotelSkeleton = isLoadingHotel && !hotel;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col font-sans">
      <Header
        hotel={hotel}
        currentLang={language}
        onLanguageChange={(code) => setLanguage(code as 'vi' | 'en')}
        isLoading={isHotelSkeleton}
      />

      {bookingSelection ? (
        <main className="flex-1 w-full pb-16">
          <CustomerInfoScreen
            selection={bookingSelection}
            hotel={hotel}
            tenant={tenant}
            onBack={() => setBookingSelection(null)}
          />
        </main>
      ) : (
        <>
          <HeroSearchSection
            hotel={hotel}
            currentCriteria={currentSearchCriteria}
            onSearch={handleSearch}
            isLoading={isHotelSkeleton}
          />

          <main className="-mt-[10px] flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pb-12 sm:pb-16 space-y-12">
            <HotelGallerySection
              roomTypes={roomsWithPlans}
              hotel={hotel}
              isLoading={isHotelSkeleton}
            />

            {hotelError && !hotel ? (
              <section id="hotel-info" className="scroll-mt-28">
                <div className="bg-white rounded-2xl border border-rose-200 shadow-2xs p-8 text-center space-y-4">
                  <div className="mx-auto w-14 h-14 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center">
                    <AlertCircle className="w-7 h-7" />
                  </div>
                  <h2 className="text-lg font-bold text-slate-900">
                    {language === 'en' ? 'Unable to load hotel data' : 'Không thể tải dữ liệu khách sạn'}
                  </h2>
                  <p className="text-sm text-slate-600 max-w-lg mx-auto leading-relaxed">{hotelError}</p>
                  <button
                    type="button"
                    onClick={loadHotelData}
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-primary hover:bg-primary-hover text-white font-medium text-sm transition cursor-pointer"
                  >
                    <RefreshCw className="w-4 h-4" />
                    <span>{language === 'en' ? 'Try again' : 'Thử lại'}</span>
                  </button>
                </div>
              </section>
            ) : (
              <HotelInfoSection
                hotel={hotel}
                tenant={tenant}
                isLoading={isHotelSkeleton}
              />
            )}

            {searchError ? (
              <section id="room-list" className="scroll-mt-24">
                <div className="bg-white rounded-2xl border border-rose-200 p-8 text-center space-y-3 shadow-2xs">
                  <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
                    <AlertCircle className="w-6 h-6" />
                  </div>
                  <h3 className="text-base sm:text-lg font-bold text-slate-900">
                    {language === 'en'
                      ? 'Failed to load rooms from PMS'
                      : 'Lỗi khi tải danh sách phòng từ hệ thống PMS'}
                  </h3>
                  <p className="text-sm text-slate-600 max-w-lg mx-auto">{searchError}</p>
                  <button
                    type="button"
                    onClick={() => handleSearch(currentSearchCriteria)}
                    className="inline-flex items-center justify-center gap-2 px-5 py-2 rounded-lg bg-primary hover:bg-primary-hover text-white font-medium text-sm transition cursor-pointer"
                  >
                    <RefreshCw className="w-4 h-4" />
                    <span>{language === 'en' ? 'Reload rooms' : 'Tải lại danh sách phòng'}</span>
                  </button>
                </div>
              </section>
            ) : (
              <RoomList
                rooms={roomsWithPlans}
                searchCriteria={currentSearchCriteria}
                isLoading={isSearchingRooms}
                onBookRatePlan={handleBookRatePlan}
              />
            )}

            <ContactSection hotel={hotel} isLoading={isHotelSkeleton} />
          </main>
        </>
      )}

      <Footer hotel={hotel} isLoading={isHotelSkeleton} />
    </div>
  );
};
