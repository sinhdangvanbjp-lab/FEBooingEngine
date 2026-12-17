/**
 * @file tenant.service.ts
 * @description Quản lý nhận diện Tenant (Khách sạn) theo cấu hình multi-tenant từ URL
 * và file cấu hình src/config/tenants.json (JSON array).
 * Không hardcode propertyId hay fallback về tenant mặc định.
 */

export interface TenantConfig {
  slug: string;
  propertyId: string;
  name: string;
  enabled: boolean;
  paymentConfig?: any;
}

export type TenantResolutionStatus = "ok" | "not_found" | "disabled";

export interface TenantResolutionResult {
  status: TenantResolutionStatus;
  slug: string;
  tenant: TenantConfig | null;
}

export class TenantService {
  private static instance: TenantService;
  private currentTenant: TenantConfig | null = null;
  private tenantsCache: TenantConfig[] | null = null;
  private source: unknown = null;

  private constructor() {}

  public static getInstance(): TenantService {
    if (!TenantService.instance) {
      TenantService.instance = new TenantService();
    }
    return TenantService.instance;
  }

  /**
   * Thay nguồn dữ liệu tenant (dùng khi viết test). Mặc định là src/config/tenants.json.
   */
  public setTenantsSource(source: unknown): void {
    this.source = source;
    this.clearCache();
  }

  public clearCache(): void {
    this.tenantsCache = null;
  }

  /**
   * Đọc và chuẩn hóa danh sách tenant từ file tenants.json.
   */
  public async getAllTenants(): Promise<TenantConfig[]> {
    if (this.tenantsCache) {
      return this.tenantsCache;
    }

    let data = this.source as any;

    if (!data) {
      try {
        const res = await fetch(`${import.meta.env.BASE_URL}tenants.json`, {
          cache: "no-store",
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        data = await res.json();
      } catch (error) {
        console.error("[TenantService] Không tải được tenants.json:", error);
        return [];
      }
    }
    const rawList = Array.isArray(data)
      ? data
      : Array.isArray(data?.tenants)
        ? data.tenants
        : null;

    if (!rawList) {
      console.error("[TenantService] tenants.json phải là một JSON array.");
      this.tenantsCache = [];
      return this.tenantsCache;
    }

    const parsedTenants: TenantConfig[] = rawList
      .filter((item: any) => item && typeof item === "object")
      .map(
        (item: any): TenantConfig => ({
          slug: String(item.slug ?? "")
            .trim()
            .toLowerCase(),
          propertyId: String(item.propertyId ?? "").trim(),
          name: String(item.name ?? "").trim(),
          enabled: item.enabled === true,
          ...(item.paymentConfig ? { paymentConfig: item.paymentConfig } : {}),
        }),
      )
      .filter((item: TenantConfig) => item.slug.length > 0);

    this.tenantsCache = parsedTenants;
    return parsedTenants;
  }

  /**
   * Tự động trích xuất slug từ URL hiện tại.
   * Ví dụ:
   * - /eraapart/ -> "eraapart"
   * - /eraapart  -> "eraapart"
   * - Hỗ trợ query param ?hotel=... / ?slug=... hoặc hash #/... trong preview.
   */
  public extractSlugFromUrl(): string {
    if (typeof window === "undefined") return "";

    // 1. Ưu tiên kiểm tra URL pathname
    const pathname = window.location.pathname.replace(/^\/+|\/+$/g, "");
    if (pathname) {
      const segments = pathname.split("/");
      const firstSegment = segments[0]?.trim().toLowerCase();
      if (firstSegment && !firstSegment.includes(".")) {
        return firstSegment;
      }
    }

    // 2. Dự phòng: Kiểm tra Query param ?hotel=... hoặc ?slug=...
    const searchParams = new URLSearchParams(window.location.search);
    const querySlug = searchParams.get("hotel") || searchParams.get("slug");
    if (querySlug) {
      return querySlug.trim().toLowerCase();
    }

    // 3. Dự phòng: Kiểm tra Hash routing #/... hoặc #...
    if (window.location.hash) {
      const cleanHash = window.location.hash.replace(/^#\/?/, "").split("/")[0];
      if (cleanHash && !cleanHash.includes("=")) {
        return cleanHash.trim().toLowerCase();
      }
    }

    return "";
  }

  /**
   * Đối chiếu slug với danh sách tenants trong tenants.json.
   * Phân biệt rõ:
   * - 'not_found': không có slug hoặc slug không tồn tại trong tenants.json
   * - 'disabled': tìm thấy slug nhưng enabled !== true hoặc thiếu propertyId hợp lệ
   * - 'ok': tìm thấy slug, enabled === true và có propertyId hợp lệ
   */
  public async resolveTenantResult(
    slug: string,
  ): Promise<TenantResolutionResult> {
    const normalizedSlug = (slug || "").trim().toLowerCase();
    if (!normalizedSlug) {
      return {
        status: "not_found",
        slug: "",
        tenant: null,
      };
    }

    const tenants = await this.getAllTenants();
    const matched = tenants.find(
      (t) => t.slug.toLowerCase() === normalizedSlug,
    );

    if (!matched) {
      return {
        status: "not_found",
        slug: normalizedSlug,
        tenant: null,
      };
    }

    const parsedPropertyId = Number.parseInt(matched.propertyId, 10);
    const hasValidPropertyId =
      Boolean(matched.propertyId) &&
      !Number.isNaN(parsedPropertyId) &&
      parsedPropertyId > 0;

    if (matched.enabled !== true || !hasValidPropertyId) {
      return {
        status: "disabled",
        slug: normalizedSlug,
        tenant: matched,
      };
    }

    return {
      status: "ok",
      slug: normalizedSlug,
      tenant: matched,
    };
  }

  /**
   * Đối chiếu slug và trả về TenantConfig nếu hợp lệ và đang kích hoạt, ngược lại trả về null.
   */
  public async resolveTenantBySlug(slug: string): Promise<TenantConfig | null> {
    const result = await this.resolveTenantResult(slug);
    return result.status === "ok" ? result.tenant : null;
  }

  /**
   * Nhận diện và khởi tạo tenant hiện tại dựa trên URL hiện hành.
   */
  public async resolveCurrentTenant(): Promise<TenantConfig | null> {
    const slug = this.extractSlugFromUrl();
    const tenant = await this.resolveTenantBySlug(slug);
    this.currentTenant = tenant;
    return tenant;
  }

  public getCurrentTenant(): TenantConfig | null {
    return this.currentTenant;
  }

  public setCurrentTenant(tenant: TenantConfig | null): void {
    this.currentTenant = tenant;
  }
}

export const tenantService = TenantService.getInstance();
