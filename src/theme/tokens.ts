/**
 * @file tokens.ts
 * @description Centralized Design Tokens for Booking Engine.
 * Quy chuẩn tập trung về Màu sắc, Typography, Spacing, Radius, Shadow, và Component Presets.
 */

export const colors = {
  // 1. Primary Palette (Màu thương hiệu & Hành động chính)
  primary: {
    DEFAULT: '#2563eb', // blue-600: Nút chính, giá phòng, icon active, link
    hover: '#1d4ed8',   // blue-700: Hover state
    active: '#1e40af',  // blue-800: Active / Pressed state
    light: '#eff6ff',   // blue-50: Nền icon, nền badge phụ
    lightHover: '#dbeafe', // blue-100: Hover trên nền nhạt
    disabled: '#93bbfb', // Màu xanh nhạt cho trạng thái disabled/chờ
    border: '#bfdbfe',  // blue-200: Viền nhẹ
  },

  // 2. Navy Palette (Màu tiêu đề khách sạn, nhấn mạnh cao cấp)
  navy: {
    DEFAULT: '#0c2f54', // Tiêu đề khách sạn, tên hạng phòng trong modal
    dark: '#083a5e',
    medium: '#2468df',  // Text cho badge tiện nghi, tab điều hướng
    light: '#eef5ff',   // Nền badge tiện nghi chuẩn
  },

  // 3. Neutral Palette (Nền & Văn bản theo chuẩn Slate)
  neutral: {
    text: {
      primary: '#0f172a',   // slate-900: Tiêu đề lớn, tên phòng, giá
      secondary: '#1e293b', // slate-800: Nhãn form (Label), header bảng
      body: '#334155',      // slate-700: Nội dung văn bản thường, sức chứa
      muted: '#64748b',     // slate-500: Chú thích nhỏ, ngày tháng phụ, placeholder
      subtle: '#94a3b8',    // slate-400: Icon mờ, đường kẻ mờ
    },
    bg: {
      canvas: '#f8fafc',    // slate-50: Nền tổng thể trang web
      surface: '#ffffff',   // white: Nền các khối Card, Modal, Input
      subtle: '#f1f5f9',    // slate-100: Nền skeleton, placeholder ảnh, hover
      elevated: '#ffffff',  // white: Card nổi
    },
    border: {
      subtle: '#f1f5f9',    // slate-100: Viền ngăn cách nhẹ bên trong card
      DEFAULT: '#e2e8f0',   // slate-200: Viền card chính, viền bảng
      strong: '#cbd5e1',    // slate-300: Viền ô nhập liệu input, checkbox
    },
  },

  // 4. Semantic Palette (Trạng thái nghiệp vụ)
  semantic: {
    success: {
      DEFAULT: '#059669', // emerald-600: Đã xác nhận, miễn phí hủy, checkmark
      bg: '#ecfdf5',      // emerald-50: Nền badge thành công
      border: '#a7f3d0',  // emerald-200
    },
    danger: {
      DEFAULT: '#e11d48', // rose-600 / red-500: Lỗi validation, cảnh báo phòng sắp hết
      bg: '#fff1f2',      // rose-50: Nền badge cảnh báo
      border: '#fecdd3',  // rose-200: Viền lỗi
      ring: 'rgba(254, 205, 211, 0.5)',
    },
    warning: {
      DEFAULT: '#d97706', // amber-600: Chờ thanh toán, đánh giá sao
      bg: '#fffbeb',      // amber-50
      border: '#fde68a',
    },
    info: {
      DEFAULT: '#0284c7', // sky-600: Lưu ý giờ nhận/trả phòng
      bg: '#f0f9ff',
      border: '#bae6fd',
    },
  },
} as const;

