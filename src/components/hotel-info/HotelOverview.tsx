import React, { useState, useMemo, useEffect } from "react";
import { HotelData, HotelPolicyItem } from "../../data/types";
import { bookingService, TenantConfig } from "../../services";
import { Loader2, ShieldCheck, X } from "lucide-react";
import { SafeHtml } from "../common/SafeHtml";
import { getSafeExcerpt } from "../../utils/htmlHelper";
import { useLanguage } from "../../i18n";

interface HotelOverviewProps {
  hotel: HotelData | null;
  tenant?: TenantConfig;
  className?: string;
}

export const HotelOverview: React.FC<HotelOverviewProps> = ({
  hotel,
  tenant,
  className = "",
}) => {
  const { t, language } = useLanguage();
  const [isExpanded, setIsExpanded] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [policies, setPolicies] = useState<HotelPolicyItem[]>([]);
  const [isLoadingPolicies, setIsLoadingPolicies] = useState<boolean>(false);
  const [loadedPolicyKey, setLoadedPolicyKey] = useState<string>("");

  const fullDescription = hotel?.description || "";

  // Tính toán độ dài dựa trên văn bản thuần để không bị ảnh hưởng bởi thẻ HTML
  const { excerpt: shortExcerpt, isLong: isLongDescription } = useMemo(
    () => getSafeExcerpt(fullDescription, 205),
    [fullDescription],
  );

  // Gọi API Policy (GET /api/policy?hotelId={propertyId}&lang={vi-VN|en-US}) khi mở popup
  // Sắp xếp theo đúng thứ tự: 1. Chính sách chung (5) -> 2. Chính sách hủy phòng (3) -> 3. Quy định nhận phòng (8) -> 4. Chính sách thanh toán (4)
  useEffect(() => {
    if (!showModal || !hotel) return;

    const effectivePropertyId = hotel.propertyId || tenant?.propertyId;
    if (!effectivePropertyId) return;
    const cacheKey = `${effectivePropertyId}:${language}`;
    if (loadedPolicyKey === cacheKey) return;

    let isCancelled = false;
    const fetchHotelPolicies = async () => {
      if (!bookingService.getPolicies) {
        setPolicies([]);
        setLoadedPolicyKey(cacheKey);
        return;
      }

      try {
        setIsLoadingPolicies(true);
        const effectiveTenant: TenantConfig = {
          slug: tenant?.slug || hotel.slug || "",
          propertyId: String(effectivePropertyId),
          name: tenant?.name || hotel.name || "",
          enabled: true,
        };
        const items = await bookingService.getPolicies(
          effectiveTenant,
          language,
        );
        if (!isCancelled) {
          setPolicies(items);
          setLoadedPolicyKey(cacheKey);
        }
      } catch (err) {
        console.error(
          "[HotelOverview] Không thể tải chính sách khách sạn:",
          err,
        );
        if (!isCancelled) {
          setPolicies([]);
        }
      } finally {
        if (!isCancelled) {
          setIsLoadingPolicies(false);
        }
      }
    };

    fetchHotelPolicies();
    return () => {
      isCancelled = true;
    };
  }, [showModal, hotel, tenant, language, loadedPolicyKey]);

  const getPolicySectionTitle = (policy: HotelPolicyItem): string => {
    const id = Number(policy.policyId);
    const nameKey = String(policy.name || "").toLowerCase();
    const isEn = language === "en";

    if (id === 5 || nameKey === "general") {
      return isEn ? "General Policy" : "Chính sách chung";
    }
    if (id === 3 || nameKey === "cancellation") {
      return isEn ? "Cancellation Policy" : "Chính sách hủy phòng";
    }
    if (id === 8 || nameKey === "registration") {
      return isEn ? "Check-in Policy" : "Quy định nhận phòng";
    }
    if (id === 4 || nameKey === "payment") {
      return isEn ? "Payment Policy" : "Chính sách thanh toán";
    }
    return policy.name;
  };

  if (!hotel) return null;

  return (
    <div className={`space-y-2.5 ${className}`}>
      {/* TÊN KHÁCH SẠN THEO MẪU image_9f83a962.png */}
      <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight leading-snug">
        {hotel.name}
      </h2>

      {/* ĐOẠN VĂN GIỚI THIỆU KHÁCH SẠN */}
      <div className="text-slate-600 text-sm sm:text-[14.5px] leading-relaxed">
        {isExpanded ? (
          <SafeHtml content={fullDescription} />
        ) : (
          <p>{shortExcerpt}</p>
        )}
      </div>

      {/* NÚT XEM THÊM / THU GỌN & XEM CHÍNH SÁCH THEO MẪU image_9f83a962.png */}
      <div className="flex items-center gap-3 pt-0.5">
        {isLongDescription && (
          <>
            <button
              type="button"
              onClick={() => setIsExpanded(!isExpanded)}
              className="text-[#0c5387] hover:text-[#083a5e] text-sm font-medium hover:underline cursor-pointer inline-flex items-center gap-1"
            >
              {isExpanded ? t("hotel.viewLess") : t("hotel.viewMore")}
            </button>

            <span className="text-slate-300">&bull;</span>
          </>
        )}

        <button
          type="button"
          onClick={() => setShowModal(true)}
          className="text-slate-500 hover:text-slate-700 text-xs font-medium cursor-pointer"
        >
          {t("hotel.checkInPolicy")}
        </button>
      </div>

      {/* POPUP HIỂN THỊ 4 CHÍNH SÁCH KHÁCH SẠN TỪ API /api/policy */}
      {showModal && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => setShowModal(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-4 border border-slate-100 max-h-[85vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 shrink-0">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#0c5387]" />
                <h4 className="font-bold text-slate-900 text-base sm:text-lg">
                  {language === "en"
                    ? "Hotel Policies"
                    : "Chính sách khách sạn"}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition cursor-pointer"
                aria-label={t("common.close")}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto pr-1 flex-1 text-xs sm:text-sm text-slate-700 leading-relaxed">
              {isLoadingPolicies ? (
                <div className="py-10 flex flex-col items-center justify-center gap-2 text-slate-500">
                  <Loader2 className="w-5 h-5 animate-spin text-[#0c5387]" />
                  <span>{t("common.loading")}</span>
                </div>
              ) : policies.length > 0 ? (
                <div className="space-y-4">
                  {policies.map((policy, idx) => (
                    <div
                      key={`${policy.policyId}-${policy.langCode}`}
                      className="space-y-1.5"
                    >
                      <h5 className="font-bold text-slate-900 text-sm sm:text-[15px]">
                        {idx + 1}. {getPolicySectionTitle(policy)}
                      </h5>
                      <SafeHtml
                        content={policy.detail}
                        className="text-xs sm:text-sm text-slate-700 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_li]:mb-1 [&_h1]:text-sm [&_h1]:font-bold [&_h1]:text-slate-900 [&_h1]:mb-1.5 [&_h2]:text-xs [&_h2]:sm:text-sm [&_h2]:font-bold [&_h2]:text-slate-800 [&_h2]:mt-2 [&_h2]:mb-1 [&_h3]:text-xs [&_h3]:font-semibold [&_h3]:text-slate-800 [&_h3]:mt-1.5 [&_p]:mb-1.5 [&_strong]:font-semibold [&_strong]:text-slate-800"
                      />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-8 text-center text-slate-500 text-xs sm:text-sm">
                  {language === "en"
                    ? "No policy information available."
                    : "Hiện chưa có thông tin chính sách."}
                </div>
              )}
            </div>

            <div className="flex justify-end pt-3 border-t border-slate-100 shrink-0">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="px-5 py-2 rounded-xl bg-[#0c5387] text-white text-sm font-semibold hover:bg-[#09416b] transition cursor-pointer"
              >
                {t("common.close")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
