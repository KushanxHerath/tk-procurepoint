import { create } from "zustand";
import BillRow from "../Pages/POB/BillRow/BillRow";
import { generateInvoiceId } from "../utility/randomgen";

interface BillRow {
    key: string;
    rowNo: number;
    itemId: string;
    itemName: string;
    qty: number;
    billedUPrice: number;
}

interface BillStore {
    billRows: BillRow[];
    billId: string;
    isDraft: boolean;
    patchBillData: (rowNo: number, patch: {}) => void;
    changeBillId: () => void;
    changeIsDraft: (newState: boolean) => void;
    addBillRow: () => void;
    deleteBillRow: (rowno: number) => void;
    resetToNewBill: () => void;
}

const initialBillRow = {
    key: crypto.randomUUID(),
    rowNo: 1,
    itemId: "",
    itemName: "",
    qty: 1.0,
    billedUPrice: 0.0,
};

export const useBillStore = create<BillStore>((set, get) => ({
    billRows: [{ ...initialBillRow }],
    billId: generateInvoiceId(),
    isDraft: false,
    patchBillData: (rowNo, patch) =>
        set((state) => ({
            billRows: state.billRows.map((row) =>
                row.rowNo === rowNo ? { ...row, ...patch } : row,
            ),
        })),
    changeBillId: () => {
        set({ billId: generateInvoiceId() });
    },
    changeIsDraft: (newState: boolean) => {
        set({ isDraft: newState });
    },
    addBillRow: () =>
        set((state) => ({
            billRows: [
                ...state.billRows,
                {
                    key: crypto.randomUUID(),
                    rowNo: state.billRows.length + 1,
                    itemId: "",
                    itemName: "",
                    qty: 1.0,
                    billedUPrice: 0.0,
                },
            ],
        })),

    deleteBillRow: (rowNo) =>
        set((state) => ({
            billRows: state.billRows
                .filter((row) => row.rowNo !== rowNo)
                .map((row, index) => ({
                    ...row,
                    rowNo: index + 1,
                })),
        })),
    resetToNewBill: () => {
        set({
            billRows: [{ ...initialBillRow }],
            billId: generateInvoiceId(),
            isDraft: false,
        });
    },
}));
