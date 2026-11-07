import { create } from "zustand";
import { getAllSuppliers } from "../services/supplierService";
import type { Supplier } from "../types/types";

interface SupplierStore {
    suppliers: Supplier[];
    syncSuppliers: () => Promise<void>;
}

export const useSupplierStore = create<SupplierStore>((set, get) => ({
    suppliers: [],
    syncSuppliers: async () => {
        try {
            const suppliers = (await getAllSuppliers()).data;
            set({ suppliers: [...suppliers] });
            localStorage.setItem("localSuppliers", JSON.stringify(suppliers));
        } catch (error) {
            console.error(error);
        }
    },
}));
