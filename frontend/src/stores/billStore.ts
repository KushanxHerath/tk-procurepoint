import { create } from "zustand";
import { generateInvoiceId } from "../utility/randomgen";
import type { BillRowToCreate, BillToCreate } from "../types/billTypes";

interface BillStore {
    bill: BillToCreate;
    addBillRow: () => void;
    removeEmptyRows: () => void;
}

export const generateEmptyBillRow: () => BillRowToCreate = () => ({
    key: crypto.randomUUID(),
    item_id: "",
    itemName: "",
    qty: 1.0,
    billedUPrice: 0.0,
});

export const generateEmptyBill = (): BillToCreate => ({
    billId: generateInvoiceId(),
    supplier_id: "6aed834a6ab8f052b5c65112",
    supplierName: "Unknown",
    purchaseType: "Cash",
    createdOn: new Date().toISOString(),
    billRows: [generateEmptyBillRow()],
});

export const useBillStore = create<BillStore>((set) => ({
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
        set((state) => {
            const nonEmpty = state.bill.billRows.filter((row) =>
                Boolean(row.item_id),
            );
            return {
                bill: {
                    ...state.bill,
                    billRows:
                        nonEmpty.length > 0
                            ? nonEmpty
                            : [generateEmptyBillRow()],
                },
            };
        });
    },
}));
