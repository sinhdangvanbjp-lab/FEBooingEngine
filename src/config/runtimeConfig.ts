/**
 * @file runtimeConfig.ts
 * @description Quản lý cấu hình runtime của Booking Engine tải từ /config.json khi khởi động.
 * Thứ tự ưu tiên: config.json -> giá trị mặc định an toàn. Không còn đọc biến môi trường .env.
 */

export interface RuntimeConfigFile {
  RECAPTCHA_SITE_KEY?: unknown;
  PMS_API_URL?: unknown;
  USE_PMS_API?: unknown;
}

export interface RuntimeConfig {
  RECAPTCHA_SITE_KEY: string;
  PMS_API_URL: string;
  USE_PMS_API: boolean;
}

const DEFAULT_RUNTIME_CONFIG: RuntimeConfig = {
  RECAPTCHA_SITE_KEY: "6LeIxAcTAAAAAJcZVRqyHh71UMIEGNQ_MXjiZKhI",
  PMS_API_URL: "/api/pms",
  USE_PMS_API: true,
};

function getNonEmptyString(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function parseBooleanConfig(value: unknown): boolean | null {
  if (typeof value === "boolean") {
    return value;
  }
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    if (normalized === "true") return true;
    if (normalized === "false") return false;
  }
  return null;
}

/**
 * Hợp nhất cấu hình từ config.json (ưu tiên) -> giá trị mặc định an toàn.
 */
export function resolveRuntimeConfig(
  rawConfig?: RuntimeConfigFile | null,
): RuntimeConfig {
  return {
    RECAPTCHA_SITE_KEY:
      getNonEmptyString(rawConfig?.RECAPTCHA_SITE_KEY) ??
      DEFAULT_RUNTIME_CONFIG.RECAPTCHA_SITE_KEY,
    PMS_API_URL:
      getNonEmptyString(rawConfig?.PMS_API_URL) ??
      DEFAULT_RUNTIME_CONFIG.PMS_API_URL,
    USE_PMS_API:
      parseBooleanConfig(rawConfig?.USE_PMS_API) ??
      DEFAULT_RUNTIME_CONFIG.USE_PMS_API,
  };
}

let cachedConfig: RuntimeConfig | null = null;

/**
 * Tải cấu hình runtime từ /config.json trước khi render ứng dụng.
 * Nếu fetch thất bại hoặc dữ liệu rỗng/lỗi định dạng sẽ dùng giá trị mặc định.
 */
export async function loadRuntimeConfig(
  configUrl: string = "/config.json",
): Promise<RuntimeConfig> {
  let rawJsonConfig: RuntimeConfigFile | null = null;

  try {
    if (typeof fetch === "function") {
      const response = await fetch(configUrl, {
        method: "GET",
        cache: "no-store",
        headers: {
          Accept: "application/json",
        },
      });

      if (response.ok) {
        const parsed = await response.json();
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
          rawJsonConfig = parsed as RuntimeConfigFile;
        } else {
          console.warn(
            "[runtimeConfig] Nội dung /config.json không phải JSON object hợp lệ, dùng giá trị mặc định.",
          );
        }
      } else {
        console.warn(
          `[runtimeConfig] Không thể tải ${configUrl} (HTTP ${response.status}), dùng giá trị mặc định.`,
        );
      }
    }
  } catch (error) {
    console.warn(
      `[runtimeConfig] Lỗi khi tải ${configUrl}, dùng giá trị mặc định:`,
      error,
    );
  }

  cachedConfig = resolveRuntimeConfig(rawJsonConfig);
  return cachedConfig;
}

/**
 * Trả về cấu hình runtime đã khởi tạo (dùng giá trị mặc định nếu gọi trước khi load).
 */
export function getConfig(): RuntimeConfig {
  if (!cachedConfig) {
    cachedConfig = resolveRuntimeConfig(null);
  }
  return cachedConfig;
}

export function resetRuntimeConfigForTesting(): void {
  cachedConfig = null;
}
