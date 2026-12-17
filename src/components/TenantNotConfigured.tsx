import React from 'react';
import { Building2, ArrowLeft, RefreshCw, AlertCircle } from 'lucide-react';
import type { TenantConfig } from '../services/tenant.service';

export interface TenantNotConfiguredProps {
  tenant: TenantConfig;
}

export const TenantNotConfigured: React.FC<TenantNotConfiguredProps> = ({ tenant }) => {
  const handleGoBack = () => {
    if (window.history.length > 1) {
      window.history.back();
    } else {
      window.location.href = '/';
    }
  };

  const handleRefresh = () => {
    window.location.reload();
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between font-sans">
      {/* Header */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center text-primary">
              <Building2 className="w-5 h-5 text-blue-600" />
            </div>
            <div className="flex flex-col">
              <span className="font-bold text-[#0c2f54] text-base sm:text-lg tracking-tight leading-tight">
                {tenant.name || 'Booking Engine'}
              </span>
              <span className="text-[11px] text-slate-400 font-mono">
                {tenant.propertyId}
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex items-center justify-center px-4 py-16">
        <div className="max-w-lg w-full bg-white rounded-2xl border border-slate-200 shadow-sm p-8 text-center">
          {/* Status Icon */}
          <div className="mx-auto w-16 h-16 rounded-2xl bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-600 mb-6">
            <AlertCircle className="w-8 h-8 stroke-[1.75]" />
          </div>

          {/* Heading */}
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 mb-3 tracking-tight">
            {tenant.enabled === false
              ? 'Khách sạn hiện chưa được kích hoạt'
              : 'Khách sạn chưa được cấu hình hoàn chỉnh'}
          </h1>

          {/* Description */}
          <p className="text-slate-600 text-sm leading-relaxed mb-6">
            {tenant.enabled === false ? (
              <>
                Khách sạn <strong className="text-slate-800">{tenant.name || tenant.slug}</strong> hiện đang tạm ngưng hoặc chưa được kích hoạt kênh đặt phòng trực tuyến. Vui lòng liên hệ quản trị viên để kích hoạt lại.
              </>
            ) : (
              <>
                Khách sạn <strong className="text-slate-800">{tenant.name || tenant.slug}</strong> chưa được cấu hình đầy đủ mã Property ID hợp lệ để kết nối hệ thống PMS.
              </>
            )}
          </p>

          {/* Info Card */}
          <div className="mb-6 p-4 bg-slate-50 border border-slate-200 rounded-xl text-left text-xs text-slate-600 space-y-1.5">
            <div className="flex justify-between">
              <span className="text-slate-400">Khách sạn:</span>
              <span className="font-semibold text-slate-800">{tenant.name || '-'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Mã khách sạn (Property ID):</span>
              <span className="font-mono font-semibold text-slate-800">{tenant.propertyId || '-'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Định danh URL (Slug):</span>
              <span className="font-mono text-slate-700">{tenant.slug}</span>
            </div>
            <div className="flex justify-between pt-1 border-t border-slate-200 text-slate-500">
              <span>Trạng thái hệ thống:</span>
              <span className="text-amber-600 font-medium">
                {tenant.enabled === false ? 'Chưa kích hoạt (Disabled)' : 'Chưa hoàn tất cấu hình'}
              </span>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <button
              type="button"
              onClick={handleGoBack}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg border border-slate-300 text-slate-700 font-medium text-sm hover:bg-slate-50 transition-colors focus:outline-none focus:ring-2 focus:ring-slate-300"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Quay lại</span>
            </button>

            <button
              type="button"
              onClick={handleRefresh}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-medium text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500/50 shadow-sm"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Tải lại trang</span>
            </button>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="py-6 text-center text-xs text-slate-400 border-t border-slate-200 bg-white">
        &copy; {new Date().getFullYear()} {tenant.name || 'Booking Engine'}. All rights reserved.
      </footer>
    </div>
  );
};
