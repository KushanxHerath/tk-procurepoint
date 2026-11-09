import DraftBills from "../Pages/DraftBills/DraftBills";
import type { BillToCreate } from "../types/billTypes";

export function addDraftBill(newDraftBill: BillToCreate) {
    // Current LocalDraftBills
    const localDraftBills: BillToCreate[] = JSON.parse(
        localStorage.getItem("localDraftBills") || "[]",
    );

    if (
        localDraftBills.find(
            (draftBill) => draftBill.billId === newDraftBill.billId,
        )
    ) {
        console.log("Updating Draft Bill");
        localStorage.setItem(
            "localDraftBills",
            JSON.stringify(
                localDraftBills.map((draftbill) =>
                    draftbill.billId === newDraftBill.billId
                        ? newDraftBill
                        : draftbill,
                ),
            ),
        );
    } else {
        console.log("Adding Draft Bill...");
        localDraftBills.push(newDraftBill);
        localStorage.setItem(
            "localDraftBills",
            JSON.stringify(localDraftBills),
        );
    }
}

export function getAllDraftBills(): BillToCreate[] {
    const localDrafBills = JSON.parse(
        localStorage.getItem("localDraftBills") || "[]",
    );

    return localDrafBills;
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
