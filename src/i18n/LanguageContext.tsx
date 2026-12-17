/**
 * @file LanguageContext.tsx
 * @description Context quản lý ngôn ngữ toàn cục (i18n) cho Booking Engine.
 */

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { translations, Language } from './translations';
import { formatCurrency } from '../utils/currency';
import { formatDateDMY } from '../utils/date';

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (path: string, params?: Record<string, string | number>) => string;
  formatPrice: (amount: number, currency?: string) => string;
  formatDate: (dateStr: string) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

const STORAGE_KEY = 'bluejay_booking_lang';

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<Language>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem(STORAGE_KEY) as Language;
      if (saved === 'vi' || saved === 'en') {
        return saved;
      }
    }
    return 'vi';
  });

  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang);
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, lang);
      document.documentElement.lang = lang === 'en' ? 'en' : 'vi';
    }
  }, []);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = language === 'en' ? 'en' : 'vi';
    }
  }, [language]);

  /**
   * Truy xuất chuỗi dịch theo đường dẫn 'module.key'
   * Ví dụ: t('header.hotelInfo') hoặc t('search.summaryPartRooms', { rooms: 2 })
   */
  const t = useCallback(
    (path: string, params?: Record<string, string | number>): string => {
      const keys = path.split('.');
      let current: any = translations[language];

      for (const k of keys) {
        if (current && typeof current === 'object' && k in current) {
          current = current[k];
        } else {
          // Fallback sang tiếng Việt nếu không tìm thấy key
          let fallback: any = translations.vi;
          for (const fk of keys) {
            if (fallback && typeof fallback === 'object' && fk in fallback) {
              fallback = fallback[fk];
            } else {
              return path;
            }
          }
          current = fallback;
          break;
        }
      }

      if (typeof current !== 'string') {
        return path;
      }

      if (!params) {
        return current;
      }

      // Thay thế các biến động định dạng {variableName}
      return Object.entries(params).reduce((str, [paramKey, val]) => {
        return str.replace(new RegExp(`\\{${paramKey}\\}`, 'g'), String(val));
      }, current);
    },
    [language]
  );

  const formatPrice = useCallback(
    (amount: number, currency: string = 'VND'): string => {
      return formatCurrency(amount, currency, language);
    },
    [language]
  );

  const formatDate = useCallback((dateStr: string): string => {
    return formatDateDMY(dateStr);
  }, []);

  const value = useMemo(
    () => ({
      language,
      setLanguage,
      t,
      formatPrice,
      formatDate,
    }),
    [language, setLanguage, t, formatPrice, formatDate]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export const useLanguage = (): LanguageContextType => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};
