import React from 'react';
import { Building2, ArrowLeft, RefreshCw } from 'lucide-react';

export interface TenantNotFoundProps {
  slug?: string;
}

export const TenantNotFound: React.FC<TenantNotFoundProps> = ({ slug }) => {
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
      {/* Minimal Header */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
              <Building2 className="w-5 h-5" />
            </div>
            <span className="font-bold text-[#0c2f54] text-lg tracking-tight">Booking Engine</span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex items-center justify-center px-4 py-16">
        <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 shadow-sm p-8 text-center">
          {/* Icon Badge */}
          <div className="mx-auto w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-500 mb-6">
            <Building2 className="w-8 h-8 stroke-[1.5]" />
          </div>

          {/* Heading */}
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 mb-3 tracking-tight">
            Khách sạn này không tồn tại
          </h1>

          {/* Description */}
          <p className="text-slate-600 text-sm leading-relaxed mb-6">
            Đường dẫn không hợp lệ hoặc khách sạn hiện đang tạm ngưng hoạt động. Vui lòng kiểm tra lại liên kết hoặc liên hệ với ban quản trị để được hỗ trợ.
          </p>

          {slug && (
            <div className="mb-6 py-2 px-3 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-500 font-mono break-all">
              Định danh yêu cầu: <span className="font-semibold text-slate-700">{slug}</span>
            </div>
          )}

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
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-primary hover:bg-blue-700 text-white font-medium text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-primary/50 shadow-sm"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Thử lại</span>
            </button>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="py-6 text-center text-xs text-slate-400 border-t border-slate-200 bg-white">
        &copy; {new Date().getFullYear()} Booking Engine. All rights reserved.
      </footer>
    </div>
  );
};
