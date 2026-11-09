import { create } from "zustand";
import { generateInvoiceId } from "../utility/randomgen";
import type { BillRowToCreate, BillToCreate } from "../types/billTypes";
import BillRow from "../Pages/POB/BillRow/BillRow";

interface BillStore {
    bill: BillToCreate;
    addBillRow: () => void;
    removeEmptyRows: () => void;
}

export const generateEmptyBill = () => ({
    billId: generateInvoiceId(),
    supplier_id: "6aed834a6ab8f052b5c65112",
    supplierName: "Unknown",
    billRows: [
        {
            key: crypto.randomUUID(),
            item_id: "",
            itemName: "",
            qty: 1.0,
            billedUPrice: 0.0,
        },
    ],
});

export const generateEmptyBillRow: () => BillRowToCreate = () => ({
    key: crypto.randomUUID(),
    item_id: "",
    itemName: "",
    qty: 1.0,
    billedUPrice: 0.0,
});

export const useBillStore = create<BillStore>((set, get) => ({
    bill: generateEmptyBill(),

    addBillRow: () => {
        set((state) => ({
            bill: {
                ...state.bill,
                billRows: [...state.bill.billRows, generateEmptyBillRow()],
            },
        }));
    },
    removeEmptyRows: () => {
        set((state) => ({
            bill: {
                ...state.bill,
                billRows: state.bill.billRows.filter(
                    (BillRow) => BillRow.item_id,
                ),
            },
        }));
    },
}));