export const typography = {
  // Font Family
  fonts: {
    sans: 'font-sans', // System Sans (Inter / Segoe UI / Roboto)
    serif: 'font-serif', // Dành riêng cho tiêu đề Hero Banner sang trọng
    mono: 'font-mono', // Mã đặt phòng (BK_xxx), bộ đếm ảnh 1/5
  },

  // Text Sizes & Line Heights (Thống nhất theo chuẩn Tailwind, loại bỏ arbitrary sizes)
  sizes: {
    xs: 'text-xs leading-4',          // 12px / 16px: Chú thích, phụ chú, badge
    sm: 'text-sm leading-5',          // 14px / 20px: Nhãn form, văn bản bảng, button nhỏ
    base: 'text-base leading-6',      // 16px / 24px: Nút chính, nội dung mô tả, tổng tiền
    lg: 'text-lg leading-7',          // 18px / 28px: Tiêu đề card phụ, tiêu đề bước
    xl: 'text-xl leading-7',          // 20px / 28px: Tên hạng phòng
    '2xl': 'text-2xl leading-8',      // 24px / 32px: Giá tiền lớn, tiêu đề modal
    '3xl': 'text-3xl leading-9',      // 30px / 36px: Tiêu đề section chính
    '4xl': 'text-4xl leading-10',     // 36px / 40px: Tiêu đề Banner (Desktop)
  },

  // Font Weights
  weights: {
    normal: 'font-normal',   // 400: Đoạn văn bản dài
    medium: 'font-medium',   // 500: Label phụ, badge tiện ích
    semibold: 'font-semibold', // 600: Label chính, button, tab
    bold: 'font-bold',       // 700: Tiêu đề phòng, giá, tổng tiền
  },
} as const;

export const radius = {
  sm: 'rounded-md',    // 6px: Checkbox, badge nhỏ, select tháng
  md: 'rounded-lg',    // 8px: Ô input text, button phụ nhỏ, thumbnail ảnh
  lg: 'rounded-xl',    // 12px: Nút chính chuẩn, khung ảnh phụ, thẻ tiện ích
  xl: 'rounded-2xl',   // 16px: Thẻ Card phòng, Card thanh toán, Khung Modal
  '2xl': 'rounded-3xl', // 24px: Modal lớn trên desktop
  full: 'rounded-full', // Pill shape: Nút hành động nổi bật (Đặt ngay), tag pill
} as const;

export const shadows = {
  card: 'shadow-2xs',      // Bóng vi tế cho Card trắng trên nền xám nhẹ
  hover: 'shadow-sm',      // Hiệu ứng nhấc nhẹ khi hover
  dropdown: 'shadow-md',   // Popover lịch, dropdown số khách
  modal: 'shadow-2xl',     // Cửa sổ popup nổi trên backdrop
} as const;

export const spacing = {
  // Padding Card chuẩn
  card: 'p-4 sm:p-6',
  cardCompact: 'p-3.5 sm:p-4',
  
  // Khoảng cách section
  sectionGap: 'space-y-10 sm:space-y-12',
  formGap: 'space-y-5 sm:space-y-6',
} as const;

/**
 * REUSABLE COMPONENT PRESETS (Tailwind Classes Presets)
 * Giúp tái sử dụng trực tiếp các class CSS đồng bộ trong JSX.
 */
