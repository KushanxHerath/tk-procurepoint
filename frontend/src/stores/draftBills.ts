import DraftBills from "../Pages/DraftBills/DraftBills";

interface BillRow {
    key: string;
    rowNo: number;
    itemId: string;
    itemName: string;
    qty: number;
    billedUPrice: number;
}

interface DraftBill {
    billId: string;
    billRows: BillRow[];
    supplierId: string;
    isDraft: boolean;
}

export function addDraftBill(newDraftBill: DraftBill) {
    // Current LocalDraftBills
    const localDraftBills: DraftBill[] = JSON.parse(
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

export function getAllDraftBills(): DraftBill[] {
    const localDrafBills = JSON.parse(
        localStorage.getItem("localDraftBills") || "[]",
    );

    return localDrafBills;
}

export function deleteDraftBill(billId: string) {
    const currentDraftBills: DraftBill[] = JSON.parse(
        localStorage.getItem("localDraftBills") || "[]",
    );

    const newDraftBills = currentDraftBills.filter(
        (draftBill) => draftBill.billId !== billId,
    );

    localStorage.setItem("localDraftBills", JSON.stringify(newDraftBills));
}
