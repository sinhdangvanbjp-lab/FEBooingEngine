import React, { useState } from 'react';
import { HotelData } from '../data/types';
import { TenantConfig } from '../services';
import { HotelOverview, HotelAmenities, HotelMap } from './hotel-info';
import { useLanguage } from '../i18n';

interface HotelInfoSectionProps {
  hotel: HotelData | null;
  tenant?: TenantConfig;
  isLoading?: boolean;
  className?: string;
  onSelectTab?: (tab: 'about' | 'rooms') => void;
}

export const HotelInfoSection: React.FC<HotelInfoSectionProps> = ({
  hotel,
  tenant,
  isLoading = false,
  className = '',
  onSelectTab,
}) => {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState<'about' | 'rooms'>('about');

  if (isLoading && !hotel) {
    return (
      <section
        id="hotel-info"
        aria-hidden="true"
        className={`scroll-mt-28 space-y-3 sm:space-y-4 animate-pulse ${className}`}
      >
        {/* Tabs Skeleton */}
        <div className="flex items-center gap-6 sm:gap-8 px-1 pb-2">
          <div className="h-6 w-24 bg-slate-200 rounded" />
          <div className="h-6 w-28 bg-slate-200 rounded" />
        </div>

        {/* White Card Skeleton */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 sm:p-7 md:p-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
            {/* Cột trái: Giới thiệu + Tiện ích */}
            <div className="lg:col-span-7 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="h-8 sm:h-9 w-3/5 bg-slate-200 rounded-lg" />
                <div className="space-y-2 pt-1">
                  <div className="h-4 w-full bg-slate-100 rounded" />
                  <div className="h-4 w-11/12 bg-slate-100 rounded" />
                  <div className="h-4 w-4/5 bg-slate-100 rounded" />
                </div>
                <div className="flex items-center gap-3 pt-1">
                  <div className="h-4 w-20 bg-slate-200 rounded" />
                  <div className="h-4 w-28 bg-slate-100 rounded" />
                </div>
              </div>

              <div className="border-t border-slate-200/80 my-5 sm:my-6" />

              <div className="space-y-3">
                <div className="h-5 sm:h-6 w-40 bg-slate-200 rounded" />
                <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
                  <div className="h-8 w-28 rounded-full bg-slate-100" />
                  <div className="h-8 w-24 rounded-full bg-slate-100" />
                  <div className="h-8 w-32 rounded-full bg-slate-100" />
                  <div className="h-8 w-24 rounded-full bg-slate-100" />
                  <div className="h-8 w-28 rounded-full bg-slate-100" />
                  <div className="h-8 w-24 rounded-full bg-slate-100" />
                </div>
              </div>
            </div>

            {/* Cột phải: Bản đồ + Địa chỉ */}
            <div className="lg:col-span-5 space-y-2.5">
              <div className="w-full h-56 sm:h-64 rounded-xl bg-slate-200" />
              <div className="h-4 w-4/5 bg-slate-200 rounded" />
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (!hotel) return null;

  const handleTabClick = (tab: 'about' | 'rooms') => {
    setActiveTab(tab);
    if (tab === 'rooms') {
      const roomElement = document.getElementById('room-list');
      if (roomElement) {
        const offset = 90;
        const bodyRect = document.body.getBoundingClientRect().top;
        const elementRect = roomElement.getBoundingClientRect().top;
        const elementPosition = elementRect - bodyRect;
        const offsetPosition = elementPosition - offset;
        window.scrollTo({
          top: offsetPosition,
          behavior: 'smooth',
        });
      }
    } else {
      const hotelInfo = document.getElementById('hotel-info');
      if (hotelInfo) {
        const offset = 90;
        const bodyRect = document.body.getBoundingClientRect().top;
        const elementRect = hotelInfo.getBoundingClientRect().top;
        const elementPosition = elementRect - bodyRect;
        const offsetPosition = elementPosition - offset;
        window.scrollTo({
          top: offsetPosition,
          behavior: 'smooth',
        });
      }
    }
    if (onSelectTab) onSelectTab(tab);
  };

  return (
    <section id="hotel-info" className={`scroll-mt-28 space-y-3 sm:space-y-4 ${className}`}>
      {/* THANH TAB ĐIỀU HƯỚNG PHÍA TRÊN CARD THEO MẪU image_9f83a962.png */}
      <div className="flex items-center gap-6 sm:gap-8 px-1">
        <button
          type="button"
          onClick={() => handleTabClick('about')}
          className={`pb-2 text-base sm:text-[17px] font-semibold transition cursor-pointer relative ${
            activeTab === 'about'
              ? 'text-[#0c5387]'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          {t('hotel.aboutTab')}
          {activeTab === 'about' && (
            <span className="absolute bottom-0 left-0 right-0 h-[2.5px] bg-[#0c5387] rounded-full" />
          )}
        </button>

        <button
          type="button"
          onClick={() => handleTabClick('rooms')}
          className={`pb-2 text-base sm:text-[17px] font-semibold transition cursor-pointer relative ${
            activeTab === 'rooms'
              ? 'text-[#0c5387]'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          {t('hotel.roomsTab')}
          {activeTab === 'rooms' && (
            <span className="absolute bottom-0 left-0 right-0 h-[2.5px] bg-[#0c5387] rounded-full" />
          )}
        </button>
      </div>

      {/* KHUNG THẺ TRẮNG THEO MẪU image_9f83a962.png */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 sm:p-7 md:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* CỘT TRÁI (7/12): Giới thiệu chung & Tiện nghi nổi bật */}
          <div className="lg:col-span-7 flex flex-col justify-between">
            {/* Thành phần 1: Giới thiệu chung */}
            <HotelOverview hotel={hotel} tenant={tenant} />

            {/* Đường phân cách mờ */}
            <div className="border-t border-slate-200/80 my-5 sm:my-6" />

            {/* Thành phần 2: Tiện ích */}
            <HotelAmenities
              amenities={hotel.amenities}
              facilities={hotel.facilities}
            />
          </div>

          {/* CỘT PHẢI (5/12): Bản đồ & Địa chỉ có chỉ đường */}
          <div className="lg:col-span-5">
            <HotelMap hotel={hotel} />
          </div>
        </div>
      </div>
    </section>
  );
};