export const componentPresets = {
  // 1. BUTTONS
  button: {
    // Nút hành động chính (Primary Action)
    primary:
      'inline-flex items-center justify-center font-semibold text-white bg-[#2563eb] hover:bg-[#1d4ed8] active:bg-[#1e40af] transition-all duration-150 shadow-xs hover:shadow-md cursor-pointer disabled:bg-[#93bbfb] disabled:cursor-not-allowed',
    
    // Nút hành động dạng bo góc chuẩn (Khuyên dùng chuẩn hóa cho toàn hệ thống)
    primaryRounded:
      'inline-flex items-center justify-center font-semibold text-white bg-[#2563eb] hover:bg-[#1d4ed8] active:bg-[#1e40af] rounded-xl transition-all duration-150 shadow-xs hover:shadow-md cursor-pointer disabled:bg-[#93bbfb] disabled:cursor-not-allowed',

    // Nút dạng Pill (Đang dùng cho "Đặt ngay" và "Tiếp tục")
    primaryPill:
      'inline-flex items-center justify-center font-semibold text-white bg-[#2563eb] hover:bg-[#1d4ed8] active:bg-[#1e40af] rounded-full transition-all duration-150 shadow-xs hover:shadow-md cursor-pointer disabled:bg-[#93bbfb] disabled:cursor-not-allowed',

    // Nút phụ (Secondary / Outline)
    secondary:
      'inline-flex items-center justify-center font-semibold text-[#2563eb] bg-white border border-blue-500 hover:bg-blue-50 active:bg-blue-100 rounded-xl transition-all duration-150 cursor-pointer',

    // Nút viền xám nhẹ (Outlined Neutral)
    outlineNeutral:
      'inline-flex items-center justify-center font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 active:bg-slate-100 rounded-lg transition-all duration-150 cursor-pointer shadow-2xs',

    // Nút Ghost / Text (Xem thêm, chi tiết)
    ghost:
      'inline-flex items-center justify-center font-medium text-xs sm:text-sm text-[#2563eb] hover:text-[#1d4ed8] hover:underline cursor-pointer transition-colors',

    // Kích thước nút chuẩn
    size: {
      sm: 'px-4 py-2 text-xs',
      md: 'px-5 py-2.5 text-sm',
      lg: 'w-full py-3.5 px-6 text-base',
    },
  },

  // 2. FORM CONTROLS
  form: {
    // Nhãn trường nhập liệu
    label: 'block text-xs sm:text-sm font-semibold text-slate-800 mb-1.5',
    requiredStar: 'text-rose-500 font-bold ml-0.5',

    // Ô Input văn bản (Text, Email, Tel)
    input:
      'w-full px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 placeholder:text-slate-400 transition focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 disabled:bg-slate-100 disabled:text-slate-500',

    // Trạng thái Input khi lỗi
    inputError:
      'border-rose-400 focus:border-rose-500 focus:ring-rose-200 text-rose-900',

    // Text thông báo lỗi dưới input
    errorText: 'text-xs text-rose-500 font-medium mt-1',

    // Dropdown Select
    select:
      'px-3 py-2.5 rounded-lg border border-slate-300 bg-white text-sm font-semibold text-slate-800 transition focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 cursor-pointer',

    // Radio
    radio: 'w-4 h-4 text-blue-600 focus:ring-blue-500 cursor-pointer',

    // Checkbox
    checkbox: 'w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500 cursor-pointer',
  },

  // 3. CARDS & CONTAINERS
  card: {
    base: 'bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden',
    interactive:
      'bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden hover:shadow-sm transition-shadow',
  },

  // 4. BADGES & TAGS
  badge: {
    // Tiện nghi dạng Pill bo tròn
    amenityPill:
      'inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#edf5fc] text-[#0c5387] text-xs font-medium border border-blue-100/60',
    
    // Trạng thái Thành công (Đã thanh toán, Miễn phí hủy)
    success:
      'inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold',

    // Trạng thái Chờ xác nhận (Pending)
    pending:
      'inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-xs font-semibold',

    // Cảnh báo số phòng còn lại
    urgency:
      'inline-flex items-center gap-1 text-xs text-rose-600 font-medium',
  },

  // 5. MODALS
  modal: {
    backdrop:
      'fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 lg:p-6 animate-in fade-in duration-150',
    dialog:
      'bg-white rounded-2xl sm:rounded-3xl shadow-2xl border border-slate-100 overflow-hidden animate-in zoom-in-95 duration-150',
    header:
      'px-6 py-4 border-b border-slate-100 flex items-center justify-between',
    title:
      'font-bold text-xl sm:text-2xl text-[#0c2f54] tracking-tight',
    closeButton:
      'p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer',
  },
} as const;

/**
 * Áp dụng mã màu từ colors vào CSS custom properties của document root
 * Giúp cho mọi class Tailwind bg-primary, text-primary, border-primary tự động cập nhật ngay lập tức
 * mỗi khi người dùng thay đổi giá trị trong tokens.ts.
 */
export function applyTheme(themeColors = colors) {
  if (typeof document !== 'undefined') {
    const root = document.documentElement;
    root.style.setProperty('--primary-color', themeColors.primary.DEFAULT);
    root.style.setProperty('--primary-hover', themeColors.primary.hover || '#003e6b');
    root.style.setProperty('--primary-active', themeColors.primary.active || '#002f52');
    root.style.setProperty('--primary-light', themeColors.primary.light || '#eff6ff');
    root.style.setProperty('--primary-disabled', themeColors.primary.disabled || '#93bbfb');
  }
}
