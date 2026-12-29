import type { BillRowToCreate } from "../types/billTypes";
import {
    calculateBillTotal,
    formatDate,
    formatFlooredQty,
    formatPhoneNumber,
    formatPrice,
    formatRowNumber,
} from "../utility/formatting";

export interface PrintableInvoiceData {
    billId: string;
    supplierName: string;
    supplierContactNo?: string;
    purchaseType?: "Cash" | "Credit";
    isPaid?: boolean;
    issuedAt?: string | null;
    createdAt?: string;
    cashierName?: string;
    billRows: BillRowToCreate[];
    total?: number;
}

export interface RenderInvoiceOptions {
    /** When true (e.g. printed from ViewBill), renders a clear "Copy / Not Original Receipt" banner */
    isCopy?: boolean;
    /** Base URL for resolving public assets like /TK_Traders_Logo.svg */
    assetBaseUrl?: string;
}

export interface InvoiceFormatDefinition {
    id: string;
    name: string;
    description: string;
    paperSizeLabel: string;
    isDefault?: boolean;
    /** Generates a complete standalone HTML document string ready for QZ Tray pixel/HTML printing or browser print dialog */
    renderHtml: (
        bill: PrintableInvoiceData,
        options?: RenderInvoiceOptions,
    ) => string;
}

