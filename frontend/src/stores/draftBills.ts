import type { BillToCreate } from "../types/billTypes";
import { floorToTwoDecimals, roundToTwoDecimals } from "../utility/formatting";

function sanitizeDraftBill(bill: BillToCreate): BillToCreate {
    return {
        ...bill,
        lastModified: new Date().toISOString(),
        billRows: bill.billRows
            .filter(
                (row) =>
                    Boolean(row.item_id) &&
                    floorToTwoDecimals(row.qty) > 0 &&
                    roundToTwoDecimals(row.billedUPrice) > 0,
            )
            .map((row) => ({
                ...row,
                qty: floorToTwoDecimals(row.qty),
                billedUPrice: roundToTwoDecimals(row.billedUPrice),
            })),
    };
}

export function addDraftBill(newDraftBill: BillToCreate) {
    const sanitized = sanitizeDraftBill(newDraftBill);
    if (sanitized.billRows.length === 0) {
        return;
    }

    const localDraftBills: BillToCreate[] = JSON.parse(
        localStorage.getItem("localDraftBills") || "[]",
    );

    const exists = localDraftBills.some(
        (draftBill) => draftBill.billId === sanitized.billId,
    );

    const updatedList = exists
        ? localDraftBills.map((draftBill) =>
              draftBill.billId === sanitized.billId ? sanitized : draftBill,
          )
        : [sanitized, ...localDraftBills];

    localStorage.setItem("localDraftBills", JSON.stringify(updatedList));
}

export function getAllDraftBills(): BillToCreate[] {
    const localDraftBills: BillToCreate[] = JSON.parse(
        localStorage.getItem("localDraftBills") || "[]",
    );

    return [...localDraftBills].sort((a, b) => {
        const tA = a.lastModified ? new Date(a.lastModified).getTime() : 0;
        const tB = b.lastModified ? new Date(b.lastModified).getTime() : 0;
        return (isNaN(tB) ? 0 : tB) - (isNaN(tA) ? 0 : tA);
    });
}

export function deleteDraftBill(billId: string) {
    const currentDraftBills: BillToCreate[] = JSON.parse(
        localStorage.getItem("localDraftBills") || "[]",
    );

    const newDraftBills = currentDraftBills.filter(
        (draftBill) => draftBill.billId !== billId,
    );

    localStorage.setItem("localDraftBills", JSON.stringify(newDraftBills));
}
