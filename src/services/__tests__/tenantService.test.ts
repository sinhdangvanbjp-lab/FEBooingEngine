/**
 * @file tenantService.test.ts
 * @description Unit tests kiểm thử cơ chế nhận diện Multi-tenant từ biến môi trường VITE_TENANTS và ApiService
 */

import { tenantService } from '../tenant.service';
import { apiService } from '../api.service';

async function runTests() {
  console.log('🧪 Bắt đầu kiểm thử Multi-Tenant (VITE_TENANTS) & ApiService...\n');
  let passed = 0;
  let total = 0;

  function assert(condition: boolean, testName: string) {
    total++;
    if (condition) {
      console.log(`  ✅ PASS: ${testName}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${testName}`);
      process.exitCode = 1;
    }
  }

  // Cấu hình VITE_TENANTS mẫu trong ENV
  process.env.VITE_TENANTS = JSON.stringify([
    { slug: 'eraapart', propertyId: '5954', name: 'ERA APARTMENT', enabled: true },
    { slug: 'hotela', propertyId: '5636', name: 'Era Apartment', enabled: true },
    { slug: 'hotelb', propertyId: '5955', name: 'Hotel B', enabled: false },
  ]);
  tenantService.clearCache();

  // Test 1: Đọc danh sách tenants từ VITE_TENANTS
  const tenants = await tenantService.getAllTenants();
  assert(Array.isArray(tenants) && tenants.length === 3, 'Đọc được 3 tenants từ VITE_TENANTS');

  // Test 2: Nhận diện slug "eraapart" (enabled: true)
  const resEra = await tenantService.resolveTenantResult('eraapart');
  assert(
    resEra.status === 'ok' &&
      resEra.tenant !== null &&
      resEra.tenant.slug === 'eraapart' &&
      resEra.tenant.propertyId === '5954' &&
      resEra.tenant.enabled === true,
    'Slug eraapart được nhận diện chính xác (propertyId 5954, enabled: true)'
  );

  // Test 3: Nhận diện không phân biệt hoa thường ("EraApart")
  const resCase = await tenantService.resolveTenantResult('EraApart');
  assert(
    resCase.status === 'ok' && resCase.tenant?.propertyId === '5954',
    'Nhận diện slug không phân biệt hoa thường'
  );

  // Test 4: Tenant disabled (enabled: false) -> status = 'disabled', resolveTenantBySlug = null
  const resDisabled = await tenantService.resolveTenantResult('hotelb');
  const disabledBySlug = await tenantService.resolveTenantBySlug('hotelb');
  assert(
    resDisabled.status === 'disabled' &&
      resDisabled.tenant?.slug === 'hotelb' &&
      disabledBySlug === null,
    'Tenant bị tắt (enabled: false) trả về status disabled và không cho phép truy cập'
  );

  // Test 5: Slug không tồn tại ("hotelc") -> status = 'not_found'
  const resNotFound = await tenantService.resolveTenantResult('hotelc');
  assert(
    resNotFound.status === 'not_found' && resNotFound.tenant === null,
    'Slug không tồn tại (hotelc) trả về status not_found'
  );

  // Test 6: Slug rỗng ("") -> status = 'not_found' (không fallback về tenant mặc định)
  const resEmpty = await tenantService.resolveTenantResult('');
  assert(
    resEmpty.status === 'not_found' && resEmpty.tenant === null,
    'Slug rỗng trả về not_found, không dùng tenant hay propertyId mặc định'
  );

  // Test 7: Không hardcode alias "elysian" nếu không khai báo trong VITE_TENANTS
  const resUnconfigured = await tenantService.resolveTenantResult('elysian');
  assert(
    resUnconfigured.status === 'not_found' && resUnconfigured.tenant === null,
    'Không tự động map alias cứng khi không có trong VITE_TENANTS'
  );

  // Test 8: Khi VITE_TENANTS không hợp lệ -> trả về mảng rỗng an toàn
  process.env.VITE_TENANTS = 'INVALID_JSON';
  tenantService.clearCache();
  const invalidTenants = await tenantService.getAllTenants();
  assert(Array.isArray(invalidTenants) && invalidTenants.length === 0, 'Xử lý an toàn khi VITE_TENANTS lỗi JSON');

  // Test 9: ApiService quản lý header X-Property-Id và X-Tenant-Slug
  apiService.setPropertyId('5954', 'eraapart');
  const headers = apiService.getHeaders();
  assert(
    headers['X-Property-Id'] === '5954' &&
      headers['X-Tenant-Slug'] === 'eraapart' &&
      headers['Content-Type'] === 'application/json',
    'ApiService tự động inject header X-Property-Id và X-Tenant-Slug'
  );

  // Test 10: ApiService không chứa API Key thật trên Client
  assert(!('X-Api-Key' in headers) && !('Authorization' in headers), 'ApiService không lưu trữ hay làm lộ API Key trên Client');

  console.log(`\n🎉 Hoàn thành kiểm thử: ${passed}/${total} tests passed!`);
}

runTests().catch((err) => {
  console.error('Unhandled error during test run:', err);
  process.exitCode = 1;
});
