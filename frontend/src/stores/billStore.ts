import { create } from "zustand";
import BillRow from "../Pages/POB/BillRow/BillRow";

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
    total: number;
    patchBillData: (rowNo: number, patch: {}) => void;
    addBillRow: () => void;
    deleteBillRow: (rowno: number) => void;
    resetBill: () => void;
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
    total: 0.0,
    patchBillData: (rowNo, patch) =>
        set((state) => ({
            billRows: state.billRows.map((row) =>
                row.rowNo === rowNo ? { ...row, ...patch } : row,
            ),
        })),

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
    resetBill: () => {
        set({ billRows: [{ ...initialBillRow }] });
    },
}));
