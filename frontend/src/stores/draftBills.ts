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
}

export const localDraftBills = localStorage.getItem("localDraftBills");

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
