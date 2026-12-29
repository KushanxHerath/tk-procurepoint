import type { BillRowToCreate } from "../types/billTypes";
import type { Item } from "../types/types";

export function formatDate(dateString: string): string {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return "";

    const day = String(
        new Intl.DateTimeFormat("en-US", {
            day: "2-digit",
            timeZone: "Asia/Colombo",
        }).format(date),
    );

    const month = new Intl.DateTimeFormat("en-US", {
        month: "short",
        timeZone: "Asia/Colombo",
    })
        .format(date)
        .toUpperCase();

    const year = new Intl.DateTimeFormat("en-US", {
        year: "2-digit",
        timeZone: "Asia/Colombo",
    }).format(date);

    const time = new Intl.DateTimeFormat("en-GB", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
        timeZone: "Asia/Colombo",
    }).format(date);

    return `${day} ${month} ${year} ${time}`;
}

export function formatBillHistoryDate(dateString: string): string {
    return formatDate(dateString);
}

export function formatItemCode(number: number): string {
    return String(number).padStart(4, "0");
}

export function formatRowNumber(number: number): string {
    return String(number).padStart(2, "0");
}

export function formatPrice(value: number): string {
    const raw = Number(value);
    const safe =
        !Number.isFinite(raw) || Object.is(raw, -0) || Math.abs(raw) < 1e-9
            ? 0
            : raw;
    return safe.toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
}

export function stripPriceCommas(raw: string): string {
    return String(raw ?? "").replace(/,/g, "");
}

export function parsePriceInput(raw: string): number {
    const cleaned = stripPriceCommas(raw).trim();
    if (cleaned === "") return NaN;
    return Number(cleaned);
}

export function floorToTwoDecimals(value: number): number {
    const num = Number(value);
    if (!Number.isFinite(num) || num <= 0) return 0;
    return Math.floor((num + 1e-9) * 100) / 100;
}

export function roundToTwoDecimals(value: number): number {
    const num = Number(value);
    if (!Number.isFinite(num) || num <= 0) return 0;
    return Math.round((num + Number.EPSILON) * 100) / 100;
}

export function formatFlooredQty(value: number): string {
    return floorToTwoDecimals(value).toFixed(2);
}

export function formatQty(value: number): string {
    return (Number(value) || 0).toFixed(1);
}

export function getSinhalaName(itemName: string): string {
    if (!itemName) return "";
    const parts = itemName.split("|");
    return parts[1]?.trim() || parts[0]?.trim() || "";
}

export function formatBillItemsSummary(
    billRows: BillRowToCreate[],
    items: Item[] = [],
): string {
    if (!Array.isArray(billRows) || billRows.length === 0) return "";

    return billRows
        .map((row) => {
            const rawName =
                row.itemName ||
                items.find((item) => item._id === row.item_id)?.name ||
                "";
            const sinhalaName = getSinhalaName(rawName);
            const latex = row.parametricData;
            if (latex?.parametricKey === "RUBBER_LATEX") {
                if (latex.tareWeight === null || latex.tareWeight === undefined) {
                    return `${sinhalaName} (Gross ${formatFlooredQty(latex.grossWeight)}kg, Tare pending)`.trim();
                }
                if (latex.metrolacReading === null) {
                    return `${sinhalaName} ${formatFlooredQty(latex.latexMass)}kg latex (Metrolac pending)`.trim();
                }
                return `${sinhalaName} ${formatQty(latex.totalDryMass)}kg dry (${formatQty(latex.latexMass)}kg @ M:${latex.metrolacReading})`.trim();
            }
            return `${sinhalaName} ${formatQty(row.qty)}`.trim();
        })
        .join(", ");
}

export function calculateBillTotal(
    billRows: BillRowToCreate[],
    existingTotal?: number,
): number {
    if (typeof existingTotal === "number" && Number.isFinite(existingTotal)) {
        return existingTotal;
    }
    if (!Array.isArray(billRows)) return 0;
    return billRows.reduce(
        (sum, row) =>
            sum + (Number(row.qty) || 0) * (Number(row.billedUPrice) || 0),
        0,
    );
}

export function decodeBillDate(billId: string): string {
    const datePart = billId.split("-")[0] || "";
    if (datePart.length < 6) return "";

    const day = datePart.slice(0, 2);
    const month = Number(datePart.slice(2, 4)) - 1;
    const year = datePart.slice(4, 6);

    const monthName = [
        "JAN",
        "FEB",
        "MAR",
        "APR",
        "MAY",
        "JUN",
        "JUL",
        "AUG",
        "SEP",
        "OCT",
        "NOV",
        "DEC",
    ][month];

    return `${day} ${monthName} ${year}`;
}

export function formatDraftLastModified(
    dateString?: string,
    fallbackBillId?: string,
): string {
    if (dateString) {
        const formatted = formatDate(dateString);
        if (formatted) return formatted;
    }

    if (fallbackBillId) {
        const decoded = decodeBillDate(fallbackBillId);
        return decoded ? `${decoded} 00:00` : "";
    }

    return "";
}

export function formatPhoneNumber(phone: string): string {
    if (!phone) return "";
    const cleanedPhone = phone.replace(/\s/g, "");

    if (!/^0\d{9}$/.test(cleanedPhone)) {
        return phone;
    }

    return `${cleanedPhone.slice(0, 3)} ${cleanedPhone.slice(3, 6)} ${cleanedPhone.slice(6)}`;
}

/**
 * Restricts phone input to at most 10 digits and formats it live as "XXX XXX XXXX".
 */
export function formatPhoneInput(raw: string): string {
    const digits = (raw || "").replace(/\D/g, "").slice(0, 10);
    if (digits.length <= 3) return digits;
    if (digits.length <= 6) return `${digits.slice(0, 3)} ${digits.slice(3)}`;
    return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6, 10)}`;
}
