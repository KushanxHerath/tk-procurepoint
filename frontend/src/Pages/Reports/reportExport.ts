import type { ReportSummaryData } from "../../services/reportService";
import { printHtmlViaBrowserDialog } from "../../services/qzService";
import { formatPrice } from "../../utility/formatting";

function csvEscape(value: string | number | null | undefined): string {
    const str = value === null || value === undefined ? "" : String(value);
    if (/[",\n]/.test(str)) {
        return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
}

export function exportReportCsv(
    report: ReportSummaryData,
    supplierFilterLabel: string,
) {
    const lines: string[] = [];

    lines.push("TK Hardware - Procurement Reports & Analytics Summary");
    lines.push(
        `Period,${csvEscape(`${report.range.from} to ${report.range.to}`)}`,
    );
    lines.push(`Supplier Filter,${csvEscape(supplierFilterLabel)}`);
    lines.push("");

    lines.push("HIGH-LEVEL KPI SUMMARY");
    lines.push("Metric,Current Period,Previous Period,Change (%)");
    lines.push(
        `Total Procurement Spend (LKR),${csvEscape(formatPrice(report.kpis.totalSpend))},${csvEscape(formatPrice(report.kpis.previous.totalSpend))},${report.kpis.spendChangePct}%`,
    );
    lines.push(
        `Total Paid Bills,${report.kpis.totalBills},${report.kpis.previous.totalBills},${report.kpis.billsChangePct}%`,
    );
    lines.push(
        `Average Bill Value (LKR),${csvEscape(formatPrice(report.kpis.averageOrderValue))},${csvEscape(formatPrice(report.kpis.previous.averageOrderValue))},${report.kpis.aovChangePct}%`,
    );
    lines.push(
        `Active Suppliers,${report.kpis.activeSuppliers},${report.kpis.previous.activeSuppliers},${report.kpis.suppliersChangePct}%`,
    );
    lines.push(
        `Total Quantity Procured,${report.kpis.totalQuantity.toFixed(2)},${report.kpis.previous.totalQuantity.toFixed(2)},${report.kpis.qtyChangePct}%`,
    );
    lines.push(
        `Total Credit Bills Settled,${report.kpis.creditBillsSettledCount ?? 0},${report.kpis.previousCreditSettledCount ?? 0},${report.kpis.creditSettledCountChangePct ?? 0}%`,
    );
    lines.push(
        `Credit Bills Settled Spend (LKR),${csvEscape(formatPrice(report.kpis.creditBillsSettledSpend ?? 0))},${csvEscape(formatPrice(report.kpis.previousCreditSettledSpend ?? 0))},${report.kpis.creditSettledSpendChangePct ?? 0}%`,
    );
    lines.push(
        `Current Unpaid Credit Bills,${report.kpis.unpaidCreditCount ?? 0},N/A,N/A`,
    );
    lines.push(
        `Current Unpaid Credit Total (LKR),${csvEscape(formatPrice(report.kpis.unpaidCreditTotal ?? 0))},N/A,N/A`,
    );
    lines.push("");

    lines.push("SPEND TREND OVER TIME");
    lines.push("Period,Total Spend (LKR),Bills Count");
    for (const pt of report.spendTrend) {
        lines.push(
            `${csvEscape(pt.label)},${csvEscape(formatPrice(pt.totalSpend))},${pt.billCount}`,
        );
    }
    lines.push("");

    lines.push("TOP PROCURED ITEMS (BY SPEND)");
    lines.push(
        "Item Name,Total Spend (LKR),Spend Share (%),Total Qty,Avg Billed Price (LKR)",
    );
    for (const it of report.topItemsBySpend) {
        lines.push(
            `${csvEscape(it.itemName)},${csvEscape(formatPrice(it.totalSpend))},${it.spendSharePct}%,${it.totalQty.toFixed(2)},${csvEscape(formatPrice(it.avgBilledPrice))}`,
        );
    }
    lines.push("");

    lines.push("TOP SUPPLIERS BY SPEND");
    lines.push(
        "Supplier Name,Total Spend (LKR),Spend Share (%),Bill Count,Avg Bill Value (LKR)",
    );
    for (const sup of report.topSuppliers) {
        lines.push(
            `${csvEscape(sup.supplierName)},${csvEscape(formatPrice(sup.totalSpend))},${sup.spendSharePct}%,${sup.billCount},${csvEscape(formatPrice(sup.avgBillValue))}`,
        );
    }
    lines.push("");

    lines.push("PRICE VARIANCE & INFLATION TRACKING");
    lines.push(
        "Item Name,Default U.Price,Min Billed,Max Billed,Avg Billed,Period Trend (%),Price Spread (%)",
    );
    for (const pv of report.priceVariance) {
        lines.push(
            `${csvEscape(pv.itemName)},${pv.currentDefaultPrice !== null ? csvEscape(formatPrice(pv.currentDefaultPrice)) : "N/A"},${csvEscape(formatPrice(pv.minBilledPrice))},${csvEscape(formatPrice(pv.maxBilledPrice))},${csvEscape(formatPrice(pv.avgBilledPrice))},${pv.priceChangePct}%,${pv.spreadPct}%`,
        );
    }

    const csvContent = "\uFEFF" + lines.join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `TK_Procurement_Report_${report.range.from}_to_${report.range.to}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
}

function escapeHtml(text: string): string {
    return (text || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

export function exportReportPdfSummary(
    report: ReportSummaryData,
    supplierFilterLabel: string,
) {
    const logoUrl = `${window.location.origin}/TK_Traders_Logo.svg`;

    const topItemsRows = report.topItemsBySpend
        .slice(0, 8)
        .map(
            (it, idx) => `
            <tr>
                <td>${String(idx + 1).padStart(2, "0")}</td>
                <td>${escapeHtml(it.itemName)}</td>
                <td class="num">${it.totalQty.toFixed(2)}</td>
                <td class="num">${formatPrice(it.totalSpend)}</td>
                <td class="num">${it.spendSharePct.toFixed(1)}%</td>
            </tr>`,
        )
        .join("");

    const topSuppliersRows = report.topSuppliers
        .slice(0, 8)
        .map(
            (s, idx) => `
            <tr>
                <td>${String(idx + 1).padStart(2, "0")}</td>
                <td>${escapeHtml(s.supplierName)}</td>
                <td class="num">${s.billCount}</td>
                <td class="num">${formatPrice(s.totalSpend)}</td>
                <td class="num">${s.spendSharePct.toFixed(1)}%</td>
            </tr>`,
        )
        .join("");

    const varianceRows = report.priceVariance
        .slice(0, 8)
        .map(
            (pv) => `
            <tr>
                <td>${escapeHtml(pv.itemName)}</td>
                <td class="num">${pv.currentDefaultPrice !== null ? formatPrice(pv.currentDefaultPrice) : "—"}</td>
                <td class="num">${formatPrice(pv.minBilledPrice)} – ${formatPrice(pv.maxBilledPrice)}</td>
                <td class="num">${formatPrice(pv.avgBilledPrice)}</td>
                <td class="num ${pv.priceChangePct > 0 ? "up" : pv.priceChangePct < 0 ? "down" : ""}">
                    ${pv.priceChangePct > 0 ? "+" : ""}${pv.priceChangePct.toFixed(1)}%
                </td>
            </tr>`,
        )
        .join("");

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>TK Hardware Procurement Report (${escapeHtml(report.range.from)} to ${escapeHtml(report.range.to)})</title>
<style>
    @page { margin: 14mm; size: A4; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
        font-family: "Poppins", "Noto Sans Sinhala", "Segoe UI", Arial, sans-serif;
        color: #1f2937;
        font-size: 12px;
        line-height: 1.4;
    }
    .header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        border-bottom: 2px solid #fd6100;
        padding-bottom: 12px;
        margin-bottom: 16px;
    }
    .brand { display: flex; align-items: center; gap: 12px; }
    .brand img { width: 52px; height: 52px; object-fit: contain; }
    .brand h1 { font-size: 20px; color: #141414; }
    .brand p { font-size: 11.5px; color: #6b7280; }
    .meta { text-align: right; font-size: 11.5px; color: #4b5563; }
    .kpi-grid {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 10px;
        margin-bottom: 18px;
    }
    .kpi-card {
        background: #fff7e9;
        border: 1px solid #f0dec6;
        border-radius: 6px;
        padding: 10px;
    }
    .kpi-label { font-size: 10.5px; color: #786b62; font-weight: 600; }
    .kpi-val { font-size: 14px; font-weight: 700; color: #141414; margin-top: 3px; }
    .kpi-delta { font-size: 10px; color: #574c45; margin-top: 2px; }
    h2 {
        font-size: 13.5px;
        font-weight: 700;
        color: #141414;
        margin: 14px 0 6px;
        border-left: 4px solid #fd6100;
        padding-left: 8px;
    }
    table {
        width: 100%;
        border-collapse: collapse;
        margin-bottom: 12px;
    }
    th {
        background: #f8f9fb;
        border-top: 1px solid #d1d5db;
        border-bottom: 1px solid #d1d5db;
        padding: 6px 8px;
        text-align: left;
        font-size: 11px;
        font-weight: 700;
    }
    td {
        padding: 5px 8px;
        border-bottom: 1px solid #ececec;
        font-size: 11.5px;
    }
    th.num, td.num { text-align: right; font-variant-numeric: tabular-nums; }
    .up { color: #dc2626; font-weight: 700; }
    .down { color: #16a34a; font-weight: 700; }
    .footer {
        margin-top: 16px;
        padding-top: 8px;
        border-top: 1px solid #e5e7eb;
        font-size: 10px;
        color: #6b7280;
        display: flex;
        justify-content: space-between;
    }
</style>
</head>
<body>
    <div class="header">
        <div class="brand">
            <img src="${logoUrl}" alt="TK Hardware" />
            <div>
                <h1>TK Hardware — Procurement Analytics Report</h1>
                <p>Executive Spend, Supplier Dependency &amp; Price Variance Summary</p>
            </div>
        </div>
        <div class="meta">
            <div><strong>Period:</strong> ${escapeHtml(report.range.from)} to ${escapeHtml(report.range.to)}</div>
            <div><strong>Supplier:</strong> ${escapeHtml(supplierFilterLabel)}</div>
            <div><strong>Generated:</strong> ${escapeHtml(new Date().toLocaleString())}</div>
        </div>
    </div>

    <div class="kpi-grid">
        <div class="kpi-card">
            <div class="kpi-label">Total Spend (LKR)</div>
            <div class="kpi-val">${formatPrice(report.kpis.totalSpend)}</div>
            <div class="kpi-delta">${report.kpis.spendChangePct >= 0 ? "+" : ""}${report.kpis.spendChangePct}% vs prior</div>
        </div>
        <div class="kpi-card">
            <div class="kpi-label">Paid Bills</div>
            <div class="kpi-val">${report.kpis.totalBills}</div>
            <div class="kpi-delta">${report.kpis.billsChangePct >= 0 ? "+" : ""}${report.kpis.billsChangePct}% vs prior</div>
        </div>
        <div class="kpi-card">
            <div class="kpi-label">Avg Bill Value</div>
            <div class="kpi-val">${formatPrice(report.kpis.averageOrderValue)}</div>
            <div class="kpi-delta">${report.kpis.aovChangePct >= 0 ? "+" : ""}${report.kpis.aovChangePct}% vs prior</div>
        </div>
        <div class="kpi-card">
            <div class="kpi-label">Active Suppliers</div>
            <div class="kpi-val">${report.kpis.activeSuppliers}</div>
            <div class="kpi-delta">${report.kpis.suppliersChangePct >= 0 ? "+" : ""}${report.kpis.suppliersChangePct}% vs prior</div>
        </div>
        <div class="kpi-card">
            <div class="kpi-label">Total Quantity</div>
            <div class="kpi-val">${report.kpis.totalQuantity.toFixed(1)}</div>
            <div class="kpi-delta">${report.kpis.qtyChangePct >= 0 ? "+" : ""}${report.kpis.qtyChangePct}% vs prior</div>
        </div>
        <div class="kpi-card">
            <div class="kpi-label">Credit Bills Settled</div>
            <div class="kpi-val">${report.kpis.creditBillsSettledCount ?? 0}</div>
            <div class="kpi-delta">LKR ${formatPrice(report.kpis.creditBillsSettledSpend ?? 0)}</div>
        </div>
        <div class="kpi-card">
            <div class="kpi-label">Unpaid Credit Total</div>
            <div class="kpi-val">LKR ${formatPrice(report.kpis.unpaidCreditTotal ?? 0)}</div>
            <div class="kpi-delta">${report.kpis.unpaidCreditCount ?? 0} bills pending</div>
        </div>
    </div>

    <h2>Top Procured Items (By Spend)</h2>
    <table>
        <thead>
            <tr>
                <th style="width:40px;">No.</th>
                <th>Item Name</th>
                <th class="num">Total Qty</th>
                <th class="num">Total Spend (LKR)</th>
                <th class="num">Share</th>
            </tr>
        </thead>
        <tbody>${topItemsRows || '<tr><td colspan="5">No items procured in this period.</td></tr>'}</tbody>
    </table>

    <h2>Top Suppliers (Spend Distribution)</h2>
    <table>
        <thead>
            <tr>
                <th style="width:40px;">No.</th>
                <th>Supplier</th>
                <th class="num">Bills</th>
                <th class="num">Total Spend (LKR)</th>
                <th class="num">Share</th>
            </tr>
        </thead>
        <tbody>${topSuppliersRows || '<tr><td colspan="5">No suppliers recorded in this period.</td></tr>'}</tbody>
    </table>

    <h2>Price Variance &amp; Inflation Tracking</h2>
    <table>
        <thead>
            <tr>
                <th>Item Name</th>
                <th class="num">Default Price</th>
                <th class="num">Billed Range (Min–Max)</th>
                <th class="num">Avg Billed</th>
                <th class="num">Period Trend</th>
            </tr>
        </thead>
        <tbody>${varianceRows || '<tr><td colspan="5">No price movement data available.</td></tr>'}</tbody>
    </table>

    <div class="footer">
        <span>TK ProcurePoint Analytics Engine</span>
        <span>Confidential — Owner Report</span>
    </div>
</body>
</html>`;

    printHtmlViaBrowserDialog(html);
}
