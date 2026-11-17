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
        year: "numeric",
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
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return "";

    const year = new Intl.DateTimeFormat("en-US", {
        year: "2-digit",
        timeZone: "Asia/Colombo",
    }).format(date);

    const month = new Intl.DateTimeFormat("en-US", {
        month: "short",
        timeZone: "Asia/Colombo",
    })
        .format(date)
        .toUpperCase();

    const day = new Intl.DateTimeFormat("en-US", {
        day: "2-digit",
        timeZone: "Asia/Colombo",
    }).format(date);

    return `${year} ${month} ${day}`;
}

export function formatItemCode(number: number): string {
    return String(number).padStart(4, "0");
}

export function formatRowNumber(number: number): string {
    return String(number).padStart(2, "0");
}

export function formatPrice(value: number): string {
    return (Number(value) || 0).toFixed(2);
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
    const datePart = billId.split("-")[0];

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

export function formatPhoneNumber(phone: string): string {
    if (!phone) return "";
    const cleanedPhone = phone.replace(/\s/g, "");

    if (!/^0\d{9}$/.test(cleanedPhone)) {
        return phone;
    }

    return `${cleanedPhone.slice(0, 3)} ${cleanedPhone.slice(3, 6)} ${cleanedPhone.slice(6)}`;
}
