/**
 * Unit test cho Runtime Config (/config.json + fallback .env + giá trị mặc định an toàn).
 * Chạy: npx tsx src/config/__tests__/runtimeConfig.test.ts
 */

import {
  getConfig,
  loadRuntimeConfig,
  resetRuntimeConfigForTesting,
  resolveRuntimeConfig,
} from '../runtimeConfig';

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

async function runTests() {
  console.log('🧪 Bắt đầu kiểm thử Runtime Config (runtimeConfig.ts)...');

  // Test 1: config.json hợp lệ ưu tiên hơn .env
  const t1 = resolveRuntimeConfig(
    {
      RECAPTCHA_SITE_KEY: 'prod-site-key-123',
      PMS_API_URL: 'https://be2026.bluejaypms.com/api',
      USE_PMS_API: 'false',
    },
    {
      RECAPTCHA_SITE_KEY: 'env-key',
      PMS_API_URL: '/api/pms',
      USE_PMS_API: 'true',
    }
  );
  assertEqual(t1.RECAPTCHA_SITE_KEY, 'prod-site-key-123', 'Ưu tiên RECAPTCHA_SITE_KEY từ config.json');
  assertEqual(t1.PMS_API_URL, 'https://be2026.bluejaypms.com/api', 'Ưu tiên PMS_API_URL từ config.json');
  assertEqual(t1.USE_PMS_API, false, 'Chuẩn hóa USE_PMS_API="false" thành boolean false');

  // Test 2: config.json để rỗng -> fallback về .env
  const t2 = resolveRuntimeConfig(
    {
      RECAPTCHA_SITE_KEY: '',
      PMS_API_URL: '   ',
      USE_PMS_API: '',
    },
    {
      RECAPTCHA_SITE_KEY: 'env-recaptcha-key',
      PMS_API_URL: '/api/pms',
      USE_PMS_API: 'true',
    }
  );
  assertEqual(t2.RECAPTCHA_SITE_KEY, 'env-recaptcha-key', 'config.json rỗng -> fallback VITE_RECAPTCHA_SITE_KEY');
  assertEqual(t2.PMS_API_URL, '/api/pms', 'config.json trắng -> fallback VITE_PMS_API_URL');
  assertEqual(t2.USE_PMS_API, true, 'config.json USE_PMS_API rỗng -> fallback VITE_USE_PMS_API="true"');

  // Test 3: Hỗ trợ boolean & string hoa/thường cho USE_PMS_API
  const t3a = resolveRuntimeConfig({ USE_PMS_API: true }, { USE_PMS_API: 'false' });
  assertEqual(t3a.USE_PMS_API, true, 'USE_PMS_API boolean true giữ nguyên true');

  const t3b = resolveRuntimeConfig({ USE_PMS_API: ' FALSE ' }, { USE_PMS_API: 'true' });
  assertEqual(t3b.USE_PMS_API, false, 'USE_PMS_API=" FALSE " chuẩn hóa thành false');

  const t3c = resolveRuntimeConfig({ USE_PMS_API: 'True' }, { USE_PMS_API: 'false' });
  assertEqual(t3c.USE_PMS_API, true, 'USE_PMS_API="True" chuẩn hóa thành true');

  // Test 4: Cả config.json và .env đều trống -> dùng mặc định an toàn
  const t4 = resolveRuntimeConfig({}, {});
  assertEqual(
    t4.RECAPTCHA_SITE_KEY,
    '6LeIxAcTAAAAAJcZVRqyHh71UMIEGNQ_MXjiZKhI',
    'Thiếu cả 2 nguồn -> mặc định an toàn RECAPTCHA_SITE_KEY'
  );
  assertEqual(t4.PMS_API_URL, '/api/pms', 'Thiếu cả 2 nguồn -> mặc định an toàn PMS_API_URL=/api/pms');
  assertEqual(t4.USE_PMS_API, true, 'Thiếu cả 2 nguồn -> mặc định an toàn USE_PMS_API=true');

  // Test 5: loadRuntimeConfig() khi fetch thành công với giá trị server mới
  const originalFetch = globalThis.fetch;
  const originalEnv = { ...process.env };
  try {
    process.env.VITE_RECAPTCHA_SITE_KEY = 'env-key-fallback';
    process.env.VITE_PMS_API_URL = '/api/env-pms';
    process.env.VITE_USE_PMS_API = 'true';

    resetRuntimeConfigForTesting();
    globalThis.fetch = async () =>
      new Response(
        JSON.stringify({
          RECAPTCHA_SITE_KEY: 'runtime-server-key',
          PMS_API_URL: 'https://staging.bluejaypms.com/api',
          USE_PMS_API: 'true',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );

    await loadRuntimeConfig('/config.json');
    const cfgLoaded = getConfig();
    assertEqual(cfgLoaded.RECAPTCHA_SITE_KEY, 'runtime-server-key', 'loadRuntimeConfig cập nhật RECAPTCHA_SITE_KEY từ server');
    assertEqual(cfgLoaded.PMS_API_URL, 'https://staging.bluejaypms.com/api', 'loadRuntimeConfig cập nhật PMS_API_URL từ server');
    assertEqual(cfgLoaded.USE_PMS_API, true, 'loadRuntimeConfig cập nhật USE_PMS_API từ server');

    // Test 6: Khi fetch thất bại (network error) -> không throw, fallback .env
    resetRuntimeConfigForTesting();
    globalThis.fetch = async () => {
      throw new Error('Network unreachable');
    };
    await loadRuntimeConfig('/config.json');
    const cfgNetworkErr = getConfig();
    assertEqual(cfgNetworkErr.RECAPTCHA_SITE_KEY, 'env-key-fallback', 'Fetch lỗi mạng -> fallback .env RECAPTCHA_SITE_KEY');
    assertEqual(cfgNetworkErr.PMS_API_URL, '/api/env-pms', 'Fetch lỗi mạng -> fallback .env PMS_API_URL');
    assertEqual(cfgNetworkErr.USE_PMS_API, true, 'Fetch lỗi mạng -> fallback .env USE_PMS_API');

    // Test 7: Khi /config.json trả về HTTP 404 hoặc JSON lỗi -> không throw, fallback .env
    resetRuntimeConfigForTesting();
    globalThis.fetch = async () => new Response('<html>404</html>', { status: 404 });
    await loadRuntimeConfig('/config.json');
    const cfg404 = getConfig();
    assertEqual(cfg404.RECAPTCHA_SITE_KEY, 'env-key-fallback', 'Fetch 404 -> fallback .env');
    assertEqual(cfg404.PMS_API_URL, '/api/env-pms', 'Fetch 404 -> fallback .env PMS_API_URL');
  } finally {
    globalThis.fetch = originalFetch;
    process.env = originalEnv;
    resetRuntimeConfigForTesting();
  }

  console.log(`\n🎉 Hoàn thành kiểm thử: ${passed}/${passed + failed} tests passed!`);
  if (failed > 0) {
    process.exit(1);
  }
}

runTests();
