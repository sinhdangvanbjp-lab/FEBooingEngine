import React from 'react';
import { HotelData } from '../data/types';
import { MapPin, Phone, Mail, ArrowUpRight } from 'lucide-react';
import { useLanguage } from '../i18n';

interface ContactSectionProps {
  hotel?: HotelData | null;
  isLoading?: boolean;
  className?: string;
}

export const ContactSection: React.FC<ContactSectionProps> = ({
  hotel,
  isLoading = false,
  className = '',
}) => {
  const { t } = useLanguage();

  if (isLoading && !hotel) {
    return (
      <section
        id="contact-info"
        aria-hidden="true"
        className={`scroll-mt-24 w-full bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 sm:p-8 lg:p-10 animate-pulse ${className}`}
      >
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 md:gap-8 lg:gap-10 items-center">
          <div className="md:col-span-3 lg:col-span-3 space-y-2">
            <div className="h-8 w-44 bg-slate-200 rounded-lg" />
            <div className="h-4 w-36 bg-slate-100 rounded" />
          </div>

          <div className="md:col-span-9 lg:col-span-9 grid grid-cols-1 md:grid-cols-3 divide-y divide-slate-100 md:divide-y-0 md:divide-x md:divide-slate-200">
            {[1, 2, 3].map((col) => (
              <div
                key={col}
                className="flex items-start gap-3.5 py-4 md:py-0 md:block md:px-6 lg:px-8 first:pl-0 md:space-y-2.5"
              >
                <div className="w-6 h-6 rounded bg-slate-200 shrink-0" />
                <div className="space-y-2 flex-1">
                  <div className="h-3.5 w-16 bg-slate-100 rounded" />
                  <div className="h-5 w-36 bg-slate-200 rounded" />
                  <div className="h-3 w-28 bg-slate-100 rounded" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  // Lấy dữ liệu địa chỉ, số hotline, địa chỉ email từ API thông tin property khách sạn
  // Thông tin nào không có từ API thì để trống
  const rawAddress = hotel?.address || (hotel as any)?.Address || '';
  const address = typeof rawAddress === 'string' ? rawAddress.trim() : '';

  const rawHotline = (hotel as any)?.Hotline || (hotel as any)?.hotline || (hotel as any)?.Phone || (hotel as any)?.phone || '';
  const hotlineList: string[] = Array.isArray(rawHotline)
    ? rawHotline.map((s: any) => String(s).trim()).filter(Boolean)
    : typeof rawHotline === 'string' && rawHotline.trim()
    ? rawHotline.split(/[\n,]+/).map((s: string) => s.trim()).filter(Boolean)
    : [];

  const rawEmail = (hotel as any)?.Email || (hotel as any)?.email || '';
  const email = typeof rawEmail === 'string' ? rawEmail.trim() : '';

  return (
    <section
      id="contact-info"
      className={`scroll-mt-24 w-full bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 sm:p-8 lg:p-10 ${className}`}
    >
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 md:gap-8 lg:gap-10 items-center">
        {/* CỘT 1: TIÊU ĐỀ "THÔNG TIN LIÊN HỆ" */}
        <div className="md:col-span-3 lg:col-span-3 space-y-1">
          <h2 className="text-2xl sm:text-[28px] lg:text-3xl font-extrabold text-[#0c2f54] tracking-tight leading-tight">
            {t('contact.title')}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 font-normal">
            {t('contact.subtitle')}
          </p>
        </div>

        {/* 3 CỘT THÔNG TIN: ĐỊA CHỈ, HOTLINE, EMAIL */}
        <div className="md:col-span-9 lg:col-span-9 grid grid-cols-1 md:grid-cols-3 divide-y divide-slate-100 md:divide-y-0 md:divide-x md:divide-slate-200">
          {/* MỤC 1: ĐỊA CHỈ */}
          <div className="flex items-start gap-3.5 py-4 first:pt-1 md:first:pt-0 md:py-0 md:block md:px-6 lg:px-8 first:pl-0 md:space-y-2">
            <div className="text-[#005a9e] shrink-0 mt-0.5 md:mt-0">
              <MapPin className="w-6 h-6 stroke-[1.8]" />
            </div>

            <div className="space-y-0.5 md:space-y-2 flex-1 min-w-0">
              <div className="text-xs text-slate-500 font-medium">{t('contact.address')}</div>

              <div className="min-h-[24px]">
                {address ? (
                  <p className="font-bold text-slate-900 text-[16px] sm:text-[15px] leading-snug break-words">
                    {address}
                  </p>
                ) : (
                  <span className="text-sm text-slate-400 select-none"></span>
                )}
              </div>
            </div>
          </div>

          {/* MỤC 2: HOTLINE ĐẶT PHÒNG */}
          <div className="flex items-start gap-3.5 py-4 md:py-0 md:block md:px-6 lg:px-8 md:space-y-2">
            <div className="text-[#005a9e] shrink-0 mt-0.5 md:mt-0">
              <Phone className="w-6 h-6 stroke-[1.8]" />
            </div>

            <div className="space-y-0.5 md:space-y-2 flex-1">
              <div className="text-xs text-slate-500 font-medium">{t('contact.hotline')}</div>

              <div className="min-h-[24px] space-y-0.5">
                {hotlineList.length > 0 ? (
                  hotlineList.map((num) => (
                    <a
                      key={num}
                      href={`tel:${num.replace(/\s+/g, '')}`}
                      className="block font-bold text-slate-900 text-[16px] sm:text-base hover:text-[#005a9e] transition tracking-tight"
                    >
                      {num}
                    </a>
                  ))
                ) : (
                  <span className="text-sm text-slate-400 select-none"></span>
                )}
              </div>

              <div className="text-xs text-slate-400 font-normal">{t('contact.support247')}</div>
            </div>
          </div>

          {/* MỤC 3: EMAIL */}
          <div className="flex items-start gap-3.5 py-4 last:pb-1 md:py-0 md:block md:px-6 lg:px-8 md:space-y-2">
            <div className="text-[#005a9e] shrink-0 mt-0.5 md:mt-0">
              <Mail className="w-6 h-6 stroke-[1.8]" />
            </div>

            <div className="space-y-0.5 md:space-y-2 flex-1">
              <div className="text-xs text-slate-500 font-medium">{t('contact.email')}</div>

              <div className="min-h-[24px]">
                {email ? (
                  <a
                    href={`mailto:${email}`}
                    className="font-bold text-slate-900 text-[16px] sm:text-[15px] hover:text-[#005a9e] inline-flex items-center gap-1 group transition whitespace-nowrap"
                  >
                    <span>{email}</span>
                    <ArrowUpRight className="w-4 h-4 text-[#005a9e] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 shrink-0" />
                  </a>
                ) : (
                  <span className="text-sm text-slate-400 select-none"></span>
                )}
              </div>

              <div className="text-xs text-slate-400 font-normal">{t('contact.onlineBookingSupport')}</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
