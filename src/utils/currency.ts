/**
 * Tiện ích định dạng tiền tệ cho Booking Engine (mặc định VND theo Mockdata)
 */

export function formatCurrency(
  amount: number,
  currency: string = 'VND',
  lang: string = 'vi'
): string {
  if (currency === 'VND') {
    if (lang === 'en') {
      return `${new Intl.NumberFormat('en-US').format(amount)} VND`;
    }
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
      maximumFractionDigits: 0,
    }).format(amount);
  }

  return new Intl.NumberFormat(lang === 'vi' ? 'vi-VN' : 'en-US', {
    style: 'currency',
    currency,
  }).format(amount);
}
