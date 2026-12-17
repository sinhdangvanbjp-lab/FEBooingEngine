import React, { useState } from 'react';
import { HotelData } from '../../data/types';
import { MapPin, Navigation, ExternalLink, Map as MapIcon } from 'lucide-react';
import { useLanguage } from '../../i18n';

interface HotelMapProps {
  hotel: HotelData | null;
  className?: string;
}

export const HotelMap: React.FC<HotelMapProps> = ({ hotel, className = '' }) => {
  const { t } = useLanguage();
  const [isHovered, setIsHovered] = useState(false);

  if (!hotel) return null;

  const address = hotel.address || '';
  const hotelName = hotel.name || (hotel?.name ? hotel.name : 'Khách sạn');

  // Hàm mở Google Maps chỉ đường
  const handleOpenDirections = () => {
    if (!address) return;
    const query = encodeURIComponent(`${hotelName}, ${address}`);
    const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${query}`;
    window.open(mapsUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className={`flex flex-col ${className}`}>
      {/* KHUNG BẢN ĐỒ VỊ TRÍ THEO MẪU image_9f83a962.png */}
      <div
        onClick={handleOpenDirections}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        className="relative w-full h-56 sm:h-64 rounded-xl overflow-hidden border border-slate-200/90 shadow-2xs cursor-pointer group bg-[#f2efe9]"
        title={t('hotel.clickForDirections')}
      >
        {/* BẢN ĐỒ VECTOR SVG TÁI HIỆN CHÍNH XÁC KHU VỰC QUẬN 1 - TÂN ĐỊNH THEO MẪU */}
        <svg
          viewBox="0 0 460 290"
          className="w-full h-full object-cover select-none pointer-events-none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Nền bản đồ */}
          <rect width="460" height="290" fill="#f4f3ed" />

          {/* Công viên / Mảng xanh Thảo Cầm Viên ở góc phải */}
          <path
            d="M 360,90 Q 420,100 460,110 L 460,250 Q 380,240 360,190 Z"
            fill="#d2f1d4"
          />

          {/* Dòng sông / Kênh Nhiêu Lộc - Thị Nghè ở góc trên bên phải */}
          <path
            d="M 370,0 C 375,30 395,55 425,75 C 445,88 460,95 460,95 L 460,0 Z"
            fill="#badcfc"
          />
          {/* Đường kè kênh */}
          <path
            d="M 370,0 C 375,30 395,55 425,75 C 445,88 460,95 460,95"
            fill="none"
            stroke="#9acbf7"
            strokeWidth="3"
          />

          {/* Các mảng khu dân cư / khối đô thị */}
          <rect x="20" y="20" width="80" height="90" rx="4" fill="#edeae1" />
          <rect x="115" y="20" width="100" height="60" rx="4" fill="#edeae1" />
          <rect x="20" y="130" width="120" height="80" rx="4" fill="#edeae1" />
          <rect x="160" y="100" width="90" height="110" rx="4" fill="#edeae1" />
          <rect x="270" y="130" width="70" height="90" rx="4" fill="#edeae1" />

          {/* Mạng lưới đường xá nền phụ */}
          <path
            d="M 0,60 L 370,60 M 0,120 L 460,120 M 0,180 L 460,180 M 0,240 L 460,240"
            stroke="#ffffff"
            strokeWidth="8"
            strokeLinecap="round"
          />
          <path
            d="M 110,0 L 110,290 M 220,0 L 220,290 M 350,0 L 350,290 M 290,0 L 290,290"
            stroke="#ffffff"
            strokeWidth="8"
            strokeLinecap="round"
          />

          {/* Các tuyến đường chính trục vàng/kem */}
          {/* Đường Trần Quang Khải / Hai Bà Trưng */}
          <path
            d="M 20,260 L 310,40"
            stroke="#fce8ab"
            strokeWidth="11"
            strokeLinecap="round"
          />
          <path
            d="M 20,260 L 310,40"
            stroke="#ffffff"
            strokeWidth="6"
            strokeLinecap="round"
          />

          {/* Đường Điện Biên Phủ */}
          <path
            d="M 0,140 Q 180,150 460,130"
            stroke="#fce8ab"
            strokeWidth="10"
            strokeLinecap="round"
          />
          <path
            d="M 0,140 Q 180,150 460,130"
            stroke="#ffffff"
            strokeWidth="5"
            strokeLinecap="round"
          />

          {/* Đường Đinh Tiên Hoàng nối sang Kênh */}
          <path
            d="M 310,40 L 390,290"
            stroke="#fce8ab"
            strokeWidth="10"
          />
          <path
            d="M 310,40 L 390,290"
            stroke="#ffffff"
            strokeWidth="5"
          />

          {/* ĐỊA DANH 1: PHƯỜNG TÂN ĐỊNH */}
          <text
            x="75"
            y="75"
            fill="#525f7f"
            fontSize="11"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontWeight="700"
            letterSpacing="0.5"
          >
            PHƯỜNG TÂN ĐỊNH
          </text>

          {/* ĐỊA DANH 2: Chợ Tân Định */}
          <g transform="translate(60, 140)">
            <circle cx="12" cy="12" r="10" fill="#0284c7" />
            <path
              d="M 8,8 L 10,8 L 11,14 L 15,14 L 16,10 L 10,10"
              stroke="#ffffff"
              strokeWidth="1.2"
              fill="none"
              strokeLinecap="round"
            />
            <circle cx="11.5" cy="15.5" r="1" fill="#ffffff" />
            <circle cx="14.5" cy="15.5" r="1" fill="#ffffff" />
            <text
              x="26"
              y="16"
              fill="#0369a1"
              fontSize="11"
              fontFamily="system-ui, sans-serif"
              fontWeight="600"
            >
              Chợ Tân Định
            </text>
          </g>

          {/* ĐỊA DANH 3: Dinh Độc Lập */}
          <g transform="translate(100, 205)">
            <circle cx="12" cy="12" r="10" fill="#0284c7" />
            <path
              d="M 7,15 L 7,12 L 12,8 L 17,12 L 17,15 Z M 10,15 L 10,12 L 14,12 L 14,15"
              stroke="#ffffff"
              strokeWidth="1.2"
              fill="none"
            />
            <text
              x="26"
              y="16"
              fill="#0369a1"
              fontSize="11"
              fontFamily="system-ui, sans-serif"
              fontWeight="600"
            >
              Dinh Độc Lập
            </text>
          </g>

          {/* ĐỊA DANH 4: Nhà thờ Đức Bà Sài Gòn */}
          <g transform="translate(205, 220)">
            <circle cx="12" cy="12" r="10" fill="#3b82f6" />
            <path
              d="M 12,6 L 12,18 M 8,10 L 16,10"
              stroke="#ffffff"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <text
              x="26"
              y="14"
              fill="#1e3a8a"
              fontSize="11"
              fontFamily="system-ui, sans-serif"
              fontWeight="600"
            >
              Nhà thờ Đức Bà
            </text>
            <text
              x="26"
              y="26"
              fill="#1e3a8a"
              fontSize="11"
              fontFamily="system-ui, sans-serif"
              fontWeight="600"
            >
              Sài Gòn
            </text>
          </g>

          {/* ĐỊA DANH 5: Thảo Cầm Viên Sài Gòn */}
          <g transform="translate(350, 150)">
            <circle cx="12" cy="12" r="10" fill="#059669" />
            <path
              d="M 12,7 C 9,10 9,14 12,17 C 15,14 15,10 12,7 Z"
              fill="#ffffff"
            />
            <text
              x="26"
              y="14"
              fill="#047857"
              fontSize="11"
              fontFamily="system-ui, sans-serif"
              fontWeight="600"
            >
              Thảo Cầm Viên
            </text>
            <text
              x="26"
              y="26"
              fill="#047857"
              fontSize="11"
              fontFamily="system-ui, sans-serif"
              fontWeight="600"
            >
              Sài Gòn
            </text>
          </g>

          {/* GHIM ĐỎ VỊ TRÍ KHÁCH SẠN ELYSIAN HOME TRẦN QUANG KHẢI */}
          <g transform="translate(210, 85)">
            {/* Hiệu ứng bóng đổ chân pin */}
            <ellipse cx="14" cy="38" rx="8" ry="3.5" fill="#000000" opacity="0.25" />

            {/* Ghim đỏ chính */}
            <path
              d="M 14,0 C 6.268,0 0,6.268 0,14 C 0,24.5 14,38 14,38 C 14,38 28,24.5 28,14 C 28,6.268 21.732,0 14,0 Z"
              fill="#e11d48"
              stroke="#ffffff"
              strokeWidth="1.5"
            />
            {/* Điểm trắng ở giữa ghim */}
            <circle cx="14" cy="13" r="5" fill="#ffffff" />

            {/* NHÃN TÊN KHÁCH SẠN MÀU ĐỎ NỔI BẬT THEO MẪU image_9f83a962.png */}
            <text
              x="36"
              y="18"
              fill="#be123c"
              fontSize="14"
              fontFamily="system-ui, sans-serif"
              fontWeight="800"
            >
              {hotelName}
            </text>
          </g>
        </svg>

        {/* NÚT / BADGE CHỈ ĐƯỜNG KHI HOVER */}
        <div
          className={`absolute inset-0 bg-slate-900/15 flex items-center justify-center transition-opacity duration-200 ${
            isHovered ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <div className="px-4 py-2 bg-white/95 text-slate-900 text-xs sm:text-sm font-semibold rounded-lg shadow-lg border border-slate-200 flex items-center gap-2 backdrop-blur-xs transform group-hover:scale-105 transition-all">
            <Navigation className="w-4 h-4 text-blue-600" />
            <span>{t('hotel.openDirections')}</span>
            <ExternalLink className="w-3.5 h-3.5 text-slate-500" />
          </div>
        </div>
      </div>

      {/* DÒNG ĐỊA CHỈ PHÍA DƯỚI BẢN ĐỒ */}
      {address && (
        <div className="mt-2.5 flex items-start gap-1.5 text-xs sm:text-sm text-slate-700">
          <span className="text-red-500 shrink-0 text-base leading-none">📍</span>
          <button
            onClick={handleOpenDirections}
            className="text-left hover:text-blue-600 hover:underline transition cursor-pointer font-normal text-slate-700"
            title={t('hotel.clickForDirections')}
          >
            {address}
          </button>
        </div>
      )}
    </div>
  );
};
