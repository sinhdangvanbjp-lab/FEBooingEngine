/**
 * VietQRService - Dịch vụ tạo và quản lý mã QR thanh toán theo chuẩn VietQR.
 * Đảm bảo:
 * 1. Độc lập hoàn toàn với tầng giao diện (UI) để dễ dàng tích hợp hoặc thay thế API .NET sau này.
 * 2. Đọc thông tin ngân hàng theo từng Tenant từ file src/config/tenant-payments.json (JSON array) mà không hardcode.
 * 3. Không trộn dữ liệu hoặc fallback sang tài khoản của khách sạn khác.
 * 4. Đồng bộ 100% giữa thông tin hiển thị trên giao diện và dữ liệu mã hóa trong QR Code.
 */

import { tenantService, TenantConfig } from "./tenant.service";

export interface VietQrBankInfo {
  bankCode?: string;
  bankBin: string;
  bankName: string;
  accountNumber: string;
  accountName: string;
}

export interface VietQrConfig {
  template?: string;
  currency?: string;
  includeAmount?: boolean;
  includeTransferContent?: boolean;
  transferContentPrefix?: string;
  transferContentField?: string;
}

export interface TenantPaymentConfigItem {
  slug?: string;
  propertyId?: string;
  paymentMethods?: {
    bankTransfer?: {
      enabled?: boolean;
      provider?: string;
      qrType?: string;
      bank?: VietQrBankInfo;
      qrConfig?: VietQrConfig;
    };
  };
  bankTransfer?: {
    enabled?: boolean;
    bank?: VietQrBankInfo;
    qrConfig?: VietQrConfig;
  };
}

export interface VietQrGenerateRequest {
  bookingCode: string;
  totalAmount: number;
  paymentConfig?: any; // Cho phép truyền cấu hình tùy biến khi kiểm thử hoặc chuyển giao API
  tenant?: TenantConfig;
}

export interface VietQrGenerateResult {
  isValid: boolean;
  errorMessage?: string;
  qrUrl?: string;
  displayInfo?: {
    bankName: string;
    bankBin: string;
    bankCode?: string;
    accountNumber: string;
    accountName: string;
    transferContent: string;
    totalAmount: number;
    currency: string;
    template: string;
  };
}

export interface IVietQrService {
  generateQr(request: VietQrGenerateRequest): VietQrGenerateResult;
  getBankConfig(
    customConfig?: any,
    tenant?: TenantConfig,
  ): {
    bank?: VietQrBankInfo;
    qrConfig?: VietQrConfig;
    enabled: boolean;
  } | null;
}

export class VietQrService implements IVietQrService {
  private paymentsCache: TenantPaymentConfigItem[] | null = null;

  /**
   * @param source Dữ liệu cấu hình thanh toán. Mặc định đọc từ src/config/tenant-payments.json.
   *               Có thể truyền dữ liệu khác khi viết test.
   */
  constructor(private source: unknown = null) {}