function escapeHtml(text: string): string {
    return (text || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

/**
 * Escapes HTML and wraps Sinhala Unicode runs in `<span class="si">` so
 * QZ Tray / JavaFX WebView shapes Sinhala base characters and vowel signs
 * directly with a Sinhala font instead of broken fallback from Segoe UI/Arial,
 * while keeping Latin/numeric bold rendering intact.
 */
function renderTextWithSinhala(text: string): string {
    return escapeHtml(text).replace(
        /([\u0D80-\u0DFF\u200C\u200D]+)/g,
        '<span class="si">$1</span>',
    );
}

function formatDrcFactor(value: number | null | undefined): string {
    if (value === null || value === undefined) return "—";
    const num = Number(value);
    return Number.isFinite(num) ? num.toFixed(2) : "—";
}

/**
 * Format 1 (Default): Thermal POS Receipt (80mm Roll)
 * Mock Header, Content (Bill Rows), and Footer using TK_Traders_Logo.svg.
 */
const thermal80mmFormat: InvoiceFormatDefinition = {
    id: "thermal-80mm",
    name: "Thermal POS Receipt (80mm)",
    description:
        "Compact 80mm thermal roll layout with centered logo header, item breakdown, and receipt footer.",
    paperSizeLabel: "80mm Thermal Roll",
    isDefault: true,
    renderHtml: (bill, options = {}) => {
        const baseUrl = options.assetBaseUrl ?? window.location.origin;
        const logoUrl = `${baseUrl}/TK_Traders_Logo.svg`;
        const grandTotal = calculateBillTotal(bill.billRows, bill.total);
        const isCredit =
            String(bill.purchaseType || "").trim().toLowerCase() === "credit";
        const isPaid = isCredit ? bill.isPaid === true : true;
        const paymentStatusLabel = isCredit && !isPaid ? "CREDIT" : "PAID";
        const paidDateDisplay = formatDate(
            bill.createdAt || new Date().toISOString(),
        );
        const issuedDateDisplay = formatDate(
            bill.issuedAt || bill.createdAt || new Date().toISOString(),
        );
        const phoneDisplay = bill.supplierContactNo
            ? formatPhoneNumber(bill.supplierContactNo)
            : "";

        const rowsHtml = bill.billRows
            .map((row, idx) => {
                const lineTotal =
                    (Number(row.qty) || 0) * (Number(row.billedUPrice) || 0);
                const latex =
                    row.parametricData?.parametricKey === "RUBBER_LATEX"
                        ? row.parametricData
                        : null;

                const metaHtml = latex
                    ? `<div class="item-meta">Gross: ${formatFlooredQty(latex.grossWeight)} | Tare: ${latex.tareWeight !== null && latex.tareWeight !== undefined ? formatFlooredQty(latex.tareWeight) : "—"} | Latex: ${formatFlooredQty(latex.latexMass)} kg</div>
                       <div class="item-meta">Metrolac: ${latex.metrolacReading ?? "Pending"} (DRC ${formatDrcFactor(latex.drcFactor)})</div>
                       <div class="item-meta">Dry Mass: ${formatFlooredQty(latex.totalDryMass)} kg &times; ${formatPrice(row.billedUPrice)}</div>`
                    : `<div class="item-meta">${formatFlooredQty(row.qty)} &times; ${formatPrice(row.billedUPrice)}</div>`;

                return `
                <tr>
                    <td class="col-no">${formatRowNumber(idx + 1)}</td>
                    <td class="col-item">
                        <div class="item-title">${renderTextWithSinhala(row.itemName)}</div>
                        ${metaHtml}
                    </td>
                    <td class="col-total">${formatPrice(lineTotal)}</td>
                </tr>`;
            })
            .join("");

        const creditBannerHtml = isCredit
            ? `<div class="copy-banner">
                   <strong>CREDIT PURCHASE</strong>
               </div>`
            : "";

        const copyBannerHtml = options.isCopy
            ? `<div class="copy-banner">
                   <strong>DUPLICATE COPY</strong>
                   <span>This is not the original receipt. Only a copy.</span>
               </div>`
            : "";

        const dateRowsHtml = isCredit
            ? `<div class="meta-row">
                   <span class="meta-label">Issued Date:</span>
                   <span>${escapeHtml(issuedDateDisplay)}</span>
               </div>
               ${
                   isPaid
                       ? `<div class="meta-row">
                              <span class="meta-label">Paid Date:</span>
                              <span>${escapeHtml(paidDateDisplay)}</span>
                          </div>`
                       : ""
               }`
            : `<div class="meta-row">
                   <span class="meta-label">Date:</span>
                   <span>${escapeHtml(paidDateDisplay)}</span>
               </div>`;

        const isOriginal = !options.isCopy;
        const pdfBaseName = `${bill.billId}-${isOriginal ? "original" : "duplicate"}`;

        return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>${escapeHtml(pdfBaseName)}</title>
<style>
    @page {
        margin: 4mm;
    }
    * {
        box-sizing: border-box;
        margin: 0;
        padding: 0;
    }
    body {
        font-family: "Segoe UI", Arial, "Nirmala UI", "Iskoola Pota", "Noto Sans Sinhala", sans-serif;
        color: #111111;
        background: #ffffff;
        width: 74mm;
        max-width: 100%;
        margin: 0 auto;
        padding: 6px 4px;
        font-size: 12px;
        line-height: 1.35;
    }
    strong, b {
        font-weight: bold;
    }
    .si {
        font-family: "Nirmala UI", "Iskoola Pota", "Noto Sans Sinhala", sans-serif;
    }
    .receipt-header {
        text-align: center;
        border-bottom: 1.5px dashed #222;
        padding-bottom: 8px;
        margin-bottom: 8px;
    }
    .receipt-logo {
        width: 58px;
        height: 58px;
        object-fit: contain;
        margin: 0 auto 4px;
        display: block;
    }
    .company-name {
        font-size: 16px;
        font-weight: bold;
        letter-spacing: 0.03em;
    }
    .company-sub {
        font-size: 11px;
        color: #444;
    }
    .copy-banner {
        margin: 6px 0;
        padding: 5px 6px;
        border: 1.5px solid #111;
        background: #f3f4f6;
        text-align: center;
        border-radius: 4px;
    }
    .copy-banner strong {
        display: block;
        font-size: 11.5px;
        letter-spacing: 0.05em;
    }
    .copy-banner span {
        font-size: 10.5px;
    }
    .meta-block {
        font-size: 11.5px;
        border-bottom: 1px dashed #444;
        padding-bottom: 7px;
        margin-bottom: 7px;
    }
    .meta-row {
        display: flex;
        justify-content: space-between;
        margin-bottom: 2px;
    }
    .meta-label {
        font-weight: bold;
    }
    .mono {
        font-family: Consolas, "Courier New", monospace;
    }
    table {
        width: 100%;
        border-collapse: collapse;
        margin-bottom: 8px;
    }
    th {
        font-size: 11px;
        font-weight: bold;
        text-transform: uppercase;
        border-bottom: 1px solid #222;
        padding: 3px 2px;
        text-align: left;
    }
    th.col-total, td.col-total {
        text-align: right;
    }
    td {
        padding: 5px 2px;
        vertical-align: top;
        border-bottom: 1px dotted #ccc;
    }
    .col-no {
        width: 24px;
        font-family: Consolas, "Courier New", monospace;
        font-size: 11px;
    }
    .item-title {
        font-weight: bold;
        font-size: 12px;
    }
    .item-meta {
        font-size: 11px;
        color: #444;
        font-family: Consolas, "Courier New", monospace;
    }
    .col-total {
        font-weight: bold;
        font-family: Consolas, "Courier New", monospace;
        white-space: nowrap;
    }
    .total-bar {
        border-top: 1.5px solid #111;
        border-bottom: 1.5px solid #111;
        padding: 6px 2px;
        display: flex;
        justify-content: space-between;
        align-items: center;
        font-size: 14px;
        font-weight: bold;
        margin-bottom: 10px;
    }
    .receipt-footer {
        text-align: center;
        font-size: 11px;
        color: #333;
        padding-top: 4px;
    }
    .receipt-footer p {
        margin-bottom: 2px;
    }
</style>
</head>
<body>
    <!-- MOCK HEADER -->
    <div class="receipt-header">
        <img src="${logoUrl}" alt="TK Traders Logo" class="receipt-logo" />
        <div class="company-name">TK TRADERS</div>
        <div class="company-sub">Raw Material Procurement</div>
        <div class="company-sub">Sri Lanka &bull; Tel: 035 222 9243</div>
    </div>

    ${creditBannerHtml}
    ${copyBannerHtml}

    <div class="meta-block">
        <div class="meta-row">
            <span class="meta-label">Bill ID:</span>
            <span class="mono">${escapeHtml(bill.billId)}</span>
        </div>
        ${dateRowsHtml}
        <div class="meta-row">
            <span class="meta-label">Supplier:</span>
            <span>${renderTextWithSinhala(bill.supplierName || "Unknown")}</span>
        </div>
        ${
            phoneDisplay
                ? `<div class="meta-row">
                       <span class="meta-label">Contact:</span>
                       <span class="mono">${escapeHtml(phoneDisplay)}</span>
                   </div>`
                : ""
        }
        ${
            bill.cashierName
                ? `<div class="meta-row">
                       <span class="meta-label">Cashier:</span>
                       <span>${renderTextWithSinhala(bill.cashierName)}</span>
                   </div>`
                : ""
        }
    </div>

    <!-- MOCK CONTENT (BILL ROWS) -->
    <table>
        <thead>
            <tr>
                <th>No.</th>
                <th>Item / Qty &times; Price</th>
                <th class="col-total">Total</th>
            </tr>
        </thead>
        <tbody>
            ${rowsHtml}
        </tbody>
    </table>

    <div class="total-bar">
        <span>GRAND TOTAL (LKR)</span>
        <span class="mono">${formatPrice(grandTotal)}</span>
    </div>

    <!-- MOCK FOOTER -->
    <div class="receipt-footer">
        <p><strong>Payment Status: ${paymentStatusLabel}</strong></p>
        <p>Thank you for supplying to TK Traders!</p>
        <p style="font-size:10px;color:#666;">System Generated Procurement Receipt</p>
        <div style="margin-top:8px;padding-top:6px;border-top:1px dashed #ccc;font-size:9.5px;color:#555;line-height:1.35;">
            <div><strong>Software by : BLOOMIT by Kushan Herath</strong></div>
            <div>AI Automations &amp; Interactive Web Apps</div>
            <div>+94 70 104 4366</div>
        </div>
    </div>
</body>
</html>`;
    },
};

/**
 * Format 2: Standard Procurement Voucher (A4 / A5 Sheet)
 * Mock Header, Content (Bill Rows), and Footer using TK_Traders_Logo.svg.
 */
const standardVoucherFormat: InvoiceFormatDefinition = {
    id: "standard-voucher",
    name: "Standard Procurement Voucher (A4 / A5)",
    description:
        "Formal boxed purchase voucher with company letterhead, full 5-column item table, and signature lines.",
    paperSizeLabel: "A4 / A5 Sheet",
    isDefault: false,
    renderHtml: (bill, options = {}) => {
        const baseUrl = options.assetBaseUrl ?? window.location.origin;
        const logoUrl = `${baseUrl}/TK_Traders_Logo.svg`;
        const grandTotal = calculateBillTotal(bill.billRows, bill.total);
        const isCredit =
            String(bill.purchaseType || "").trim().toLowerCase() === "credit";
        const isPaid = isCredit ? bill.isPaid === true : true;
        const paymentStatusLabel = isCredit && !isPaid ? "CREDIT" : "PAID";
        const paidDateDisplay = formatDate(
            bill.createdAt || new Date().toISOString(),
        );
        const issuedDateDisplay = formatDate(
            bill.issuedAt || bill.createdAt || new Date().toISOString(),
        );
        const phoneDisplay = bill.supplierContactNo
            ? formatPhoneNumber(bill.supplierContactNo)
            : "—";

        const rowsHtml = bill.billRows
            .map((row, idx) => {
                const lineTotal =
                    (Number(row.qty) || 0) * (Number(row.billedUPrice) || 0);
                const latex =
                    row.parametricData?.parametricKey === "RUBBER_LATEX"
                        ? row.parametricData
                        : null;

                const descriptionHtml = latex
                    ? `${renderTextWithSinhala(row.itemName)}
                       <div class="mono" style="font-size:10.5px;color:#555;margin-top:3px;">
                           Gross: ${formatFlooredQty(latex.grossWeight)} kg &bull; Tare: ${latex.tareWeight !== null && latex.tareWeight !== undefined ? `${formatFlooredQty(latex.tareWeight)} kg` : "—"} &bull; Latex Mass: ${formatFlooredQty(latex.latexMass)} kg
                       </div>
                       <div class="mono" style="font-size:10.5px;color:#555;margin-top:1px;">
                           Metrolac: ${latex.metrolacReading ?? "Pending"} (DRC ${formatDrcFactor(latex.drcFactor)}) &bull; Dry Mass: ${formatFlooredQty(latex.totalDryMass)} kg
                       </div>`
                    : renderTextWithSinhala(row.itemName);

                const qtyDisplay = latex
                    ? `${formatFlooredQty(latex.totalDryMass)} kg`
                    : formatFlooredQty(row.qty);

                return `
                <tr>
                    <td class="mono">${formatRowNumber(idx + 1)}</td>
                    <td>${descriptionHtml}</td>
                    <td class="center mono">${qtyDisplay}</td>
                    <td class="right mono">${formatPrice(row.billedUPrice)}</td>
                    <td class="right mono bold">${formatPrice(lineTotal)}</td>
                </tr>`;
            })
            .join("");

        const creditBannerHtml = isCredit
            ? `<div class="voucher-credit-notice">
                   CREDIT PURCHASE
               </div>`
            : "";

        const copyBannerHtml = options.isCopy
            ? `<div class="voucher-copy-notice">
                   THIS IS NOT THE ORIGINAL RECEIPT &mdash; ONLY A COPY
               </div>`
            : "";

        const infoDateHtml = isCredit
            ? `<div class="info-item"><strong>Issued Date:</strong> ${escapeHtml(issuedDateDisplay)}</div>
               ${
                   isPaid
                       ? `<div class="info-item"><strong>Paid Date:</strong> ${escapeHtml(paidDateDisplay)}</div>`
                       : ""
               }`
            : `<div class="info-item"><strong>Date:</strong> ${escapeHtml(paidDateDisplay)}</div>`;

        const isOriginal = !options.isCopy;
        const pdfBaseName = `${bill.billId}-${isOriginal ? "original" : "duplicate"}`;

        return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>${escapeHtml(pdfBaseName)}</title>
<style>
    @page {
        margin: 10mm;
    }
    * {
        box-sizing: border-box;
        margin: 0;
        padding: 0;
    }
    body {
        font-family: "Segoe UI", Arial, "Nirmala UI", "Iskoola Pota", "Noto Sans Sinhala", sans-serif;
        color: #1a1a1a;
        background: #ffffff;
        max-width: 720px;
        margin: 0 auto;
        padding: 16px;
        font-size: 13px;
    }
    strong, b {
        font-weight: bold;
    }
    .si {
        font-family: "Nirmala UI", "Iskoola Pota", "Noto Sans Sinhala", sans-serif;
    }
    .voucher-box {
        border: 2px solid #222;
        border-radius: 6px;
        padding: 18px 20px;
    }
    .voucher-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        border-bottom: 2px solid #fd6100;
        padding-bottom: 12px;
        margin-bottom: 14px;
    }
    .brand-left {
        display: flex;
        align-items: center;
        gap: 14px;
    }
    .brand-logo {
        width: 64px;
        height: 64px;
        object-fit: contain;
    }
    .brand-title {
        font-size: 22px;
        font-weight: bold;
        color: #141414;
    }
    .brand-sub {
        font-size: 12px;
        color: #555;
    }
    .voucher-badge {
        text-align: right;
    }
    .voucher-badge h2 {
        font-size: 16px;
        font-weight: bold;
        color: #fd6100;
        text-transform: uppercase;
        letter-spacing: 0.04em;
    }
    .voucher-badge .mono {
        font-size: 14px;
        font-weight: bold;
    }
    .voucher-credit-notice {
        margin-bottom: 10px;
        padding: 7px 12px;
        background: #f3f4f6;
        border: 1.5px solid #111;
        color: #111;
        font-weight: bold;
        font-size: 13px;
        text-align: center;
        letter-spacing: 0.06em;
        border-radius: 4px;
    }
    .voucher-copy-notice {
        margin-bottom: 12px;
        padding: 7px 12px;
        background: #fef2f2;
        border: 1.5px dashed #dc2626;
        color: #991b1b;
        font-weight: bold;
        font-size: 12px;
        text-align: center;
        letter-spacing: 0.04em;
        border-radius: 4px;
    }
    .info-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 8px 20px;
        background: #fffbf7;
        border: 1px solid #e5d5c5;
        border-radius: 5px;
        padding: 10px 14px;
        margin-bottom: 14px;
        font-size: 12.5px;
    }
    .info-item strong {
        color: #3b322b;
        margin-right: 6px;
    }
    .mono {
        font-family: Consolas, "Courier New", monospace;
    }
    table {
        width: 100%;
        border-collapse: collapse;
        margin-bottom: 14px;
    }
    th {
        background: #f8f9fb;
        border-top: 1.5px solid #333;
        border-bottom: 1.5px solid #333;
        padding: 7px 8px;
        text-align: left;
        font-size: 12px;
        font-weight: bold;
    }
    td {
        padding: 7px 8px;
        border-bottom: 1px solid #e0e0e0;
        font-size: 12.5px;
    }
    .center {
        text-align: center;
    }
    .right {
        text-align: right;
    }
    .bold {
        font-weight: bold;
    }
    .grand-total-row {
        display: flex;
        justify-content: flex-end;
        align-items: center;
        gap: 18px;
        background: #fff7e9;
        border: 1.5px solid #fd6100;
        border-radius: 5px;
        padding: 9px 14px;
        font-size: 15px;
        font-weight: bold;
        margin-bottom: 22px;
    }
    .voucher-footer {
        display: flex;
        justify-content: space-between;
        align-items: flex-end;
        padding-top: 18px;
        border-top: 1px dashed #ccc;
        font-size: 11.5px;
        color: #555;
    }
    .sig-box {
        text-align: center;
        width: 160px;
    }
    .sig-line {
        border-top: 1px solid #444;
        padding-top: 4px;
        margin-top: 24px;
        font-weight: bold;
        color: #222;
    }
</style>
</head>
<body>
    <div class="voucher-box">
        <!-- MOCK HEADER -->
        <div class="voucher-header">
            <div class="brand-left">
                <img src="${logoUrl}" alt="TK Traders Logo" class="brand-logo" />
                <div>
                    <div class="brand-title">TK TRADERS</div>
                    <div class="brand-sub">Raw Material Procurement &bull; Sri Lanka &bull; Tel: 035 222 9243</div>
                    <div class="brand-sub">Rubber &bull; Ottapalu &bull; Rice (<span class="si">වී</span>) &bull; Coconut Midrib (<span class="si">පොල් ඉරටු</span>)</div>
                </div>
            </div>
            <div class="voucher-badge">
                <h2>Purchase Receipt</h2>
                <div class="mono">#${escapeHtml(bill.billId)}</div>
            </div>
        </div>

        ${creditBannerHtml}
        ${copyBannerHtml}

        <div class="info-grid">
            <div class="info-item"><strong>Supplier:</strong> ${renderTextWithSinhala(bill.supplierName || "Unknown")}</div>
            ${infoDateHtml}
            <div class="info-item"><strong>Contact No:</strong> <span class="mono">${escapeHtml(phoneDisplay)}</span></div>
            <div class="info-item"><strong>Payment Status:</strong> ${paymentStatusLabel}</div>
            ${
                bill.cashierName
                    ? `<div class="info-item"><strong>Cashier:</strong> ${renderTextWithSinhala(bill.cashierName)}</div>`
                    : ""
            }
        </div>

        <!-- MOCK CONTENT (BILL ROWS) -->
        <table>
            <thead>
                <tr>
                    <th style="width: 48px;">No.</th>
                    <th>Item Description</th>
                    <th class="center" style="width: 95px;">Qty</th>
                    <th class="right" style="width: 120px;">Billed U.Price</th>
                    <th class="right" style="width: 130px;">Line Total</th>
                </tr>
            </thead>
            <tbody>
                ${rowsHtml}
            </tbody>
        </table>

        <div class="grand-total-row">
            <span>GRAND TOTAL (LKR) :</span>
            <span class="mono">${formatPrice(grandTotal)}</span>
        </div>

        <!-- MOCK FOOTER -->
        <div class="voucher-footer">
            <div class="sig-box">
                <div class="sig-line">Supplier Signature</div>
            </div>
            <div style="text-align: center;">
                <p><strong>Payment Status: ${paymentStatusLabel}</strong></p>
                <p><strong>Thank you for your business!</strong></p>
                <p>TK ProcurePoint Automated Billing System</p>
            </div>
            <div class="sig-box">
                <div class="sig-line">Authorized Officer</div>
            </div>
        </div>
        <div style="margin-top:14px;padding-top:8px;border-top:1px dashed #ccc;text-align:center;font-size:10px;color:#555;line-height:1.4;">
            <div><strong>Software by : BLOOMIT by Kushan Herath</strong></div>
            <div>AI Automations &amp; Interactive Web Apps &bull; +94 70 104 4366</div>
        </div>
    </div>
</body>
</html>`;
    },
};

export const INVOICE_FORMATS: InvoiceFormatDefinition[] = [
    thermal80mmFormat,
    standardVoucherFormat,
];

export const DEFAULT_INVOICE_FORMAT_ID =
    INVOICE_FORMATS.find((f) => f.isDefault)?.id || INVOICE_FORMATS[0].id;

export function getInvoiceFormatById(id?: string): InvoiceFormatDefinition {
    return (
        INVOICE_FORMATS.find((f) => f.id === id) ||
        INVOICE_FORMATS.find((f) => f.isDefault) ||
        INVOICE_FORMATS[0]
    );
}
