import { create } from "zustand";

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
}

export const useBillStore = create<BillStore>((set, get) => ({
    billRows: [
        {
            key: crypto.randomUUID(),
            rowNo: 1,
            itemId: "",
            itemName: "",
            qty: 1.0,
            billedUPrice: 0.0,
        },
    ],
    total: 0.0,
}));