  public async load(): Promise<void> {
    if (this.source) return;

    try {
      const res = await fetch(
        `${import.meta.env.BASE_URL}tenant-payments.json`,
        { cache: "no-store" },
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      this.source = await res.json();
      this.clearCache();
    } catch (error) {
      console.error(
        "[VietQrService] Không tải được tenant-payments.json:",
        error,
      );
    }
  }

  public clearCache(): void {
    this.paymentsCache = null;
  }

  public getAllTenantPaymentConfigs(): TenantPaymentConfigItem[] {
    if (this.paymentsCache) {
      return this.paymentsCache;
    }
    if (!this.source) return [];
    const data = this.source as any;
    const list = Array.isArray(data)
      ? data
      : Array.isArray(data?.payments)
        ? data.payments
        : null;

    if (!list) {
      console.error(
        "[VietQrService] tenant-payments.json phải là một JSON array.",
      );
      this.paymentsCache = [];
      return [];
    }

    const items: TenantPaymentConfigItem[] = list.filter(
      (item: any): item is TenantPaymentConfigItem =>
        Boolean(item && typeof item === "object"),
    );
    this.paymentsCache = items;
    return items;
  }

  private findTenantPaymentConfig(
    tenant?: TenantConfig | null,
  ): TenantPaymentConfigItem | null {
    if (!tenant) return null;

    const configs = this.getAllTenantPaymentConfigs();
    if (configs.length === 0) return null;

    const tenantPropId = String(tenant.propertyId || "").trim();
    const tenantSlug = String(tenant.slug || "")
      .trim()
      .toLowerCase();

    const matched = configs.find((item) => {
      const itemPropId = item.propertyId ? String(item.propertyId).trim() : "";
      const itemSlug = item.slug ? String(item.slug).trim().toLowerCase() : "";

      if (itemPropId && itemSlug) {
        return itemPropId === tenantPropId && itemSlug === tenantSlug;
      }
      if (itemPropId) {
        return itemPropId === tenantPropId;
      }
      if (itemSlug) {
        return itemSlug === tenantSlug;
      }
      return false;
    });

    return matched || null;
  }

  /**
   * Trích xuất thông tin cấu hình chuyển khoản theo Tenant hiện tại từ tenant-payments.json
   */
  getBankConfig(
    customConfig?: any,
    tenant?: TenantConfig,
  ): {
    bank?: VietQrBankInfo;
    qrConfig?: VietQrConfig;
    enabled: boolean;
  } | null {
    const activeTenant = tenant ?? tenantService.getCurrentTenant();
    const fileTenantConfig = this.findTenantPaymentConfig(activeTenant);
    const config =
      customConfig || activeTenant?.paymentConfig || fileTenantConfig || null;
    const bankTransfer =
      config?.paymentMethods?.bankTransfer || config?.bankTransfer || null;

    if (!bankTransfer) {
      return null;
    }

    const bank = bankTransfer.bank as VietQrBankInfo | undefined;
    const qrConfig = bankTransfer.qrConfig as VietQrConfig | undefined;
    const enabled = bankTransfer.enabled !== false;

    return {
      enabled,
      bank,
      qrConfig,
    };
  }

  /**
   * Tạo đường dẫn ảnh VietQR động theo chuẩn VietQR:
   * https://img.vietqr.io/image/{bankBin}-{accountNumber}-{template}.png?amount={totalAmount}&addInfo={bookingCode}&accountName={accountName}
   */
  generateQr(request: VietQrGenerateRequest): VietQrGenerateResult {
    const { bookingCode, totalAmount, paymentConfig, tenant } = request;

    // 1. Kiểm tra cấu hình phương thức ngân hàng
    const configData = this.getBankConfig(paymentConfig, tenant);
    if (!configData || !configData.enabled) {
      return {
        isValid: false,
        errorMessage:
          "Phương thức thanh toán chuyển khoản ngân hàng hiện chưa được kích hoạt hoặc không tìm thấy cấu hình.",
      };
    }

    const { bank, qrConfig } = configData;

    // 2. Kiểm tra thông tin tài khoản ngân hàng
    if (!bank || !bank.accountNumber?.trim() || !bank.accountName?.trim()) {
      return {
        isValid: false,
        errorMessage:
          "Không tìm thấy thông tin tài khoản ngân hàng của khách sạn trong cấu hình.",
      };
    }

    // 3. Kiểm tra mã BIN ngân hàng hợp lệ
    const bankBin = bank.bankBin?.trim();
    if (!bankBin || !/^\d{4,8}$/.test(bankBin)) {
      return {
        isValid: false,
        errorMessage:
          "Thiếu mã BIN ngân hàng hợp lệ (chuỗi số 4-8 ký tự) để tạo mã VietQR.",
      };
    }

    // 4. Kiểm tra mã booking
    if (
      !bookingCode ||
      typeof bookingCode !== "string" ||
      !bookingCode.trim()
    ) {
      return {
        isValid: false,
        errorMessage:
          "Không có mã booking hợp lệ từ hệ thống để tạo nội dung thanh toán.",
      };
    }

    // 5. Kiểm tra tổng tiền booking
    if (
      typeof totalAmount !== "number" ||
      isNaN(totalAmount) ||
      totalAmount <= 0
    ) {
      return {
        isValid: false,
        errorMessage:
          "Tổng tiền booking không hợp lệ hoặc nhỏ hơn hoặc bằng 0.",
      };
    }

    // 6. Xử lý nội dung chuyển khoản theo cấu hình (mặc định là mã booking)
    const cleanBookingCode = bookingCode.trim();
    const prefix = qrConfig?.transferContentPrefix?.trim();
    const transferContent = prefix
      ? `${prefix} ${cleanBookingCode}`
      : cleanBookingCode;

    // 7. Định dạng các tham số: số tiền là số nguyên VND, loại bỏ khoảng trắng thừa
    const template = qrConfig?.template?.trim() || "compact2";
    const integerAmount = Math.round(totalAmount);
    const cleanAccountNumber = bank.accountNumber.trim().replace(/\s+/g, "");
    const cleanAccountName = bank.accountName.trim();

    // 8. Tạo URL với URL-encoding chuẩn cho các tham số
    const queryParams = new URLSearchParams();
    if (qrConfig?.includeAmount !== false) {
      queryParams.set("amount", String(integerAmount));
    }
    if (qrConfig?.includeTransferContent !== false) {
      queryParams.set("addInfo", transferContent);
    }
    queryParams.set("accountName", cleanAccountName);

    const qrUrl = `https://img.vietqr.io/image/${bankBin}-${cleanAccountNumber}-${template}.png?${queryParams.toString()}`;

    return {
      isValid: true,
      qrUrl,
      displayInfo: {
        bankName: bank.bankName || "Ngân hàng",
        bankBin,
        bankCode: bank.bankCode,
        accountNumber: bank.accountNumber,
        accountName: cleanAccountName,
        transferContent,
        totalAmount: integerAmount,
        currency: qrConfig?.currency || "VND",
        template,
      },
    };
  }
}

export const vietQrService = new VietQrService();
