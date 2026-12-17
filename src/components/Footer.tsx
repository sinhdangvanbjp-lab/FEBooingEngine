import React from 'react';
import { HotelData } from '../data/types';

interface FooterProps {
  hotel: HotelData | null;
  isLoading?: boolean;
}

export const Footer: React.FC<FooterProps> = ({ hotel, isLoading = false }) => {
  const logoUrl = hotel?.media?.logo?.url?.trim() || '';
  const logoAlt = hotel?.media?.logo?.alt || hotel?.name || 'Hotel Logo';

  if (isLoading) {
    return (
      <footer aria-hidden="true" className="bg-white border-t border-slate-200/80 mt-12 sm:mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 animate-pulse">
            <div className="h-12 sm:h-14 w-36 bg-slate-200 rounded-lg" />
            <div className="h-4 w-44 bg-slate-200 rounded" />
          </div>
        </div>
      </footer>
    );
  }

  return (
    <footer className="bg-white border-t border-slate-200/80 mt-12 sm:mt-16 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          
          {/* Bên trái: Logo khách sạn theo PRD-01 & mẫu image_f53a3bc7.png */}
          <div className="flex items-center">
            {logoUrl ? (
              <img
                src={logoUrl}
                alt={logoAlt}
                className="h-12 sm:h-14 w-auto object-contain"
              />
            ) : (
              <span className="font-bold text-base text-[#0c2f54] tracking-tight">
                {hotel?.name || 'Booking Engine'}
              </span>
            )}
          </div>

          {/* Bên phải: Powered by Blue Jay Booking Engine theo PRD-01 & mẫu image_f53a3bc7.png */}
          <div className="text-center sm:text-right">
            <span className="text-[14px] text-[#4b5563] font-normal tracking-wide">
              Powered by <span className="text-[#3b82f6] font-medium">Blue Jay PMS</span>
            </span>
          </div>

        </div>
      </div>
    </footer>
  );
};
