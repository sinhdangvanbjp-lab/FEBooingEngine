import React from 'react';

export const RoomCardSkeleton: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden mb-6 sm:mb-8 animate-pulse"
    >
      {/* 1. THANH HEADER HẠNG PHÒNG */}
      <div className="grid grid-cols-1 lg:grid-cols-12 items-center border-b border-slate-200 bg-white">
        <div className="lg:col-span-4 px-5 sm:px-6 py-3.5 sm:py-4">
          <div className="h-7 sm:h-8 w-44 sm:w-56 bg-slate-200 rounded-lg" />
        </div>

        <div className="lg:col-span-8 px-4 sm:px-5 py-2 sm:py-4 border-t lg:border-t-0 border-slate-100">
          <div className="flex items-center gap-5 sm:gap-6">
            <div className="flex items-center gap-1.5">
              <div className="w-4 h-4 rounded bg-slate-200 shrink-0" />
              <div className="h-4 w-24 sm:w-28 bg-slate-200 rounded" />
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-4 h-4 rounded bg-slate-200 shrink-0" />
              <div className="h-4 w-28 sm:w-32 bg-slate-200 rounded" />
            </div>
          </div>
        </div>
      </div>

      {/* 2. DÒNG TIÊU ĐỀ BẢNG CÁC CỘT (DESKTOP) */}
      <div className="hidden lg:grid grid-cols-12 gap-0 border-b border-slate-200 bg-slate-50/70">
        <div className="col-span-4 px-6 py-2.5 border-r border-slate-200">
          <div className="h-4 w-36 bg-slate-200 rounded" />
        </div>
        <div className="col-span-8 px-5 py-2.5">
          <div className="grid grid-cols-[33%_12%_23%_11%_21%] items-center gap-2">
            <div className="h-4 w-28 bg-slate-200 rounded" />
            <div className="h-4 w-14 bg-slate-200 rounded" />
            <div className="h-4 w-24 bg-slate-200 rounded" />
            <div className="h-4 w-14 bg-slate-200 rounded" />
            <div className="flex justify-end">
              <div className="h-4 w-20 bg-slate-200 rounded" />
            </div>
          </div>
        </div>
      </div>

      {/* 3. THÂN CARD CHỨA HÌNH ẢNH & DANH SÁCH GÓI GIÁ */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-0">
        {/* CỘT TRÁI: HÌNH ẢNH VÀ TIỆN ÍCH (lg: 4/12) */}
        <div className="lg:col-span-4 p-5 sm:p-6 lg:border-r border-slate-200 flex flex-col justify-start bg-white">
          <div className="relative w-full h-56 lg:h-60 rounded-xl bg-slate-200 overflow-hidden" />

          <div className="mt-3.5 flex flex-wrap items-center gap-2">
            <div className="h-6 w-24 rounded-full bg-slate-100 border border-slate-200/70" />
            <div className="h-6 w-28 rounded-full bg-slate-100 border border-slate-200/70" />
            <div className="h-6 w-20 rounded-full bg-slate-100 border border-slate-200/70" />
            <div className="h-6 w-24 rounded-full bg-slate-100 border border-slate-200/70" />
            <div className="h-4 w-16 rounded bg-slate-200 ml-1" />
          </div>
        </div>

        {/* CỘT PHẢI: BẢNG CÁC GÓI GIÁ (lg: 8/12) */}
        <div className="lg:col-span-8 p-4 sm:p-5 flex flex-col justify-start">
          <div className="border border-slate-200 bg-white divide-y divide-slate-200 overflow-hidden shadow-2xs">
            {[1, 2].map((rowIdx) => (
              <div
                key={rowIdx}
                className="w-full grid grid-cols-1 md:grid-cols-[33%_12%_23%_11%_21%] md:min-h-[224px] lg:min-h-[240px] items-stretch divide-y md:divide-y-0 divide-slate-200"
              >
                {/* Cột 1: Giá này đã gồm */}
                <div className="p-3.5 sm:p-4 flex flex-col justify-start space-y-2.5 md:border-r md:border-slate-200">
                  <div className="h-4 w-4/5 bg-slate-200 rounded" />
                  <div className="h-5 w-28 bg-slate-100 rounded-md" />
                  <div className="h-3.5 w-32 bg-slate-200 rounded" />
                  <div className="pt-1 space-y-2">
                    <div className="h-3.5 w-full bg-slate-100 rounded" />
                    <div className="h-3.5 w-5/6 bg-slate-100 rounded" />
                    <div className="h-3.5 w-3/4 bg-slate-100 rounded" />
                  </div>
                </div>

                {/* Cột 2: Sức chứa */}
                <div className="p-3.5 sm:p-4 flex flex-col justify-start md:border-r md:border-slate-200">
                  <div className="h-4 w-16 bg-slate-200 rounded" />
                </div>

                {/* Cột 3: Giá phòng/đêm */}
                <div className="p-3.5 sm:p-4 flex flex-col justify-start space-y-2 md:border-r md:border-slate-200">
                  <div className="h-3.5 w-28 bg-slate-200 rounded" />
                  <div className="h-3.5 w-20 bg-slate-100 rounded" />
                  <div className="h-7 w-28 bg-slate-200 rounded mt-1" />
                </div>

                {/* Cột 4: Số phòng */}
                <div className="p-3.5 sm:p-4 flex flex-col items-start justify-start space-y-2 md:border-r md:border-slate-200">
                  <div className="h-9 w-14 bg-slate-200 rounded-lg" />
                  <div className="h-3.5 w-16 bg-slate-100 rounded" />
                </div>

                {/* Cột 5: Nút Đặt ngay */}
                <div className="p-3.5 sm:p-4 flex flex-col items-center justify-start">
                  <div className="h-9 w-28 bg-slate-200 rounded-full" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
