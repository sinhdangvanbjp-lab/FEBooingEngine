import React, { useState, useMemo } from "react";
import { RatePlan } from "../../data/types";
import { formatCurrency } from "../../utils/currency";
import { X, ShieldCheck, Tag } from "lucide-react";
import { SafeHtml } from "../common/SafeHtml";
import { useLanguage } from "../../i18n";

interface RatePlanIncludesCardProps {
  ratePlan: RatePlan;
  checkInDate: string;
  className?: string;
}

export const RatePlanIncludesCard: React.FC<RatePlanIncludesCardProps> = ({
  ratePlan,
  checkInDate,
  className = "",
}) => {
  const { t, language, formatPrice } = useLanguage();
  const [showDepositModal, setShowDepositModal] = useState(false);

  // 1. Danh sách chính sách đặt cọc (Deposit) từ API PMS (đồng nhất 100% với cột "Giá này đã gồm" ở RatePlanRow)
  const depositItems = useMemo(() => {
    const rawList = ratePlan.condition?.deposits?.length
      ? ratePlan.condition.deposits
      : ratePlan.depositPolicy?.rules?.length
        ? ratePlan.depositPolicy.rules
        : ratePlan.depositPolicy
          ? [ratePlan.depositPolicy]
          : [];

    const isEn = language === "en";

    return rawList.map((dep) => {
      let amountLabel = "";
      const type = Number(dep.type);
      const amount = Number(dep.amount) || 0;

      if (type === 1) {
        amountLabel =
          amount > 0
            ? isEn
              ? "Deposit required: No deposit"
              : "Cần đặt cọc: Không đặt cọc"
            : isEn
              ? "Deposit required: 0%"
              : "Cần đặt cọc: 0%";
      } else if (type === 2) {
        amountLabel = isEn
          ? `Deposit required: ${formatPrice(amount, ratePlan.currency)}`
          : `Cần đặt cọc: ${formatCurrency(amount, ratePlan.currency)}`;
      } else if (type === 3) {
        amountLabel = isEn
          ? `Deposit required: ${amount}%`
          : `Cần đặt cọc: ${amount}%`;
      } else if (type === 4) {
        amountLabel = isEn
          ? `Deposit required: ${amount} night(s)`
          : `Cần đặt cọc: ${amount} đêm tiền phòng`;
      } else if (amount > 0) {
        amountLabel = isEn
          ? `Deposit required: ${amount}%`
          : `Cần đặt cọc: ${amount}%`;
      }

      const daysBeforeArrival =
        dep.daysBeforeArrival !== null && dep.daysBeforeArrival !== undefined
          ? Number(dep.daysBeforeArrival)
          : null;

      return {
        daysBeforeArrival,
        amountLabel,
        type,
        amount,
      };
    });
  }, [
    ratePlan.condition?.deposits,
    ratePlan.depositPolicy,
    ratePlan.currency,
    language,
    formatPrice,
  ]);

  // 2. Danh sách chính sách hủy phòng (Cancellation) từ API PMS
  const cancellationItems = useMemo(() => {
    const rawList = ratePlan.condition?.cancellations?.length
      ? ratePlan.condition.cancellations
      : ratePlan.cancellationPolicy?.rules?.length
        ? ratePlan.cancellationPolicy.rules
        : [];

    const isEn = language === "en";

    return rawList
      .map((canc) => {
        let daysText = "";
        if (
          canc.daysBeforeArrival !== null &&
          canc.daysBeforeArrival !== undefined
        ) {
          const days = Number(canc.daysBeforeArrival);
          if (isEn) {
            daysText =
              days === 0
                ? "Cancellation condition: 0 days"
                : `Cancel before: ${days} day(s)`;
          } else {
            daysText =
              days === 0
                ? "Điều kiện hủy: 0 ngày"
                : `Điều kiện hủy: Hủy trước ${days} ngày`;
          }
        }

        let penaltyText = "";
        const aType =
          canc.amountType !== null && canc.amountType !== undefined
            ? Number(canc.amountType)
            : null;
        const amount =
          canc.amount !== null && canc.amount !== undefined
            ? Number(canc.amount)
            : 0;

        if (aType === 1) {
          penaltyText = isEn
            ? "Cancellation fee: Free cancellation"
            : "Số tiền hủy phòng: Miễn phí hủy";
        } else if (aType === 2) {
          penaltyText = isEn
            ? `Cancellation fee: ${formatPrice(amount, ratePlan.currency)} of deposit`
            : `Số tiền hủy phòng: Phạt hủy: ${formatCurrency(amount, ratePlan.currency)} tiền đặt cọc`;
        } else if (aType === 3) {
          penaltyText = isEn
            ? `Cancellation fee: ${formatPrice(amount, ratePlan.currency)}`
            : `Số tiền hủy phòng: Phạt hủy: ${formatCurrency(amount, ratePlan.currency)}`;
        } else if (aType === 4) {
          penaltyText = isEn
            ? `Cancellation fee: ${amount}% of deposit`
            : `Số tiền hủy phòng: Phạt hủy: ${amount}% tiền đặt cọc`;
        } else if (aType === 5) {
          penaltyText = isEn
            ? `Cancellation fee: ${amount}% of total room price`
            : `Số tiền hủy phòng: Phạt hủy: ${amount}% tổng tiền phòng`;
        } else if (aType === 6) {
          penaltyText = isEn
            ? `Cancellation fee: ${amount} night(s) room charge`
            : `Số tiền hủy phòng: Phạt hủy: ${amount} đêm tiền phòng`;
        }

        return {
          daysText,
          penaltyText,
          description: canc.description,
        };
      })
      .filter((item) => item.daysText || item.penaltyText);
  }, [
    ratePlan.condition?.cancellations,
    ratePlan.cancellationPolicy,
    ratePlan.currency,
    language,
    formatPrice,
  ]);

  // 3. Tính số ngày chênh lệch giữa ngày nhận phòng và hôm nay cho Early Bird / Last Minutes
  const daysDiff = useMemo(() => {
    if (!checkInDate) return 0;
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    const parts = checkInDate.split("-").map(Number);
    if (
      parts.length !== 3 ||
      isNaN(parts[0]) ||
      isNaN(parts[1]) ||
      isNaN(parts[2])
    ) {
      return 0;
    }
    const checkIn = new Date(parts[0], parts[1] - 1, parts[2]);
    return Math.round(
      (checkIn.getTime() - today.getTime()) / (1000 * 60 * 60 * 24),
    );
  }, [checkInDate]);

  // 4. Tag khuyến mãi Early Bird / Last Minutes theo đúng quy ước ở RatePlanRow
  const promotionTag = useMemo(() => {
    const earlyBird = ratePlan.earlyBook || ratePlan.condition?.earlyBook;
    const hasEarlyBirdConfig = Boolean(
      earlyBird &&
      Number(earlyBird.offer) === 1 &&
      Number(earlyBird.value) !== 0,
    );
    const isEarlyBirdActive = Boolean(
      hasEarlyBirdConfig &&
      earlyBird &&
      daysDiff >= (Number(earlyBird.beforeDay) || 0),
    );

    if (isEarlyBirdActive && earlyBird) {
      const val = Math.abs(Number(earlyBird.value) || 0);
      const isEn = language === "en";
      const label =
        Number(earlyBird.adjustType) === 0
          ? isEn
            ? `Early Bird - Save ${formatPrice(val, ratePlan.currency)}`
            : `Early Bird - Giảm ${new Intl.NumberFormat("vi-VN").format(val)}VND`
          : isEn
            ? `Early Bird - Save ${val}%`
            : `Early Bird - Giảm ${val}%`;

      return {
        label,
        type: "early" as const,
      };
    }

    const lastMinute = ratePlan.lastMinutes || ratePlan.condition?.lastMinutes;
    const hasLastMinuteConfig = Boolean(
      lastMinute &&
      Number(lastMinute.offer) === 1 &&
      Number(lastMinute.value) !== 0,
    );
    const isLastMinuteActive = Boolean(
      hasLastMinuteConfig &&
      lastMinute &&
      daysDiff <= (Number(lastMinute.beforeDay) || 0) &&
      daysDiff >= 0,
    );

    if (isLastMinuteActive && lastMinute) {
      const val = Math.abs(Number(lastMinute.value) || 0);
      const isEn = language === "en";
      const label =
        Number(lastMinute.adjustType) === 0
          ? isEn
            ? `Last Minutes - Save ${formatPrice(val, ratePlan.currency)}`
            : `Last Minutes - Giảm ${new Intl.NumberFormat("vi-VN").format(val)}VND`
          : isEn
            ? `Last Minutes - Save ${val}%`
            : `Last Minutes - Giảm ${val}%`;

      return {
        label,
        type: "last" as const,
      };
    }

    return null;
  }, [
    ratePlan.earlyBook,
    ratePlan.condition?.earlyBook,
    ratePlan.lastMinutes,
    ratePlan.condition?.lastMinutes,
    daysDiff,
    language,
    formatPrice,
    ratePlan.currency,
  ]);

  const depositAdvanceText = (days: number) =>
    language === "en"
      ? `Deposit in advance: ${days} day(s)`
      : `Đặt cọc trước: ${days} ngày`;

  const displayPlanName =
    language === "en"
      ? ratePlan.nameEn || ratePlan.name
      : ratePlan.nameVi ||
        ratePlan.name ||
        "Chương trình thưởng và giảm giá khác";

  return (
    <div
      className={`bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 sm:p-6 space-y-3 ${className}`}
    >
      <h4 className="font-bold text-slate-900 text-base">
        {t("roomList.colIncludes")}
      </h4>

      <div>
        <div className="font-semibold text-slate-900 text-xs sm:text-[13.5px] leading-snug">
          {displayPlanName}
        </div>

        {/* Tag khuyến mãi Early Bird / Last Minute nếu đủ điều kiện */}
        {promotionTag && (
          <div className="mt-1.5">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">
              <Tag className="w-3 h-3 text-amber-600 shrink-0" />
              <span>{promotionTag.label}</span>
            </span>
          </div>
        )}

        {/* Nút mở popup Điều kiện đặt cọc & Hủy phòng của gói giá */}
        <div className="mt-1.5">
          <button
            type="button"
            onClick={() => setShowDepositModal(true)}
            className="text-xs text-primary hover:text-primary-hover hover:underline font-semibold cursor-pointer inline-block"
          >
            {t("ratePlan.depositConditions")}
          </button>
        </div>
      </div>

      {/* Các dòng điều kiện đặt cọc & hủy phòng của gói giá đang chọn */}
      <div className="space-y-1.5 text-xs text-slate-700 pt-0.5">
        {depositItems.map((dep, idx) => (
          <React.Fragment key={`dep-${idx}`}>
            {dep.daysBeforeArrival !== null &&
              dep.daysBeforeArrival !== undefined && (
                <div className="flex items-start gap-2">
                  <span className="text-primary font-bold text-xs select-none">
                    ✓
                  </span>
                  <span>{depositAdvanceText(dep.daysBeforeArrival)}</span>
                </div>
              )}
            {dep.amountLabel && (
              <div className="flex items-start gap-2">
                <span className="text-primary font-bold text-xs select-none">
                  ✓
                </span>
                <span>{dep.amountLabel}</span>
              </div>
            )}
          </React.Fragment>
        ))}

        {cancellationItems.map((canc, idx) => (
          <React.Fragment key={`canc-${idx}`}>
            {canc.daysText && (
              <div className="flex items-start gap-2">
                <span className="text-primary font-bold text-xs select-none">
                  ✓
                </span>
                <span>{canc.daysText}</span>
              </div>
            )}
            {canc.penaltyText && (
              <div className="flex items-start gap-2">
                <span className="text-primary font-bold text-xs select-none">
                  ✓
                </span>
                <span>{canc.penaltyText}</span>
              </div>
            )}
          </React.Fragment>
        ))}

        {depositItems.length === 0 && cancellationItems.length === 0 && (
          <div className="flex items-start gap-2">
            <span className="text-primary font-bold text-xs select-none">
              ✓
            </span>
            <span>{t("ratePlan.hotelStandardDeposit")}</span>
          </div>
        )}
      </div>

      {/* Modal Điều kiện đặt cọc & Hủy phòng đồng nhất với RatePlanRow */}
      {showDepositModal && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => setShowDepositModal(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4 border border-slate-100"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-primary" />
                <h4 className="font-bold text-slate-900 text-base">
                  {t("ratePlan.modalTitle")}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setShowDepositModal(false)}
                className="p-1 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition cursor-pointer"
                aria-label={t("common.close")}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs sm:text-sm text-slate-600">
              <div>
                <span className="font-semibold text-slate-800">
                  {t("ratePlan.modalRatePlan")}:{" "}
                </span>
                <span>
                  {language === "en"
                    ? ratePlan.nameEn || ratePlan.name
                    : ratePlan.nameVi || ratePlan.name}{" "}
                  ({ratePlan.code})
                </span>
              </div>

              <div>
                <span className="font-semibold text-slate-800">
                  {t("ratePlan.modalDepositRules")}:{" "}
                </span>
                <div className="mt-1 p-3 rounded-xl bg-blue-50/70 border border-blue-100 text-xs text-blue-900 leading-relaxed space-y-1.5">
                  {depositItems.length > 0 ? (
                    depositItems.map((dep, idx) => (
                      <div key={idx} className="flex flex-col">
                        <span className="font-semibold">
                          • {dep.amountLabel}
                        </span>
                        {dep.daysBeforeArrival !== null &&
                          dep.daysBeforeArrival !== undefined && (
                            <span className="text-blue-800 text-[11.5px] mt-0.5">
                              {language === "en"
                                ? `Deadline: Deposit at least ${dep.daysBeforeArrival} day(s) before check-in.`
                                : `Thời hạn: Đặt cọc trước ngày nhận phòng ${dep.daysBeforeArrival} ngày.`}
                            </span>
                          )}
                      </div>
                    ))
                  ) : (
                    <p>{t("ratePlan.hotelStandardDeposit")}</p>
                  )}
                </div>
              </div>

              {promotionTag && (
                <div>
                  <span className="font-semibold text-slate-800">
                    {t("ratePlan.modalPromotion")}:{" "}
                  </span>
                  <p className="mt-1 p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 font-medium">
                    ✓ {promotionTag.label}{" "}
                    {language === "en"
                      ? "(Already factored into room rate)"
                      : "(Đã được tính vào giá phòng)"}
                  </p>
                </div>
              )}

              <div>
                <span className="font-semibold text-slate-800">
                  {t("ratePlan.modalCancelPolicy")}:{" "}
                </span>
                <div className="mt-1 text-xs text-slate-700 space-y-1">
                  {cancellationItems.length > 0 ? (
                    cancellationItems.map((c, idx) => (
                      <div key={idx} className="flex flex-col">
                        {c.daysText && (
                          <span className="font-medium">• {c.daysText}</span>
                        )}
                        {c.penaltyText && (
                          <span className="text-slate-600 pl-3">
                            {c.penaltyText}
                          </span>
                        )}
                      </div>
                    ))
                  ) : (
                    <SafeHtml
                      content={
                        ratePlan.cancellationPolicy?.description ||
                        (language === "en"
                          ? "Free cancellation according to hotel policy."
                          : "Miễn phí hủy phòng theo chính sách của khách sạn.")
                      }
                      className="text-xs text-slate-700 max-h-36 overflow-y-auto [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_li]:mb-1 [&_p]:mb-1.5 [&_strong]:font-semibold"
                    />
                  )}
                </div>
              </div>

              <div>
                <span className="font-semibold text-slate-800">
                  {t("ratePlan.modalTaxFees")}:{" "}
                </span>
                <p className="mt-1 text-xs text-slate-700">
                  {t("ratePlan.modalTaxInclusive")}
                </p>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setShowDepositModal(false)}
                className="px-5 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-sm font-semibold transition cursor-pointer"
              >
                {t("ratePlan.modalUnderstood")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
