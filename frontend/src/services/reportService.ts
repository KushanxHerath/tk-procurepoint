import { httpRequest } from "./api";

export interface ReportKpis {
    totalSpend: number;
    totalBills: number;
    averageOrderValue: number;
    activeSuppliers: number;
    totalQuantity: number;
    previous: {
        totalSpend: number;
        totalBills: number;
        averageOrderValue: number;
        activeSuppliers: number;
        totalQuantity: number;
    };
    spendChangePct: number;
    billsChangePct: number;
    aovChangePct: number;
    suppliersChangePct: number;
    qtyChangePct: number;
    creditBillsSettledCount?: number;
    creditBillsSettledSpend?: number;
    creditSettledCountChangePct?: number;
    creditSettledSpendChangePct?: number;
    unpaidCreditCount?: number;
    unpaidCreditTotal?: number;
    previousCreditSettledCount?: number;
    previousCreditSettledSpend?: number;
}

export interface SpendTrendPoint {
    bucket: string;
    label: string;
    totalSpend: number;
    billCount: number;
}

export interface ReportItemStat {
    itemId: string;
    itemName: string;
    totalSpend: number;
    totalQty: number;
    occurrences: number;
    spendSharePct: number;
    minBilledPrice: number;
    maxBilledPrice: number;
    avgBilledPrice: number;
    earliestPrice: number;
    latestPrice: number;
    currentDefaultPrice: number | null;
    priceChangePct: number;
    spreadPct: number;
    vsDefaultPct: number;
}

export interface ReportSupplierStat {
    supplierId: string;
    supplierName: string;
    totalSpend: number;
    billCount: number;
    avgBillValue: number;
    spendSharePct: number;
}

export interface ReportSummaryData {
    range: {
        from: string;
        to: string;
        granularity: "day" | "week" | "month";
        spanDays: number;
    };
    kpis: ReportKpis;
    spendTrend: SpendTrendPoint[];
    topItemsBySpend: ReportItemStat[];
    topItemsByQty: ReportItemStat[];
    topSuppliers: ReportSupplierStat[];
    priceVariance: ReportItemStat[];
}

export interface ReportSummaryResponse {
    success: boolean;
    data: ReportSummaryData;
}

export async function getProcurementReportSummary(params: {
    from: string;
    to: string;
    supplierId?: string;
}) {
    return httpRequest<ReportSummaryResponse>({
        url: "/reports/summary",
        method: "GET",
        params: {
            from: params.from,
            to: params.to,
            ...(params.supplierId ? { supplierId: params.supplierId } : {}),
        },
    });
}
