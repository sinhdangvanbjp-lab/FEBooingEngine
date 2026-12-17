import React, { useState, useEffect, useRef } from 'react';
import { HotelData } from '../data/types';
import { ChevronDown, Menu, X, Check } from 'lucide-react';
import { useLanguage } from '../i18n';

interface HeaderProps {
  hotel: HotelData | null;
  currentLang?: string;
  onLanguageChange?: (code: string) => void;
  isLoading?: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  hotel,
  currentLang = 'vi',
  onLanguageChange,
  isLoading = false,
}) => {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState<'hotel-info' | 'room-list' | 'contact-info'>('hotel-info');
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const langDropdownRef = useRef<HTMLDivElement>(null);

  // Danh sách ngôn ngữ từ cấu hình Mockdata
  const languages = hotel?.languages || [
    { code: 'vi', name: 'Tiếng Việt' },
    { code: 'en', name: 'English' },
  ];

  const currentLanguageObj = languages.find((l) => l.code === currentLang) || languages[0];

  // Đóng dropdown ngôn ngữ khi click ra ngoài
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (langDropdownRef.current && !langDropdownRef.current.contains(event.target as Node)) {
        setLangMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Xử lý cuộn mượt đến từng khu vực theo PRD-01
  const scrollToSection = (sectionId: 'hotel-info' | 'room-list' | 'contact-info') => {
    setActiveTab(sectionId);
    setMobileMenuOpen(false);
    const element = document.getElementById(sectionId);
    if (element) {
      const headerOffset = 80;
      const elementPosition = element.getBoundingClientRect().top;
      const offsetPosition = elementPosition + window.pageYOffset - headerOffset;
      window.scrollTo({
        top: offsetPosition,
        behavior: 'smooth',
      });
    }
  };

  // Lắng nghe scroll để tự động cập nhật tab đang active
  useEffect(() => {
    const handleScroll = () => {
      const scrollPos = window.scrollY + 120;
      const contactEl = document.getElementById('contact-info');
      const roomsEl = document.getElementById('room-list');
      const infoEl = document.getElementById('hotel-info');

      if (contactEl && scrollPos >= contactEl.offsetTop) {
        setActiveTab('contact-info');
      } else if (roomsEl && scrollPos >= roomsEl.offsetTop) {
        setActiveTab('room-list');
      } else if (infoEl) {
        setActiveTab('hotel-info');
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const logoUrl = hotel?.media?.logo?.url?.trim() || '';
  const logoAlt = hotel?.media?.logo?.alt || hotel?.name || 'Hotel Logo';

  if (isLoading) {
    return (
      <header
        aria-hidden="true"
        className="sticky top-0 z-50 bg-white border-b border-slate-200/80 shadow-xs"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-20 animate-pulse">
            {/* Logo Skeleton */}
            <div className="h-11 sm:h-12 w-32 sm:w-40 bg-slate-200 rounded-lg shrink-0" />

            {/* Nav Tabs Skeleton */}
            <div className="hidden md:flex items-center space-x-10">
              <div className="h-4 w-20 bg-slate-200 rounded" />
              <div className="h-4 w-28 bg-slate-200 rounded" />
              <div className="h-4 w-16 bg-slate-200 rounded" />
            </div>

            {/* Language Switcher Skeleton */}
            <div className="hidden md:flex items-center">
              <div className="h-5 w-24 bg-slate-200 rounded" />
            </div>

            {/* Mobile Hamburger Skeleton */}
            <div className="md:hidden h-9 w-9 bg-slate-200 rounded-lg" />
          </div>
        </div>
      </header>
    );
  }

  return (
    <header className="sticky top-0 z-50 bg-white border-b border-slate-200/80 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          
          {/* 1. LOGO KHÁCH SẠN (Bên trái theo mẫu) */}
          <div className="flex items-center shrink-0">
            <a
              href="#"
              onClick={(e) => {
                e.preventDefault();
                window.scrollTo({ top: 0, behavior: 'smooth' });
                setActiveTab('hotel-info');
              }}
              className="flex items-center gap-2 group cursor-pointer"
            >
              {logoUrl ? (
                <img
                  src={logoUrl}
                  alt={logoAlt}
                  className="h-12 sm:h-14 w-auto object-contain transition-transform duration-200 group-hover:scale-[1.02]"
                />
              ) : (
                <span className="font-bold text-lg text-[#0c2f54] tracking-tight">
                  {hotel?.name || 'Booking Engine'}
                </span>
              )}
            </a>
          </div>

          {/* 2. MENU ĐIỀU HƯỚNG (Ở giữa - Thiết kế chuẩn theo mẫu image_da1dec44.png) */}
          <nav className="hidden md:flex items-center space-x-10 h-full">
            {/* Mục: Giới thiệu */}
            <button
              onClick={() => scrollToSection('hotel-info')}
              className={`relative h-full flex items-center text-[15px] font-medium transition-colors duration-200 cursor-pointer select-none ${
                activeTab === 'hotel-info'
                  ? 'text-[#0c4a79] font-semibold'
                  : 'text-[#1e3a5f] hover:text-[#0c4a79]'
              }`}
            >
              <span>{t('hotel.aboutTab')}</span>
              {activeTab === 'hotel-info' && (
                <span className="absolute bottom-0 left-0 right-0 h-[3px] bg-[#0c5387] rounded-t-sm" />
              )}
            </button>

            {/* Mục: Lựa chọn phòng */}
            <button
              onClick={() => scrollToSection('room-list')}
              className={`relative h-full flex items-center text-[15px] font-medium transition-colors duration-200 cursor-pointer select-none ${
                activeTab === 'room-list'
                  ? 'text-[#0c4a79] font-semibold'
                  : 'text-[#1e3a5f] hover:text-[#0c4a79]'
              }`}
            >
              <span>{t('header.roomList')}</span>
              {activeTab === 'room-list' && (
                <span className="absolute bottom-0 left-0 right-0 h-[3px] bg-[#0c5387] rounded-t-sm" />
              )}
            </button>

            {/* Mục: Liên hệ (theo đặc tả hành vi PRD-01) */}
            <button
              onClick={() => scrollToSection('contact-info')}
              className={`relative h-full flex items-center text-[15px] font-medium transition-colors duration-200 cursor-pointer select-none ${
                activeTab === 'contact-info'
                  ? 'text-[#0c4a79] font-semibold'
                  : 'text-[#1e3a5f] hover:text-[#0c4a79]'
              }`}
            >
              <span>{t('header.contact')}</span>
              {activeTab === 'contact-info' && (
                <span className="absolute bottom-0 left-0 right-0 h-[3px] bg-[#0c5387] rounded-t-sm" />
              )}
            </button>
          </nav>

          {/* 3. NGÔN NGỮ (Bên phải - Định dạng VN Tiếng Việt ∨ theo mẫu image_da1dec44.png) */}
          <div className="hidden md:flex items-center" ref={langDropdownRef}>
            <div className="relative">
              <button
                onClick={() => setLangMenuOpen(!langMenuOpen)}
                className="flex items-center gap-1.5 py-2 px-1 text-[15px] font-medium text-[#1e3a5f] hover:text-[#0c4a79] transition cursor-pointer select-none"
                aria-expanded={langMenuOpen}
              >
                <span className="font-semibold text-xs tracking-wider uppercase text-[#0c4a79]">
                  {currentLanguageObj.code.toUpperCase()}
                </span>
                <span>{currentLanguageObj.name}</span>
                <ChevronDown className={`w-4 h-4 text-[#1e3a5f] transition-transform duration-200 ${langMenuOpen ? 'rotate-180' : ''}`} />
              </button>

              {/* Dropdown danh sách ngôn ngữ từ Mockdata */}
              {langMenuOpen && (
                <div className="absolute right-0 mt-2 w-44 bg-white rounded-lg shadow-lg border border-slate-200/90 py-1.5 z-50 animate-in fade-in slide-in-from-top-1 duration-150">
                  <div className="px-3 py-1 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                    {t('header.selectLanguage')}
                  </div>
                  {languages.map((lang) => (
                    <button
                      key={lang.code}
                      onClick={() => {
                        onLanguageChange?.(lang.code);
                        setLangMenuOpen(false);
                      }}
                      className={`w-full text-left px-3.5 py-2 text-sm transition cursor-pointer flex items-center justify-between ${
                        lang.code === currentLang
                          ? 'bg-blue-50/70 text-[#0c4a79] font-medium'
                          : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-slate-400 w-5">
                          {lang.code.toUpperCase()}
                        </span>
                        <span>{lang.name}</span>
                      </div>
                      {lang.code === currentLang && (
                        <Check className="w-4 h-4 text-[#0c4a79]" />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Nút Hamburger menu cho Mobile */}
          <div className="md:hidden flex items-center gap-2">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg text-slate-700 hover:text-slate-900 hover:bg-slate-100 transition"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 pt-3 pb-6 space-y-4 shadow-xl">
          <div className="flex flex-col space-y-1">
            <button
              onClick={() => scrollToSection('hotel-info')}
              className={`text-left px-3.5 py-2.5 rounded-lg text-sm font-medium transition ${
                activeTab === 'hotel-info'
                  ? 'bg-blue-50 text-[#0c4a79] font-semibold'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              {t('hotel.aboutTab')}
            </button>
            <button
              onClick={() => scrollToSection('room-list')}
              className={`text-left px-3.5 py-2.5 rounded-lg text-sm font-medium transition ${
                activeTab === 'room-list'
                  ? 'bg-blue-50 text-[#0c4a79] font-semibold'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              {t('header.roomList')}
            </button>
            <button
              onClick={() => scrollToSection('contact-info')}
              className={`text-left px-3.5 py-2.5 rounded-lg text-sm font-medium transition ${
                activeTab === 'contact-info'
                  ? 'bg-blue-50 text-[#0c4a79] font-semibold'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              {t('header.contact')}
            </button>
          </div>

          {/* Chọn ngôn ngữ trên Mobile */}
          <div className="pt-3 border-t border-slate-100">
            <div className="text-xs font-semibold uppercase text-slate-400 px-3 mb-2">
              {t('header.selectLanguage')}
            </div>
            <div className="grid grid-cols-2 gap-2 px-1">
              {languages.map((lang) => (
                <button
                  key={lang.code}
                  onClick={() => {
                    onLanguageChange?.(lang.code);
                    setMobileMenuOpen(false);
                  }}
                  className={`flex items-center justify-center gap-1.5 py-2 px-3 text-xs rounded-lg border transition ${
                    lang.code === currentLang
                      ? 'bg-[#0c4a79] text-white border-[#0c4a79] font-semibold shadow-xs'
                      : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span className="uppercase text-[10px] font-bold">{lang.code}</span>
                  <span>{lang.name}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
