/**
 * @file api.service.ts
 * @description Quản lý giao tiếp API tập trung cho Booking Engine.
 *
 * Kiến trúc Multi-tenant:
 * - Tự động đính kèm `X-Property-Id` và `X-Tenant-Slug` vào header mỗi request.
 * - Sau này Backend (.NET/PMS) tự ánh xạ Property ID / Slug sang API Key riêng của khách sạn.
 * - Tuyệt đối không lưu API Key bí mật trên Frontend.
 * - Base URL mặc định là '/api', có thể đổi bằng setBaseUrl(). Không đọc biến môi trường .env.
 */

export interface ApiRequestOptions extends RequestInit {
  params?: Record<string, string | number | boolean | undefined>;
}

export class ApiService {
  private static instance: ApiService;
  private baseUrl: string = "/api";
  private propertyId: string | null = null;
  private slug: string | null = null;

  private constructor() {}

  public static getInstance(): ApiService {
    if (!ApiService.instance) {
      ApiService.instance = new ApiService();
    }
    return ApiService.instance;
  }

  /**
   * Thiết lập Property ID và Slug của Tenant hiện tại.
   */
  public setPropertyId(propertyId: string | null, slug?: string): void {
    this.propertyId = propertyId;
    if (slug) {
      this.slug = slug;
    }
  }

  public getPropertyId(): string | null {
    return this.propertyId;
  }

  public getSlug(): string | null {
    return this.slug;
  }

  public setBaseUrl(url: string): void {
    this.baseUrl = url;
  }

  public getBaseUrl(): string {
    return this.baseUrl;
  }

  /**
   * Tạo headers chuẩn, bao gồm định danh tenant (Property ID).
   * Không lưu API Key trên Client; Backend sẽ dùng Property ID để lấy Private Key.
   */
  public getHeaders(
    customHeaders: Record<string, string> = {},
  ): Record<string, string> {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Accept: "application/json",
      ...customHeaders,
    };

    if (this.propertyId) {
      headers["X-Property-Id"] = this.propertyId;
    }

    if (this.slug) {
      headers["X-Tenant-Slug"] = this.slug;
    }

    return headers;
  }

  /**
   * Gửi HTTP Request với context của Tenant.
   */
  public async request<T = any>(
    endpoint: string,
    options: ApiRequestOptions = {},
  ): Promise<T> {
    const { params, headers, ...restOptions } = options;

    let url = endpoint.startsWith("http")
      ? endpoint
      : `${this.baseUrl}${endpoint.startsWith("/") ? "" : "/"}${endpoint}`;

    if (params) {
      const searchParams = new URLSearchParams();
      Object.entries(params).forEach(([key, val]) => {
        if (val !== undefined && val !== null) {
          searchParams.append(key, String(val));
        }
      });
      const qs = searchParams.toString();
      if (qs) {
        url += (url.includes("?") ? "&" : "?") + qs;
      }
    }

    const mergedHeaders = this.getHeaders(
      (headers as Record<string, string>) || {},
    );

    const response = await fetch(url, {
      ...restOptions,
      headers: mergedHeaders,
    });

    if (!response.ok) {
      const errorText = await response.text();
      let errorJson: any = null;
      try {
        errorJson = JSON.parse(errorText);
      } catch {
        // Ignored
      }
      const message =
        errorJson?.message || `HTTP ${response.status}: ${response.statusText}`;
      throw new Error(message);
    }

    return (await response.json()) as T;
  }

  public get<T = any>(
    endpoint: string,
    params?: Record<string, string | number | boolean | undefined>,
  ): Promise<T> {
    return this.request<T>(endpoint, { method: "GET", params });
  }

  public post<T = any>(endpoint: string, body?: any): Promise<T> {
    return this.request<T>(endpoint, {
      method: "POST",
      body: body ? JSON.stringify(body) : undefined,
    });
  }
}

export const apiService = ApiService.getInstance();
