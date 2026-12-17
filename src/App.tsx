/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useCallback } from 'react';
import { HomePage } from './pages';
import {
  TenantNotFound,
  TenantNotConfigured,
  Header,
  HeroSearchSection,
  HotelGallerySection,
  HotelInfoSection,
  RoomCardSkeleton,
  ContactSection,
  Footer,
} from './components';
import { tenantService, apiService, TenantConfig } from './services';
import { LanguageProvider } from './i18n';

export default function App() {
  const [tenant, setTenant] = useState<TenantConfig | null>(null);
  const [disabledTenant, setDisabledTenant] = useState<TenantConfig | null>(null);
  const [currentSlug, setCurrentSlug] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const resolveTenant = useCallback(async () => {
    setIsLoading(true);
    try {
      const slug = tenantService.extractSlugFromUrl();
      setCurrentSlug(slug);

      const resolution = await tenantService.resolveTenantResult(slug);

      if (resolution.status === 'ok' && resolution.tenant) {
        tenantService.setCurrentTenant(resolution.tenant);
        apiService.setPropertyId(resolution.tenant.propertyId, resolution.tenant.slug);
        setTenant(resolution.tenant);
        setDisabledTenant(null);
        document.title = `${resolution.tenant.name || 'Hotel'} - Booking Engine`;
      } else if (resolution.status === 'disabled' && resolution.tenant) {
        tenantService.setCurrentTenant(null);
        apiService.setPropertyId(null);
        setTenant(null);
        setDisabledTenant(resolution.tenant);
        document.title = `${resolution.tenant.name || 'Khách sạn'} - Chưa kích hoạt`;
      } else {
        tenantService.setCurrentTenant(null);
        apiService.setPropertyId(null);
        setTenant(null);
        setDisabledTenant(null);
        document.title = 'Khách sạn này không tồn tại - Booking Engine';
      }
    } catch (error) {
      console.error('[MultiTenant] Lỗi khi nhận diện khách sạn:', error);
      tenantService.setCurrentTenant(null);
      apiService.setPropertyId(null);
      setTenant(null);
      setDisabledTenant(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    resolveTenant();

    const handleUrlChange = () => {
      resolveTenant();
    };

    window.addEventListener('popstate', handleUrlChange);
    window.addEventListener('hashchange', handleUrlChange);

    return () => {
      window.removeEventListener('popstate', handleUrlChange);
      window.removeEventListener('hashchange', handleUrlChange);
    };
  }, [resolveTenant]);

  if (isLoading) {
    return (
      <LanguageProvider>
        <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col font-sans">
          <Header hotel={null} isLoading />
          <HeroSearchSection hotel={null} onSearch={() => {}} isLoading />
          <main className="-mt-[10px] flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pb-12 sm:pb-16 space-y-12">
            <HotelGallerySection roomTypes={[]} hotel={null} isLoading />
            <HotelInfoSection hotel={null} isLoading />
            <section id="room-list" className="scroll-mt-24 space-y-5">
              <div className="space-y-2 animate-pulse">
                <div className="h-8 w-56 bg-slate-200 rounded-lg" />
                <div className="h-4 w-72 bg-slate-100 rounded" />
              </div>
              <div className="space-y-6">
                <RoomCardSkeleton />
                <RoomCardSkeleton />
              </div>
            </section>
            <ContactSection hotel={null} isLoading />
          </main>
          <Footer hotel={null} isLoading />
        </div>
      </LanguageProvider>
    );
  }

  // Trường hợp 1: Tenant tồn tại trong cấu hình nhưng bị tắt (enabled: false) hoặc thiếu Property ID
  if (disabledTenant) {
    return <TenantNotConfigured tenant={disabledTenant} />;
  }

  // Trường hợp 2: Không có slug hoặc slug không tồn tại trong VITE_TENANTS
  if (!tenant) {
    return <TenantNotFound slug={currentSlug} />;
  }

  // Trường hợp 3: Tenant hợp lệ và đang kích hoạt -> Chạy hoàn toàn bằng API thật theo propertyId của tenant
  return (
    <LanguageProvider>
      <HomePage key={`${tenant.slug}-${tenant.propertyId}`} tenant={tenant} />
    </LanguageProvider>
  );
}
