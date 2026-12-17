import React from 'react';
import { Database, CheckCircle, AlertTriangle, Layers, Key, DollarSign } from 'lucide-react';
import { RoomTypeWithRatePlans } from '../data/types';
import { formatCurrency, formatRoomBeds } from '../utils';

interface DataDiagnosticCardProps {
  roomsWithPlans: RoomTypeWithRatePlans[];
  isLoading: boolean;
  error: string | null;
}

export const DataDiagnosticCard: React.FC<DataDiagnosticCardProps> = ({
  roomsWithPlans,
  isLoading,
  error,
}) => {
  return (
    <div className="bg-white rounded-xl shadow-xs border border-slate-200 overflow-hidden">
      <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Database className="w-5 h-5 text-indigo-600" />
          <h2 className="font-semibold text-slate-900 text-base">
            Kiểm tra cơ chế truy xuất Mockdata (Foundation Verification)
          </h2>
        </div>
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
          <CheckCircle className="w-3.5 h-3.5" /> Mockdata Loaded
        </span>
      </div>

      <div className="p-6">
        {isLoading && (
          <div className="py-8 text-center text-slate-500">
            Đang truy xuất dữ liệu từ Service Layer...
          </div>
        )}

        {error && (
          <div className="p-4 rounded-lg bg-rose-50 text-rose-700 text-sm flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {!isLoading && !error && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-100">
                <div className="text-xs text-slate-500 uppercase font-semibold">Hạng phòng (RoomTypes)</div>
                <div className="text-2xl font-bold text-slate-800 mt-1">{roomsWithPlans.length} hạng phòng</div>
                <div className="text-xs text-slate-500 mt-1">Từ roomTypes.json</div>
              </div>
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-100">
                <div className="text-xs text-slate-500 uppercase font-semibold">Gói giá (RatePlans)</div>
                <div className="text-2xl font-bold text-slate-800 mt-1">
                  {roomsWithPlans.reduce((sum, r) => sum + r.ratePlans.length, 0)} gói giá
                </div>
                <div className="text-xs text-slate-500 mt-1">Từ ratePlans.json (khóa ngoại roomTypeId)</div>
              </div>
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-100">
                <div className="text-xs text-slate-500 uppercase font-semibold">Khách sạn & Cấu hình</div>
                <div className="text-base font-semibold text-amber-600 mt-1 flex items-center gap-1">
                  <AlertTriangle className="w-4 h-4" /> Chưa có file cấu hình
                </div>
                <div className="text-xs text-slate-500 mt-1">Đang chờ PMS cung cấp</div>
              </div>
            </div>

            {/* Chi tiết từng hạng phòng đã liên kết */}
            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                <Layers className="w-4 h-4 text-slate-500" />
                Quan hệ thực thể: Hạng phòng ↔ Gói giá (RoomType ↔ RatePlans)
              </h3>

              <div className="space-y-3">
                {roomsWithPlans.map((room) => (
                  <div
                    key={room.id}
                    className="border border-slate-200 rounded-lg p-4 bg-slate-50/50 hover:bg-slate-50 transition"
                  >
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 pb-3 border-b border-slate-200">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded bg-indigo-100 text-indigo-700 font-mono text-xs font-semibold">
                            ID: {room.id}
                          </span>
                          <span className="font-semibold text-slate-900">{room.nameVi}</span>
                          <span className="text-xs text-slate-500">({room.name})</span>
                        </div>
                        <div className="text-xs text-slate-600 mt-1">
                          Code: <code className="bg-slate-200 px-1 rounded">{room.code}</code> | Diện tích: {room.areaSqm}m²
                          {formatRoomBeds(room) ? ` | Giường: ${formatRoomBeds(room)}` : ''} | Sức chứa: {room.maxOccupancy} khách (Tối đa {room.maxAdults} lớn, {room.maxChildren} trẻ)
                        </div>
                      </div>
                      <div className="text-xs text-slate-500">
                        {room.amenities.length} tiện ích | {room.images.length} hình ảnh
                      </div>
                    </div>

                    {/* Danh sách gói giá của hạng phòng này */}
                    <div className="mt-3 pt-1">
                      <div className="text-xs font-medium text-slate-600 mb-2 flex items-center gap-1.5">
                        <DollarSign className="w-3.5 h-3.5 text-emerald-600" />
                        Gói giá liên kết ({room.ratePlans.length} gói):
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {room.ratePlans.map((plan) => (
                          <div
                            key={plan.id}
                            className="bg-white border border-slate-200 rounded p-2.5 text-xs flex justify-between items-center"
                          >
                            <div>
                              <div className="flex items-center gap-1.5">
                                <Key className="w-3 h-3 text-slate-400" />
                                <span className="font-semibold text-slate-800">{plan.nameVi}</span>
                                <span className="font-mono text-[10px] text-slate-400">({plan.id})</span>
                              </div>
                              <div className="text-[11px] text-slate-500 mt-0.5">
                                {plan.mealPlanLabel} | {plan.cancellationPolicy.type}
                              </div>
                            </div>
                            <div className="text-right">
                              <span className="font-semibold text-emerald-600 text-xs">
                                {formatCurrency(plan.pricePerNight, plan.currency)}
                              </span>
                              <div className="text-[10px] text-slate-400">/đêm</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
