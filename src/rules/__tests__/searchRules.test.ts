/**
 * Unit test cho việc đọc & parse URL query parameters cho SearchBar (Google Hotel deep-link).
 * Chạy: npx tsx src/rules/__tests__/searchRules.test.ts
 */

import { getDefaultSearchCriteria, getSearchCriteriaFromUrl } from '../searchRules';
import { formatDateDMY } from '../../utils/date';

let passed = 0;
let failed = 0;

function assertEqual<T>(actual: T, expected: T, message: string) {
  if (actual === expected) {
    console.log(`  ✅ PASS: ${message}`);
    passed++;
  } else {
    console.error(`  ❌ FAIL: ${message} (expected: ${String(expected)}, actual: ${String(actual)})`);
    failed++;
  }
}

console.log('🧪 Bắt đầu kiểm thử getSearchCriteriaFromUrl (Google Hotel URL params)...');

// Test 1: URL mẫu từ Google Hotel
const exampleQuery = '?checkin=2026-11-23&checkout=2026-11-24&adults=2&children=0&rooms=1';
const parsedExample = getSearchCriteriaFromUrl(exampleQuery);

assertEqual(parsedExample.checkInDate, '2026-11-23', 'checkInDate lấy đúng 2026-11-23 từ URL');
assertEqual(parsedExample.checkOutDate, '2026-11-24', 'checkOutDate lấy đúng 2026-11-24 từ URL');
assertEqual(formatDateDMY(parsedExample.checkInDate), '23/11/2026', 'Hiển thị ngày nhận phòng 23/11/2026');
assertEqual(formatDateDMY(parsedExample.checkOutDate), '24/11/2026', 'Hiển thị ngày trả phòng 24/11/2026');
assertEqual(parsedExample.adults, 2, 'adults lấy đúng 2');
assertEqual(parsedExample.children, 0, 'children lấy đúng 0');
assertEqual(parsedExample.rooms, 1, 'rooms lấy đúng 1');

// Test 2: URL không có query parameters -> giữ nguyên ngày mặc định hiện tại + 1
const defaults = getDefaultSearchCriteria();
const parsedEmpty = getSearchCriteriaFromUrl('');
assertEqual(parsedEmpty.checkInDate, defaults.checkInDate, 'Không có query param -> giữ checkInDate mặc định');
assertEqual(parsedEmpty.checkOutDate, defaults.checkOutDate, 'Không có query param -> giữ checkOutDate mặc định (+1)');
assertEqual(parsedEmpty.adults, defaults.adults, 'Không có query param -> giữ adults mặc định');
assertEqual(parsedEmpty.children, defaults.children, 'Không có query param -> giữ children mặc định');
assertEqual(parsedEmpty.rooms, defaults.rooms, 'Không có query param -> giữ rooms mặc định');

// Test 3: Giá trị children > 0 và nhiều phòng
const familyQuery = '?checkin=2026-12-10&checkout=2026-12-15&adults=4&children=3&rooms=2';
const parsedFamily = getSearchCriteriaFromUrl(familyQuery);
assertEqual(parsedFamily.checkInDate, '2026-12-10', 'Family checkInDate = 2026-12-10');
assertEqual(parsedFamily.checkOutDate, '2026-12-15', 'Family checkOutDate = 2026-12-15');
assertEqual(parsedFamily.adults, 4, 'Family adults = 4');
assertEqual(parsedFamily.children, 3, 'Family children = 3');
assertEqual(parsedFamily.rooms, 2, 'Family rooms = 2');

// Test 4: Chỉ truyền checkin -> checkout tự cộng 1 ngày; params không hợp lệ fallback an toàn
const partialQuery = '?checkin=2026-12-31&adults=0&children=-1&rooms=abc';
const parsedPartial = getSearchCriteriaFromUrl(partialQuery);
assertEqual(parsedPartial.checkInDate, '2026-12-31', 'Partial checkin = 2026-12-31');
assertEqual(parsedPartial.checkOutDate, '2027-01-01', 'Partial checkout tự động sang 2027-01-01');
assertEqual(parsedPartial.adults, defaults.adults, 'adults=0 fallback về mặc định');
assertEqual(parsedPartial.children, defaults.children, 'children=-1 fallback về mặc định');
assertEqual(parsedPartial.rooms, defaults.rooms, 'rooms=abc fallback về mặc định');

// Test 5: Ngày không hợp lệ (ví dụ 30/02) không bị parse nhầm
const invalidDateQuery = '?checkin=2026-02-30&checkout=2026-03-02&adults=1&children=0&rooms=1';
const parsedInvalidDate = getSearchCriteriaFromUrl(invalidDateQuery);
assertEqual(parsedInvalidDate.checkInDate, defaults.checkInDate, 'Ngày không tồn tại 2026-02-30 fallback về mặc định');
assertEqual(parsedInvalidDate.adults, 1, 'adults=1 vẫn giữ đúng khi date fallback');

// Test 6: Hash query string (#/elysian?checkin=...)
const hashQuery = '#/elysian?checkin=2026-11-23&checkout=2026-11-24&adults=2&children=0&rooms=1';
const parsedHash = getSearchCriteriaFromUrl(hashQuery);
assertEqual(parsedHash.checkInDate, '2026-11-23', 'Hỗ trợ query param trong hash URL');
assertEqual(parsedHash.checkOutDate, '2026-11-24', 'Hỗ trợ checkout trong hash URL');

console.log(`\n🎉 Hoàn thành kiểm thử: ${passed}/${passed + failed} tests passed!`);
if (failed > 0) {
  process.exit(1);
}
