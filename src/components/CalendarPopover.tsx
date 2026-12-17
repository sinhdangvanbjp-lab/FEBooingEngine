import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, ChevronDown } from 'lucide-react';

import { useLanguage } from '../i18n';

interface CalendarPopoverProps {
  selectedDate: string; // YYYY-MM-DD
  minDate?: string; // YYYY-MM-DD
  onSelectDate: (dateStr: string) => void;
  onClose: () => void;
  align?: 'left' | 'right';
}

const MONTH_NAMES_EN = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const MONTH_NAMES_VI = [
  'Tháng 1', 'Tháng 2', 'Tháng 3', 'Tháng 4', 'Tháng 5', 'Tháng 6',
  'Tháng 7', 'Tháng 8', 'Tháng 9', 'Tháng 10', 'Tháng 11', 'Tháng 12',
];

const WEEKDAY_NAMES_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const WEEKDAY_NAMES_VI = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

export const CalendarPopover: React.FC<CalendarPopoverProps> = ({
  selectedDate,
  minDate,
  onSelectDate,
  onClose,
  align = 'left',
}) => {
  const { language } = useLanguage();
  const MONTH_NAMES = language === 'en' ? MONTH_NAMES_EN : MONTH_NAMES_VI;
  const WEEKDAY_NAMES = language === 'en' ? WEEKDAY_NAMES_EN : WEEKDAY_NAMES_VI;
  // Phân tích selectedDate (YYYY-MM-DD)
  const parseDate = (dStr: string) => {
    if (!dStr) return new Date();
    const [y, m, d] = dStr.split('-').map(Number);
    if (!y || !m || !d) return new Date();
    return new Date(y, m - 1, d);
  };

  const initialDate = parseDate(selectedDate);
  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth()); // 0-11

  // Chuyển sang tháng trước
  const handlePrevMonth = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((prev) => prev - 1);
    } else {
      setViewMonth((prev) => prev - 1);
    }
  };

  // Chuyển sang tháng kế tiếp
  const handleNextMonth = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((prev) => prev + 1);
    } else {
      setViewMonth((prev) => prev + 1);
    }
  };

  // Thay đổi tháng qua dropdown select
  const handleMonthChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setViewMonth(Number(e.target.value));
  };

  // Thay đổi năm qua dropdown select (từ năm nay đến 5 năm sau)
  const currentYear = new Date().getFullYear();
  const yearOptions = Array.from({ length: 6 }, (_, i) => currentYear + i);

  // Tính toán các ngày trong lịch
  const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay(); // 0 = Sun
  const daysInCurrentMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const daysInPrevMonth = new Date(viewYear, viewMonth, 0).getDate();

  // Tạo mảng ngày
  const calendarCells = [];

  // 1. Ngày của tháng trước (faded)
  for (let i = firstDayOfWeek - 1; i >= 0; i--) {
    const day = daysInPrevMonth - i;
    calendarCells.push({
      day,
      isCurrentMonth: false,
      dateStr: '',
      isSelectable: false,
    });
  }

  // 2. Ngày của tháng hiện tại
  for (let day = 1; day <= daysInCurrentMonth; day++) {
    const mStr = String(viewMonth + 1).padStart(2, '0');
    const dStr = String(day).padStart(2, '0');
    const dateStr = `${viewYear}-${mStr}-${dStr}`;

    const isBeforeMin = minDate ? dateStr < minDate : false;
    const isSelectable = !isBeforeMin;
    const isSelected = selectedDate === dateStr;

    calendarCells.push({
      day,
      isCurrentMonth: true,
      dateStr,
      isSelectable,
      isSelected,
    });
  }

  // 3. Ngày của tháng kế tiếp (faded) để lấp đầy hàng
  const totalSlots = Math.ceil(calendarCells.length / 7) * 7;
  const remainingDays = totalSlots - calendarCells.length;
  for (let day = 1; day <= remainingDays; day++) {
    calendarCells.push({
      day,
      isCurrentMonth: false,
      dateStr: '',
      isSelectable: false,
    });
  }

  return (
    <div
      className={`absolute ${
        align === 'right' ? 'right-0' : 'left-0'
      } top-full mt-2 w-[285px] sm:w-[295px] bg-white rounded-2xl shadow-2xl border border-slate-200/90 p-4 z-50 animate-in fade-in select-none`}
      onClick={(e) => e.stopPropagation()}
    >
      {/* Mũi tên nhỏ chỉ lên trên theo đúng mẫu image_5f2bab53.png */}
      <div
        className={`absolute -top-1.5 ${
          align === 'right' ? 'right-8' : 'left-8'
        } w-3.5 h-3.5 bg-white rotate-45 border-t border-l border-slate-200/90 pointer-events-none`}
      />

      {/* Header: Tháng Dropdown, Năm và Nút Điều Hướng */}
      <div className="flex items-center justify-between pb-3 pt-1">
        <button
          type="button"
          onClick={handlePrevMonth}
          className="p-1 rounded-full text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition cursor-pointer"
          title="Tháng trước"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-1.5 font-semibold text-slate-800 text-sm">
          {/* Dropdown chọn Tháng */}
          <div className="relative inline-flex items-center cursor-pointer">
            <select
              value={viewMonth}
              onChange={handleMonthChange}
              className="appearance-none bg-transparent hover:bg-slate-100/80 pr-5 pl-1.5 py-0.5 rounded font-bold text-slate-900 cursor-pointer text-sm focus:outline-none"
            >
              {MONTH_NAMES.map((mName, idx) => (
                <option key={mName} value={idx}>
                  {mName}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-slate-600 absolute right-1 pointer-events-none" />
          </div>

          {/* Chọn Năm */}
          <select
            value={viewYear}
            onChange={(e) => setViewYear(Number(e.target.value))}
            className="appearance-none bg-transparent hover:bg-slate-100/80 px-1.5 py-0.5 rounded font-bold text-slate-900 cursor-pointer text-sm focus:outline-none"
          >
            {yearOptions.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={handleNextMonth}
          className="p-1 rounded-full text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition cursor-pointer"
          title="Tháng tiếp theo"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Hàng Tiêu Đề Thứ Trong Tuần: Sun Mon Tue Wed Thu Fri Sat */}
      <div className="grid grid-cols-7 text-center text-[11px] sm:text-xs font-semibold text-slate-500 mb-1.5">
        {WEEKDAY_NAMES.map((name) => (
          <div key={name} className="py-1">
            {name}
          </div>
        ))}
      </div>

      {/* Lưới Ngày trong tháng */}
      <div className="grid grid-cols-7 gap-y-1 text-center text-xs">
        {calendarCells.map((cell, idx) => {
          if (!cell.isCurrentMonth) {
            return (
              <div
                key={`empty-${idx}`}
                className="w-8 h-8 mx-auto flex items-center justify-center text-slate-300 text-xs select-none"
              >
                {cell.day}
              </div>
            );
          }

          if (cell.isSelected) {
            return (
              <div key={cell.dateStr} className="w-8 h-8 mx-auto flex items-center justify-center">
                <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-primary text-white font-bold flex items-center justify-center shadow-xs cursor-pointer">
                  {cell.day}
                </div>
              </div>
            );
          }

          if (!cell.isSelectable) {
            return (
              <div
                key={cell.dateStr}
                className="w-8 h-8 mx-auto flex items-center justify-center text-slate-300 opacity-40 cursor-not-allowed select-none"
              >
                {cell.day}
              </div>
            );
          }

          return (
            <div key={cell.dateStr} className="w-8 h-8 mx-auto flex items-center justify-center">
              <button
                type="button"
                onClick={() => {
                  onSelectDate(cell.dateStr);
                  onClose();
                }}
                className="w-7 h-7 sm:w-8 sm:h-8 rounded-full text-slate-700 hover:bg-blue-50 hover:text-primary font-medium flex items-center justify-center transition cursor-pointer"
              >
                {cell.day}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
